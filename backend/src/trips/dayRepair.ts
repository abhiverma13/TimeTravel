import { Types } from 'mongoose';

import type { ActivityDto } from '../activities/activityService';
import { HttpError } from '../middleware/errorHandler';
import { repairDay } from './engine/adjust';
import { type RankedCandidate, windowsOn } from './engine/candidates';
import { type DayContext, type SimulatedDay, simulateDay } from './engine/daySchedule';
import type { Candidate, ScheduledStop } from './engine/types';
import type { TripDay, TripStop } from './tripModel';
import { clockFromMinutes, minutesFromClock } from './tripCalendar';

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** One change a traveller makes to a day of a trip. `version` is the trip version they last saw. */
export type TripAdjustment =
  | { action: 'lock' | 'unlock' | 'remove' | 'add' | 'visit' | 'unvisit'; version: number; dayIndex: number; activityId: string }
  | { action: 'move'; version: number; dayIndex: number; activityId: string; toIndex: number }
  | { action: 'replan'; version: number; dayIndex: number; fromTime?: string | undefined };

/** Everything needed to repair one day of a stored trip. */
export interface RepairInputs {
  day: TripDay;
  /** The whole day's context: from the lodging, back to the lodging, within the day's hours. */
  context: DayContext;
  /** Ranked candidates for the trip (vetoed activities already left out), by activity id. */
  ranked: ReadonlyMap<string, RankedCandidate>;
  catalogue: ReadonlyMap<string, ActivityDto>;
  /** Activities scheduled on the trip's other days, which must not appear twice. */
  usedElsewhere: ReadonlySet<string>;
  maxStops: number;
}

export interface RepairedDay {
  stops: TripStop[];
  returnTravelMinutes: number;
  /** What changed, said after the traveller's name: "removed Stanley Park Seawall". */
  summary: string;
}

export const STALE_TRIP = 'This trip changed since you loaded it; reload it and try again';

export function toCandidate(activity: ActivityDto): Candidate {
  return {
    id: activity.id,
    location: activity.location,
    interests: activity.interests,
    durationMinutes: activity.durationMinutes,
    score: activity.communityScore,
    openingHours: activity.openingHours,
  };
}

/**
 * A locked stop keeps its start time: its only opening window becomes its current visit, if that visit is inside the
 * place's real opening hours, and none otherwise. The day is then repaired around it rather than moving it.
 */
function pinned(candidate: RankedCandidate, stop: TripStop, weekday: number): RankedCandidate {
  const openMinute = minutesFromClock(stop.startTime);
  const closeMinute = openMinute + candidate.durationMinutes;
  const fits = windowsOn(candidate.openingHours, weekday).some((window) => window.openMinute <= openMinute && closeMinute <= window.closeMinute);
  return { ...candidate, openingHours: fits ? [{ day: weekday, openMinute, closeMinute }] : [] };
}

/** The candidate for a stop already in the plan (pinned in time if `pin`), even if it has left the ranked candidates. */
function candidateFor(stop: TripStop, inputs: RepairInputs, pin = false): RankedCandidate {
  const candidate = unpinnedCandidateFor(stop, inputs);
  return pin ? pinned(candidate, stop, inputs.context.weekday) : candidate;
}

/**
 * The ranked candidate for a stop already in the plan. A stop whose activity is no longer ranked (it left the catalogue,
 * or a member vetoed it) is rebuilt from the stop itself, with no opening hours and no score, so the day can still be
 * re-timed around it.
 */
function unpinnedCandidateFor(stop: TripStop, inputs: RepairInputs): RankedCandidate {
  const id = stop.activityId.toString();
  const ranked = inputs.ranked.get(id);
  if (ranked) {
    return ranked;
  }
  const activity = inputs.catalogue.get(id);
  const candidate: Candidate = activity
    ? toCandidate(activity)
    : {
        id,
        location: stop.location,
        interests: stop.interests,
        durationMinutes: minutesFromClock(stop.endTime) - minutesFromClock(stop.startTime),
        score: stop.communityScore,
        openingHours: null,
      };
  return { ...candidate, utility: candidate.score };
}

