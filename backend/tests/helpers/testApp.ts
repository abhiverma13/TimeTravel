import type { Express } from 'express';

import { ActivityService } from '../../src/activities/activityService';
import type { PlacesClient } from '../../src/activities/placesClient';
import { createApp } from '../../src/app';
import { AuthService } from '../../src/auth/authService';
import { createGoogleTokenVerifier, type GoogleTokenVerifier } from '../../src/auth/googleTokenVerifier';
import { UserModel } from '../../src/auth/userModel';
import { DEMO_VANCOUVER_PLACES } from '../../src/dev/demoVancouverPlaces';
import { DisruptionService } from '../../src/disruptions/disruptionService';
import type { WeatherClient } from '../../src/disruptions/weatherClient';
import { FriendService } from '../../src/friends/friendService';
import { GroupService } from '../../src/groups/groupService';
import { TripService } from '../../src/trips/tripService';
import type { RoutesClient } from '../../src/trips/routesClient';
import { TravelTimeService } from '../../src/trips/travelTimes';
import { groupTrips } from '../../src/trips/groupTrips';
import { scheduledVisitCheck } from '../../src/trips/visits';
import { NearbyService } from '../../src/nearby/nearbyService';
import { NotificationService } from '../../src/notifications/notificationService';
import { PostService } from '../../src/posts/postService';
import { LiveEvents } from '../../src/live/liveEvents';

export const TEST_JWT_SECRET = 'test-jwt-secret';
export const TEST_GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

export interface TestAppOptions {
  /** Replaces real Google token verification; defaults to the real verifier. */
  verifyGoogleToken?: GoogleTokenVerifier;
  /** Google Places client; defaults to none, as on a server without GOOGLE_PLACES_API_KEY. */
  placesClient?: PlacesClient;
  /** Google Routes client; defaults to none, so travel times are estimated. */
  routesClient?: RoutesClient;
  /** OpenWeather client; defaults to none, so only closures are checked. */
  weatherClient?: WeatherClient;
  /** Clock used for catalogue cache expiry, trip days and disruption checks. */
  now?: () => Date;
}

export interface TestApp {
  app: Express;
  authService: AuthService;
  activityService: ActivityService;
  groupService: GroupService;
  tripService: TripService;
  friendService: FriendService;
  postService: PostService;
  nearbyService: NearbyService;
  disruptionService: DisruptionService;
  liveEvents: LiveEvents;
  notificationService: NotificationService;
}

export function createTestApp(options: TestAppOptions = {}): TestApp {
  const authService = new AuthService(
    options.verifyGoogleToken ?? createGoogleTokenVerifier(TEST_GOOGLE_CLIENT_ID),
    TEST_JWT_SECRET,
  );
  const placesClient = options.placesClient ?? null;
  const liveEvents = new LiveEvents(options.now);
  const groupService = new GroupService(groupTrips, liveEvents);
  const activityService = new ActivityService(placesClient, scheduledVisitCheck(groupService), options.now);
  const tripService = new TripService(activityService, placesClient, groupService, new TravelTimeService(options.routesClient ?? null));
  const friendService = new FriendService(liveEvents);
  const postService = new PostService(tripService, friendService, liveEvents);
  const nearbyService = new NearbyService(groupService, tripService, liveEvents, options.now);
  const disruptionService = new DisruptionService(tripService, groupService, activityService, options.weatherClient ?? null, liveEvents, options.now);
  const notificationService = new NotificationService(liveEvents);
  return {
    app: createApp({
      authService,
      activityService,
      groupService,
      tripService,
      friendService,
      postService,
      nearbyService,
      disruptionService,
      notificationService,
    }),
    authService,
    activityService,
    groupService,
    tripService,
    friendService,
    postService,
    nearbyService,
    disruptionService,
    liveEvents,
    notificationService,
  };
}

/** Creates a user directly in the database and returns an Authorization header for them. */
export async function signedInUser(
  authService: AuthService,
  name = 'Test Traveller',
): Promise<{ userId: string; authorization: { Authorization: string } }> {
  const user = await UserModel.create({
    googleId: `google-${name.replace(/\s+/g, '-').toLowerCase()}`,
    email: `${name.replace(/\s+/g, '.').toLowerCase()}@example.com`,
    name,
  });
  const userId = user._id.toString();
  return { userId, authorization: { Authorization: `Bearer ${authService.createSessionToken(userId)}` } };
}

/** Pre-populates the Vancouver catalogue so no Google Places call is needed. */
export async function seedVancouver(activityService: ActivityService): Promise<void> {
  await activityService.importPlaces('Vancouver', DEMO_VANCOUVER_PLACES);
}
