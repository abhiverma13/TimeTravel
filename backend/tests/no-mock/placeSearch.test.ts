import request from 'supertest';

import { ActivityModel, PlaceSearchModel } from '../../src/activities/activityModel';
import type { ActivityDto } from '../../src/activities/activityService';
import { createTestApp, seedVancouver, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';

interface SearchBody {
  city: string;
  activities: ActivityDto[];
}

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

// Interface GET /api/activities/search
describe('Unmocked: GET /api/activities/search', () => {
  // Input: city=Vancouver&query=PARK, with the Vancouver catalogue cached and no Google Places key on the server
  // Expected status code: 200
  // Expected behavior: the city's known places whose name contains the text, whatever its case, best community score first
  // Expected output: { city: "Vancouver", activities: [every cached activity with "park" in its name] }
  test('Known places by name', async () => {
    const { app, authService, activityService } = createTestApp();
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'PARK' }).set(authorization);

    const body = response.body as SearchBody;
    expect(response.status).toBe(200);
    expect(body.city).toBe('Vancouver');
    expect(body.activities.length).toBe(await ActivityModel.countDocuments({ name: /park/i }));
    expect(body.activities.map((activity) => activity.name)).toEqual(expect.arrayContaining(['Stanley Park Seawall', 'Queen Elizabeth Park']));
    expect(body.activities.every((activity) => activity.name.toLowerCase().includes('park'))).toBe(true);
    const scores = body.activities.map((activity) => activity.communityScore);
    expect(scores).toEqual([...scores].sort((left, right) => right - left));
  });

  // Input: city=Vancouver&query=zzzz, a text no place name contains
  // Expected status code: 200
  // Expected behavior: nothing matches; without Google Places nothing new is found
  // Expected output: { city: "Vancouver", activities: [] }
  test('Nothing matches', async () => {
    const { app, authService, activityService } = createTestApp();
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'zzzz' }).set(authorization);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ city: 'Vancouver', activities: [] });
  });

  // Input: a missing city, a search shorter than 3 characters, and a missing search
  // Expected status code: 400
  // Expected behavior: the request is refused before any search
  // Expected output: { error: "Invalid request", details: [...] }
  test.each([
    ['no city', { query: 'park' }],
    ['a 2-character search', { city: 'Vancouver', query: 'pa' }],
    ['no search', { city: 'Vancouver' }],
  ])('Invalid input: %s', async (_case, query) => {
    const { app, authService } = createTestApp();
    const { authorization } = await signedInUser(authService);

    const response = await request(app).get('/api/activities/search').query(query).set(authorization);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid request');
  });

  // Input: city=Atlantis, a city with no catalogue, on a server without a Google Places key
  // Expected status code: 503
  // Expected behavior: the city cannot be loaded, so nothing is searched
  // Expected output: { error: "No activities are available for Atlantis: Google Places is not configured" }
  test('Unknown city without Google Places', async () => {
    const { app, authService } = createTestApp();
    const { authorization } = await signedInUser(authService);

    const response = await request(app).get('/api/activities/search').query({ city: 'Atlantis', query: 'park' }).set(authorization);

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ error: 'No activities are available for Atlantis: Google Places is not configured' });
  });

  // Input: city=Vancouver&query=Sushi, which Google Places answered earlier with the Stanley Park Seawall's place id
  // Expected status code: 200
  // Expected behavior: on a server without a Google Places key, the earlier answer is still used
  // Expected output: { city: "Vancouver", activities: [Stanley Park Seawall] }
  test('A search answered earlier', async () => {
    const { app, authService, activityService } = createTestApp();
    const { authorization } = await signedInUser(authService);
    await seedVancouver(activityService);
    await PlaceSearchModel.create({ cityKey: 'vancouver', query: 'sushi', placeIds: ['demo-stanley-park-seawall'], searchedAt: new Date('2020-01-01T00:00:00Z') });

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'Sushi' }).set(authorization);

    expect(response.status).toBe(200);
    expect((response.body as SearchBody).activities.map((activity) => activity.name)).toEqual(['Stanley Park Seawall']);
  });

  // Input: city=Vancouver&query=park without an Authorization header
  // Expected status code: 401
  // Expected behavior: the request is refused before any search
  // Expected output: { error: "Missing session token" }
  test('Not signed in', async () => {
    const { app } = createTestApp();

    const response = await request(app).get('/api/activities/search').query({ city: 'Vancouver', query: 'park' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Missing session token' });
  });
});