/** What a stop shows of its place: from the activity, or kept from the stop it was before. */
type StopDetails = Pick<TripStop, 'name' | 'address' | 'location' | 'interests' | 'communityScore'>;

/** Details for a place that is neither in the catalogue nor in the day already. */
function unknownPlace(): StopDetails {
  return { name: '', address: '', location: { lat: 0, lng: 0 }, interests: [], communityScore: 0 };
}

/** A stored stop for a visit the engine scheduled: the place's details, the engine's times, and any marks it had. */
export function toTripStop(
  scheduled: ScheduledStop,
  details: StopDetails,
  marks?: Pick<TripStop, 'locked' | 'visited'>,
): TripStop {
  return {
    activityId: new Types.ObjectId(scheduled.candidateId),
    name: details.name,
    address: details.address,
    location: details.location,
    interests: details.interests,
    startTime: clockFromMinutes(scheduled.startMinute),
    endTime: clockFromMinutes(scheduled.endMinute),
    travelMinutes: scheduled.travelMinutes,
    communityScore: details.communityScore,
    locked: marks?.locked ?? false,
    visited: marks?.visited ?? false,
  };
}

/** Timed stops for a simulated route, keeping each kept stop's details and lock. */
export function timedStops(
  simulation: SimulatedDay,
  catalogue: ReadonlyMap<string, ActivityDto>,
  previous: readonly TripStop[],
): TripStop[] {
  const previousById = new Map(previous.map((stop) => [stop.activityId.toString(), stop]));
  return simulation.stops.map((scheduled) => {
    const before = previousById.get(scheduled.candidateId);
    return toTripStop(scheduled, catalogue.get(scheduled.candidateId) ?? before ?? unknownPlace(), before);
  });
}

/** Where the stop for this activity is in the day; 404 if the day has no such stop. */
function stopIndex(day: TripDay, activityId: string): number {
  const index = day.stops.findIndex((stop) => stop.activityId.toString() === activityId);
  if (index === -1) {
    throw new HttpError(404, 'That stop is not in this day');
  }
  return index;
}

/** Ranked candidates free to fill time: not on another day of the trip, and not in `excluded` (such as this day's stops). */
function freePool(inputs: RepairInputs, excluded: ReadonlySet<string>): RankedCandidate[] {
  return [...inputs.ranked.values()].filter((candidate) => !inputs.usedElsewhere.has(candidate.id) && !excluded.has(candidate.id));
}

/** Locks a stop (later re-plans keep its time) or unlocks it; the day's times do not change. */
function setLock(inputs: RepairInputs, activityId: string, locked: boolean): RepairedDay {
  const index = stopIndex(inputs.day, activityId);
  const stops = inputs.day.stops.map((stop, position) => (position === index ? { ...stop, locked } : stop));
  const name = stops.at(index)?.name ?? '';
  return { stops, returnTravelMinutes: inputs.day.returnTravelMinutes, summary: `${locked ? 'locked' : 'unlocked'} ${name}` };
}

/** Ticks a stop off as visited, or undoes that; the plan itself does not change. */
function setVisited(inputs: RepairInputs, activityId: string, visited: boolean): RepairedDay {
  const index = stopIndex(inputs.day, activityId);
  const stops = inputs.day.stops.map((stop, position) => (position === index ? { ...stop, visited } : stop));
  const name = stops.at(index)?.name ?? '';
  return { stops, returnTravelMinutes: inputs.day.returnTravelMinutes, summary: visited ? `visited ${name}` : `unmarked ${name} as visited` };
}

/**
 * Takes the stop out, keeps the others in order, and offers the freed time to other activities that `allowed` accepts
 * (any activity, unless a disruption narrows it, such as to indoor places in the rain).
 */
