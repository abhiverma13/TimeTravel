import type { GeoPoint } from '../../shared/geo';

export type { GeoPoint };

/** Opening window on a weekday (0 = Sunday), in minutes after local midnight. */
export interface WeeklyWindow {
  day: number;
  openMinute: number;
  closeMinute: number;
}

/** An activity the planner may schedule. */
export interface Candidate {
  id: string;
  location: GeoPoint;
  interests: readonly string[];
  durationMinutes: number;
  /** Community score, 1 to 5. */
  score: number;
  /** null when hours are unknown: treated as open whenever the traveller is out. */
  openingHours: readonly WeeklyWindow[] | null;
}

export const PACES = ['relaxed', 'moderate', 'packed'] as const;
export type Pace = (typeof PACES)[number];

/** How the traveller gets between stops. Transit includes walking short hops. */
export const TRANSPORT_MODES = ['walk', 'transit', 'drive'] as const;
export type TransportMode = (typeof TRANSPORT_MODES)[number];

export interface CalendarDay {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** 0 = Sunday. */
  weekday: number;
  /** Overrides the request's day start, e.g. a later start on the arrival day. */
  startMinute?: number | undefined;
  /** Overrides the request's day end, e.g. an earlier end on the departure day. */
  endMinute?: number | undefined;
}

export interface PlanRequest {
  days: readonly CalendarDay[];
  dayStartMinute: number;
  dayEndMinute: number;
  /** Where each day starts and ends (the traveller's lodging). */
  origin: GeoPoint;
  interests: readonly string[];
  /**
   * For a group: per interest, the share of members (0 to 1) who picked it. When set it replaces
   * `interests` for scoring, so an interest everyone shares counts more than one person's.
   */
  interestShares?: ReadonlyMap<string, number> | undefined;
  /** Activities the traveller asked for: tried before anything else, never swapped out, and allowed beyond the usual distance. */
  mustSeeIds?: ReadonlySet<string> | undefined;
  pace: Pace;
}

/** Minutes to travel between two points. */
export type TravelTimeEstimator = (from: GeoPoint, to: GeoPoint) => number;

export interface ScheduledStop {
  candidateId: string;
  startMinute: number;
  endMinute: number;
  /** Travel from the previous stop, or from the origin for the first stop. */
  travelMinutes: number;
}

export interface DayPlan {
  date: string;
  weekday: number;
  stops: ScheduledStop[];
  /** Travel from the last stop back to the origin. */
  returnTravelMinutes: number;
}

export interface TripPlan {
  days: DayPlan[];
  /** How many candidates survived pruning. */
  candidateCount: number;
  /** Pruned candidates that did not fit anywhere in the trip. */
  unscheduledCandidateIds: string[];
}
