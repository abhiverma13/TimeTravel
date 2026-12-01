import request from 'supertest';

import { UserModel } from '../../src/auth/userModel';
import { TripModel } from '../../src/trips/tripModel';
import type { TripDto } from '../../src/trips/tripService';
import type { RoutesClient } from '../../src/trips/routesClient';
import { CommentModel, PostModel } from '../../src/posts/postModel';
import type { CommentDto, PostDetailDto } from '../../src/posts/postService';
import { simulatedOutage } from '../helpers/failures';
import { routesTaking } from '../helpers/googleFakes';
import { createTestApp, signedInUser } from '../helpers/testApp';
import { DATABASE_STARTUP_TIMEOUT_MS, clearTestDatabase, startTestDatabase, stopTestDatabase } from '../helpers/testDatabase';
import { seedTestville, storeTestvilleTrip } from '../helpers/testville';

type Traveller = Awaited<ReturnType<typeof signedInUser>>;

// Ava's shared Testville trip, and Ben to react to it; server errors are kept out of the test output.
async function sharedPost(routesClient?: RoutesClient) {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const { app, authService, activityService } = createTestApp(routesClient === undefined ? {} : { routesClient });
  await seedTestville(activityService);
  const ava = await signedInUser(authService, 'Ava Traveller');
  const ben = await signedInUser(authService, 'Ben Traveller');
  const tripId = await storeTestvilleTrip(ava.userId, ['Morning Bakery', 'Harbour Park']);
  const post = (await request(app).post('/api/posts').set(ava.authorization).send({ tripId, rating: 5 })).body as PostDetailDto;
  const as = (user: Traveller) => ({
    get: (path: string) => request(app).get(path).set(user.authorization),
    post: (path: string, body: object = {}) => request(app).post(path).set(user.authorization).send(body),
    put: (path: string) => request(app).put(path).set(user.authorization),
    delete: (path: string) => request(app).delete(path).set(user.authorization),
  });
  return { app, ava, ben, tripId, post, as };
}

beforeAll(startTestDatabase, DATABASE_STARTUP_TIMEOUT_MS);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDatabase();
});
afterAll(stopTestDatabase);

