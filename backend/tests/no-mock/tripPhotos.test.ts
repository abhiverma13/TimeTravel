import request from 'supertest';

import type { GroupDto } from '../../src/groups/groupService';
import { TripPhotoModel } from '../../src/trips/tripPhotoModel';
import type { TripPhotoDto } from '../../src/trips/tripPhotos';
import type { TripDto } from '../../src/trips/tripService';
import { createTestApp, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';
import { seedTestville } from '../helpers/testville';

// A one-day trip in the small Testville catalogue, so generating it is quick
const TRIP = { city: 'Testville', startDate: '2026-10-24', endDate: '2026-10-24', dayStart: '09:00', dayEnd: '18:00' };
// The first bytes of a PNG file, enough to stand for an image
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

// A test app with a planner and a group member who share one group trip
async function groupTrip() {
  const testApp = createTestApp();
  const planner = await signedInUser(testApp.authService, 'Trip Planner');
  const member = await signedInUser(testApp.authService, 'Group Member');
  const stranger = await signedInUser(testApp.authService, 'Someone Else');
  await seedTestville(testApp.activityService);
  const group = (await request(testApp.app).post('/api/groups').set(planner.authorization).send({ name: 'Crew' })).body as GroupDto;
  await request(testApp.app).post('/api/groups/join').set(member.authorization).send({ inviteCode: group.inviteCode });
  const trip = (await request(testApp.app).post('/api/trips/generate').set(planner.authorization).send({ ...TRIP, groupId: group.id })).body as TripDto;
  return { ...testApp, planner, member, stranger, group, trip };
}

// Adds a photo as a traveller and returns it
async function addPhoto(app: Parameters<typeof request>[0], authorization: { Authorization: string }, tripId: string): Promise<TripPhotoDto> {
  return (await request(app).post(`/api/trips/${tripId}/photos`).set(authorization).set('Content-Type', 'image/png').send(PNG)).body as TripPhotoDto;
}

// Interface POST /api/trips/:tripId/photos
describe('Unmocked: POST /api/trips/:tripId/photos', () => {
  // Input: a PNG added by a member of a group trip
  // Expected status code: 201
  // Expected behavior: the photo is saved for the trip, marked as the member's
  // Expected output: { id, tripId, addedBy: { id, name: "Group Member" }, mine: true, createdAt }
  test('Adds a photo', async () => {
    const { app, member, trip } = await groupTrip();

    const response = await request(app).post(`/api/trips/${trip.id}/photos`).set(member.authorization).set('Content-Type', 'image/png').send(PNG);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ tripId: trip.id, addedBy: { id: member.userId, name: 'Group Member' }, mine: true });
    expect(await TripPhotoModel.countDocuments({ tripId: trip.id })).toBe(1);
  });

  // Input: a JSON body, and an empty image body
  // Expected status code: 400
  // Expected behavior: nothing is saved
  // Expected output: { error: "Send the photo as an image/jpeg or image/png body" }
  test.each([
    ['a JSON body', 'application/json', JSON.stringify({ photo: 'no' })],
    ['an empty image', 'image/jpeg', Buffer.alloc(0)],
  ])('Not a photo: %s', async (_case, contentType, body) => {
    const { app, member, trip } = await groupTrip();

    const response = await request(app).post(`/api/trips/${trip.id}/photos`).set(member.authorization).set('Content-Type', contentType).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Send the photo as an image/jpeg or image/png body' });
    expect(await TripPhotoModel.countDocuments()).toBe(0);
  });

  // Input: a 3 MB image, over the 2 MB limit
  // Expected status code: 413
  // Expected behavior: the body is refused before it is saved
  // Expected output: { error: "The request body is too large" }
  test('Too large', async () => {
    const { app, member, trip } = await groupTrip();

    const response = await request(app)
      .post(`/api/trips/${trip.id}/photos`)
      .set(member.authorization)
      .set('Content-Type', 'image/jpeg')
      .send(Buffer.alloc(3 * 1024 * 1024, 1));

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ error: 'The request body is too large' });
  });

  // Input: a trip that already has 50 photos
  // Expected status code: 409
  // Expected behavior: the 51st photo is refused
  // Expected output: { error: "A trip can have at most 50 photos" }
  test('A trip with 50 photos', async () => {
    const { app, member, trip } = await groupTrip();
    await TripPhotoModel.insertMany(Array.from({ length: 50 }, () => ({ tripId: trip.id, userId: member.userId, contentType: 'image/png', data: PNG })));

    const response = await request(app).post(`/api/trips/${trip.id}/photos`).set(member.authorization).set('Content-Type', 'image/png').send(PNG);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'A trip can have at most 50 photos' });
  });

  // Input: a traveller who is not in the trip's group
  // Expected status code: 404
  // Expected behavior: the trip is not revealed and nothing is saved
  // Expected output: { error: "Trip not found" }
  test('Trip not found', async () => {
    const { app, stranger, trip } = await groupTrip();

    const response = await request(app).post(`/api/trips/${trip.id}/photos`).set(stranger.authorization).set('Content-Type', 'image/png').send(PNG);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Trip not found' });
  });
});