export function replaceStop(inputs: RepairInputs, activityId: string, allowed: (candidate: RankedCandidate) => boolean = () => true): RepairedDay {
  const index = stopIndex(inputs.day, activityId);
  const removed = inputs.day.stops.at(index);
  const kept = inputs.day.stops.filter((_, position) => position !== index);
  const pool = freePool(inputs, new Set([activityId])).filter(allowed);
  const route = kept.map((stop) => candidateFor(stop, inputs, stop.locked));
  const day = repairDay(route, pool, inputs.context, { maxStops: inputs.maxStops, reorder: false });
  if (day === null) {
    throw new HttpError(422, 'The rest of the day no longer fits; re-plan the day instead');
  }
  return {
    stops: timedStops(day.simulation, inputs.catalogue, kept),
    returnTravelMinutes: day.simulation.returnTravelMinutes,
    summary: `removed ${removed?.name ?? ''}`,
  };
}

/** Moves the stop to another position and re-times the day; refused if anything would then miss its hours. */
function moveStop(inputs: RepairInputs, activityId: string, toIndex: number): RepairedDay {
  const index = stopIndex(inputs.day, activityId);
  if (toIndex >= inputs.day.stops.length) {
    throw new HttpError(400, 'toIndex is out of range');
  }
  const moved = inputs.day.stops.at(index);
  const others = inputs.day.stops.filter((_, position) => position !== index);
  const order = moved ? [...others.slice(0, toIndex), moved, ...others.slice(toIndex)] : others;
  // Other locked stops keep their times; the moved stop itself goes wherever it is put.
  const simulation = simulateDay(order.map((stop) => candidateFor(stop, inputs, stop.locked && stop !== moved)), inputs.context);
  if (simulation === null) {
    throw new HttpError(422, `${moved?.name ?? 'That stop'} cannot go there: a stop would miss its opening hours or the day would run late`);
  }
  return {
    stops: timedStops(simulation, inputs.catalogue, inputs.day.stops),
    returnTravelMinutes: simulation.returnTravelMinutes,
    summary: `moved ${moved?.name ?? ''}`,
  };
}

/** Every way to choose `size` of `items`, each in the items' order. */
function subsets<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) {
    return [[]];
  }
  return items.flatMap((item, index) => subsets(items.slice(index + 1), size - 1).map((rest) => [item, ...rest]));
}

/** The day with `added` inserted where it costs the least extra travel, or null if no position works. */
function cheapestInsertion(kept: readonly RankedCandidate[], added: RankedCandidate, context: DayContext): SimulatedDay | null {
  let best: SimulatedDay | null = null;
  for (let position = 0; position <= kept.length; position += 1) {
    const simulation = simulateDay([...kept.slice(0, position), added, ...kept.slice(position)], context);
    if (simulation !== null && (best === null || simulation.totalTravelMinutes < best.totalTravelMinutes)) {
      best = simulation;
    }
  }
  return best;
}

interface AddOption {
  simulation: SimulatedDay;
  dropped: TripStop[];
  droppedUtility: number;
}

function isBetterOption(option: AddOption, best: AddOption | null): boolean {
  if (best === null || option.droppedUtility !== best.droppedUtility) {
    return best === null || option.droppedUtility < best.droppedUtility;
  }
  return option.simulation.totalTravelMinutes < best.simulation.totalTravelMinutes;
}

/**
 * Adds an activity the traveller chose (from Explore or a post) where it costs the least extra travel, keeping every
 * locked time. If the day is full, it drops the fewest unlocked stops that make room, the lowest-ranked first; locked
 * stops are never dropped. Refused if it is already in the trip or does not fit even then.
 */
