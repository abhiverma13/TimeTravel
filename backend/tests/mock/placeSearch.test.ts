import request from 'supertest';

import { ActivityModel, PlaceSearchModel } from '../../src/activities/activityModel';
import { type ActivityDto, CATALOGUE_TTL_MS } from '../../src/activities/activityService';
import type { PlaceResult, PlacesClient } from '../../src/activities/placesClient';
import { createTestApp, seedVancouver, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';

interface SearchBody {
  city: string;
  activities: ActivityDto[];
}

// A sushi restaurant in Vancouver, which the cached catalogue does not have
const sushiBar: PlaceResult = {
  placeId: 'place-sushi-bar',
  name: 'Miku Waterfront',
  address: '200 Granville St, Vancouver, BC',
  location: { lat: 49.2872, lng: -123.1129 },
  types: ['restaurant'],
  rating: 4.5,
  userRatingCount: 4000,
  openingPeriods: undefined,
};

// A place Google also finds for the search, but in Seattle, too far from Vancouver to belong to it
const seattleSushi: PlaceResult = { ...sushiBar, placeId: 'place-seattle-sushi', name: 'Seattle Sushi', location: { lat: 47.6062, lng: -122.3321 } };

/** A Places client whose searchText is a Jest mock returning `places` for every query. */
function placesClientReturning(places: PlaceResult[]): PlacesClient & { searchText: jest.Mock } {
  return { searchText: jest.fn(async () => Promise.resolve(places)) };
}

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDatabase();
});
afterAll(stopTestDatabase);

