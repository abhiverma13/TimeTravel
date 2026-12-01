# Testing

## 1. Change History

| **Change Date** | **Modified Sections** | **Rationale** |
| --------------- | --------------------- | ------------- |
| 2026-10-17 | All | First version for CP1: interface tests for the Auth & Profile Service, Activity & Review Service and Itinerary Engine, the NFR 1 test, and the Generate Itinerary end-to-end test design. |
| 2026-10-26 | 2.1.1 | Added the Group Service interfaces and group trips in the Itinerary Engine interfaces. |
| 2026-10-26 | 2.1.1, 3 | Added the adjust interface, Socket.io live updates, and the NFR 2 test with its log. |
| 2026-10-26 | 2.1.1 | Added trip options to the generate tests (Google Routes mocked and through the production client) and the `add` adjustment. |
| 2026-10-26 | 2.1.1 | Added the Friend Service interfaces. |
| 2026-10-26 | 2.1.1 | Added the Feed Service interfaces; copying is also tested with Google Routes mocked. |
| 2026-10-26 | 2.1.1 | Added the `visit` and `unvisit` adjustments and Socket.io location sharing. |
| 2026-10-26 | 2.1.1 | Added the Nearby Service interfaces. |
| 2026-10-26 | 2.1.1 | Added verified reviews and the reviews list interface. |
| 2026-10-26 | 2.1.1 | Added the suggestion interfaces, the disruption timer (OpenWeather and Places mocked and through the production clients) and the `suggestionAdded` push. |
| 2026-10-26 | 2.1.1, 2.3-2.5, 3, 4 | Added three unmocked tests and regenerated coverage, with uncovered lines now mapped to the TypeScript source. Added the NFR 3 test, and implemented the three end-to-end tests with their logs. |
| 2026-10-27 | 4.2 | The Generate Itinerary test's unknown lodging is now "no such place zzzz", because Google Places matched the old one to real Vancouver hotels. |
| 2026-11-02 | All | Shortened the wording after CP1 feedback, and renumbered the Generate Itinerary test steps to match the CP2 use case. |
| 2026-11-12 | 2.1, 2.5, 3, 4 | Renamed itineraries to trips in the interfaces, test files and end-to-end tests (`PlanTripTest`, `ViewAdjustTripTest`) to match the code. |
| 2026-11-12 | 2.1.1 | Added the tests for losing access to a group trip (`tripAccessLost`), which fix the peer review's major fault. |
| 2026-11-12 | 2.1.1 | Added the live event interfaces (`liveEvent`) for friends, groups, join requests, posts and suggestions. |
| 2026-11-12 | 2.1.1 | Added the Notification Service interfaces (`GET /api/notifications`, `POST /api/notifications/read`). |
| 2026-11-12 | 2.1.1 | Plan Trip's interface tests now check that every stop is on the 15-minute grid. |
| 2026-11-12 | 2.1.1 | The suggestion interface tests check the proposed day used for the preview, and Dismiss became Decline. |
| 2026-11-12 | 2.1.1 | Added the tests for copied trips joining their original's card, and for who took a trip. |
| 2026-11-12 | 2.1.1 | Added tests for the peer review's code-review fixes: Google unavailable at sign-in, reviews and joins sent twice at once, partial city searches, and a failed venue check. |
| 2026-11-12 | 2.1.1, 3, 4.2 | Added what the peer review's test review asked for: expired-session and 7-day-session tests, the order of the reviews list, `parsePort`, NFR 3 while Google fails, an app test timing NFR 2 on the phone, Plan Trip split into one test per scenario, a unique review per run, and comments on the unit tests. |
| 2026-11-12 | 2.3, 2.4, 2.5, 3.2 | Completed for CP3: new coverage screenshots and the reasons for every uncovered line, and this commit's NFR logs. The text coverage tables were removed, since they only repeated the screenshots. |
| 2026-11-12 | 3.2, 4.2 | The Android test logs come from the redesigned app: the tests find the same tags and labels, so none changed. |
| 2026-11-17 | 4.2 | Removed the Plan Trip test for an unknown lodging (7b): Google Places now matches its made-up lodging to a real place, so it failed against the deployed back-end. |
| 2026-11-17 | 2.1.1, 3, 4.2 | Added the tests of `DELETE /api/trips/:tripId`, renamed NFR 3 to Google Places cost, and made Cancel in Rate & Review a step of the main scenario, after CP2 feedback that it is not a failure. |
| 2026-11-17 | 2.1.2, 2.3, 2.4, 2.5, 3.2 | Recorded the back-end run on `d7fdffb`, the commit with Delete Trip: its coverage screenshots, the uncovered lines of `tripService.ts` (moved by the new code) and the NFR 1 and NFR 2 logs. |
| 2026-11-17 | 2.1.1, 4.2 | Fixed the links to the `DELETE /api/trips/:tripId` tests. The trip screen now shows a small "Live" tag, so the View & Adjust Trip test waits for it. |
| 2026-11-29 | 4 | Plan Trip is now Create Trip, after the final action items: the test class is `CreateTripTest`, the home button is tagged `homeCreateTrip`, and the log is from a new run. |
| 2026-11-29 | 2.5 | The session check moved to `src/auth/authenticate.ts` when the back-end's dependencies were made one-way; its uncovered line is the same. |
| 2026-11-29 | 2.1.1, 3.2 | Added the tests of `GET /api/activities/search`, the live place search, including that a repeated search does not call Google Places again for 7 days (NFR 3). |
| 2026-11-29 | 4.1, 4.2 | Added `BrowseSearchActivitiesTest`, so the end-to-end tests cover every use case of the Activities feature (Browse & Search Activities, with the live place search, and Rate & Review Activity), after the final action items; the Rate & Review log is from a new run. |
| 2026-11-29 | 4.1, 4.2 | Added `AddPlaceToTripTest` and `DeleteTripTest`, so the end-to-end tests cover every use case of the Trip planning feature (Create Trip, Add Place to Trip, Delete Trip), after the final action items. |
| 2026-11-29 | 4.1, 4.2 | Added `CreateGroupTest`, `JoinGroupTest`, `SetGroupPreferencesTest` and `LeaveGroupTest`, and how User B takes part in the two-user tests, after the final action items asked for end-to-end tests of every use case of the Groups feature. |
| 2026-11-29 | 4.1, 4.2 | Added `RemoveMemberTest` and `DeleteGroupTest`, so the end-to-end tests cover every use case of the Groups feature too; the View & Adjust Trip log is from a new run. |
| 2026-11-29 | 2.3, 2.4, 2.5 | New coverage screenshots, and a high-level explanation of the uncovered branches, after the final action items asked for 100% coverage or an explanation of what is left. |
| 2026-11-29 | 2.1.1, 2.5 | Added the tests of the four trip photo interfaces. The error handler's uncovered lines moved to 33-34. |
| 2026-11-29 | 2.3, 2.4, 2.5 | New coverage screenshots with the trip photos, whose code moved the uncovered lines of `tripService.ts` to 313, 535 and 542. |
| 2026-11-30 | 4.1, 4.2 | The use cases joined by "and" or "or" were split, so the end-to-end tests were too: `BrowseSearchActivitiesTest` became `BrowseActivitiesTest` and `SearchActivitiesTest`, `RateReviewActivityTest` became `RateActivityTest` and `ReviewActivityTest`, and `ViewAdjustTripTest` became `ViewTripTest` and `AdjustTripTest`, each checking the same steps as before. Their logs are from a new run. |

---

## 2. Back-end Test Specification: APIs

### 2.1. Locations of Back-end Tests and Instructions to Run Them

#### 2.1.1. Tests

