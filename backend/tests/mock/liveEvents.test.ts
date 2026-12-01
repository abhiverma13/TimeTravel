import { Types } from 'mongoose';
import request from 'supertest';
import type { Socket } from 'socket.io-client';

import { ActivityModel } from '../../src/activities/activityModel';
import { UserModel } from '../../src/auth/userModel';
import { SuggestionModel } from '../../src/disruptions/suggestionModel';
import { GroupModel } from '../../src/groups/groupModel';
import type { GroupDto } from '../../src/groups/groupService';
import type { LiveEvent } from '../../src/live/liveEvents';
import type { JoinRequestDto } from '../../src/nearby/nearbyService';
import { NotificationModel } from '../../src/notifications/notificationModel';
import { PostModel } from '../../src/posts/postModel';
import type { PostDetailDto } from '../../src/posts/postService';
import { simulatedOutage } from '../helpers/failures';
import { connectClient, startLiveServer } from '../helpers/liveServer';
import { type TestApp, createTestApp, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';
import { seedTestville, storeTestvilleTrip } from '../helpers/testville';

// Two days before the Testville trip (Saturday 2026-10-24), so it can be opened to travellers nearby.
const TWO_DAYS_BEFORE = new Date('2026-10-22T12:00:00Z');

// Answers every lookup of a traveller's name for an event's text (the lookups with a projection) with `lookup`;
// reading the travellers themselves still works.
function stubNameLookups(lookup: () => Promise<null>): void {
  const findById = UserModel.findById.bind(UserModel);
  jest.spyOn(UserModel, 'findById').mockImplementation(((id: string, projection?: object) =>
    projection === undefined ? findById(id) : lookup()) as never);
}

// Makes every lookup of a traveller's name for an event's text fail.
function failNameLookups(): void {
  stubNameLookups(simulatedOutage);
}

// Makes storing each event as a notification fail, as if the Notification DB rejected the write.
function failNotificationWrites(): void {
  jest.spyOn(NotificationModel, 'insertMany').mockImplementation(simulatedOutage);
}

// Makes pushing each event fail, as if a device could not be reached.
function failPushes(testApp: TestApp): void {
  testApp.liveEvents.subscribe(() => {
    throw new Error('Simulated socket failure');
  });
}

async function nextLiveEvent(socket: Socket): Promise<LiveEvent> {
  return new Promise<LiveEvent>((resolve) => {
    socket.once('liveEvent', resolve);
  });
}

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDatabase();
});
afterAll(stopTestDatabase);

// Interface Socket.io: liveEvent { type, text, actorId, groupId?, tripId?, postId?, at }, after POST /api/friends/requests
describe('Mocked: Socket.io live events for friends', () => {
  // Mocked behavior: pushing the live event to devices fails
  // Input: Ava asks Ben to be friends
  // Expected status code: 201
  // Expected behavior: the request is still sent, and the failure is logged
  // Expected output: Ben as a traveller with friendship "requested"; "Failed to push a live event" is logged
  test('Pushing a live event fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = createTestApp();
    const ava = await signedInUser(testApp.authService, 'Ava Traveller');
    const ben = await signedInUser(testApp.authService, 'Ben Traveller');
    failPushes(testApp);

    const response = await request(testApp.app).post('/api/friends/requests').set(ava.authorization).send({ userId: ben.userId });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ id: ben.userId, friendship: 'requested' });
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
  });

  // Mocked behavior: looking up the name of the traveller who acted fails
  // Input: Ava asks Ben to be friends while Ben's device is connected
  // Expected status code: 201
  // Expected behavior: the event still reaches Ben, naming "Someone"; the failure is logged
  // Expected output: liveEvent friendRequest with the text "Someone sent you a friend request"
  test('Naming the traveller who acted fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = createTestApp();
    const ava = await signedInUser(testApp.authService, 'Ava Traveller');
    const ben = await signedInUser(testApp.authService, 'Ben Traveller');
    const live = await startLiveServer(testApp);
    const benSocket = await connectClient(live.url, ben.authorization);
    failNameLookups();

    const received = nextLiveEvent(benSocket);
    const response = await request(testApp.app).post('/api/friends/requests').set(ava.authorization).send({ userId: ben.userId });
    const event = await received;

    expect(response.status).toBe(201);
    expect(event).toMatchObject({ type: 'friendRequest', actorId: ava.userId, text: 'Someone sent you a friend request' });
    expect(consoleError).toHaveBeenCalledWith('Failed to name a live event', expect.any(Error));
    benSocket.disconnect();
    await live.close();
  });

  // Mocked behavior: the traveller who acted is no longer found when their name is looked up (their account was deleted
  //                  by another request)
  // Input: Ava asks Ben to be friends while Ben's device is connected
  // Expected status code: 201
  // Expected behavior: the event still reaches Ben, naming "Someone"; nothing is logged, since nothing failed
  // Expected output: liveEvent friendRequest with the text "Someone sent you a friend request"
  test('The traveller who acted disappears', async () => {
    const consoleError = jest.spyOn(console, 'error');
    const testApp = createTestApp();
    const ava = await signedInUser(testApp.authService, 'Ava Traveller');
    const ben = await signedInUser(testApp.authService, 'Ben Traveller');
    const live = await startLiveServer(testApp);
    const benSocket = await connectClient(live.url, ben.authorization);
    stubNameLookups(async () => Promise.resolve(null));

    const received = nextLiveEvent(benSocket);
    const response = await request(testApp.app).post('/api/friends/requests').set(ava.authorization).send({ userId: ben.userId });
    const event = await received;

    expect(response.status).toBe(201);
    expect(event).toMatchObject({ type: 'friendRequest', actorId: ava.userId, text: 'Someone sent you a friend request' });
    expect(consoleError).not.toHaveBeenCalled();
    benSocket.disconnect();
    await live.close();
  });
});

