import request from 'supertest';

import { ActivityModel } from '../../src/activities/activityModel';
import { UserModel } from '../../src/auth/userModel';
import { GroupModel } from '../../src/groups/groupModel';
import type { GroupDto } from '../../src/groups/groupService';
import { TripModel } from '../../src/trips/tripModel';
import type { TripDto } from '../../src/trips/tripService';
import { createTestApp, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';
import { seedTestville, storeTestvilleTrip } from '../helpers/testville';

// The owner's trip [Morning Bakery, Harbour Park] (a group trip of theirs with `groupTrip`), and a request locking the park.
async function lockParkRequest(groupTrip = false) {
  const testApp = createTestApp();
  const owner = await signedInUser(testApp.authService);
  await seedTestville(testApp.activityService);
  const group = groupTrip ? ((await request(testApp.app).post('/api/groups').set(owner.authorization).send({ name: 'Crew' })).body as GroupDto) : null;
  const tripId = await storeTestvilleTrip(owner.userId, ['Morning Bakery', 'Harbour Park'], group === null ? {} : { groupId: group.id });
  const trip = (await request(testApp.app).get(`/api/trips/${tripId}`).set(owner.authorization)).body as TripDto;
  const parkId = trip.days.at(0)?.stops.at(1)?.activityId;
  const send = () =>
    request(testApp.app)
      .post(`/api/trips/${tripId}/adjust`)
      .set(owner.authorization)
      .send({ action: 'lock', version: 0, dayIndex: 0, activityId: parkId });
  return { ...testApp, owner, group, tripId, send };
}

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDatabase();
});
afterAll(stopTestDatabase);

// Interface POST /api/trips/:tripId/adjust
describe('Mocked: POST /api/trips/:tripId/adjust', () => {
  // Mocked behavior: another member's change is saved between this request's read and its write
  // Input: lock a stop with the version that was current when the request started
  // Expected status code: 409
  // Expected behavior: the conditional write matches nothing, so the other change is not overwritten
  // Expected output: { error: "This trip changed since you loaded it; reload it and try again" }
  test('A concurrent change lands first', async () => {
    const { send } = await lockParkRequest();
    jest.spyOn(TripModel, 'findOneAndUpdate').mockResolvedValue(null);

    const response = await send();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'This trip changed since you loaded it; reload it and try again' });
  });

  // Mocked behavior: saving the adjusted trip fails
  // Input: lock a stop
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server, and no update is pushed
  // Expected output: { error: "Internal server error" }
  test('Trip database write fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { send, tripService, tripId } = await lockParkRequest();
    const listener = jest.fn();
    tripService.onTripChanged(listener);
    jest.spyOn(TripModel, 'findOneAndUpdate').mockImplementation(() => {
      throw new Error('Simulated database outage');
    });

    const response = await send();

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(listener).not.toHaveBeenCalled();
    expect((await TripModel.findById(tripId))?.version).toBe(0);
  });

  // Mocked behavior: reading the city's activities from the activity database fails
  // Input: lock a stop
  // Expected status code: 500
  // Expected behavior: nothing is saved
  // Expected output: { error: "Internal server error" }
  test('Activity catalogue read fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { send, tripId } = await lockParkRequest();
    jest.spyOn(ActivityModel, 'find').mockImplementation(() => {
      throw new Error('Simulated database outage');
    });

    const response = await send();

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect((await TripModel.findById(tripId))?.version).toBe(0);
  });

  // Mocked behavior: pushing the change to connected devices fails
  // Input: lock a stop
  // Expected status code: 200
  // Expected behavior: the change is saved anyway; devices catch up when they reload
  // Expected output: the trip at version 1
  test('Live update push fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { send, tripService } = await lockParkRequest();
    tripService.onTripChanged(() => {
      throw new Error('Simulated push failure');
    });

    const response = await send();

    expect(response.status).toBe(200);
    expect((response.body as TripDto).version).toBe(1);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a trip change', expect.any(Error));
  });

  // Mocked behavior: the trip's group is no longer found when its members' preferences are read (deleted by another
  //                  request after the access check)
  // Input: lock a stop of a group trip
  // Expected status code: 200
  // Expected behavior: the day is re-timed without the group's preferences instead of failing
  // Expected output: the trip at version 1, still the group's, with Harbour Park locked
  test("The trip's group disappears during the adjustment", async () => {
    const { send, group } = await lockParkRequest(true);
    jest.spyOn(GroupModel, 'findById').mockResolvedValueOnce(null);

    const response = await send();

    const trip = response.body as TripDto;
    expect(response.status).toBe(200);
    expect(trip).toMatchObject({ version: 1, groupId: group?.id });
    expect(trip.days.at(0)?.stops.find((stop) => stop.name === 'Harbour Park')?.locked).toBe(true);
  });

  // Mocked behavior: the traveller's account is no longer found when the change is announced (deleted by another request)
  // Input: lock a stop
  // Expected status code: 200
  // Expected behavior: the change is saved and pushed, naming "Someone"
  // Expected output: the trip at version 1; the push says "Someone locked Harbour Park"
  test("The traveller's account disappears before the change is pushed", async () => {
    const { send, tripService, owner } = await lockParkRequest();
    const listener = jest.fn();
    tripService.onTripChanged(listener);
    jest.spyOn(UserModel, 'findById').mockResolvedValueOnce(null);

    const response = await send();

    expect(response.status).toBe(200);
    expect((response.body as TripDto).version).toBe(1);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ actorId: owner.userId, summary: 'Someone locked Harbour Park' }));
  });

  // Mocked behavior: Harbour Park's activity is no longer found when the city's activities are read (deleted by another
  //                  request after the trip was read)
  // Input: move Morning Bakery after Harbour Park
  // Expected status code: 200
  // Expected behavior: the day is still re-timed; Harbour Park keeps the details stored in the trip
  // Expected output: the trip at version 1 with [Harbour Park, Morning Bakery], Harbour Park keeping its address and score
  test("A stop's activity disappears during the adjustment", async () => {
    const { app, owner, tripId } = await lockParkRequest();
    const trip = (await request(app).get(`/api/trips/${tripId}`).set(owner.authorization)).body as TripDto;
    const otherActivities = await ActivityModel.find({ cityKey: 'testville', name: { $ne: 'Harbour Park' } });
    jest.spyOn(ActivityModel, 'find').mockResolvedValueOnce(otherActivities);

    const response = await request(app)
      .post(`/api/trips/${tripId}/adjust`)
      .set(owner.authorization)
      .send({ action: 'move', version: 0, dayIndex: 0, activityId: trip.days.at(0)?.stops.at(0)?.activityId, toIndex: 1 });

    const moved = response.body as TripDto;
    expect(response.status).toBe(200);
    expect(moved.version).toBe(1);
    expect(moved.days.at(0)?.stops.map((stop) => stop.name)).toEqual(['Harbour Park', 'Morning Bakery']);
    expect(moved.days.at(0)?.stops.at(0)).toMatchObject({ address: 'Harbour Park, Testville', communityScore: 4.5 });
  });
});