| **Interface** | **Describe Group Location, No Mocks** | **Describe Group Location, With Mocks** | **Mocked Components** |
| --- | --- | --- | --- |
| **POST /api/auth/google** | [`backend/tests/no-mock/auth.test.ts#L18`](../backend/tests/no-mock/auth.test.ts#L18) | [`backend/tests/mock/auth.test.ts#L29`](../backend/tests/mock/auth.test.ts#L29) | Google Identity Services (token verification), User DB |
| **GET /api/users/me** | [`backend/tests/no-mock/auth.test.ts#L83`](../backend/tests/no-mock/auth.test.ts#L83) | [`backend/tests/mock/auth.test.ts#L194`](../backend/tests/mock/auth.test.ts#L194) | User DB |
| **PUT /api/users/me** | [`backend/tests/no-mock/auth.test.ts#L193`](../backend/tests/no-mock/auth.test.ts#L193) | [`backend/tests/mock/auth.test.ts#L216`](../backend/tests/mock/auth.test.ts#L216) | User DB |
| **GET /api/activities** | [`backend/tests/no-mock/activities.test.ts#L22`](../backend/tests/no-mock/activities.test.ts#L22) | [`backend/tests/mock/activities.test.ts#L46`](../backend/tests/mock/activities.test.ts#L46), [`#L201`](../backend/tests/mock/activities.test.ts#L222) (through the production Google Places client) | Google Places API, Activity DB |
| **GET /api/activities/search** | [`backend/tests/no-mock/placeSearch.test.ts#L18`](../backend/tests/no-mock/placeSearch.test.ts#L18) | [`backend/tests/mock/placeSearch.test.ts#L42`](../backend/tests/mock/placeSearch.test.ts#L42) | Google Places (Text Search), Activity DB, Place search DB |
| **POST /api/activities/:activityId/reviews** | [`backend/tests/no-mock/reviews.test.ts#L56`](../backend/tests/no-mock/reviews.test.ts#L56) | [`backend/tests/mock/reviews.test.ts#L28`](../backend/tests/mock/reviews.test.ts#L28) | Review DB, Activity DB, City catalogue DB |
| **GET /api/activities/:activityId/reviews** | [`backend/tests/no-mock/reviews.test.ts#L334`](../backend/tests/no-mock/reviews.test.ts#L334) | [`backend/tests/mock/reviews.test.ts#L180`](../backend/tests/mock/reviews.test.ts#L180) | Review DB |
| **POST /api/groups** | [`backend/tests/no-mock/groups.test.ts#L23`](../backend/tests/no-mock/groups.test.ts#L23) | [`backend/tests/mock/groups.test.ts#L25`](../backend/tests/mock/groups.test.ts#L25) | Group DB (invite-code collisions, write failures) |
| **GET /api/groups** | [`backend/tests/no-mock/groups.test.ts#L73`](../backend/tests/no-mock/groups.test.ts#L73) | [`backend/tests/mock/groups.test.ts#L78`](../backend/tests/mock/groups.test.ts#L78) | Group DB |
| **POST /api/groups/join** | [`backend/tests/no-mock/groups.test.ts#L116`](../backend/tests/no-mock/groups.test.ts#L116) | [`backend/tests/mock/groups.test.ts#L97`](../backend/tests/mock/groups.test.ts#L97) | Group DB |
| **GET /api/groups/:groupId** | [`backend/tests/no-mock/groups.test.ts#L226`](../backend/tests/no-mock/groups.test.ts#L226) | [`backend/tests/mock/groups.test.ts#L137`](../backend/tests/mock/groups.test.ts#L137) | Group DB |
| **PUT /api/groups/:groupId/members/me** | [`backend/tests/no-mock/groups.test.ts#L264`](../backend/tests/no-mock/groups.test.ts#L264) | [`backend/tests/mock/groups.test.ts#L156`](../backend/tests/mock/groups.test.ts#L156) | Group DB (member removed during the update) |
| **DELETE /api/groups/:groupId/members/:userId** | [`backend/tests/no-mock/groups.test.ts#L323`](../backend/tests/no-mock/groups.test.ts#L323) | [`backend/tests/mock/groups.test.ts#L176`](../backend/tests/mock/groups.test.ts#L176) | Group DB |
| **DELETE /api/groups/:groupId** | [`backend/tests/no-mock/groups.test.ts#L396`](../backend/tests/no-mock/groups.test.ts#L396) | [`backend/tests/mock/groups.test.ts#L198`](../backend/tests/mock/groups.test.ts#L198) | Trip DB |
| **POST /api/trips/generate** | [`backend/tests/no-mock/trips.test.ts#L38`](../backend/tests/no-mock/trips.test.ts#L38) | [`backend/tests/mock/trips.test.ts#L37`](../backend/tests/mock/trips.test.ts#L37), [`#L198`](../backend/tests/mock/trips.test.ts#L198) (Google Routes travel times, cache and failures), [`#L284`](../backend/tests/mock/trips.test.ts#L284) (through the production Google Routes client) | Google Places API (lodging lookup), Google Routes API, Trip DB |
| **GET /api/trips/:tripId** | [`backend/tests/no-mock/trips.test.ts#L410`](../backend/tests/no-mock/trips.test.ts#L410) | [`backend/tests/mock/trips.test.ts#L136`](../backend/tests/mock/trips.test.ts#L136) | Trip DB |
| **GET /api/trips** | [`backend/tests/no-mock/trips.test.ts#L459`](../backend/tests/no-mock/trips.test.ts#L459) | [`backend/tests/mock/trips.test.ts#L157`](../backend/tests/mock/trips.test.ts#L157) | Trip DB |
| **DELETE /api/trips/:tripId** | [`backend/tests/no-mock/deleteTrip.test.ts#L18`](../backend/tests/no-mock/deleteTrip.test.ts#L18) | [`backend/tests/mock/deleteTrip.test.ts#L20`](../backend/tests/mock/deleteTrip.test.ts#L20) | Trip DB |
| **POST /api/trips/:tripId/photos** | [`backend/tests/no-mock/tripPhotos.test.ts#L39`](../backend/tests/no-mock/tripPhotos.test.ts#L39) | [`backend/tests/mock/tripPhotos.test.ts#L41`](../backend/tests/mock/tripPhotos.test.ts#L41) | Trip photo DB |
| **GET /api/trips/:tripId/photos** | [`backend/tests/no-mock/tripPhotos.test.ts#L117`](../backend/tests/no-mock/tripPhotos.test.ts#L117) | [`backend/tests/mock/tripPhotos.test.ts#L59`](../backend/tests/mock/tripPhotos.test.ts#L59) | Trip photo DB |
| **GET /api/trips/:tripId/photos/:photoId** | [`backend/tests/no-mock/tripPhotos.test.ts#L153`](../backend/tests/no-mock/tripPhotos.test.ts#L153) | [`backend/tests/mock/tripPhotos.test.ts#L77`](../backend/tests/mock/tripPhotos.test.ts#L77) | Trip photo DB |
| **DELETE /api/trips/:tripId/photos/:photoId** | [`backend/tests/no-mock/tripPhotos.test.ts#L184`](../backend/tests/no-mock/tripPhotos.test.ts#L184) | [`backend/tests/mock/tripPhotos.test.ts#L95`](../backend/tests/mock/tripPhotos.test.ts#L95) | Trip photo DB |
| **POST /api/trips/:tripId/adjust** | [`backend/tests/no-mock/adjust.test.ts#L41`](../backend/tests/no-mock/adjust.test.ts#L41) | [`backend/tests/mock/adjust.test.ts#L32`](../backend/tests/mock/adjust.test.ts#L32) | Trip DB (a concurrent change saved first, write failure), Activity DB, live-update push |
| **Socket.io trip updates** | [`backend/tests/no-mock/tripSync.test.ts#L41`](../backend/tests/no-mock/tripSync.test.ts#L41) | [`backend/tests/mock/tripSync.test.ts#L22`](../backend/tests/mock/tripSync.test.ts#L22) | Trip DB (access check on subscribe) |
| **Socket.io location sharing** | [`backend/tests/no-mock/tripSync.test.ts#L150`](../backend/tests/no-mock/tripSync.test.ts#L150) | [`backend/tests/mock/tripSync.test.ts#L49`](../backend/tests/mock/tripSync.test.ts#L49) | User DB (looking up the sharer) |
| **Socket.io suggestions** | [`backend/tests/no-mock/tripSync.test.ts#L321`](../backend/tests/no-mock/tripSync.test.ts#L321) | [`backend/tests/mock/tripSync.test.ts#L78`](../backend/tests/mock/tripSync.test.ts#L78) | Suggestion push (a device that cannot be reached) |
| **Socket.io losing access to a group trip** | [`backend/tests/no-mock/tripSync.test.ts#L236`](../backend/tests/no-mock/tripSync.test.ts#L236) | [`backend/tests/mock/tripSync.test.ts#L104`](../backend/tests/mock/tripSync.test.ts#L104) | Trip access check (a traveller removed but still subscribed), membership push (a device that cannot be reached) |
| **Socket.io live events for friends** | [`backend/tests/no-mock/liveEvents.test.ts#L58`](../backend/tests/no-mock/liveEvents.test.ts#L58) | [`backend/tests/mock/liveEvents.test.ts#L17`](../backend/tests/mock/liveEvents.test.ts#L17) | Live event push (a device that cannot be reached), name lookup (the User DB fails) |
| **Socket.io live events for groups** | [`backend/tests/no-mock/liveEvents.test.ts#L107`](../backend/tests/no-mock/liveEvents.test.ts#L107) | Covered by the mocked tests for friends | None |
| **Socket.io live events for join requests** | [`backend/tests/no-mock/liveEvents.test.ts#L150`](../backend/tests/no-mock/liveEvents.test.ts#L150) | Covered by the mocked tests for friends | None |
| **Socket.io live events for posts** | [`backend/tests/no-mock/liveEvents.test.ts#L189`](../backend/tests/no-mock/liveEvents.test.ts#L189) | Covered by the mocked tests for friends | None |
| **Socket.io live events for suggestions** | [`backend/tests/no-mock/liveEvents.test.ts#L222`](../backend/tests/no-mock/liveEvents.test.ts#L222) | Covered by the mocked tests for friends | None |
| **GET /api/notifications** | [`backend/tests/no-mock/notifications.test.ts#L48`](../backend/tests/no-mock/notifications.test.ts#L48) | [`backend/tests/mock/notifications.test.ts#L19`](../backend/tests/mock/notifications.test.ts#L19) | Notification DB (reading, and storing a live event) |
| **POST /api/notifications/read** | [`backend/tests/no-mock/notifications.test.ts#L114`](../backend/tests/no-mock/notifications.test.ts#L114) | [`backend/tests/mock/notifications.test.ts#L60`](../backend/tests/mock/notifications.test.ts#L60) | Notification DB (marking read) |
| **GET /api/travellers** | [`backend/tests/no-mock/friends.test.ts#L37`](../backend/tests/no-mock/friends.test.ts#L37) | [`backend/tests/mock/friends.test.ts#L33`](../backend/tests/mock/friends.test.ts#L33) | User DB |
| **GET /api/travellers/:userId** | [`backend/tests/no-mock/friends.test.ts#L133`](../backend/tests/no-mock/friends.test.ts#L133) | [`backend/tests/mock/friends.test.ts#L51`](../backend/tests/mock/friends.test.ts#L51) | Friendship DB |
| **GET /api/friends** | [`backend/tests/no-mock/friends.test.ts#L186`](../backend/tests/no-mock/friends.test.ts#L186) | [`backend/tests/mock/friends.test.ts#L69`](../backend/tests/mock/friends.test.ts#L69) | Friendship DB |
| **POST /api/friends/requests** | [`backend/tests/no-mock/friends.test.ts#L236`](../backend/tests/no-mock/friends.test.ts#L236) | [`backend/tests/mock/friends.test.ts#L87`](../backend/tests/mock/friends.test.ts#L87) | Friendship DB (both travellers asking at the same moment, write failure) |
| **POST /api/friends/requests/:userId/accept** | [`backend/tests/no-mock/friends.test.ts#L292`](../backend/tests/no-mock/friends.test.ts#L292) | [`backend/tests/mock/friends.test.ts#L126`](../backend/tests/mock/friends.test.ts#L126) | Friendship DB |
| **DELETE /api/friends/:userId** | [`backend/tests/no-mock/friends.test.ts#L327`](../backend/tests/no-mock/friends.test.ts#L327) | [`backend/tests/mock/friends.test.ts#L145`](../backend/tests/mock/friends.test.ts#L145) | Friendship DB |
| **PUT /api/friends/privacy** | [`backend/tests/no-mock/friends.test.ts#L361`](../backend/tests/no-mock/friends.test.ts#L361) | [`backend/tests/mock/friends.test.ts#L164`](../backend/tests/mock/friends.test.ts#L164) | User DB |
| **POST /api/posts** | [`backend/tests/no-mock/posts.test.ts#L55`](../backend/tests/no-mock/posts.test.ts#L55) | [`backend/tests/mock/posts.test.ts#L54`](../backend/tests/mock/posts.test.ts#L54) | Post DB |
| **GET /api/posts** | [`backend/tests/no-mock/posts.test.ts#L144`](../backend/tests/no-mock/posts.test.ts#L144) | [`backend/tests/mock/posts.test.ts#L72`](../backend/tests/mock/posts.test.ts#L72) | Comment DB |
| **GET /api/posts/:postId** | [`backend/tests/no-mock/posts.test.ts#L238`](../backend/tests/no-mock/posts.test.ts#L238) | [`backend/tests/mock/posts.test.ts#L90`](../backend/tests/mock/posts.test.ts#L90) | Comment DB |
| **DELETE /api/posts/:postId** | [`backend/tests/no-mock/posts.test.ts#L275`](../backend/tests/no-mock/posts.test.ts#L275) | [`backend/tests/mock/posts.test.ts#L107`](../backend/tests/mock/posts.test.ts#L107) | Comment DB |
| **PUT /api/posts/:postId/like** | [`backend/tests/no-mock/posts.test.ts#L311`](../backend/tests/no-mock/posts.test.ts#L311) | [`backend/tests/mock/posts.test.ts#L125`](../backend/tests/mock/posts.test.ts#L125) | Post DB (post deleted while liking it) |
| **DELETE /api/posts/:postId/like** | [`backend/tests/no-mock/posts.test.ts#L345`](../backend/tests/no-mock/posts.test.ts#L345) | [`backend/tests/mock/posts.test.ts#L143`](../backend/tests/mock/posts.test.ts#L143) | Post DB |
| **GET /api/posts/:postId/comments** | [`backend/tests/no-mock/posts.test.ts#L365`](../backend/tests/no-mock/posts.test.ts#L365) | [`backend/tests/mock/posts.test.ts#L160`](../backend/tests/mock/posts.test.ts#L160) | Comment DB |
| **POST /api/posts/:postId/comments** | [`backend/tests/no-mock/posts.test.ts#L403`](../backend/tests/no-mock/posts.test.ts#L403) | [`backend/tests/mock/posts.test.ts#L177`](../backend/tests/mock/posts.test.ts#L177) | Comment DB |
| **DELETE /api/posts/:postId/comments/:commentId** | [`backend/tests/no-mock/posts.test.ts#L434`](../backend/tests/no-mock/posts.test.ts#L434) | [`backend/tests/mock/posts.test.ts#L194`](../backend/tests/mock/posts.test.ts#L194) | Comment DB |
| **POST /api/posts/:postId/copy** | [`backend/tests/no-mock/posts.test.ts#L472`](../backend/tests/no-mock/posts.test.ts#L472) | [`backend/tests/mock/posts.test.ts#L213`](../backend/tests/mock/posts.test.ts#L213) | Google Routes API, Trip DB |
| **POST /api/posts for a copied trip** | [`backend/tests/no-mock/mergedPosts.test.ts#L45`](../backend/tests/no-mock/mergedPosts.test.ts#L45) | [`backend/tests/mock/mergedPosts.test.ts#L34`](../backend/tests/mock/mergedPosts.test.ts#L34) | Post DB (looking up the original) |
| **GET /api/posts/:postId/takers** | [`backend/tests/no-mock/mergedPosts.test.ts#L149`](../backend/tests/no-mock/mergedPosts.test.ts#L149) | [`backend/tests/mock/mergedPosts.test.ts#L55`](../backend/tests/mock/mergedPosts.test.ts#L55) | Post DB (reading the linked copies) |
| **PUT /api/nearby/trips/:tripId** | [`backend/tests/no-mock/nearby.test.ts#L52`](../backend/tests/no-mock/nearby.test.ts#L52) | [`backend/tests/mock/nearby.test.ts#L75`](../backend/tests/mock/nearby.test.ts#L75) | Trip DB |
| **GET /api/nearby/trips** | [`backend/tests/no-mock/nearby.test.ts#L110`](../backend/tests/no-mock/nearby.test.ts#L110) | [`backend/tests/mock/nearby.test.ts#L41`](../backend/tests/mock/nearby.test.ts#L41) | Trip DB, Group DB (a group deleted while listing) |
| **POST /api/nearby/trips/:tripId/requests** | [`backend/tests/no-mock/nearby.test.ts#L194`](../backend/tests/no-mock/nearby.test.ts#L194) | [`backend/tests/mock/nearby.test.ts#L92`](../backend/tests/mock/nearby.test.ts#L92) | Join request DB |
| **GET /api/nearby/requests** | [`backend/tests/no-mock/nearby.test.ts#L247`](../backend/tests/no-mock/nearby.test.ts#L247) | [`backend/tests/mock/nearby.test.ts#L109`](../backend/tests/mock/nearby.test.ts#L109) | Join request DB |
| **POST /api/nearby/requests/:requestId/accept** | [`backend/tests/no-mock/nearby.test.ts#L287`](../backend/tests/no-mock/nearby.test.ts#L287) | [`backend/tests/mock/nearby.test.ts#L126`](../backend/tests/mock/nearby.test.ts#L126) | Group DB (the group fills up first) |
| **POST /api/nearby/requests/:requestId/decline** | [`backend/tests/no-mock/nearby.test.ts#L345`](../backend/tests/no-mock/nearby.test.ts#L345) | [`backend/tests/mock/nearby.test.ts#L146`](../backend/tests/mock/nearby.test.ts#L146) | Join request DB |
| **GET /api/suggestions** | [`backend/tests/no-mock/suggestions.test.ts#L43`](../backend/tests/no-mock/suggestions.test.ts#L43) | [`backend/tests/mock/suggestions.test.ts#L172`](../backend/tests/mock/suggestions.test.ts#L172) | Suggestion DB |
| **POST /api/suggestions/:suggestionId/accept** | [`backend/tests/no-mock/suggestions.test.ts#L130`](../backend/tests/no-mock/suggestions.test.ts#L130) | [`backend/tests/mock/suggestions.test.ts#L202`](../backend/tests/mock/suggestions.test.ts#L202) | Trip DB (a change saved at the same moment), Suggestion DB |
| **POST /api/suggestions/:suggestionId/decline** | [`backend/tests/no-mock/suggestions.test.ts#L193`](../backend/tests/no-mock/suggestions.test.ts#L193) | [`backend/tests/mock/suggestions.test.ts#L238`](../backend/tests/mock/suggestions.test.ts#L238) | Suggestion DB |
| **Disruption timer: checkActiveTrips()** | [`backend/tests/no-mock/suggestions.test.ts#L215`](../backend/tests/no-mock/suggestions.test.ts#L215) | [`backend/tests/mock/suggestions.test.ts#L63`](../backend/tests/mock/suggestions.test.ts#L63), [`#L254`](../backend/tests/mock/suggestions.test.ts#L275) (through the production OpenWeather and Places clients) | OpenWeather API, Google Places API (business status), Suggestion DB |
| **GET /health** | [`backend/tests/no-mock/health.test.ts#L10`](../backend/tests/no-mock/health.test.ts#L10) | [`backend/tests/mock/health.test.ts#L11`](../backend/tests/mock/health.test.ts#L11) | MongoDB connection state |

The tests without mocks run against a real in-memory MongoDB (`backend/tests/helpers/testDatabase.ts`) preloaded with the Vancouver catalogue, so they need no Google Places key. The engine's scheduling core also has unit tests in [`backend/tests/unit/`](../backend/tests/unit/), including a comparison against a brute-forced optimum.

#### 2.1.2. Commit Hash Where Tests Run

`d7fdffb54ce389ce557ae72739053926795432b6`

#### 2.1.3. Explanation on How to Run the Tests

1. **Clone the repository** and install the back-end dependencies (Node.js 22 and npm 10; Docker is not needed):
   ```
   git clone https://github.com/abhiverma13/TimeTravel.git
   cd TimeTravel/backend
   npm ci
   ```
2. **Run the interface tests** (with mocks, without mocks and combined, each with coverage) from the repository root:
   ```
   ./scripts/run-backend-interface-tests.sh      # or .\scripts\run-backend-interface-tests.ps1 on Windows
   ```
3. **Run the NFR tests**:
   ```
   ./scripts/run-backend-nfr-tests.sh            # or .\scripts\run-backend-nfr-tests.ps1 on Windows
   ```
4. **Run everything** (interface, unit and NFR tests): `cd backend && npm test`.

The first run downloads a MongoDB binary (about 1 minute). Coverage reports go to `backend/coverage/mock`, `backend/coverage/no-mock` and `backend/coverage/interface`.

### 2.2. GitHub Actions Configuration Location

[`.github/workflows/backend-tests.yml`](../.github/workflows/backend-tests.yml): on every push and pull request to `main`, it type-checks the back-end, runs the interface (with coverage), unit and NFR tests, and uploads the coverage reports.

### 2.3. Jest Coverage Report Screenshots With Mocks

![Coverage with mocks](images/coverage_mock.png)

### 2.4. Jest Coverage Report Screenshots Without Mocks

![Coverage without mocks](images/coverage_no_mock.png)

Without mocks, the external service clients are not reached: Google Places (`placesClient.ts`), Google Routes (`routesClient.ts` and the routed part of `travelTimes.ts`), OpenWeather (`weatherClient.ts` and the forecast checks in `disruptionService.ts`), and successful Google token verification. Real calls need API keys and a real Google ID token, so the tests with mocks cover these paths and database failures.

"Uncovered Line #s" refers to lines of the TypeScript source (source maps are on in the back-end `tsconfig.json`).

### 2.5. Jest Coverage Report Screenshots With and Without Mocks Combined

![Coverage with and without mocks](images/coverage_interface.png)

**Why the combined coverage is below 100%:**

- **`src/config/env.ts` (0%)**: reads the environment variables once at start-up and is imported only by `src/index.ts`, which is excluded from coverage. The tests build the app with explicit configuration (`backend/tests/helpers/testApp.ts`) so they do not depend on a developer's `.env`. Its one piece of logic, `parsePort`, has unit tests ([`backend/tests/unit/env.test.ts`](../backend/tests/unit/env.test.ts)).
- **`src/db/tripRename.ts` lines 16, 20-22 and 30-31**: moving data stored before CP3 (the `itineraries` collection and `itineraryId` fields) to the new names. The interface tests start from an empty database, which has nothing to move; the unit tests cover it with old data ([`backend/tests/unit/tripRename.test.ts`](../backend/tests/unit/tripRename.test.ts)), and it ran on the CP2 database (17 trips moved).
- **`src/trips/tripService.ts` line 313**: a guard for a planned stop whose activity is not a candidate. The engine schedules only its candidates, so this cannot happen; the guard exists because `Map.get` may return `undefined`.
- **`src/trips/tripService.ts` lines 535 and 542, and `src/trips/dayRepair.ts` line 163**: a disruption proposal is dropped if the stop left the day between the timer's check and the proposal (a simultaneous edit), or if the rest of the day no longer fits without it (line 163, surfaced as line 528). Removing a stop from a feasible day keeps it feasible whenever travel times obey the triangle inequality, which the offline estimate and the cached Routes times do.
- **`src/trips/dayRepair.ts` line 223**: the tie-break when two ways of making room on a full day drop stops of exactly the same value; the one with less travel wins. A tie needs two places with the same rating, rating count and interests.
- **`src/trips/engine/adjust.ts` line 18**: during a re-plan, a reordering ends the day sooner and the freed time goes to another activity. Greedy insertion already places each stop at the least travel, so the short test days never improve by reordering; the engine's unit tests cover the reorder step ([`backend/tests/unit/localSearch.test.ts`](../backend/tests/unit/localSearch.test.ts) and [`backend/tests/unit/dayRepair.test.ts`](../backend/tests/unit/dayRepair.test.ts)).
- **`src/sync/tripSync.ts` lines 148, 178, 182, 190 and 196**: `.catch` handlers on Socket.io calls (joining and leaving rooms, subscribing, sharing a location). Subscribing and sharing catch their own errors (tested with mocks), and joining or leaving a room cannot fail with the in-memory adapter, so these only log an unexpected bug instead of letting an unhandled rejection stop the server.
- **`src/nearby/nearbyService.ts` (one function)**: the constructor's default clock. The tests inject their own clock (`backend/tests/helpers/testApp.ts`) so dates are predictable.
- **`src/middleware/errorHandler.ts` lines 33-34**: passes an error to Express's default handler if a response was partly sent. No route writes before failing, so this is unreachable through the API; it follows the Express documentation's error-handling pattern.
- **`src/auth/authenticate.ts` line 28**: rejects a protected route reached without the session middleware. Every protected router installs `requireSession`, so this is a defensive check.

**Uncovered branches (88.8% combined).** Besides the lines above, 117 of 1048 branches are not taken by the interface tests. They are of four kinds:

- **Fallbacks the type checker asks for.** The back-end compiles with `strict` and `noUncheckedIndexedAccess`, so reading a map entry, a split of "HH:MM" or an optional field needs a default (`?? 0`, `?? ''`, or `= 0` when destructuring) even where the value is always there: a tag the code itself put in the map, a time the request already validated, a travel mode from a fixed list (for example `tripCalendar.ts` line 23, `travelTimes.ts` lines 90 and 105, `routesClient.ts` line 70, `interests.ts` line 85). No request can make them run. The unit tests cover those a direct call can reach: Google responses without their optional fields, a community score without verified reviews, and a token that names no user ([`backend/tests/unit/`](../backend/tests/unit/)).
- **Records that disappear during a request.** Some services read a traveller, group, trip or post, then read it again or read its owner. If another request deletes it in between, they fall back to "Former traveller", an empty name or the record they already have instead of failing (for example `nearbyService.ts`, `postService.ts` lines 256 and 332, `groupService.ts` lines 278 and 312, `liveEvents.ts` line 64). Reaching them needs two requests interleaved at one exact point.
- **The planner's rare cases.** In `dayRepair.ts`, `planner.ts` and `tripService.ts`: ties between equally good options, a day with no room even after dropping stops, and a stop that leaves the candidates while its day is repaired. The engine's unit tests run the algorithm directly ([`dayRepair.test.ts`](../backend/tests/unit/dayRepair.test.ts), [`localSearch.test.ts`](../backend/tests/unit/localSearch.test.ts), [`tripEngine.test.ts`](../backend/tests/unit/tripEngine.test.ts)); through the API, the test cities never produce these combinations.
- **Start-up and data-move code** (`env.ts`, `tripRename.ts`), explained above.

---

## 3. Tests of Non-Functional Requirements

### 3.1. Test Locations in Git

| **Non-Functional Requirement** | **Location in Git** |
| --- | --- |
| **NFR 1: Trip generation time** | [`backend/tests/nfr/tripGenerationTime.test.ts`](../backend/tests/nfr/tripGenerationTime.test.ts) |
| **NFR 2: Live update latency** | [`backend/tests/nfr/liveUpdateLatency.test.ts`](../backend/tests/nfr/liveUpdateLatency.test.ts) |
| **NFR 2: Live update latency, on the phone** | [`frontend/app/src/androidTest/java/com/example/cpen321application/nfr/LiveUpdateRenderTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/nfr/LiveUpdateRenderTest.kt) |
| **NFR 3: Google Places cost** | [`backend/tests/nfr/placesUsage.test.ts`](../backend/tests/nfr/placesUsage.test.ts) |

### 3.2. Test Verification and Logs

- **NFR 1: Trip generation time**

  - **Verification:** The test loads the 30-activity Vancouver catalogue plus 30 synthetic downtown activities, so pruning keeps the maximum of 40 candidates. It sends 20 consecutive `POST /api/trips/generate` requests for a 5-day trip (08:00 to 21:00, packed pace, all interests) through the real Express app and an in-memory MongoDB, times each from send to response, and asserts that the 95th percentile is under 3,000 ms. It also checks that every response is 201 with 5 days and that the engine saw 40 candidates.
  - **Log Output**
    ```
    ==> Running backend NFR tests (tests/nfr/) ...
      console.info
        NFR trip generation: 20 runs, 5 days, 40 candidates, 31 stops
        p50 1086 ms, p95 1346 ms, max 1605 ms (limit 3000 ms)

    Test Suites: 1 passed, 1 total
    Tests:       1 passed, 1 total
    ==> Backend NFR tests finished.
    ```

- **NFR 2: Live update latency**

  - **Verification:** The test creates a 4-member group with a 3-day packed Vancouver trip, serves the app and its Socket.io hub on a local port, and subscribes the other three members. The owner sends 20 adjustments, alternating the cheapest (lock or unlock a stop) and the most expensive (re-plan a day). For each, it times every member from the request to receiving `tripUpdated`, which includes the re-plan, the database write and the push. All 60 deliveries must take under 2,000 ms.
  - **Log Output**
    ```
    ==> Running backend NFR tests (tests/nfr/) ...
      console.info
        NFR live update latency: 20 adjustments x 3 other members = 60 deliveries
        p50 119 ms, p95 214 ms, max 251 ms (limit 2000 ms)
    ```
  - **Verification on the phone:** the back-end test stops when the update reaches the device; the app test times the rest. With a 2-day Vancouver trip open and live on the emulator, it removes the first stop through the REST API with the same session (as another member's device would; the app only hears of it over Socket.io), and times from sending the change until the stop is gone from the screen, asserting at most 2,000 ms. Run it with `./scripts/run-frontend-nfr-tests.sh`.
  - **Log Output (phone)**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.nfr.LiveUpdateRenderTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner

    com.example.cpen321application.nfr.LiveUpdateRenderTest:.

    Time: 14.861

    OK (1 test)

    $ adb logcat -d -s NFR:I
    I NFR     : Live update on screen after 191 ms (limit 2000 ms)
    ```

- **NFR 3: Google Places cost**

  - **Verification:** The test runs the real Express app and an in-memory MongoDB with a fake Google Places client that counts every call, and a clock the test moves forward. For 6 days, two travellers search Vancouver four times a day and generate a 2-day trip once a day. The clock then passes 7 days for one more search, and a final trip is generated with a lodging. The test asserts 7 text searches (one per interest tag) for the first search, none over the 6 days, 7 for the refresh after 7 days, and exactly 1 for the lodging, and that every request succeeds. A second test covers an outage: the week runs out while Google fails, so the first search tries once (7 calls) and is served the stored catalogue; 20 more searches over the next 50 minutes make no calls; an hour after the failed try, Google is asked again and the city is fresh for another week. The live place search has the same 7-day bound: its mocked interface tests ([`backend/tests/mock/placeSearch.test.ts`](../backend/tests/mock/placeSearch.test.ts)) check that the same search a day later, in any case or spacing, makes no call, and that a search 7 days later makes one.
  - **Log Output**
    ```
    ==> Running backend NFR tests (tests/nfr/) ...
      console.info
        NFR Places usage: 7 calls for the first fetch; 0 more over 6 days of 24 searches and 6 generations; 7 for the refresh after 7 days; 1 for a lodging lookup
        NFR Places usage during an outage: 7 calls for the failed refresh; 0 over the next 20 searches in 50 minutes; 7 for the retry an hour later

    Test Suites: 3 passed, 3 total
    Tests:       4 passed, 4 total
    ==> Backend NFR tests finished.
    ```

---

## 4. Front-end Test Specification

### 4.1. Location in Git of Front-end Test Suite:

[`frontend/app/src/androidTest/java/com/example/cpen321application/e2e/`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/)

There is one test class per use case. They cover every use case of three features: **Activities** (Browse Activities, Search Activities, Rate Activity, Review Activity), **Trip planning** (Create Trip, Add Place to Trip, Delete Trip) and **Groups** (Create Group, Join Group, Set Group Preferences, Leave Group, Remove Member, Delete Group, View Trip, Adjust Trip). Shared steps (waiting for the back-end, picking dates and times, scrolling) are in [`androidTest/.../testing/E2eTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/testing/E2eTest.kt), outside the `e2e` folder so the course script does not run it as a test.

The tests find elements by stable test tags ([`ui/common/TestTags.kt`](../frontend/app/src/main/java/com/example/cpen321application/ui/common/TestTags.kt)), so they depend on wording only where they check it. As the course requires, each test starts on the home screen signed in and runs against the real back-end without mocks. Each test creates the trips it needs, and dates are computed from the day it runs.

**How to run them**: start the back-end and the emulator, run `./scripts/run-frontend-e2e-tests.sh` (or `.\scripts\run-frontend-e2e-tests.ps1` on Windows) from the repository root, sign in when prompted, and press Enter. The script runs `:app:connectedDebugAndroidTest` for every class in `e2e`. To run one test, use Android Studio or, with both APKs installed, `adb shell am instrument -w -e class com.example.cpen321application.e2e.<TestClass> com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner`, which captured the logs below (Pixel 9 emulator, Android 16).

**User B.** Join Group and Leave Group need a group another traveller owns, and Remove Member needs another traveller to join. As the course allows for two-user use cases, the tests act as User A, and User B's steps are done by hand:

1. On a second phone or emulator, sign in to TimeTravel with another Google account (User B).
2. In Groups, tap "Create a group", name it (for example "Crew B"), and note its invite code.
3. Run the tests with that code: `USER_B_INVITE_CODE=<code> ./scripts/run-frontend-e2e-tests.sh` (in PowerShell, `$env:USER_B_INVITE_CODE = '<code>'` before `.\scripts\run-frontend-e2e-tests.ps1`), or add `-e userBInviteCode <code>` to `adb shell am instrument`.
4. While `RemoveMemberTest` runs, the emulator shows a new group, "Removal &lt;number&gt;", with its invite code (also written to logcat under `TimeTravelE2E`). On User B's device, tap "Join with a code" and enter it within 3 minutes.

Without the code, the tests that need User B are skipped; the others run as usual.

### 4.2. Tests

- **Use Case: Create Trip** ([formal specification](Requirements_and_Design.md#uc3)): [`CreateTripTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/CreateTripTest.kt)

  The scenario is split into five tests, one for the main success scenario and one for each failure scenario the phone can trigger, so a failure points at one step: `refusesATripWithoutADestination` (3a), `refusesATripWithoutDates` (3b), `refusesATripLongerThanSevenDays` (3c), `refusesADayShorterThanTwoHours` (4a) and `generatesADayByDayPlanAfterTheArrival` (3 to 7). Each starts on the home screen and opens the Trip Builder (steps 1 and 2).

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. The organizer taps "Create a trip" on the home screen. | Click the node tagged `homeCreateTrip`. |
    | 2. The app shows the Trip Builder, with the destination and interests prefilled from the organizer's profile. | Check the node tagged `tripCityField` is displayed. Check the button tagged `generateButton` with text "Generate trip" is displayed. |
    | 3a. The destination is empty. | Clear `tripCityField`. Click `generateButton`. |
    | 3a1. The app shows "Enter a destination city." and does not generate. | Check `tripError` has text "Enter a destination city.". Check the Trip Builder is still displayed. |
    | 3b. No dates are chosen. | Type "Vancouver" in `tripCityField`. Click `generateButton`. |
    | 3b1. The app shows "Choose your trip dates." and does not generate. | Check `tripError` has text "Choose your trip dates.". |
    | 3c. The trip is longer than 7 days. | Click `tripDatesButton`. Choose a start date and an end date 8 days later. Click "Done". Click `generateButton`. |
    | 3c1. The app shows "Trips can be at most 7 days." and does not generate. | Check `tripError` has text "Trips can be at most 7 days.". |
    | 3. The organizer enters the destination city and chooses the trip's first and last day. | Click `tripDatesButton`. Choose a start date 7 days from today and an end date 9 days from today. Click "Done". Check `tripDatesButton` shows "3 days". |
    | 4a. The day ends less than 2 hours after it starts. | Open the "Start" dropdown and choose 17:00. Click `generateButton`. |
    | 4a1. The app shows "Your day must end at least 2 hours after it starts." and does not generate. | Check `tripError` has text "Your day must end at least 2 hours after it starts.". Open the "Start" dropdown and choose 09:00. |
    | 4. The organizer optionally changes the daily times, arrival and departure, lodging, interests and pace. | Open the "Arrive" dropdown and choose 13:00. Click the "Museums" chip. Click the "Relaxed" segment. |
    | 6. The organizer taps "Generate trip". | Click `generateButton`. |
    | 7. The system ranks and schedules the city's activities into each day. | Wait until a node tagged `tripDay` is displayed (up to 10 s). |
    | 8. The app shows a day-by-day timeline. | Wait until a stop's "HH:MM to HH:MM" line (inside a node tagged `tripStop`) is displayed. Check the first day's first stop starts at or after 13:00. Scroll the timeline to the text "Back at lodging by", then to the headings "Day 1 of 3", "Day 2 of 3" and "Day 3 of 3". |

    Failure scenarios 7a (no activities for the city) and 7f (TimeTravel unreachable) need a city without activities or a stopped back-end, so they are verified manually; the front-end tests run against the real deployed back-end without mocks. Failure scenario 7b (the lodging cannot be found) has no app test: Google Places matches made-up lodging names to real places (on 2026-11-17 it matched "no such place zzzz" to a Dollar Tree in Vancouver), so no input triggers it reliably on the real back-end.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.CreateTripTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 21:04:31.199 I TestRunner: run started: 5 tests
    11-29 21:04:50.086 I TestRunner: finished: refusesATripWithoutADestination(com.example.cpen321application.e2e.CreateTripTest)
    11-29 21:05:18.361 I TestRunner: finished: generatesADayByDayPlanAfterTheArrival(com.example.cpen321application.e2e.CreateTripTest)
    11-29 21:05:29.440 I TestRunner: finished: refusesATripLongerThanSevenDays(com.example.cpen321application.e2e.CreateTripTest)
    11-29 21:05:36.742 I TestRunner: finished: refusesATripWithoutDates(com.example.cpen321application.e2e.CreateTripTest)
    11-29 21:05:48.774 I TestRunner: finished: refusesADayShorterThanTwoHours(com.example.cpen321application.e2e.CreateTripTest)
    11-29 21:05:48.846 I TestRunner: run finished: 5 tests, 0 failed, 0 ignored
    ```

- **Use Case: Add Place to Trip** (use case 10 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`AddPlaceToTripTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/AddPlaceToTripTest.kt)

  Two tests. Each first reads Vancouver's best-rated place in Explore and creates a two-day Vancouver trip 21 days ahead with that place marked: Avoid in `addsAPlaceToADayOfATrip`, so the plan leaves it out, and Must-see in `refusesAPlaceAlreadyInTheTrip` (3a), so the plan has it.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On a place's card in Explore, the traveller taps Add to trip. | Click `tabExplore`, search "Vancouver", and click the `addToTripButton` on the card of the best-rated place. |
    | 2. The app lists the traveller's trips to the city. | Wait until "Add &lt;place&gt;" and an `addTripChoice` with the text "Vancouver, &lt;first day&gt; to &lt;last day&gt;" are displayed. |
    | 3. The traveller chooses the trip, then a day. | Click the newest such `addTripChoice`. Click the `addDayChoice` of the first day. |
    | 4. The system adds the place where it adds the least travel; on a full day, the lowest-ranked unlocked stops make room. | Wait until the confirmation "Added &lt;place&gt; to your Vancouver trip" is displayed. |
    | 5. The trip shows the place on that day. | Click `tabTrips` and open the newest trip. Scroll the timeline to &lt;place&gt; and check it is displayed. |
    | 3a. The place is already in the trip. | (In `refusesAPlaceAlreadyInTheTrip`.) Steps 1 to 3 as above. |
    | 3a1. The app shows "That place is already in this trip" and the trip is unchanged. | Wait until "That place is already in this trip" is displayed. Click "Cancel". |

    Failure scenario 2a (the traveller has no trip to the city) needs a second city the test account has no trip to. Explore loads a new city only through Google Places, which the local back-end used for these runs does not have, so it is checked by hand on the deployed back-end as part of the release checks.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.AddPlaceToTripTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 21:56:53.253 I TestRunner: run started: 2 tests
    11-29 21:57:17.355 I TestRunner: finished: refusesAPlaceAlreadyInTheTrip(com.example.cpen321application.e2e.AddPlaceToTripTest)
    11-29 21:57:33.436 I TestRunner: finished: addsAPlaceToADayOfATrip(com.example.cpen321application.e2e.AddPlaceToTripTest)
    11-29 21:57:33.456 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Delete Trip** (use case 11 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`DeleteTripTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/DeleteTripTest.kt)

  Two tests. Each first creates a one-day Vancouver trip on a day no other test uses (30 and 31 days ahead), so the trip cards for that day are this test's.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On one of their trips in the recent trips, the traveller who planned it taps the delete button. | On the home screen, click the `deleteTrip` button of the newest `recentTrip` for that day. |
    | 2. The app asks "Delete trip?", naming the city and dates. | Wait until "Delete trip?" is displayed. Check "Delete your Vancouver trip" is displayed. |
    | 2a. The traveller taps Cancel. | (In `cancelKeepsTheTrip`.) Click "Cancel". |
    | 2a1. The dialog closes and the trip stays. | Wait until "Delete trip?" is gone. Check the number of trip cards for that day is unchanged. |
    | 3. The traveller taps Delete. | Click `confirmButton`. |
    | 4. The system deletes the trip, for every member of its group, and the app removes it from the list. | Wait until "Delete trip?" is gone and there is one trip card fewer for that day. |

    A member who did not plan a group trip has no delete button (the back-end refuses with 403); showing that needs a second account, so the back-end interface tests cover it.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.DeleteTripTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 21:57:36.733 I TestRunner: run started: 2 tests
    11-29 21:57:51.456 I TestRunner: finished: cancelKeepsTheTrip(com.example.cpen321application.e2e.DeleteTripTest)
    11-29 21:57:58.916 I TestRunner: finished: deletesATripTheyPlanned(com.example.cpen321application.e2e.DeleteTripTest)
    11-29 21:57:58.931 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Browse Activities** ([formal specification](Requirements_and_Design.md#uc1)): [`BrowseActivitiesTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/BrowseActivitiesTest.kt)

  Three tests, each starting on the home screen: `listsACitysActivitiesBestFirst` (1 to 5), `filtersByOneInterest` (3 with an interest) and `refusesAnEmptyCity` (3a).

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. The traveller taps Explore in the bottom navigation bar. | Click the tab tagged `tabExplore`. |
    | 2. The app shows a city field, a Search button and interest filters. | Check `exploreCityField`, `exploreSearchButton` and the "All" filter are displayed. |
    | 3a. The city field is empty. | Clear `exploreCityField`. Click `exploreSearchButton`. |
    | 3a1. The app shows "Enter a city to explore." and does not search. | Wait until `exploreError` is displayed. Check "Enter a city to explore." is displayed. |
    | 3. The traveller enters a city, optionally selects an interest filter, and taps Search. | Replace the text in `exploreCityField` with "Vancouver" and click `exploreSearchButton`. In `filtersByOneInterest`, then click the "Museums" filter. |
    | 4. The system loads the city's activities. | Wait until a node tagged `activityCard` is displayed (up to 25 s). |
    | 5. The app lists the activities, best community score first. | Check "Best-rated in Vancouver" is displayed, and the score stickers of the cards shown never increase from top to bottom. In `filtersByOneInterest`, check every card shown has the "Museums" chip. |

    Failure scenarios 4a and 4b (Google Places cannot be reached), 4c (TimeTravel cannot be reached) and 5a (a city with no activities: Google Places finds some for any real city) need Google Places or the back-end to fail, which tests against the real back-end cannot cause. The back-end interface tests cover them with mocks.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.BrowseActivitiesTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:09:12.477 I TestRunner: run started: 3 tests
    12-01 03:09:32.577 I TestRunner: finished: listsACitysActivitiesBestFirst(com.example.cpen321application.e2e.BrowseActivitiesTest)
    12-01 03:09:41.247 I TestRunner: finished: refusesAnEmptyCity(com.example.cpen321application.e2e.BrowseActivitiesTest)
    12-01 03:09:51.147 I TestRunner: finished: filtersByOneInterest(com.example.cpen321application.e2e.BrowseActivitiesTest)
    12-01 03:09:51.174 I TestRunner: run finished: 3 tests, 0 failed, 0 ignored
    ```

- **Use Case: Search Activities** (use case 6 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`SearchActivitiesTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/SearchActivitiesTest.kt)

  Two tests, each starting from Vancouver's activities in Explore (Browse Activities, steps 1 to 5): `searchesPlacesByName` (1 to 3) and `saysWhenNoPlaceMatches` (3a).

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. The traveller types at least 3 characters in "Search places in &lt;city&gt;". | Replace the text in `explorePlaceSearch` with "park". |
    | 2. The system finds the city's places whose name contains the text, and asks Google Places for it unless the same search was made for this city in the last 7 days. New places within 50 km of the city join the city. | Wait until `explorePlaceResults` is displayed (up to 25 s). |
    | 3. The app lists the places under "Places matching "&lt;text&gt;"". Clearing the search shows the best-rated list again. | Check a card shown contains "park". Clear `explorePlaceSearch`. Wait until "Best-rated in Vancouver" is displayed. |
    | 3a. No place matches. | Replace the text in `explorePlaceSearch` with "zzqqxx". |
    | 3a1. The app shows "No places match "&lt;text&gt;" in &lt;city&gt;." | Wait until "No places match "zzqqxx" in Vancouver." is displayed (up to 25 s). |

    When Google Places cannot be reached, the system searches only the places it already knows; tests against the real back-end cannot cause that, so the back-end interface tests cover it with mocks.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.SearchActivitiesTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:09:56.370 I TestRunner: run started: 2 tests
    12-01 03:10:25.027 I TestRunner: finished: searchesPlacesByName(com.example.cpen321application.e2e.SearchActivitiesTest)
    12-01 03:10:34.931 I TestRunner: finished: saysWhenNoPlaceMatches(com.example.cpen321application.e2e.SearchActivitiesTest)
    12-01 03:10:34.952 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Rate Activity** ([formal specification](Requirements_and_Design.md#uc2)): [`RateActivityTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/RateActivityTest.kt)

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On an activity's card in Explore & review, the traveller taps Rate. | Click the tab tagged `tabExplore`. Replace the text in `exploreCityField` with "Vancouver" and click `exploreSearchButton`. Wait until a node tagged `activityCard` is displayed (up to 25 s) and read the first card's activity name. Click the first `rateButton`. |
    | 2. The app opens a rating dialog with five stars, a review field and optional tags. Submit is disabled. | Check the text "Rate &lt;activity&gt;" is displayed. Check `submitRatingButton` is not enabled. |
    | 2. Cancel closes the dialog without saving. | Click "Cancel". Wait until `submitRatingButton` no longer exists. Click the first `rateButton` again. |
    | 3. The traveller selects a star rating. Submit becomes enabled. | Click `ratingStar4`. Check `submitRatingButton` is enabled. |
    | 4. The traveller optionally selects tags, then taps Submit. | Click the "Morning" and "Outdoor" chips. Click `submitRatingButton`. |
    | 5. The system saves the rating and recomputes the activity's score and tags. | Wait until the text "Thanks! Your review of &lt;activity&gt; was saved." is displayed (up to 25 s, so the app can read the device's location first). |
    | 6. The app closes the dialog, updates the card and shows the confirmation. | Wait until `submitRatingButton` no longer exists. |

    Failure scenarios 5a (the activity no longer exists) and 5b (TimeTravel cannot be reached) need the activity deleted mid-dialog or the back-end stopped, which tests against the real back-end cannot cause. The back-end interface tests cover them (404 for a missing activity, and database failures with mocks).

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.RateActivityTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:10:38.996 I TestRunner: run started: 1 tests
    12-01 03:11:07.897 I TestRunner: finished: ratesAnActivityWithTags(com.example.cpen321application.e2e.RateActivityTest)
    12-01 03:11:08.035 I TestRunner: run finished: 1 tests, 0 failed, 0 ignored
    ```

- **Use Case: Review Activity** (use case 8 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`ReviewActivityTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/ReviewActivityTest.kt)

  Each run writes a review with its own run time in it, so the last check (the review is listed) cannot pass on a review an earlier run left on the shared back-end.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On an activity's card in Explore & review, the traveller taps Rate. | Click the tab tagged `tabExplore`, search "Vancouver" and read the first card's activity name. Click the first `rateButton`. |
    | 2. The app opens the rating dialog, and the traveller selects a star rating. | Check the text "Rate &lt;activity&gt;" is displayed. Click `ratingStar4`. |
    | 3a. The traveller types more than 500 characters. | Type 520 characters into `reviewField`. |
    | 3a1. The review field stops accepting characters at 500. | Check `reviewField` holds exactly 500 characters. |
    | 3. The traveller writes a review and taps Submit. | Replace the text in `reviewField` with "Great views, worth the walk (run &lt;time&gt;).". Click `submitRatingButton`. |
    | 4. The system saves the review with the rating. | Wait until the text "Thanks! Your review of &lt;activity&gt; was saved." is displayed (up to 25 s). |
    | 5. The app closes the dialog, and the review is listed in the activity's reviews for every traveller. | Wait until `submitRatingButton` no longer exists. Click the `reviewsButton` on the card of &lt;activity&gt;. Check "Reviews of &lt;activity&gt;" and the review are displayed. Click "Close". |

    A missing activity or an unreachable TimeTravel fails as in Rate Activity (5a, 5b); the back-end interface tests cover both.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.ReviewActivityTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:11:12.170 I TestRunner: run started: 1 tests
    12-01 03:11:42.250 I TestRunner: finished: writesAReviewOthersCanRead(com.example.cpen321application.e2e.ReviewActivityTest)
    12-01 03:11:42.305 I TestRunner: run finished: 1 tests, 0 failed, 0 ignored
    ```

- **Use Case: Create Group** (use case 12 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`CreateGroupTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/CreateGroupTest.kt)

  Two tests: `createsAGroupWithAnInviteCode` (1 to 4) and `refusesAGroupWithoutAName` (2a). The first deletes its group at the end.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On the Groups tab, the organizer taps "Create a group". | Click `tabGroups`, then `groupsCreateButton`. |
    | 2. The app asks for the group's name. | (The dialog's `groupNameField` is shown.) |
    | 2a. The name is empty. | Click `groupDialogConfirm` with the name empty. |
    | 2a1. The app shows "Give your group a name." and creates nothing. | Wait until `groupDialogError` is displayed. Check "Give your group a name." is displayed. Click "Cancel". |
    | 3. The organizer enters a name and taps Create. | Type "Crew &lt;number&gt;" into `groupNameField`. Click `groupDialogConfirm`. |
    | 4. The system creates the group with a unique 6-character invite code, and the app opens its page. | Wait until `groupInviteCode` is displayed. Check the name is displayed, the code is 6 letters or digits, and one `groupMember` is listed. |

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.CreateGroupTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:03:12.091 I TestRunner: run started: 2 tests
    11-29 22:03:19.782 I TestRunner: finished: refusesAGroupWithoutAName(com.example.cpen321application.e2e.CreateGroupTest)
    11-29 22:03:25.759 I TestRunner: finished: createsAGroupWithAnInviteCode(com.example.cpen321application.e2e.CreateGroupTest)
    11-29 22:03:25.770 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Join Group** (use case 13 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`JoinGroupTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/JoinGroupTest.kt)

  Three tests: `joinsAGroupWithItsCode` (1 to 3, with User B), `refusesAShortCode` (2a) and `refusesAnUnknownCode` (3a). The first leaves the group again at the end.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On the Groups tab, the traveller taps "Join with a code". | Click `tabGroups`, then `groupsJoinButton`. |
    | 2. The traveller enters the invite code a friend shared and taps Join. | Type User B's invite code into `groupCodeField`. Click `groupDialogConfirm`. |
    | 2a. The code is not 6 characters. | Type "ABC" into `groupCodeField`. Click `groupDialogConfirm`. |
    | 2a1. The app shows "Invite codes are 6 characters." | Wait until `groupDialogError` is displayed. Check "Invite codes are 6 characters." is displayed. Click "Cancel". |
    | 3. The system adds the traveller to the group, and the app opens its page. | Wait until `groupInviteCode` is displayed. Check it shows User B's code, at least two `groupMember` rows are listed, and `groupLeaveButton` exists. |
    | 3a. No group has the code. | Type "QQQQQQ" into `groupCodeField`. Click `groupDialogConfirm`. |
    | 3a1. The app shows "No group has that invite code". | Wait until `groupDialogError` is displayed. Check "No group has that invite code" is displayed. Click "Cancel". |

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.JoinGroupTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:05:59.490 I TestRunner: run started: 3 tests
    11-29 22:06:08.719 I TestRunner: finished: refusesAShortCode(com.example.cpen321application.e2e.JoinGroupTest)
    11-29 22:06:15.064 I TestRunner: finished: joinsAGroupWithItsCode(com.example.cpen321application.e2e.JoinGroupTest)
    11-29 22:06:19.355 I TestRunner: finished: refusesAnUnknownCode(com.example.cpen321application.e2e.JoinGroupTest)
    11-29 22:06:19.363 I TestRunner: run finished: 3 tests, 0 failed, 0 ignored
    ```

- **Use Case: Set Group Preferences** (use case 14 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`SetGroupPreferencesTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/SetGroupPreferencesTest.kt)

  Two tests, each on a group it creates and deletes at the end: `savesInterestsForTheGroup` (1 and 2) and `vetoesAStopAndClearsTheVetoes` (3 to 5).

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On the group's page, the member chooses their interests for the group and taps "Save interests". | Create a group. Click the "Museums" chip. Click `groupSaveInterests`. |
    | 2. The system saves them for the group's trips, and the app confirms. | Wait until "Interests saved for this group." is displayed. |
    | 3. In one of the group's trips, the member opens a stop's options and taps "Veto for this group". | On a new group, check "You haven't vetoed anything. Veto a stop from any group trip." is displayed. Click `groupCreateTrip` and plan a one-day Vancouver trip 35 days ahead. Click the first `stopActionsButton`, then `stopActionVeto`. |
    | 4. The system records the veto, so the group's next plans leave the place out, and the app confirms. | Wait until "&lt;place&gt;: this group's next plans leave it out" is displayed. |
    | 5. Back on the group's page, the member sees their vetoes and can clear them. | Press back. Wait until "You vetoed 1 place." is displayed. Click "Clear vetoes". Wait until "Vetoes cleared." is displayed, and check "You haven't vetoed anything. Veto a stop from any group trip." is displayed. |

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.SetGroupPreferencesTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:06:22.896 I TestRunner: run started: 2 tests
    11-29 22:06:40.086 I TestRunner: finished: vetoesAStopAndClearsTheVetoes(com.example.cpen321application.e2e.SetGroupPreferencesTest)
    11-29 22:06:45.390 I TestRunner: finished: savesInterestsForTheGroup(com.example.cpen321application.e2e.SetGroupPreferencesTest)
    11-29 22:06:45.417 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Leave Group** (use case 15 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`LeaveGroupTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/LeaveGroupTest.kt)

  Two tests, each in User B's group: `leavesAGroup` (1 to 4) and `cancelKeepsTheMembership` (2a). The second leaves the group at the end.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On the page of a group they joined, the member taps "Leave group". | Join User B's group. (In `leavesAGroup`, first count the group cards on the Groups tab, then open the group again.) Click `groupLeaveButton`. |
    | 2. The app asks "Leave this group?". | Wait until "Leave this group?" is displayed. |
    | 2a. The member taps Cancel. | Click "Cancel". |
    | 2a1. The dialog closes and the member stays in the group. | Wait until "Leave this group?" is gone. Check `groupLeaveButton` exists. |
    | 3. The member taps Leave. | Click `confirmButton`. |
    | 4. The system removes them, so they lose the group's trips at once, and the app returns to the Groups tab without the group. | Wait until `groupsCreateButton` is displayed. Check there is one `groupCard` fewer than before. |

    The group's owner cannot leave (the back-end refuses with 409); their page shows "Delete group" instead, which Delete Group tests.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.LeaveGroupTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:06:48.163 I TestRunner: run started: 2 tests
    11-29 22:06:59.054 I TestRunner: finished: cancelKeepsTheMembership(com.example.cpen321application.e2e.LeaveGroupTest)
    11-29 22:07:07.559 I TestRunner: finished: leavesAGroup(com.example.cpen321application.e2e.LeaveGroupTest)
    11-29 22:07:07.571 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: Remove Member** (use case 16 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`RemoveMemberTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/RemoveMemberTest.kt)

  One test, `removesAMemberAfterCancellingOnce` (1 to 4, with 2a on the way), with User B. It creates a group, then waits up to 3 minutes for User B to join it, and deletes the group at the end.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | (Set-up: a member to remove.) | Create a group named "Removal &lt;number&gt;". Wait until two `groupMember` rows are listed, while User B joins with the invite code on the emulator's screen. |
    | 1. On the group's page, the owner taps Remove on a member's row. | Click "Remove". |
    | 2. The app asks "Remove &lt;name&gt;?". | Wait until "They lose access to the group's trips." is displayed. |
    | 2a. The owner taps Cancel. | Click "Cancel". |
    | 2a1. The dialog closes and the member stays. | Wait until the dialog is gone. Check two `groupMember` rows are listed. Click "Remove" again and wait for the dialog. |
    | 3. The owner taps Remove. | Click `confirmButton`. |
    | 4. The system removes the member, who loses the group's trips at once, and the app lists the remaining members. | Wait until one `groupMember` row is listed. |

    Only the owner sees Remove; a member who is not the owner has no Remove button, and the back-end refuses with 403, which its interface tests cover.

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.RemoveMemberTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:10:12.638 I TestRunner: run started: 1 tests
    11-29 22:10:24.106 I TestRunner: finished: removesAMemberAfterCancellingOnce(com.example.cpen321application.e2e.RemoveMemberTest)
    11-29 22:10:24.123 I TestRunner: run finished: 1 tests, 0 failed, 0 ignored
    ```

- **Use Case: Delete Group** (use case 17 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`DeleteGroupTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/DeleteGroupTest.kt)

  Two tests: `deletesAGroupAndItsTrips` (1 to 4) and `cancelKeepsTheGroup` (2a). The first gives its new group a one-day Vancouver trip 36 days ahead, so it can check the trip goes with the group.

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | 1. On the page of a group they own, the owner taps "Delete group". | Create a group, plan a group trip from `groupCreateTrip`, press back to the group's page, and wait for its `groupTrip`. Click `groupDeleteButton`. |
    | 2. The app asks "Delete this group?". | Wait until "Delete this group?" is displayed. |
    | 2a. The owner taps Cancel. | Click "Cancel". |
    | 2a1. The dialog closes and the group stays. | Wait until the dialog is gone. Check `groupDeleteButton` exists. |
    | 3. The owner taps Delete. | Click `confirmButton`. |
    | 4. The system deletes the group and its trips for every member, and the app returns to the Groups tab without the group. | Wait until `groupsCreateButton` is displayed and the group's name is gone. Click `tabTrips` and check no `recentTrip` is on the group trip's day. |

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.DeleteGroupTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    11-29 22:10:27.160 I TestRunner: run started: 2 tests
    11-29 22:10:36.788 I TestRunner: finished: cancelKeepsTheGroup(com.example.cpen321application.e2e.DeleteGroupTest)
    11-29 22:10:47.591 I TestRunner: finished: deletesAGroupAndItsTrips(com.example.cpen321application.e2e.DeleteGroupTest)
    11-29 22:10:47.598 I TestRunner: run finished: 2 tests, 0 failed, 0 ignored
    ```

- **Use Case: View Trip** (use case 18 in [3.4](Requirements_and_Design.md#34-use-case-description)): [`ViewTripTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/ViewTripTest.kt)

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | (Set-up: a trip to view.) | Click `homeCreateTrip`. Replace the text in `tripCityField` with "Vancouver". Choose a day 12 days from today as the first and last day. Click `generateButton`, wait until a node tagged `tripDay` is displayed, and go back to home. |
    | 1. The traveller opens a trip from the home screen's recent trips. | Click the first node tagged `recentTrip` (the newest trip). |
    | 2. The app shows the trip's day-by-day timeline, connects to live updates and shows "Live". | Wait until a stop's "HH:MM to HH:MM" line is displayed and `liveStatus` shows "LIVE". Scroll the timeline to the heading "Day 1 of 1", then to "Back at lodging by". |

    A missing trip (or one whose group the traveller is not in) shows "Trip not found", and a lost live connection shows "Offline: live updates will resume when you reconnect."; both need a second account or a lost network, so the back-end interface tests cover their server side (404 and the live connection).

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.ViewTripTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:11:46.816 I TestRunner: run started: 1 tests
    12-01 03:12:16.112 I TestRunner: finished: showsATripsTimelineLive(com.example.cpen321application.e2e.ViewTripTest)
    12-01 03:12:16.305 I TestRunner: run finished: 1 tests, 0 failed, 0 ignored
    ```

- **Use Case: Adjust Trip** ([formal specification](Requirements_and_Design.md#uc4)): [`AdjustTripTest.kt`](../frontend/app/src/androidTest/java/com/example/cpen321application/e2e/AdjustTripTest.kt)

  - **Expected Behaviors:**

    | **Scenario Steps** | **Test Case Steps** |
    | ------------------ | ------------------- |
    | (Set-up: a trip to adjust.) | Click `homeCreateTrip`. Replace the text in `tripCityField` with "Vancouver". Choose a start date 10 days from today and an end date a day later. Open the "Start" dropdown and choose 11:00. Click `generateButton`, wait until a node tagged `tripDay` is displayed, and go back to home. |
    | 1. The traveller opens a trip, and the app shows its timeline with "Live". | Click the first node tagged `recentTrip` (the newest trip). Wait until `liveStatus` shows "LIVE" and a stop's "HH:MM to HH:MM" line is displayed. Read the first two stops' names (from their menu buttons, "Options for &lt;stop&gt;") and the first stop's times. |
    | 2. The traveller opens a stop's menu and locks it. | Click the first `stopActionsButton`, then `stopActionLock`. |
    | 3-4. The system re-plans; locked stops keep their times, and the traveller's app shows the change. | Wait until a node tagged `stopLocked` is displayed. Check the first stop's times are unchanged. |
    | 3a. No feasible plan keeps the requested change. | Click the second `stopActionsButton`, then `stopActionMoveEarlier`. (The second stop would have to fit before the locked first stop, which starts as soon as the day does.) |
    | 3a1. The app explains why and keeps the previous plan. | Wait until the text "&lt;second stop&gt; cannot go there" is displayed. Check the first two stops are still &lt;first stop&gt; and &lt;second stop&gt;. |
    | 2. The traveller removes a stop. | Click the second `stopActionsButton`, then `stopActionRemove`. |
    | 3-4. The removed stop's time goes to another activity; locked stops keep their times. | Wait until no button "Options for &lt;second stop&gt;" exists. Check the first stop is still &lt;first stop&gt;, with the same times. |
    | 2. The traveller unlocks a stop. | Click the first `stopActionsButton`, then `stopActionLock` (now "Unlock"). |
    | 3-4. The stop is no longer locked. | Wait until no node tagged `stopLocked` exists. |

    Step 4 for the other members needs a second device; the Socket.io interface tests and the NFR 2 test cover it. Failure scenario 3b (another member changed the trip first) needs a concurrent edit; the back-end interface tests cover its server side (409 for an out-of-date version).

  - **Test Logs:**
    ```
    $ adb shell am instrument -w -e class com.example.cpen321application.e2e.AdjustTripTest com.example.cpen321application.test/androidx.test.runner.AndroidJUnitRunner
    $ adb logcat -d -s TestRunner
    12-01 03:12:20.736 I TestRunner: run started: 1 tests
    12-01 03:12:55.092 I TestRunner: finished: locksMovesAndRemovesStops(com.example.cpen321application.e2e.AdjustTripTest)
    12-01 03:12:55.149 I TestRunner: run finished: 1 tests, 0 failed, 0 ignored
    ```