// Interface Socket.io: liveEvent, after POST /api/groups/join, DELETE /api/groups/:groupId/members/:userId and
// DELETE /api/groups/:groupId
describe('Mocked: Socket.io live events for groups', () => {
  // Mocked behavior: pushing the live event to devices fails
  // Input: Max joins Noah's group "Crew" with its invite code
  // Expected status code: 200
  // Expected behavior: Max still joins, and the failure is logged
  // Expected output: the group with Noah and Max; "Failed to push a live event" is logged
  test('Pushing a live event fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = createTestApp();
    const noah = await signedInUser(testApp.authService, 'Noah Owner');
    const max = await signedInUser(testApp.authService, 'Max Member');
    const group = (await request(testApp.app).post('/api/groups').set(noah.authorization).send({ name: 'Crew' })).body as GroupDto;
    failPushes(testApp);

    const response = await request(testApp.app).post('/api/groups/join').set(max.authorization).send({ inviteCode: group.inviteCode });

    expect(response.status).toBe(200);
    expect((response.body as GroupDto).members.map((member) => member.name)).toEqual(['Noah Owner', 'Max Member']);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
  });

  // Mocked behavior: storing the event as a notification fails
  // Input: Noah deletes the group "Crew" while Max's device is connected
  // Expected status code: 204
  // Expected behavior: the group is still deleted and Max's device still hears of it; the failure is logged
  // Expected output: an empty body; liveEvent groupDeleted "Noah deleted Crew"; "Failed to push a live event" is logged
  test('Storing the notification fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = createTestApp();
    const noah = await signedInUser(testApp.authService, 'Noah Owner');
    const max = await signedInUser(testApp.authService, 'Max Member');
    const group = (await request(testApp.app).post('/api/groups').set(noah.authorization).send({ name: 'Crew' })).body as GroupDto;
    await request(testApp.app).post('/api/groups/join').set(max.authorization).send({ inviteCode: group.inviteCode });
    const live = await startLiveServer(testApp);
    const maxSocket = await connectClient(live.url, max.authorization);
    failNotificationWrites();

    const received = nextLiveEvent(maxSocket);
    const response = await request(testApp.app).delete(`/api/groups/${group.id}`).set(noah.authorization);
    const event = await received;

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    expect(event).toMatchObject({ type: 'groupDeleted', actorId: noah.userId, groupId: group.id, text: 'Noah deleted Crew' });
    expect(await GroupModel.countDocuments()).toBe(0);
    expect(await NotificationModel.countDocuments({ type: 'groupDeleted' })).toBe(0);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
    maxSocket.disconnect();
    await live.close();
  });
});

