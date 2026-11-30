import request from 'supertest';

import { TripPhotoModel } from '../../src/trips/tripPhotoModel';
import type { TripDto } from '../../src/trips/tripService';
import { createTestApp, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';
import { seedTestville } from '../helpers/testville';

// A one-day trip in the small Testville catalogue, so generating it is quick
const TRIP = { city: 'Testville', startDate: '2026-10-24', endDate: '2026-10-24', dayStart: '09:00', dayEnd: '18:00' };
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDatabase();
});
afterAll(stopTestDatabase);

// A test app with a signed-in traveller, a trip of theirs, and one photo on it; console errors are silenced
async function tripWithPhoto() {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const { app, authService, activityService } = createTestApp();
  const { authorization } = await signedInUser(authService);
  await seedTestville(activityService);
  const trip = (await request(app).post('/api/trips/generate').set(authorization).send(TRIP)).body as TripDto;
  const photo = (await request(app).post(`/api/trips/${trip.id}/photos`).set(authorization).set('Content-Type', 'image/png').send(PNG)).body as {
    id: string;
  };
  return { app, authorization, trip, photoId: photo.id };
}

// Makes one database call fail
function failing(spy: jest.SpyInstance): void {
  spy.mockImplementation(() => {
    throw new Error('Simulated database outage');
  });
}

// Interface POST /api/trips/:tripId/photos
describe('Mocked: POST /api/trips/:tripId/photos', () => {
  // Mocked behavior: the photo database insert fails
  // Input: a PNG for the traveller's own trip
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Photo database insert fails', async () => {
    const { app, authorization, trip } = await tripWithPhoto();
    failing(jest.spyOn(TripPhotoModel, 'create'));

    const response = await request(app).post(`/api/trips/${trip.id}/photos`).set(authorization).set('Content-Type', 'image/png').send(PNG);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface GET /api/trips/:tripId/photos
describe('Mocked: GET /api/trips/:tripId/photos', () => {
  // Mocked behavior: the photo database query fails
  // Input: the traveller's own trip
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Photo database query fails', async () => {
    const { app, authorization, trip } = await tripWithPhoto();
    failing(jest.spyOn(TripPhotoModel, 'find'));

    const response = await request(app).get(`/api/trips/${trip.id}/photos`).set(authorization);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface GET /api/trips/:tripId/photos/:photoId
describe('Mocked: GET /api/trips/:tripId/photos/:photoId', () => {
  // Mocked behavior: the photo database lookup fails
  // Input: the traveller's photo
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Photo database lookup fails', async () => {
    const { app, authorization, trip, photoId } = await tripWithPhoto();
    failing(jest.spyOn(TripPhotoModel, 'findOne'));

    const response = await request(app).get(`/api/trips/${trip.id}/photos/${photoId}`).set(authorization);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface DELETE /api/trips/:tripId/photos/:photoId
describe('Mocked: DELETE /api/trips/:tripId/photos/:photoId', () => {
  // Mocked behavior: the photo database delete fails
  // Input: the traveller's own photo
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Photo database delete fails', async () => {
    const { app, authorization, trip, photoId } = await tripWithPhoto();
    failing(jest.spyOn(TripPhotoModel, 'deleteOne'));

    const response = await request(app).delete(`/api/trips/${trip.id}/photos/${photoId}`).set(authorization);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});