function addStop(inputs: RepairInputs, activityId: string): RepairedDay {
  if (inputs.usedElsewhere.has(activityId) || inputs.day.stops.some((stop) => stop.activityId.toString() === activityId)) {
    throw new HttpError(409, 'That place is already in this trip');
  }
  const activity = inputs.catalogue.get(activityId);
  if (!activity) {
    throw new HttpError(404, "That place is not in this city's activities");
  }
  const added: RankedCandidate = { ...toCandidate(activity), utility: activity.communityScore };
  const current = inputs.day.stops.map((stop) => ({ stop, candidate: candidateFor(stop, inputs, stop.locked) }));
  const droppable = current.filter(({ stop }) => !stop.locked);
  for (let dropCount = Math.max(current.length + 1 - inputs.maxStops, 0); dropCount <= droppable.length; dropCount += 1) {
    let best: AddOption | null = null;
    for (const drop of subsets(droppable, dropCount)) {
      const kept = current.filter((entry) => !drop.includes(entry)).map((entry) => entry.candidate);
      const simulation = cheapestInsertion(kept, added, inputs.context);
      const option = simulation && {
        simulation,
        dropped: drop.map((entry) => entry.stop),
        droppedUtility: drop.reduce((total, entry) => total + entry.candidate.utility, 0),
      };
      if (option && isBetterOption(option, best)) {
        best = option;
      }
    }
    if (best !== null) {
      const dropped = best.dropped.map((stop) => stop.name);
      return {
        stops: timedStops(best.simulation, inputs.catalogue, inputs.day.stops),
        returnTravelMinutes: best.simulation.returnTravelMinutes,
        summary: `added ${activity.name}` + (dropped.length > 0 ? `, dropping ${dropped.join(' and ')} to make room` : ''),
      };
    }
  }
  throw new HttpError(422, `${activity.name} does not fit that day: it would miss its opening hours, clash with a locked stop or run late`);
}

/**
 * Re-plans the day from `fromTime` (default: the start of the day). Stops already started stay as they are;
 * later locked stops stay in order; everything else is re-chosen, ending back at the lodging.
 */
function replanDay(inputs: RepairInputs, fromTime: string | undefined): RepairedDay {
  const fromMinute = fromTime === undefined ? inputs.context.dayStartMinute : minutesFromClock(fromTime);
  const started = inputs.day.stops.filter((stop) => minutesFromClock(stop.startTime) < fromMinute);
  const lockedLater = inputs.day.stops.filter((stop) => minutesFromClock(stop.startTime) >= fromMinute && stop.locked);
  const last = started.at(-1);
  const context: DayContext = {
    ...inputs.context,
    dayStartMinute: Math.max(fromMinute, last ? minutesFromClock(last.endTime) : inputs.context.dayStartMinute),
    origin: last ? last.location : inputs.context.origin,
    returnTo: inputs.context.origin,
  };
  const pool = freePool(inputs, new Set(started.map((stop) => stop.activityId.toString())));
  const rest = repairDay(lockedLater.map((stop) => candidateFor(stop, inputs, true)), pool, context, {
    maxStops: Math.max(inputs.maxStops - started.length, 0),
    reorder: true,
  });
  if (rest === null) {
    throw new HttpError(422, 'Your locked stops no longer fit the rest of the day; unlock one and try again');
  }
  const homeFromLast = last ? inputs.context.travelMinutes(last.location, inputs.context.origin) : 0;
  const weekday = WEEKDAY_NAMES.at(inputs.day.weekday) ?? 'the day';
  return {
    stops: [...started, ...timedStops(rest.simulation, inputs.catalogue, inputs.day.stops)],
    returnTravelMinutes: rest.route.length > 0 ? rest.simulation.returnTravelMinutes : homeFromLast,
    summary: fromTime === undefined ? `re-planned ${weekday}` : `re-planned ${weekday} from ${fromTime}`,
  };
}

/** Applies one adjustment to a day and returns the new day. */
export function applyAdjustment(change: TripAdjustment, inputs: RepairInputs): RepairedDay {
  switch (change.action) {
    case 'lock':
    case 'unlock':
      return setLock(inputs, change.activityId, change.action === 'lock');
    case 'visit':
    case 'unvisit':
      return setVisited(inputs, change.activityId, change.action === 'visit');
    case 'remove':
      return replaceStop(inputs, change.activityId);
    case 'add':
      return addStop(inputs, change.activityId);
    case 'move':
      return moveStop(inputs, change.activityId, change.toIndex);
    case 'replan':
      return replanDay(inputs, change.fromTime);
  }
}