// Interface Socket.io: liveEvent, after POST /api/nearby/trips/:tripId/requests, POST /api/nearby/requests/:requestId/accept
// and POST /api/nearby/requests/:requestId/decline
describe('Mocked: Socket.io live events for join requests', () => {
  // Olivia's group "Testville crew" with its trip opened to travellers nearby, Vera nearby, and the live-update hub.
  async function openGroupTrip() {
    const testApp = createTestApp({ now: () => TWO_DAYS_BEFORE });
    await seedTestville(testApp.activityService);
    const olivia = await signedInUser(testApp.authService, 'Olivia Owner');
    const vera = await signedInUser(testApp.authService, 'Vera Visitor');
    const group = (await request(testApp.app).post('/api/groups').set(olivia.authorization).send({ name: 'Testville crew' })).body as GroupDto;
    const tripId = await storeTestvilleTrip(olivia.userId, ['Morning Bakery', 'Harbour Park'], { groupId: group.id });
    await request(testApp.app).put(`/api/nearby/trips/${tripId}`).set(olivia.authorization).send({ openToJoin: true });
    const live = await startLiveServer(testApp);
    return { ...testApp, olivia, vera, group, tripId, live };
  }

  // Mocked behavior: storing the event as a notification fails
  // Input: Vera asks to join Olivia's open group trip while Olivia's device is connected
  // Expected status code: 201
  // Expected behavior: the request is still saved and Olivia's device still hears of it; the failure is logged
  // Expected output: the pending request; liveEvent joinRequest "Vera asked to join Testville crew"; "Failed to push a live
  //                  event" is logged
  test('Storing the notification fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { app, olivia, vera, group, tripId, live } = await openGroupTrip();
    const oliviaSocket = await connectClient(live.url, olivia.authorization);
    failNotificationWrites();

    const received = nextLiveEvent(oliviaSocket);
    const response = await request(app).post(`/api/nearby/trips/${tripId}/requests`).set(vera.authorization).send({ note: 'Hi!' });
    const event = await received;

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ tripId, requester: { id: vera.userId, name: 'Vera Visitor' }, status: 'pending' });
    expect(event).toMatchObject({ type: 'joinRequest', actorId: vera.userId, groupId: group.id, tripId, text: 'Vera asked to join Testville crew' });
    expect(await NotificationModel.countDocuments()).toBe(0);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
    oliviaSocket.disconnect();
    await live.close();
  });

  // Mocked behavior: looking up the name of the traveller who acted fails
  // Input: Olivia accepts Vera's request while Vera's device is connected
  // Expected status code: 200
  // Expected behavior: Vera still joins and hears the answer, naming "Someone"; the failure is logged
  // Expected output: the request with status "accepted"; liveEvent joinAnswered "Someone accepted your request to join
  //                  Testville crew"; "Failed to name a live event" is logged
  test('Naming the traveller who acted fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { app, olivia, vera, group, tripId, live } = await openGroupTrip();
    const joinRequest = (await request(app).post(`/api/nearby/trips/${tripId}/requests`).set(vera.authorization).send({})).body as JoinRequestDto;
    const veraSocket = await connectClient(live.url, vera.authorization);
    failNameLookups();

    const received = nextLiveEvent(veraSocket);
    const response = await request(app).post(`/api/nearby/requests/${joinRequest.id}/accept`).set(olivia.authorization);
    const event = await received;

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: joinRequest.id, status: 'accepted' });
    expect(event).toMatchObject({ type: 'joinAnswered', actorId: olivia.userId, tripId, text: 'Someone accepted your request to join Testville crew' });
    expect((await GroupModel.findById(group.id))?.members.map((member) => member.userId.toString())).toEqual([olivia.userId, vera.userId]);
    expect(consoleError).toHaveBeenCalledWith('Failed to name a live event', expect.any(Error));
    veraSocket.disconnect();
    await live.close();
  });
});

