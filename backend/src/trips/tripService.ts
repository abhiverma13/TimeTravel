import { Types, isValidObjectId } from 'mongoose';

import type { ActivityDto, ActivityService } from '../activities/activityService';
import type { InterestTag } from '../activities/interests';
import type { PlacesClient } from '../activities/placesClient';
import { findUser } from '../auth/authService';
import type { GroupService, GroupTripPreferences } from '../groups/groupService';
import { HttpError } from '../middleware/errorHandler';
import { type TripAdjustment, type RepairInputs, STALE_TRIP, applyAdjustment, replaceStop, timedStops, toCandidate, toTripStop } from './dayRepair';
import { type RankedCandidate, pruneCandidates } from './engine/candidates';
import { type SimulatedDay, simulateDay } from './engine/daySchedule';
import { dayContext, paceSettings, planTrip } from './engine/planner';
import type { Candidate, GeoPoint, Pace, PlanRequest, TransportMode, CalendarDay, TripPlan } from './engine/types';
import { type CopiedFrom, type Lodging, type Trip, type TripDay, type TripDocument, TripModel } from './tripModel';
import { TripPhotoModel } from './tripPhotoModel';
import { ROUTED_CANDIDATES, type TravelTimeService } from './travelTimes';
import { addDays, minutesFromClock, tripDays } from './tripCalendar';
import { type Budget, selectActivities } from './tripOptions';

export const MAX_TRIP_DAYS = 7;
const RECENT_TRIP_LIMIT = 20;
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A day of a trip changed but not yet saved, and the trip version it was made from. */
export interface ProposedDay {
  version: number;
  day: TripDay;
}

/** A frozen copy of a trip, as a post keeps it: the plan and the choices it was made with. */
export type TripSnapshot = Pick<
  Trip,
  'city' | 'startDate' | 'endDate' | 'dayStart' | 'dayEnd' | 'interests' | 'pace' | 'transportMode' | 'budget' | 'lodging' | 'days'
>;

export interface GenerateTripInput {
  city: string;
  startDate: string;
  endDate: string;
  dayStart: string;
  dayEnd: string;
  /** HH:MM on the first day; the plan starts no earlier. */
  arrivalTime?: string | undefined;
  /** HH:MM on the last day; the plan ends by then. */
  departureTime?: string | undefined;
  interests: InterestTag[];
  pace: Pace;
  /** Hotel name or address; days start and end there. */
  lodging?: string | undefined;
  /** Plans a trip for this group: its members' interests and vetoes replace `interests`. */
  groupId?: string | undefined;
  transportMode: TransportMode;
  budget: Budget;
  /** Activities to include if they fit at all, and activities to leave out. */
  mustSeeIds: string[];
  avoidIds: string[];
}

export interface TripStopDto {
  activityId: string;
  name: string;
  address: string;
  location: GeoPoint;
  interests: InterestTag[];
  startTime: string;
  endTime: string;
  travelMinutes: number;
  communityScore: number;
  locked: boolean;
  visited: boolean;
}

export interface TripDto {
  id: string;
  /** The group the trip belongs to, or null for a personal trip. */
  groupId: string | null;
  city: string;
  startDate: string;
  endDate: string;
  dayStart: string;
  dayEnd: string;
  arrivalTime: string | null;
  departureTime: string | null;
  interests: InterestTag[];
  pace: Pace;
  transportMode: TransportMode;
  budget: Budget;
  mustSeeIds: string[];
  avoidIds: string[];
  travelTimeSource: 'google-routes' | 'estimate';
  lodging: Lodging;
  days: { date: string; weekday: number; stops: TripStopDto[]; returnTravelMinutes: number }[];
  candidateCount: number;
  unscheduledCount: number;
  warnings: string[];
  generationMs: number;
  /** Send it back with an adjustment; it changes with every adjustment. */
  version: number;
  /** True when the group's owner opened the trip to travellers nearby. */
  openToJoin: boolean;
  /** For a copy of a shared trip: the post it came from, and its planner. */
  copiedFrom: { postId: string; authorId: string } | null;
  /** For a copy: whether its stops changed since it was copied. */
  modifiedSinceCopy: boolean;
  createdAt: string;
}

export interface TripSummaryDto {
  id: string;
  groupId: string | null;
  city: string;
  startDate: string;
  endDate: string;
  pace: Pace;
  stopCount: number;
  openToJoin: boolean;
  /** True when the traveller planned this trip, so they may delete it. */
  mine: boolean;
  createdAt: string;
}

