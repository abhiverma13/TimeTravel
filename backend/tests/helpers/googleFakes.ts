import type { PlaceResult, PlacesClient } from '../../src/activities/placesClient';
import type { GeoPoint, TransportMode } from '../../src/trips/engine/types';
import type { RoutesClient } from '../../src/trips/routesClient';

/** A Places client whose searchText is a Jest mock returning `places` for every query. */
export function placesClientReturning(places: PlaceResult[]): PlacesClient & { searchText: jest.Mock } {
  return { searchText: jest.fn(async () => Promise.resolve(places)) };
}

/** A fake Google Routes that says every trip takes `minutes`, and records each request's size. */
export function routesTaking(minutes: number) {
  const requests: { origins: number; destinations: number; mode: TransportMode }[] = [];
  const client: RoutesClient & { computeMatrix: jest.Mock } = {
    computeMatrix: jest.fn(async (origins: readonly GeoPoint[], destinations: readonly GeoPoint[], mode: TransportMode) => {
      requests.push({ origins: origins.length, destinations: destinations.length, mode });
      return Promise.resolve(
        origins.flatMap((_, originIndex) => destinations.map((__, destinationIndex) => ({ originIndex, destinationIndex, minutes }))),
      );
    }),
  };
  return { client, requests };
}

/** A fetch Response with a JSON body, as Google's and OpenWeather's APIs send. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