// Interface GET /api/trips/:tripId/photos
describe('Unmocked: GET /api/trips/:tripId/photos', () => {
  // Input: a group trip with a photo from the planner, then one from the member, listed by the planner
  // Expected status code: 200
  // Expected behavior: every member sees every photo, newest first; only their own are marked mine
  // Expected output: { photos: [member's (mine: false), planner's (mine: true)] }
  test('Lists the photos, newest first', async () => {
    const { app, planner, member, trip } = await groupTrip();
    const first = await addPhoto(app, planner.authorization, trip.id);
    const second = await addPhoto(app, member.authorization, trip.id);

    const response = await request(app).get(`/api/trips/${trip.id}/photos`).set(planner.authorization);

    expect(response.status).toBe(200);
    const photos = (response.body as { photos: TripPhotoDto[] }).photos;
    expect(photos.map((photo) => [photo.id, photo.addedBy.name, photo.mine])).toEqual([
      [second.id, 'Group Member', false],
      [first.id, 'Trip Planner', true],
    ]);
  });

  // Input: a traveller who is not in the trip's group
  // Expected status code: 404
  // Expected behavior: the photos are not revealed
  // Expected output: { error: "Trip not found" }
  test('Trip not found', async () => {
    const { app, planner, stranger, trip } = await groupTrip();
    await addPhoto(app, planner.authorization, trip.id);

    const response = await request(app).get(`/api/trips/${trip.id}/photos`).set(stranger.authorization);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Trip not found' });
  });
});

// Interface GET /api/trips/:tripId/photos/:photoId
describe('Unmocked: GET /api/trips/:tripId/photos/:photoId', () => {
  // Input: a photo the member added, fetched by the planner
  // Expected status code: 200
  // Expected behavior: the image is returned as it was sent
  // Expected output: the PNG bytes, with Content-Type image/png
  test('Returns the image', async () => {
    const { app, planner, member, trip } = await groupTrip();
    const photo = await addPhoto(app, member.authorization, trip.id);

    const response = await request(app).get(`/api/trips/${trip.id}/photos/${photo.id}`).set(planner.authorization);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(response.body as Buffer, PNG)).toBe(0);
  });

  // Input: an id that is not a valid id, and a valid id that matches no photo of the trip
  // Expected status code: 404
  // Expected behavior: nothing is returned
  // Expected output: { error: "Photo not found" }
  test.each(['not-an-id', '64b7f0c2a1b2c3d4e5f60718'])('Photo not found: %s', async (photoId) => {
    const { app, planner, trip } = await groupTrip();

    const response = await request(app).get(`/api/trips/${trip.id}/photos/${photoId}`).set(planner.authorization);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Photo not found' });
  });
});

// Interface DELETE /api/trips/:tripId/photos/:photoId
describe('Unmocked: DELETE /api/trips/:tripId/photos/:photoId', () => {
  // Input: the member removes the photo they added
  // Expected status code: 204
  // Expected behavior: the photo is gone for every member
  // Expected output: an empty body; then { photos: [] }
  test('Removes their own photo', async () => {
    const { app, planner, member, trip } = await groupTrip();
    const photo = await addPhoto(app, member.authorization, trip.id);

    const response = await request(app).delete(`/api/trips/${trip.id}/photos/${photo.id}`).set(member.authorization);

    expect(response.status).toBe(204);
    expect((await request(app).get(`/api/trips/${trip.id}/photos`).set(planner.authorization)).body).toEqual({ photos: [] });
  });

  // Input: the planner tries to remove the member's photo
  // Expected status code: 403
  // Expected behavior: only the traveller who added a photo may remove it, so it stays
  // Expected output: { error: "Only the traveller who added this photo can remove it" }
  test("Someone else's photo", async () => {
    const { app, planner, member, trip } = await groupTrip();
    const photo = await addPhoto(app, member.authorization, trip.id);

    const response = await request(app).delete(`/api/trips/${trip.id}/photos/${photo.id}`).set(planner.authorization);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Only the traveller who added this photo can remove it' });
    expect(await TripPhotoModel.countDocuments()).toBe(1);
  });

  // Input: the planner deletes the trip, and in a second group, the owner deletes the group
  // Expected status code: 204
  // Expected behavior: a trip's photos go with it, whether the trip or its group is deleted
  // Expected output: no photos left
  test('Photos go with their trip and group', async () => {
    const { app, planner, member, group, trip } = await groupTrip();
    await addPhoto(app, member.authorization, trip.id);
    const second = (await request(app).post('/api/trips/generate').set(planner.authorization).send({ ...TRIP, groupId: group.id })).body as TripDto;
    await addPhoto(app, member.authorization, second.id);

    expect((await request(app).delete(`/api/trips/${trip.id}`).set(planner.authorization)).status).toBe(204);
    expect(await TripPhotoModel.countDocuments({ tripId: trip.id })).toBe(0);
    expect((await request(app).delete(`/api/groups/${group.id}`).set(planner.authorization)).status).toBe(204);
    expect(await TripPhotoModel.countDocuments()).toBe(0);
  });
});