/** An adjustment that was saved: who made it, and the trip as it is now. */
export interface TripChange {
  trip: TripDto;
  actorId: string;
  /** For the other members' screens: "Ava removed Stanley Park Seawall". */
  summary: string;
}

export type TripListener = (change: TripChange) => void;

/** Adjustments that change which stops a day has, or when: they make a copied trip differ from its original. */
const PLAN_CHANGES: ReadonlySet<TripAdjustment['action']> = new Set(['add', 'remove', 'move', 'replan']);

export interface TripServiceOptions {
  /** Local search time per day, passed to the engine. */
  searchBudgetMsPerDay?: number;
}

function toTripDto(trip: TripDocument): TripDto {
  return {
    id: trip._id.toString(),
    groupId: trip.groupId?.toString() ?? null,
    city: trip.city,
    startDate: trip.startDate,
    endDate: trip.endDate,
    dayStart: trip.dayStart,
    dayEnd: trip.dayEnd,
    arrivalTime: trip.arrivalTime ?? null,
    departureTime: trip.departureTime ?? null,
    interests: [...trip.interests],
    pace: trip.pace,
    transportMode: trip.transportMode,
    budget: trip.budget,
    mustSeeIds: trip.mustSeeIds.map((id) => id.toString()),
    avoidIds: trip.avoidIds.map((id) => id.toString()),
    travelTimeSource: trip.travelTimeSource,
    lodging: { label: trip.lodging.label, lat: trip.lodging.lat, lng: trip.lodging.lng, source: trip.lodging.source },
    days: trip.days.map((day) => ({
      date: day.date,
      weekday: day.weekday,
      returnTravelMinutes: day.returnTravelMinutes,
      stops: day.stops.map((stop) => ({
        activityId: stop.activityId.toString(),
        name: stop.name,
        address: stop.address,
        location: { lat: stop.location.lat, lng: stop.location.lng },
        interests: [...stop.interests],
        startTime: stop.startTime,
        endTime: stop.endTime,
        travelMinutes: stop.travelMinutes,
        communityScore: stop.communityScore,
        locked: stop.locked,
        visited: stop.visited,
      })),
    })),
    candidateCount: trip.candidateCount,
    unscheduledCount: trip.unscheduledCount,
    warnings: [...trip.warnings],
    generationMs: trip.generationMs,
    version: trip.version,
    openToJoin: trip.openToJoin,
    copiedFrom: trip.copiedFrom ? { postId: trip.copiedFrom.postId.toString(), authorId: trip.copiedFrom.authorId.toString() } : null,
    modifiedSinceCopy: trip.modifiedSinceCopy,
    createdAt: trip.createdAt.toISOString(),
  };
}

/** The trip's days, with the first day starting at arrival and the last ending at departure. */
type TripHours = Pick<GenerateTripInput, 'startDate' | 'endDate' | 'dayStart' | 'dayEnd' | 'arrivalTime' | 'departureTime'>;

function plannedDays(input: TripHours): CalendarDay[] {
  const days = tripDays(input.startDate, input.endDate);
  const lastIndex = days.length - 1;
  return days.map((day, index) => ({
    ...day,
    startMinute: index === 0 && input.arrivalTime !== undefined
      ? Math.max(minutesFromClock(input.dayStart), minutesFromClock(input.arrivalTime))
      : undefined,
    endMinute: index === lastIndex && input.departureTime !== undefined
      ? Math.min(minutesFromClock(input.dayEnd), minutesFromClock(input.departureTime))
      : undefined,
  }));
}

function cityCentre(activities: readonly ActivityDto[]): GeoPoint {
  const lat = activities.reduce((sum, activity) => sum + activity.location.lat, 0) / activities.length;
  const lng = activities.reduce((sum, activity) => sum + activity.location.lng, 0) / activities.length;
  return { lat, lng };
}