// Interface GET /api/activities/search
describe('Mocked: GET /api/activities/search', () => {
  // Mocked behavior: Google Places finds a sushi bar in Vancouver and one in Seattle
  // Input: city=Vancouver&query=sushi, with the Vancouver catalogue cached
  // Expected status code: 200
  // Expected behavior: Google is searched once for "sushi in Vancouver"; the Vancouver place joins the city and is returned,
  // and the Seattle one, more than 50 km away, is left out
  // Expected output: { city: "Vancouver", activities: [Miku Waterfront] }
  test('Google finds a new place', async () => {
    const placesClient = placesClientReturning([sushiBar, seattleSushi]);
    const { app, authService, activityService } = createTestApp({ placesClient });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);

    const body = response.body as SearchBody;
    expect(response.status).toBe(200);
    expect(placesClient.searchText).toHaveBeenCalledTimes(1);
    expect(placesClient.searchText).toHaveBeenCalledWith('sushi in Vancouver');
    expect(body.activities.map((activity) => activity.name)).toEqual(['Miku Waterfront']);
    expect(body.activities[0]).toMatchObject({ location: { lat: 49.2872, lng: -123.1129 }, googleRating: 4.5, interests: ['food'] });
    expect(await ActivityModel.countDocuments({ placeId: 'place-sushi-bar', cityKey: 'vancouver' })).toBe(1);
    expect(await ActivityModel.countDocuments({ placeId: 'place-seattle-sushi' })).toBe(0);
  });

  // Mocked behavior: Google Places finds the sushi bar
  // Input: the same search twice, the second written "  SUSHI " and a day later
  // Expected status code: 200 both times
  // Expected behavior: the second search is answered from the cache, without asking Google again (NFR 3)
  // Expected output: [Miku Waterfront] both times
  test('The same search is cached', async () => {
    const placesClient = placesClientReturning([sushiBar]);
    let now = new Date('2026-11-29T12:00:00Z');
    const { app, authService, activityService } = createTestApp({ placesClient, now: () => now });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const first = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);
    now = new Date('2026-11-30T12:00:00Z');
    const second = await request(app).get('/api/activities/search').query({ city: 'vancouver', query: '  SUSHI ' }).set(authorization);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect((second.body as SearchBody).activities.map((activity) => activity.name)).toEqual(['Miku Waterfront']);
    expect(placesClient.searchText).toHaveBeenCalledTimes(1);
  });

  // Mocked behavior: Google Places finds the sushi bar
  // Input: the same search again more than 7 days after the first
  // Expected status code: 200
  // Expected behavior: the cached search has expired, so Google is asked again
  // Expected output: [Miku Waterfront]
  test('A cached search expires after 7 days', async () => {
    const placesClient = placesClientReturning([sushiBar]);
    let now = new Date('2026-11-29T12:00:00Z');
    const { app, authService, activityService } = createTestApp({ placesClient, now: () => now });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);
    await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);
    now = new Date(now.getTime() + CATALOGUE_TTL_MS + 1);
    await activityService.importPlaces('Vancouver', []);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);

    expect(response.status).toBe(200);
    expect((response.body as SearchBody).activities.map((activity) => activity.name)).toEqual(['Miku Waterfront']);
    expect(placesClient.searchText).toHaveBeenCalledTimes(2);
    expect(placesClient.searchText).toHaveBeenLastCalledWith('sushi in Vancouver');
  });

  // Mocked behavior: Google Places finds a place the catalogue already has (Stanley Park Seawall), typed as a restaurant
  // Input: city=Vancouver&query=seawall
  // Expected status code: 200
  // Expected behavior: the known place is returned unchanged; a search never rewrites a place's interests or details
  // Expected output: [Stanley Park Seawall] with its catalogue interests ["outdoors", "landmarks"]
  test('A known place is not changed', async () => {
    const known: PlaceResult = { ...sushiBar, placeId: 'demo-stanley-park-seawall', name: 'Renamed by search', location: { lat: 49.3017, lng: -123.1417 } };
    const placesClient = placesClientReturning([known]);
    const { app, authService, activityService } = createTestApp({ placesClient });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'seawall' }).set(authorization);

    const body = response.body as SearchBody;
    expect(response.status).toBe(200);
    expect(body.activities).toHaveLength(1);
    expect(body.activities[0]).toMatchObject({ name: 'Stanley Park Seawall', interests: ['outdoors', 'landmarks'] });
  });

  // Mocked behavior: Google Places fails (quota exceeded)
  // Input: city=Vancouver&query=park, then the same search again
  // Expected status code: 200 both times
  // Expected behavior: the known places whose name matches are returned; the failure is logged and not cached, so the
  // next search asks Google again
  // Expected output: the cached activities with "park" in their name
  test('Google fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const placesClient: PlacesClient & { searchText: jest.Mock } = {
      searchText: jest.fn(async () => Promise.reject(new Error('Places quota exceeded'))),
    };
    const { app, authService, activityService } = createTestApp({ placesClient });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const first = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'park' }).set(authorization);
    const second = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'park' }).set(authorization);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect((first.body as SearchBody).activities.length).toBe(await ActivityModel.countDocuments({ name: /park/i }));
    expect(placesClient.searchText).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith('Google Places search failed; searching the known places only', expect.any(Error));
    expect(await PlaceSearchModel.countDocuments()).toBe(0);
  });

  // Mocked behavior: Google Places fails, and the same search was sent to Google 8 days ago
  // Input: city=Vancouver&query=sushi
  // Expected status code: 200
  // Expected behavior: the places the older search found are still returned
  // Expected output: [Miku Waterfront]
  test('Google fails after an older search', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const placesClient = placesClientReturning([sushiBar]);
    let now = new Date('2026-11-29T12:00:00Z');
    const { app, authService, activityService } = createTestApp({ placesClient, now: () => now });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);
    await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);
    now = new Date(now.getTime() + CATALOGUE_TTL_MS + 1);
    await activityService.importPlaces('Vancouver', []);
    placesClient.searchText.mockRejectedValue(new Error('Places quota exceeded'));

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);

    expect(response.status).toBe(200);
    expect((response.body as SearchBody).activities.map((activity) => activity.name)).toEqual(['Miku Waterfront']);
  });

  // Mocked behavior: for a search that names no place, Google Places answers with the city itself and a hotel
  // Input: city=Vancouver&query=zzqqxx
  // Expected status code: 200
  // Expected behavior: neither fits one of the app's interests, so neither is saved as an activity or returned
  // Expected output: { city: "Vancouver", activities: [] }
  test('Places that fit no interest are left out', async () => {
    const city: PlaceResult = { ...sushiBar, placeId: 'place-vancouver', name: 'Vancouver', types: ['locality', 'political'] };
    const hotel: PlaceResult = { ...sushiBar, placeId: 'place-hotel', name: 'Harbour Hotel', types: ['lodging'] };
    const { app, authService, activityService } = createTestApp({ placesClient: placesClientReturning([city, hotel]) });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'zzqqxx' }).set(authorization);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ city: 'Vancouver', activities: [] });
    expect(await ActivityModel.countDocuments({ placeId: { $in: ['place-vancouver', 'place-hotel'] } })).toBe(0);
  });

  // Mocked behavior: Google Places finds the sushi bar for a city whose catalogue has no places yet
  // Input: city=Emptyville&query=sushi
  // Expected status code: 200
  // Expected behavior: with no known places there is no middle of the city to measure from, so every place Google finds is kept
  // Expected output: [Miku Waterfront]
  test('A city with no known places', async () => {
    const placesClient = placesClientReturning([sushiBar]);
    const { app, authService, activityService } = createTestApp({ placesClient });
    const { authorization } = await signedInUser(authService);
    await activityService.importPlaces('Emptyville', []);

    const response = await request(app).get('/api/activities/search').query({ city: 'Emptyville', query: 'sushi' }).set(authorization);

    expect(response.status).toBe(200);
    expect((response.body as SearchBody).activities.map((activity) => activity.name)).toEqual(['Miku Waterfront']);
  });

  // Mocked behavior: saving a place or the search reports a duplicate, as when two travellers send the same search at once
  // Input: city=Vancouver&query=sushi
  // Expected status code: 200
  // Expected behavior: the other search saved the same thing, so the duplicate is ignored
  // Expected output: { city: "Vancouver", activities: [...] }
  test.each([
    ['a place', () => jest.spyOn(ActivityModel, 'bulkWrite')],
    ['the search', () => jest.spyOn(PlaceSearchModel, 'updateOne')],
  ])('Saving %s reports a duplicate', async (_what, spyOnSave) => {
    const { app, authService, activityService } = createTestApp({ placesClient: placesClientReturning([sushiBar]) });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);
    spyOnSave().mockReturnValue(Promise.reject(Object.assign(new Error('E11000 duplicate key'), { code: 11000 })) as never);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);

    expect(response.status).toBe(200);
    expect((response.body as SearchBody).city).toBe('Vancouver');
  });

  // Mocked behavior: saving a place or the search fails (the database rejects the write)
  // Input: city=Vancouver&query=sushi
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test.each([
    ['a place', () => jest.spyOn(ActivityModel, 'bulkWrite')],
    ['the search', () => jest.spyOn(PlaceSearchModel, 'updateOne')],
  ])('Saving %s fails', async (_what, spyOnSave) => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { app, authService, activityService } = createTestApp({ placesClient: placesClientReturning([sushiBar]) });
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);
    spyOnSave().mockReturnValue(Promise.reject(new Error('Simulated database outage')) as never);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'sushi' }).set(authorization);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});
