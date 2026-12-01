import type { TripDto } from '../../src/trips/tripService';

/** Every stop of the trip, day by day. */
export function allStops(trip: TripDto): TripDto['days'][number]['stops'] {
  return trip.days.flatMap((day) => day.stops);
}