// Must-see activities the plan could not include, each with the reason.
function missedMustSees(
  mustSeeIds: readonly string[],
  days: readonly { stops: readonly { activityId: Types.ObjectId }[] }[],
  catalogue: readonly ActivityDto[],
  excludedIds: ReadonlySet<string>,
): string[] {
  const scheduled = new Set(days.flatMap((day) => day.stops.map((stop) => stop.activityId.toString())));
  const names = new Map(catalogue.map((activity) => [activity.id, activity.name]));
  return mustSeeIds
    .filter((id) => !scheduled.has(id))
    .map((id) => {
      const name = names.get(id);
      if (name === undefined) {
        return 'One of your must-see places is not in this city\'s activities.';
      }
      return excludedIds.has(id)
        ? `${name} was vetoed by a member of the group, so it was left out.`
        : `${name} did not fit your days: check its opening hours.`;
    });
}

// A stored day as plain data, so it can be changed and written back whole.
function plainDay(day: TripDay): TripDay {
  return {
    date: day.date,
    weekday: day.weekday,
    returnTravelMinutes: day.returnTravelMinutes,
    stops: day.stops.map((stop) => ({
      activityId: stop.activityId,
      name: stop.name,
      address: stop.address,
      location: { lat: stop.location.lat, lng: stop.location.lng },
      interests: [...stop.interests],
      startTime: stop.startTime,
      endTime: stop.endTime,
      travelMinutes: stop.travelMinutes,
      communityScore: stop.communityScore,
      locked: stop.locked,
      visited: stop.visited,
    })),
  };
}

/** What a new trip keeps from the request or the shared trip it was made from. */
type TripSettings = Pick<Trip, 'city' | 'dayStart' | 'dayEnd' | 'pace' | 'transportMode' | 'budget'>;

/** The rest of a new trip: its dates, interests and lodging, its days, and what making it found. */
type NewTripFields = Pick<
  Trip,
  'startDate' | 'endDate' | 'interests' | 'lodging' | 'days' | 'candidateCount' | 'unscheduledCount' | 'warnings'
> &
  Partial<Pick<Trip, 'groupId' | 'arrivalTime' | 'departureTime' | 'mustSeeIds' | 'avoidIds' | 'copiedFrom'>>;

/** The engine's planned days as stored days: each scheduled visit becomes a timed stop of its activity. */
function timedTripDays(plan: TripPlan, activities: readonly ActivityDto[]): TripDay[] {
  const activitiesById = new Map(activities.map((activity) => [activity.id, activity]));
  return plan.days.map((day) => ({
    date: day.date,
    weekday: day.weekday,
    returnTravelMinutes: day.returnTravelMinutes,
    stops: day.stops.flatMap((stop) => {
      const activity = activitiesById.get(stop.candidateId);
      return activity === undefined ? [] : [toTripStop(stop, activity)];
    }),
  }));
}

/** What a planned trip stores besides its settings: the request's dates and choices, and what planning made of them. */
function plannedTripFields(
  input: GenerateTripInput,
  plan: TripPlan,
  planned: Pick<Trip, 'interests' | 'lodging' | 'days' | 'warnings'>,
): NewTripFields {
  return {
    groupId: input.groupId === undefined ? undefined : new Types.ObjectId(input.groupId),
    startDate: input.startDate,
    endDate: input.endDate,
    arrivalTime: input.arrivalTime,
    departureTime: input.departureTime,
    interests: planned.interests,
    mustSeeIds: input.mustSeeIds.map((id) => new Types.ObjectId(id)),
    avoidIds: input.avoidIds.map((id) => new Types.ObjectId(id)),
    lodging: planned.lodging,
    days: planned.days,
    candidateCount: plan.candidateCount,
    unscheduledCount: plan.unscheduledCandidateIds.length,
    warnings: planned.warnings,
  };
}

/** Trip planning on top of the Trip Engine: gathers candidates, resolves lodging, stores the plan. */
export class TripService {
  private readonly listeners: TripListener[] = [];

  constructor(
    private readonly activityService: ActivityService,
    private readonly placesClient: PlacesClient | null,
    private readonly groupService: GroupService,
    private readonly travelTimes: TravelTimeService,
    private readonly options: TripServiceOptions = {},
  ) {}