// Interface POST /api/posts
describe('Mocked: POST /api/posts', () => {
  // Mocked behavior: saving the post fails
  // Input: Ava shares her trip again
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Post database write fails', async () => {
    const { ava, tripId, as } = await sharedPost();
    jest.spyOn(PostModel, 'create').mockImplementation(simulatedOutage);

    const response = await as(ava).post('/api/posts', { tripId, rating: 4 });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface GET /api/posts
describe('Mocked: GET /api/posts', () => {
  // Mocked behavior: counting the posts' comments fails
  // Input: Ben reads the everyone feed
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Comment database fails', async () => {
    const { ben, as } = await sharedPost();
    jest.spyOn(CommentModel, 'aggregate').mockImplementation(simulatedOutage);

    const response = await as(ben).get('/api/posts');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface GET /api/posts/:postId
describe('Mocked: GET /api/posts/:postId', () => {
  // Mocked behavior: counting the post's comments fails
  // Input: Ben opens Ava's post
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Comment database fails', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(CommentModel, 'countDocuments').mockImplementation(simulatedOutage);

    const response = await as(ben).get(`/api/posts/${post.id}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });

  // Mocked behavior: Ava's account is no longer found when the author's name is read (deleted by another request after
  //                  the visibility check)
  // Input: Ben opens Ava's post
  // Expected status code: 200
  // Expected behavior: the post is still shown, with a placeholder for its author
  // Expected output: the post with author { id: Ava's id, name: "Former traveller" }
  test("The author's account disappears while reading", async () => {
    const { ava, ben, post, as } = await sharedPost();
    jest.spyOn(UserModel, 'find').mockResolvedValueOnce([]);

    const response = await as(ben).get(`/api/posts/${post.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: post.id, author: { id: ava.userId, name: 'Former traveller' }, mine: false });
  });
});

// Interface DELETE /api/posts/:postId
describe('Mocked: DELETE /api/posts/:postId', () => {
  // Mocked behavior: deleting the post's comments fails
  // Input: Ava deletes her post
  // Expected status code: 500
  // Expected behavior: the post is kept, so no comments are left without their post
  // Expected output: { error: "Internal server error" }
  test('Comment database write fails', async () => {
    const { ava, post, as } = await sharedPost();
    jest.spyOn(CommentModel, 'deleteMany').mockImplementation(simulatedOutage);

    const response = await as(ava).delete(`/api/posts/${post.id}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(await PostModel.countDocuments()).toBe(1);
  });
});

// Interface PUT /api/posts/:postId/like
describe('Mocked: PUT /api/posts/:postId/like', () => {
  // Mocked behavior: the post is deleted between the visibility check and saving the like
  // Input: Ben likes Ava's post
  // Expected status code: 404
  // Expected behavior: nothing is saved
  // Expected output: { error: "Post not found" }
  test('Post deleted while liking it', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(PostModel, 'findByIdAndUpdate').mockResolvedValueOnce(null);

    const response = await as(ben).put(`/api/posts/${post.id}/like`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Post not found' });
  });
});

// Interface DELETE /api/posts/:postId/like
describe('Mocked: DELETE /api/posts/:postId/like', () => {
  // Mocked behavior: saving the unlike fails
  // Input: Ben unlikes Ava's post
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Post database write fails', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(PostModel, 'findByIdAndUpdate').mockImplementation(simulatedOutage);

    const response = await as(ben).delete(`/api/posts/${post.id}/like`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface GET /api/posts/:postId/comments
describe('Mocked: GET /api/posts/:postId/comments', () => {
  // Mocked behavior: reading the comments fails
  // Input: Ben reads the comments of Ava's post
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Comment database fails', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(CommentModel, 'find').mockImplementation(simulatedOutage);

    const response = await as(ben).get(`/api/posts/${post.id}/comments`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface POST /api/posts/:postId/comments
describe('Mocked: POST /api/posts/:postId/comments', () => {
  // Mocked behavior: saving the comment fails
  // Input: Ben comments on Ava's post
  // Expected status code: 500
  // Expected behavior: the error is handled without crashing the server
  // Expected output: { error: "Internal server error" }
  test('Comment database write fails', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(CommentModel, 'create').mockImplementation(simulatedOutage);

    const response = await as(ben).post(`/api/posts/${post.id}/comments`, { text: 'Looks fun' });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});

// Interface DELETE /api/posts/:postId/comments/:commentId
describe('Mocked: DELETE /api/posts/:postId/comments/:commentId', () => {
  // Mocked behavior: deleting the comment fails
  // Input: Ben deletes his comment
  // Expected status code: 500
  // Expected behavior: the comment is kept
  // Expected output: { error: "Internal server error" }
  test('Comment database write fails', async () => {
    const { ben, post, as } = await sharedPost();
    const comment = (await as(ben).post(`/api/posts/${post.id}/comments`, { text: 'Looks fun' })).body as CommentDto;
    jest.spyOn(CommentModel, 'deleteOne').mockImplementation(simulatedOutage);

    const response = await as(ben).delete(`/api/posts/${post.id}/comments/${comment.id}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(await CommentModel.countDocuments()).toBe(1);
  });
});

// Interface POST /api/posts/:postId/copy
describe('Mocked: POST /api/posts/:postId/copy', () => {
  // Mocked behavior: Google Routes says every trip takes 9 minutes
  // Input: Ben copies Ava's post to 2026-11-02
  // Expected status code: 201
  // Expected behavior: the copy is re-timed with Google Routes travel times
  // Expected output: every leg takes 9 minutes; travelTimeSource "google-routes"
  test('The copy uses Google Routes travel times', async () => {
    const { ben, post, as } = await sharedPost(routesTaking(9).client);

    const response = await as(ben).post(`/api/posts/${post.id}/copy`, { startDate: '2026-11-02' });

    const trip = response.body as TripDto;
    expect(response.status).toBe(201);
    expect(trip.travelTimeSource).toBe('google-routes');
    expect(trip.days.flatMap((day) => day.stops.map((stop) => stop.travelMinutes))).toEqual([9, 9]);
  });

  // Mocked behavior: saving the new trip fails
  // Input: Ben copies Ava's post
  // Expected status code: 500
  // Expected behavior: no trip is created
  // Expected output: { error: "Internal server error" }
  test('Trip database write fails', async () => {
    const { ben, post, as } = await sharedPost();
    jest.spyOn(TripModel, 'create').mockImplementation(simulatedOutage);

    const response = await as(ben).post(`/api/posts/${post.id}/copy`, { startDate: '2026-11-02' });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(await TripModel.countDocuments({ userId: ben.userId })).toBe(0);
  });

  // Mocked behavior: the original post is no longer found after the copied post is read (deleted by another request)
  // Input: Ben copies Ava's post and shares his unchanged copy (so it is linked to hers); Ava copies Ben's post
  // Expected status code: 201
  // Expected behavior: Ava's new trip links to Ben's post, the one she copied, instead of the original that is gone
  // Expected output: a trip with copiedFrom { postId: Ben's post, authorId: Ben }
  test('The original post disappears while copying a linked copy', async () => {
    const { ava, ben, post, as } = await sharedPost();
    const bensTrip = (await as(ben).post(`/api/posts/${post.id}/copy`, { startDate: '2026-11-02' })).body as TripDto;
    const bensPost = (await as(ben).post('/api/posts', { tripId: bensTrip.id, rating: 4 })).body as PostDetailDto;
    const findById = PostModel.findById.bind(PostModel);
    jest.spyOn(PostModel, 'findById').mockImplementationOnce(findById).mockResolvedValueOnce(null);

    const response = await as(ava).post(`/api/posts/${bensPost.id}/copy`, { startDate: '2026-11-09' });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ startDate: '2026-11-09', copiedFrom: { postId: bensPost.id, authorId: ben.userId } });
    expect(bensPost.original?.postId).toBe(post.id);
  });
});