// Interface Socket.io: liveEvent, after PUT /api/posts/:postId/like and POST /api/posts/:postId/comments
describe('Mocked: Socket.io live events for posts', () => {
  // Ava's shared Testville trip, and Ben to react to it.
  async function sharedPost() {
    const testApp = createTestApp();
    await seedTestville(testApp.activityService);
    const ava = await signedInUser(testApp.authService, 'Ava Traveller');
    const ben = await signedInUser(testApp.authService, 'Ben Traveller');
    const tripId = await storeTestvilleTrip(ava.userId, ['Morning Bakery', 'Harbour Park']);
    const post = (await request(testApp.app).post('/api/posts').set(ava.authorization).send({ tripId, rating: 5 })).body as PostDetailDto;
    return { ...testApp, ava, ben, post };
  }

  // Mocked behavior: pushing the live event to devices fails
  // Input: Ben likes Ava's post
  // Expected status code: 200
  // Expected behavior: the like is still saved, and the failure is logged
  // Expected output: { likeCount: 1, likedByMe: true }; "Failed to push a live event" is logged
  test('Pushing a live event fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = await sharedPost();
    const { app, ben, post } = testApp;
    failPushes(testApp);

    const response = await request(app).put(`/api/posts/${post.id}/like`).set(ben.authorization);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ likeCount: 1, likedByMe: true });
    expect((await PostModel.findById(post.id))?.likedBy.map((id) => id.toString())).toEqual([ben.userId]);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
  });

  // Mocked behavior: looking up the name of the traveller who acted fails
  // Input: Ben comments "Looks fun" on Ava's post while Ava's device is connected
  // Expected status code: 201
  // Expected behavior: the comment is still saved and reaches Ava, naming "Someone"; the failure is logged
  // Expected output: the comment by Ben; liveEvent postCommented "Someone commented on your Testville trip"
  test('Naming the traveller who acted fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = await sharedPost();
    const { app, ava, ben, post } = testApp;
    const live = await startLiveServer(testApp);
    const avaSocket = await connectClient(live.url, ava.authorization);
    failNameLookups();

    const received = nextLiveEvent(avaSocket);
    const response = await request(app).post(`/api/posts/${post.id}/comments`).set(ben.authorization).send({ text: 'Looks fun' });
    const event = await received;

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ author: { id: ben.userId, name: 'Ben Traveller' }, text: 'Looks fun' });
    expect(event).toMatchObject({ type: 'postCommented', actorId: ben.userId, postId: post.id, text: 'Someone commented on your Testville trip' });
    expect(consoleError).toHaveBeenCalledWith('Failed to name a live event', expect.any(Error));
    avaSocket.disconnect();
    await live.close();
  });
});

// Interface Socket.io: liveEvent, after the disruption timer makes a suggestion
describe('Mocked: Socket.io live events for suggestions', () => {
  // Noah's group trip in Testville (Max is a member), on its day, and Harbour Park's id.
  async function groupTripUnderWay() {
    const testApp = createTestApp({ now: () => new Date('2026-10-24T08:00:00Z') });
    await seedTestville(testApp.activityService);
    const noah = await signedInUser(testApp.authService, 'Noah Owner');
    const max = await signedInUser(testApp.authService, 'Max Member');
    const group = (await request(testApp.app).post('/api/groups').set(noah.authorization).send({ name: 'Crew' })).body as GroupDto;
    await request(testApp.app).post('/api/groups/join').set(max.authorization).send({ inviteCode: group.inviteCode });
    const tripId = await storeTestvilleTrip(noah.userId, ['Morning Bakery', 'Harbour Park'], { groupId: group.id });
    const parkId = (await ActivityModel.findOne({ name: 'Harbour Park' }))?._id.toString() ?? '';
    return { ...testApp, noah, max, tripId, parkId };
  }

  // Mocked behavior: pushing the live event to devices fails
  // Input: a suggestion for Harbour Park in the rain, on the group trip
  // Expected status code: none
  // Expected behavior: the suggestion is still saved, so members see it when they open the trip; the failure is logged
  // Expected output: suggest returns true; one pending suggestion for Harbour Park; "Failed to push a live event" is logged
  test('Pushing a live event fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = await groupTripUnderWay();
    const { disruptionService, tripId, parkId } = testApp;
    failPushes(testApp);

    const made = await disruptionService.suggest(new Types.ObjectId(tripId), 0, parkId, 'rain');

    expect(made).toBe(true);
    expect((await SuggestionModel.find({ tripId })).map((suggestion) => [suggestion.activityName, suggestion.status])).toEqual([
      ['Harbour Park', 'pending'],
    ]);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
  });

  // Mocked behavior: storing the event as a notification fails
  // Input: a suggestion for Harbour Park that is closed, while Max's device is connected
  // Expected status code: none
  // Expected behavior: Max's device still hears of the suggestion; the failure is logged
  // Expected output: liveEvent suggestion "Harbour Park is closed. There is a suggestion for your Testville trip."
  test('Storing the notification fails', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const testApp = await groupTripUnderWay();
    const { disruptionService, max, tripId, parkId } = testApp;
    const live = await startLiveServer(testApp);
    const maxSocket = await connectClient(live.url, max.authorization);
    failNotificationWrites();

    const received = nextLiveEvent(maxSocket);
    const made = await disruptionService.suggest(new Types.ObjectId(tripId), 0, parkId, 'closed');
    const event = await received;

    expect(made).toBe(true);
    expect(event).toMatchObject({ type: 'suggestion', actorId: '', tripId, text: 'Harbour Park is closed. There is a suggestion for your Testville trip.' });
    expect(await NotificationModel.countDocuments({ type: 'suggestion' })).toBe(0);
    expect(consoleError).toHaveBeenCalledWith('Failed to push a live event', expect.any(Error));
    maxSocket.disconnect();
    await live.close();
  });
});