  async generateTrip(userId: string, input: GenerateTripInput): Promise<TripDto> {
    const startedAt = performance.now();
    // 1. What the trip may contain: the city's activities within budget, minus anything avoided or vetoed by the group.
    const group: GroupTripPreferences | null =
      input.groupId === undefined ? null : await this.groupService.tripPreferences(userId, input.groupId);
    const catalogue = await this.activityService.listActivities(input.city);
    if (catalogue.length === 0) {
      throw new HttpError(404, `No activities found for ${input.city}`);
    }
    const excludedIds = new Set([...(group?.vetoedActivityIds ?? []), ...input.avoidIds]);
    const activities = selectActivities(catalogue, { budget: input.budget, excludedIds });
    const interests = group ? [...group.interestShares.keys()] : input.interests;

    // 2. Where each day starts and ends (the lodging, or the city centre with a warning), and the planning request.
    const warnings: string[] = [];
    const lodging = await this.resolveLodging(input, catalogue, warnings);
    const request: PlanRequest = {
      days: plannedDays(input),
      dayStartMinute: minutesFromClock(input.dayStart),
      dayEndMinute: minutesFromClock(input.dayEnd),
      origin: { lat: lodging.lat, lng: lodging.lng },
      interests,
      interestShares: group?.interestShares,
      mustSeeIds: new Set(input.mustSeeIds),
      pace: input.pace,
    };
    // 3. Plan every day with the Trip Engine, on real travel times where Google Routes gives them.
    const candidates = activities.map(toCandidate);
    // Real travel times among the lodging and the best candidates; the planner estimates the rest.
    const routed = pruneCandidates(candidates, request).slice(0, ROUTED_CANDIDATES);
    const times = await this.travelTimes.forPoints([request.origin, ...routed.map((candidate) => candidate.location)], input.transportMode, true);
    const plan = planTrip(candidates, request, {
      travelMinutes: times.travelMinutes,
      ...(this.options.searchBudgetMsPerDay === undefined ? {} : { searchBudgetMsPerDay: this.options.searchBudgetMsPerDay }),
    });

    // 4. Turn the engine's minutes back into timed stops, then store the trip with any warnings.
    const days = timedTripDays(plan, activities);
    if (days.every((day) => day.stops.length === 0)) {
      warnings.push('No activity fits these dates and hours; try longer days or different interests.');
    }
    warnings.push(...missedMustSees(input.mustSeeIds, days, catalogue, excludedIds));
    const fields = plannedTripFields(input, plan, { interests, lodging, days, warnings });
    return this.storeTrip(userId, input, fields, { usesRoutes: times.usesRoutes, startedAt });
  }

  /**
   * A trip the traveller may see: their own personal trip, or a trip of a group they belong to.
   * Anything else is reported as not found.
   */
  async getTrip(userId: string, tripId: string): Promise<TripDto> {
    return toTripDto(await this.findVisible(userId, tripId));
  }

  /** The traveller's most recent personal and group trips, newest first; or one group's, with `groupId`. */
  async listTrips(userId: string, groupId?: string): Promise<TripSummaryDto[]> {
    const filter =
      groupId === undefined
        ? await this.visibleFilter(userId)
        : { groupId: (await this.groupService.requireMember(userId, groupId))._id };
    const trips = await TripModel.find(filter).sort({ createdAt: -1 }).limit(RECENT_TRIP_LIMIT);
    return trips.map((trip) => ({
      id: trip._id.toString(),
      groupId: trip.groupId?.toString() ?? null,
      city: trip.city,
      startDate: trip.startDate,
      endDate: trip.endDate,
      pace: trip.pace,
      stopCount: trip.days.reduce((count, day) => count + day.stops.length, 0),
      openToJoin: trip.openToJoin,
      mine: trip.userId.toString() === userId,
      createdAt: trip.createdAt.toISOString(),
    }));
  }

  /** Deletes a trip the traveller planned; a group trip goes for every member. Anyone else may not delete it (403). */
  async deleteTrip(userId: string, tripId: string): Promise<void> {
    const trip = await this.findVisible(userId, tripId);
    if (trip.userId.toString() !== userId) {
      throw new HttpError(403, 'Only the traveller who planned this trip can delete it');
    }
    await TripModel.deleteOne({ _id: trip._id });
    await TripPhotoModel.deleteMany({ tripId: trip._id });
  }

  /** A frozen copy of a trip the traveller may see, for sharing it in a post. */
  async snapshot(userId: string, tripId: string): Promise<TripSnapshot> {
    const trip = await this.findVisible(userId, tripId);
    return {
      city: trip.city,
      startDate: trip.startDate,
      endDate: trip.endDate,
      dayStart: trip.dayStart,
      dayEnd: trip.dayEnd,
      interests: [...trip.interests],
      pace: trip.pace,
      transportMode: trip.transportMode,
      budget: trip.budget,
      lodging: { label: trip.lodging.label, lat: trip.lodging.lat, lng: trip.lodging.lng, source: trip.lodging.source },
      days: trip.days.map(plainDay),
    };
  }

  /**
   * Copies a shared trip into the traveller's own trips, starting on `startDate`. Each day keeps its stops in order,
   * re-timed for its new weekday; a stop that no longer fits (closed that day, say) is left out with a warning.
   */
  async copyTrip(userId: string, snapshot: TripSnapshot, startDate: string, note: string, copiedFrom: CopiedFrom): Promise<TripDto> {
    const startedAt = performance.now();
    const endDate = addDays(startDate, snapshot.days.length - 1);
    const catalogue = new Map((await this.activityService.listActivities(snapshot.city)).map((activity) => [activity.id, activity]));
    const request: PlanRequest = {
      days: plannedDays({ startDate, endDate, dayStart: snapshot.dayStart, dayEnd: snapshot.dayEnd }),
      dayStartMinute: minutesFromClock(snapshot.dayStart),
      dayEndMinute: minutesFromClock(snapshot.dayEnd),
      origin: { lat: snapshot.lodging.lat, lng: snapshot.lodging.lng },
      interests: snapshot.interests,
      pace: snapshot.pace,
    };
    const sourceDays = snapshot.days.map(plainDay);
    const sourceStops = sourceDays.flatMap((day) => day.stops.map((stop) => ({ ...stop, locked: false, visited: false })));
    const times = await this.travelTimes.forPoints([request.origin, ...sourceStops.map((stop) => stop.location)], snapshot.transportMode, true);
    const warnings = [note];
    const days = request.days.map((calendarDay, index) => {
      const context = dayContext(request, calendarDay, times.travelMinutes);
      const route: Candidate[] = [];
      let simulation: SimulatedDay = { stops: [], returnTravelMinutes: 0, totalTravelMinutes: 0 };
      for (const stop of sourceDays.at(index)?.stops ?? []) {
        const activity = catalogue.get(stop.activityId.toString());
        const next = activity ? simulateDay([...route, toCandidate(activity)], context) : null;
        if (activity && next) {
          route.push(toCandidate(activity));
          simulation = next;
        } else {
          warnings.push(`${stop.name} does not fit ${WEEKDAY_NAMES.at(calendarDay.weekday) ?? 'that day'} on your dates, so it was left out.`);
        }
      }
      return {
        date: calendarDay.date,
        weekday: calendarDay.weekday,
        stops: timedStops(simulation, catalogue, sourceStops),
        returnTravelMinutes: simulation.returnTravelMinutes,
      };
    });
    const fields = {
      startDate,
      endDate,
      interests: snapshot.interests,
      lodging: snapshot.lodging,
      days,
      candidateCount: sourceStops.length,
      unscheduledCount: warnings.length - 1,
      warnings,
      copiedFrom,
    };
    return this.storeTrip(userId, snapshot, fields, { usesRoutes: times.usesRoutes, startedAt });
  }

  /** Registers a listener for every saved adjustment; the Trip Sync Service pushes each to connected members. */
  onTripChanged(listener: TripListener): void {
    this.listeners.push(listener);
  }

  /**
   * Adjust Trip: locks, unlocks, removes or moves a stop, or re-plans a day, then notifies listeners.
   * Refused with 409 when the trip changed since `change.version`, so concurrent edits never overwrite each other.
   */
  async adjustTrip(userId: string, tripId: string, change: TripAdjustment): Promise<TripDto> {
    const trip = await this.findVisible(userId, tripId);
    if (trip.version !== change.version) {
      throw new HttpError(409, STALE_TRIP);
    }
    const days = trip.days.map(plainDay);
    const day = days.at(change.dayIndex);
    if (day === undefined) {
      throw new HttpError(400, 'dayIndex is out of range');
    }
    const repaired = applyAdjustment(change, await this.repairInputs(trip, days, day, change.dayIndex));
    const newDays = days.map((other, index) =>
      index === change.dayIndex ? { ...other, stops: repaired.stops, returnTravelMinutes: repaired.returnTravelMinutes } : other,
    );
    const updated = await TripModel.findOneAndUpdate(
      { _id: trip._id, version: change.version },
      { $set: { days: newDays, ...(trip.copiedFrom && PLAN_CHANGES.has(change.action) ? { modifiedSinceCopy: true } : {}) }, $inc: { version: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new HttpError(409, STALE_TRIP);
    }
    const dto = toTripDto(updated);
    await this.notify(userId, dto, repaired.summary);
    return dto;
  }

  /**
   * For the Disruption Service: the day with the stop replaced by another activity that `allowed` accepts,
   * proposed but not saved. Null if the trip, day or stop is gone, or the rest of the day no longer fits.
   */
  async proposeReplacement(
    tripId: Types.ObjectId,
    dayIndex: number,
    activityId: string,
    allowed: (candidate: RankedCandidate, activity: ActivityDto | undefined) => boolean,
  ): Promise<ProposedDay | null> {
    const trip = await TripModel.findById(tripId);
    const days = trip?.days.map(plainDay) ?? [];
    const day = days.at(dayIndex);
    if (!trip || !day?.stops.some((stop) => stop.activityId.toString() === activityId)) {
      return null;
    }
    const inputs = await this.repairInputs(trip, days, day, dayIndex);
    try {
      const repaired = replaceStop(inputs, activityId, (candidate) => allowed(candidate, inputs.catalogue.get(candidate.id)));
      return { version: trip.version, day: { ...day, stops: repaired.stops, returnTravelMinutes: repaired.returnTravelMinutes } };
    } catch {
      return null;
    }
  }

  /** Saves a proposed day the traveller accepted, if the trip has not changed since; then tells the members. */
  async applyProposedDay(userId: string, tripId: string, proposal: ProposedDay, dayIndex: number, summary: string): Promise<TripDto> {
    const trip = await this.findVisible(userId, tripId);
    if (trip.version !== proposal.version) {
      throw new HttpError(409, STALE_TRIP);
    }
    const days = trip.days.map(plainDay).map((day, index) => (index === dayIndex ? proposal.day : day));
    const updated = await TripModel.findOneAndUpdate(
      { _id: trip._id, version: proposal.version },
      { $set: { days, ...(trip.copiedFrom ? { modifiedSinceCopy: true } : {}) }, $inc: { version: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new HttpError(409, STALE_TRIP);
    }
    const dto = toTripDto(updated);
    await this.notify(userId, dto, summary);
    return dto;
  }

  /** The trip, for a service that decides access itself (or acts for the system); null if there is none. */
  async findTrip(tripId: string | Types.ObjectId): Promise<TripDocument | null> {
    return isValidObjectId(tripId) ? await TripModel.findById(tripId) : null;
  }

  /** For the Disruption Service: every trip that has not ended before `from` and starts by `to` (YYYY-MM-DD). */
  async tripsBetween(from: string, to: string): Promise<TripDocument[]> {
    return TripModel.find({ endDate: { $gte: from }, startDate: { $lte: to } });
  }

  /**
   * For the Nearby Service: the group trips open to travellers nearby, other than these groups', that have not ended
   * by `today` and start by `lastStart`.
   */
  async openTrips(excludedGroupIds: Types.ObjectId[], today: string, lastStart: string): Promise<TripDocument[]> {
    return TripModel.find({
      openToJoin: true,
      groupId: { $exists: true, $nin: excludedGroupIds },
      endDate: { $gte: today },
      startDate: { $lte: lastStart },
    });
  }

  /** For the Nearby Service: opens a group trip to travellers nearby, or closes it; the caller checked the owner asked. */
  async setOpenToJoin(tripId: Types.ObjectId, openToJoin: boolean): Promise<void> {
    await TripModel.updateOne({ _id: tripId }, { $set: { openToJoin } });
  }

  /** Stores a new trip of the traveller's, with where its travel times came from and how long making it took. */
  private async storeTrip(
    userId: string,
    settings: TripSettings,
    fields: NewTripFields,
    timing: { usesRoutes: boolean; startedAt: number },
  ): Promise<TripDto> {
    const trip = await TripModel.create({
      userId: new Types.ObjectId(userId),
      city: settings.city,
      dayStart: settings.dayStart,
      dayEnd: settings.dayEnd,
      pace: settings.pace,
      transportMode: settings.transportMode,
      budget: settings.budget,
      ...fields,
      travelTimeSource: timing.usesRoutes ? 'google-routes' : 'estimate',
      generationMs: Math.round(performance.now() - timing.startedAt),
    });
    return toTripDto(trip);
  }

  private async repairInputs(
    trip: TripDocument,
    days: readonly TripDay[],
    day: TripDay,
    dayIndex: number,
  ): Promise<RepairInputs> {
    const catalogue = await this.activityService.listActivities(trip.city);
    // Access was checked by whoever asked; a group trip uses its members' combined preferences.
    const group = trip.groupId ? await this.groupService.preferencesOf(trip.groupId) : null;
    const request: PlanRequest = {
      days: plannedDays(trip),
      dayStartMinute: minutesFromClock(trip.dayStart),
      dayEndMinute: minutesFromClock(trip.dayEnd),
      origin: { lat: trip.lodging.lat, lng: trip.lodging.lng },
      interests: trip.interests,
      interestShares: group?.interestShares,
      pace: trip.pace,
    };
    const excludedIds = new Set([...(group?.vetoedActivityIds ?? []), ...trip.avoidIds.map((id) => id.toString())]);
    const ranked = pruneCandidates(selectActivities(catalogue, { budget: trip.budget, excludedIds }).map(toCandidate), request);
    const calendarDay = request.days.at(dayIndex) ?? { date: day.date, weekday: day.weekday };
    // Adjustments must stay fast for live updates, so they use cached Routes times only, never a new request.
    const points = [
      request.origin,
      ...days.flatMap((other) => other.stops.map((stop) => stop.location)),
      ...ranked.slice(0, ROUTED_CANDIDATES).map((candidate) => candidate.location),
    ];
    const times = await this.travelTimes.forPoints(points, trip.transportMode, false);
    return {
      day,
      context: dayContext(request, calendarDay, times.travelMinutes),
      ranked: new Map(ranked.map((candidate) => [candidate.id, candidate])),
      catalogue: new Map(catalogue.map((activity) => [activity.id, activity])),
      usedElsewhere: new Set(
        days.filter((_, index) => index !== dayIndex).flatMap((other) => other.stops.map((stop) => stop.activityId.toString())),
      ),
      maxStops: paceSettings(trip.pace).maxStopsPerDay,
    };
  }

  private async notify(userId: string, trip: TripDto, summary: string): Promise<void> {
    const actor = await findUser(userId);
    const firstName = actor?.name.split(' ').at(0) ?? 'Someone';
    for (const listener of this.listeners) {
      try {
        listener({ trip, actorId: userId, summary: `${firstName} ${summary}` });
      } catch (error) {
        // The change is saved; a failed push must not fail the request. Clients catch up when they reload.
        console.error('Failed to push a trip change', error);
      }
    }
  }

  /** The trip, if the traveller may see it; 404 otherwise. */
  private async findVisible(userId: string, tripId: string): Promise<TripDocument> {
    if (!isValidObjectId(tripId)) {
      throw new HttpError(404, 'Trip not found');
    }
    const trip = await TripModel.findOne({ _id: new Types.ObjectId(tripId), ...(await this.visibleFilter(userId)) });
    if (!trip) {
      throw new HttpError(404, 'Trip not found');
    }
    return trip;
  }

  // Personal trips are the generating traveller's; group trips belong to whoever is in the group now.
  private async visibleFilter(userId: string): Promise<{ $or: object[] }> {
    const groupIds = await this.groupService.memberGroupIds(userId);
    return { $or: [{ userId: new Types.ObjectId(userId), groupId: null }, { groupId: { $in: groupIds } }] };
  }

  /** Finds the lodging with Google Places, falling back to the centre of the city's activities. */
  private async resolveLodging(
    input: GenerateTripInput,
    activities: readonly ActivityDto[],
    warnings: string[],
  ): Promise<Lodging> {
    const centre: Lodging = { label: `${input.city} centre`, ...cityCentre(activities), source: 'city-centre' };
    if (input.lodging === undefined || input.lodging === '') {
      return centre;
    }
    if (this.placesClient !== null) {
      try {
        const [match] = await this.placesClient.searchText(`${input.lodging}, ${input.city}`);
        if (match) {
          return { label: match.name, lat: match.location.lat, lng: match.location.lng, source: 'places' };
        }
      } catch (error) {
        console.warn('Lodging lookup failed', error);
      }
    }
    warnings.push(`Could not find "${input.lodging}"; days start and end at the ${input.city} centre.`);
    return centre;
  }
}
