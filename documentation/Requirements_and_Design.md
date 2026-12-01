# Requirements and Design

## 1. Change History

| **Change Date** | **Modified Sections** | **Rationale** |
| --------------- | --------------------- | ------------- |
| 2026-10-17 | All | First version for CP1, written from the M2 presentation. |
| 2026-10-17 | 3.4, 3.5, 4.1 | Create Trip and Generate Itinerary share one Trip Builder screen, so a trip is saved with the itinerary it produces. |
| 2026-10-17 | 3.7, 4.7 | Added NFR 3 to give the M2 decision to cache metered Google calls a testable target. |
| 2026-10-26 | 3.1, 3.3, 3.4, 4.1, 4.2 | Built collaborative trips on travel groups, owned by a new Group Service, so the same friends can plan several trips without inviting each other again. Join Trip & Set Preferences became Create Group, Join Group, Set Group Preferences and Leave Group. |
| 2026-10-26 | 3.1, 3.5, 4.1, 4.4, 4.7 | Implemented View & Adjust Itinerary with live updates over Socket.io, chosen over plain `ws` because it is on the course's approved list and reconnects by itself. A version number stops simultaneous edits from overwriting each other. |
| 2026-10-26 | 3.1, 3.4, 3.5, 4.1, 4.2, 4.3, 4.7 | Added trip options (way of getting around, budget, must-see and avoided places), Google Routes travel times cached for a week, and Add Place to Itinerary, which makes room on a full day because the planner fills every day. |
| 2026-10-26 | 3.1, 3.4, 3.5, 4.1, 4.2 | Added F6 friends and private accounts, owned by a new Friend Service because it alone decides who sees what, and a bottom navigation bar. |
| 2026-10-26 | 3.1, 3.4, 4.1, 4.2 | Completed F6 with the trip feed, owned by a new Feed Service. A post keeps a frozen copy of the plan, and a copy re-times each day instead of re-planning, to keep the same places. |
| 2026-10-26 | 3.1, 3.4, 4.1, 4.3, 4.4 | Added F7 Trip map and live location. Positions are relayed live, never stored and never tracked in the background, because location is the app's most sensitive data. |
| 2026-10-26 | 3.1, 3.4, 4.1, 4.2 | Added F8 Nearby trips, owned by a new Nearby Service. Nearby travellers see only the plan, never the lodging or anyone's position. |
| 2026-10-26 | 3.1, 3.4, 3.5, 4.1, 4.2 | Added verified reviews to F2, which need both the reviewer's position and their trip so passers-by are not verified, and a list of an activity's reviews. |
| 2026-10-26 | 3.1, 3.4, 3.5, 4.1, 4.2, 4.3, 4.7 | Implemented F5 as suggestions that members accept or dismiss, so a wrong forecast cannot rearrange a day. Dropped Firebase Cloud Messaging, since suggestions appear when the trip is open. |
| 2026-10-26 | 3.2, 3.4, 4.5, 4.6 | Redrew the use case and dependency diagrams for CP2, and updated the sequence diagrams to match the implementation. |
| 2026-11-02 | All | Shortened the wording after CP1 feedback, and removed the legends from the use case and dependency diagrams. |
| 2026-11-12 | All | Called every planned trip a "trip": the word "itinerary" is gone from the use cases, interfaces (`/api/trips`), components (Trip Service, Trip Engine) and database (`trips`), because two words for one thing confused readers. |
| 2026-11-12 | 4.1 | Fixed the peer review's major fault: a member removed from a group kept receiving its live locations. The Group Service now announces who lost access, and the hub disconnects them from the group's trips at once (`tripAccessLost`); every shared position also re-checks access. |
| 2026-11-12 | 3.1, 4.1 | Added live updates for friends, groups, join requests, posts and suggestions (`liveEvent`), after CP2 feedback asked for friends being added and members joining to appear without a refresh. Each traveller's devices share a room, so one event reaches all of them. |
| 2026-11-12 | 3.1, 3.4, 4.1, 4.2 | Added red dots for what is new, owned by a new Notification Service that keeps each live event until the traveller opens its part of the app, so the dots survive a restart. The Groups tab replaces the Nearby tab and holds both the traveller's groups and nearby trips, so the dot for group news has a tab. |
| 2026-11-12 | 3.1, 3.4, 4.1, 4.2 | After CP2 feedback that a copied trip posted again appeared twice, a copy shared unchanged now joins the original's feed card, which shows its planner, how many travellers took it and their average rating, and lists them. A changed copy asks whether to link back: linked, the feed shows the original's stops and the traveller's own profile keeps theirs. Copies of copies link to the first trip so one trip has one card. |
| 2026-11-12 | 4.1, 4.2 | Fixed what the peer review's code review found: sign-in blames the server (503) when Google cannot check a token; a review saved twice at once is counted once; "This group is full" only when it is; a city keeps the Google searches that worked; a failed venue check keeps the last known status; any duplicate-key race is a 409, not a 500. |
| 2026-11-12 | 4.2, 4.7 | After the peer review asked how NFR 3 holds while Google Places fails, a failed refresh now waits an hour before the next try instead of retrying on every request; the catalogue records when a refresh failed. |
| 2026-11-12 | 3.1, 3.2, 3.3, 3.4, 3.5, 4.5, 4.6 | Rebuilt the use cases after CP2 feedback: the diagram shows only what travellers do (system steps such as ranking a day, notifying members and the timer's checks are gone, and so is the Time actor), adds Sign Out, Edit Profile and the other half of each pair (remove, delete, decline), turns Monitor Trip Conditions into Accept or Decline Disruption Suggestion, splits Friends and the feed into F6 and F7, and uses the same verbs throughout. A trip is defined once in 3.1. Every diagram is on white, and text that only repeated a diagram (legends, counts) was cut. |
| 2026-11-12 | 3.4, 3.5, 4.1, 4.6 | A suggestion now carries the whole proposed day with its times, and the app previews it against the day as it is before a member answers, after CP2 feedback asked to see the change first. "Dismiss" became "Decline" to match the words used everywhere else (add, remove, accept, decline). |
| 2026-11-12 | 3.1, 4.1 | Stop times now start on a 15-minute grid (09:15 rather than 09:07), after CP2 feedback that minute-exact times looked machine-made. Rounding waits a few minutes longer, never shortens travel, and is skipped only when it would miss a closing time. |
| 2026-11-12 | 3.6 | Redesigned every screen after CP2 feedback that the app looked plain, and replaced the CP1 screenshots with ten screens of the new design. |
| 2026-11-17 | 3.1, 3.2, 3.4, 4.1 | Added Delete Trip, after CP2 feedback that recent trips could not be deleted: the traveller who planned a trip deletes it, for every member of its group. |
| 2026-11-17 | 3.5 | Tapping Cancel or Decline is a step of the main scenario, not a failure scenario, after CP2 feedback. Plan Trip's places can be searched and are marked with Must-see and Avoid buttons instead of one or two taps, and the trip lists how its stops were picked, after CP2 feedback that the plan looked arbitrary. |
| 2026-11-17 | 3.7, 4.7 | After CP2 feedback, NFR 2 explains its 2 seconds, and NFR 3 states the cost limit it was written for; caching is how 4.7 meets it. |
| 2026-11-17 | 3.2, 4.1, 4.4, 4.5, 4.6 | After CP2 feedback that "and" in a component's name mixes concerns, each component is named for one job: the User Service, the Activity Service, and the Trip Sync Service and Disruption Service, split as they are in the code. The dependency diagram shows names only, the use case diagram has larger text, and each sequence diagram shows every failure scenario of its specification. |
| 2026-11-17 | 3.6 | Retook the Trips, Trip and Group screens to show deleting a trip and how a trip's stops were picked. |
| 2026-11-17 | 3.6 | Retook the Trip screen: "Live" is now a small tag, and the planning time and candidate count are gone. |
| 2026-11-29 | 3.1, 3.2, 3.4, 3.5, 3.6, 4.6 | After the final action items: Plan Trip is now Create Trip (the feature keeps its name, Trip planning); the Sign in feature is Authentication; a new Profile management feature holds Edit Profile and Set Account Privacy; finding travellers is a step of Add Friend rather than a use case; and no feature name joins two ideas (Activities, Groups, Trip map). |
| 2026-11-29 | 4.1, 4.5, 4.6 | After the final action items asked for one-way dependencies, every arrow in the dependency diagram points one way, as the code does. A component that needs to hear about changes registers a listener with the one that makes them; the Activity Service is given the Trip Engine's visit check and the Group Service its group's trips; and live events have their own Live Event Service, so the services that publish them no longer depend on the Trip Sync Service. |
| 2026-11-29 | 4.8 | Added how the trip-planning algorithm works, after the final action items asked how it prioritizes interests and manages time. |
| 2026-11-29 | 3.7, 4.1, 4.2, 4.7 | After the final action items, places are searched live on Google Places: `GET /api/activities/search` adds what Google finds to the city's places. Each search is sent to Google once per city every 7 days (`placesearches`), so NFR 3 still bounds the cost. |
| 2026-11-29 | 3.4, 3.5, 3.6, 4.6 | Browse & Search Activities can search a city's places by name, live on Google Places, and so can Create Trip's must-see and avoid list, after the final action items asked for places beyond those already stored. |
| 2026-11-29 | 4.1, 4.2 | Added trip photos to the Trip Engine, after the final action items asked for photos on personal and group trips, kept off the feed: four interfaces under `/api/trips/{tripId}/photos` and the `tripphotos` collection. Photos are part of a trip, so they go when it goes. |
| 2026-11-29 | 3.1, 3.2, 3.4, 3.6 | Added F11 Trip photos (Add Trip Photo, Remove Trip Photo), after the final action items asked for photos on personal and group trips, kept off the feed. The Trip screen shows the end of a trip, with its Photos section. |
| 2026-11-30 | 3.1, 3.2, 3.4, 3.5, 4.1, 4.6 | No use case name joins two actions: Browse & Search Activities, Rate & Review Activity, View & Adjust Trip and the six named "&lt;action&gt; or &lt;action&gt;" are now two use cases each, 45 in all. The formal specifications and sequence diagrams cover Browse Activities, Rate Activity, Adjust Trip and Accept Disruption Suggestion, which still include every use case that meets the project scope. |
| 2026-11-30 | 3.1, 3.2, 3.3, 3.4, 3.5 | After CP3 feedback on how use cases are organized: View Trip and Adjust Trip move to Trip planning, since they apply to personal trips too; the Traveller creates trips and groups and becomes their Trip Organizer; Remove Friend Request and Stop Sharing Location are use cases of their own (47 in all). The specifications use one actor name, quote every message, add the failure when TimeTravel cannot be reached, and no longer describe the cache; Create Trip's form failures are numbered at "Generate trip" (6a-6d). |
| 2026-11-30 | 3.7, 4.7 | After CP3 feedback that numbers such as "7 Google Places calls" needed better reasons, each NFR number is justified by a guideline, Google's price or a limit of the app, and 4.7 names each NFR's automatic check. |
| 2026-11-30 | 4.1, 4.3, 4.5, 4.6 | After CP3 feedback that services read and wrote other components' collections, every component reaches another's data through that component's interfaces (new in 4.1), and the Disruption Service asks the Activity Service whether a venue closed. Each interface is one entry with String ids, the interfaces a component is given are listed with it, 4.3 gives each external module's interface and why it was chosen, and the sequence diagrams use only 4.1's interfaces and the dependency diagram's components. |

---

## 2. Project Description

Planning a trip is a scheduling problem, but every tool treats it as a search problem. Travellers collect places from Google Maps, Reddit and blogs, check opening hours one venue at a time, and lay out the days in a notes app. The result is predictable: the museum is closed on Monday, two must-dos 50 minutes apart share an afternoon, and one day has nine empty hours.

**TimeTravel** closes the loop. Travellers who have been to a place rate and tag its activities (visit length, best time of day, indoor or outdoor, cost), building a community score. A visitor describes their trip (dates, arrival and departure times, lodging, interests and pace), and our trip engine ranks the city's activities and schedules them under opening hours and travel time into a day-by-day plan. The plan is shared with the travel party and adapts when rain or a closed venue disrupts it. The audience is short-stay leisure travellers and small groups travelling together.

---

## 3. Requirements Specification

### **3.1. List of Features**

A **trip** is everything a traveller plans for one city and set of dates: the dates and hours, lodging, interests, pace and other options, the group it belongs to (if any), and its day-by-day plan of timed stops.

1. **F1 Authentication** (CP1): sign in with Google (the back-end verifies the Google ID token and issues its own session token), and sign out.
2. **F2 Profile management** (CP1, extended in CP2): set a home city and interests that prefill searches and trips, and make the account private (details and posts for friends only) or public.
3. **F3 Activities** (CP1, extended in CP2): browse a city's activities, search its places by name, rate and tag them, and write and read reviews. A rating given at the place during the traveller's trip is verified and counts double.
4. **F4 Trip planning** (CP1, extended in CP2): our own algorithm turns a trip's details into a ranked, time-feasible, day-by-day plan, with every stop starting on a quarter hour (09:15, not 09:07). It uses the traveller's way of getting around, budget, and places to see or avoid, with travel times from Google Routes. Travellers open a trip's timeline and adjust its stops, and every open app with the trip updates within seconds. A place found in Explore can be added to a trip, and the traveller who planned a trip can delete it.
5. **F5 Groups** (CP2): friends join a group with an invite code, and every member's interests and vetoes shape its trips. Members joining or leaving reach every member's app as they happen, with a red dot on the Groups tab until they look.
6. **F6 Disruption suggestions** (CP2, extended in CP3): when rain threatens an outdoor stop or a venue closes, members see a suggested new day next to the day as it is, and accept or decline it. Nothing changes until a member accepts.
7. **F7 Friends** (CP2): travellers find each other by name or email and become friends by request. Requests and their answers arrive as they happen, with a red dot on the Profile tab.
8. **F8 Trip feed** (CP2, extended in CP3): travellers share trips with a rating and caption to the Friends and Everyone feeds, like and comment on them, and copy them onto new dates. A copy shared unchanged joins the original's card, which shows who planned the trip, how many travellers took it and their average rating; a changed copy asks whether to link back.
9. **F9 Trip map** (CP2): a map of each day's stops and route with the traveller's position. On the trip's day, arriving within 100 m ticks a stop off. Group members can share their positions while the map is open; positions are never stored.
10. **F10 Nearby trips** (CP2): a group's organizer opens a group trip to nearby travellers, who see its plan (never the lodging or anyone's position) and can ask to join; the organizer accepts or declines.
11. **F11 Trip photos** (final release): the travellers in a trip add photos to it from their phone and see each other's; each removes only their own. Photos stay with the trip and never go on the feed.

How the features satisfy the project scope:

| **Project-scope requirement** | **Feature** | **How we satisfy it** |
| --- | --- | --- |
| Authentication via an external authentication service | F1 | Google Identity Services; the back-end verifies the ID token and issues its own session token. |
| At least one feature uses an external service through an API | F3, F4 | Google Places for the activity catalogue, opening hours and lodging; Google Routes for travel times (4.3). |
| At least one feature changes app content or state in response to an external event | F4, F6 | A traveller's edit changes the plan, and a forecast change or venue closure produces a suggestion; both are pushed over Socket.io to every open device. |
| At least one feature involves logic or computation we implement ourselves | F4, F6 | The Trip Engine: candidate pruning, scoring, and constrained day scheduling with local search (an Orienteering Problem with Time Windows). |

### **3.2. Use Case Diagram**

![Use case diagram](images/use_case_diagram.png)

Source: [`res/use_case_diagram.svg`](res/use_case_diagram.svg).

### **3.3. Actors Description**

1. **Traveller**: any app user.
2. **Trip Organizer**: the Traveller who planned a trip or owns a group.
3. **Google Identity Services**: authenticates the user and returns a signed ID token.
4. **Google Places API**: supplies the activity catalogue and opening hours, finds the lodging, and reports closed venues.
5. **Google Routes API**: supplies travel times between stops.
6. **OpenWeather API**: supplies the forecast used to detect rain during outdoor stops.

### **3.4. Use Case Description**

Actions use the same words everywhere: travellers *add* and *remove* friends, places, comments and members; *accept* or *decline* requests and suggestions; and *create* or *delete* groups and posts.

- Use cases for feature 1: **Authentication**
  1. **Sign In**: the traveller signs in with Google and stays signed in across restarts for 7 days.
  2. **Sign Out**: the traveller signs out; the app forgets the session on this device.
- Use cases for feature 2: **Profile management**
  3. **Edit Profile**: the traveller sets their home city and interests.
  4. **Set Account Privacy**: the traveller makes their account private or public.
- Use cases for feature 3: **Activities**
  5. **Browse Activities**: the traveller lists a city's activities by community score, optionally for one interest, and opens an activity's reviews.
  6. **Search Activities**: the traveller searches a city's places by name, live on Google Places.
  7. **Rate Activity**: the traveller rates an activity 1 to 5 stars, optionally with tags; a rating given at the place during their trip is verified.
  8. **Review Activity**: the traveller writes a review of up to 500 characters with their rating; it appears in the activity's reviews.
- Use cases for feature 4: **Trip planning**
  9. **Create Trip**: the traveller enters the destination, dates, hours, lodging, interests, pace, way of getting around, budget, and places to see or avoid, and receives the trip's day-by-day plan with how its stops were picked.
  10. **View Trip**: a traveller opens a trip and sees its day-by-day timeline, kept live while it is open.
  11. **Adjust Trip**: a traveller in a trip locks, moves or removes a stop, or re-plans a day; everyone in the trip sees the change live.
  12. **Add Place to Trip**: a traveller adds an activity from Explore to a day of a trip; on a full day, the lowest-ranked unlocked stops make room.
  13. **Delete Trip**: the organizer deletes a trip they planned; a group trip goes for every member.
- Use cases for feature 5: **Groups**
  14. **Create Group**: a traveller names a group and gets an invite code; they become its organizer.
  15. **Join Group**: a traveller joins a group with its invite code.
  16. **Set Group Preferences**: a traveller in a group sets their interests and vetoes activities for its trips.
  17. **Leave Group**: a traveller leaves a group and loses its trips at once.
  18. **Remove Member**: the organizer removes a traveller from the group, who loses its trips at once.
  19. **Delete Group**: the organizer deletes the group and its trips.
- Use cases for feature 6: **Disruption suggestions**
  20. **Accept Disruption Suggestion**: when rain threatens an outdoor stop or a venue closes, a traveller in the trip compares the suggested day with the day as it is, then accepts it; the trip changes for everyone.
  21. **Decline Disruption Suggestion**: a traveller in the trip declines a suggested day; the suggestion goes and the trip stays as it is.
- Use cases for feature 7: **Friends**
  22. **Add Friend**: a traveller finds another by name or email, opens their profile and sends a friend request.
  23. **Remove Friend Request**: a traveller takes back a friend request they sent.
  24. **Accept Friend Request**: a traveller accepts a request sent to them, and the two become friends.
  25. **Decline Friend Request**: a traveller declines a request sent to them.
  26. **Remove Friend**: a traveller removes a friend.
- Use cases for feature 8: **Trip feed**
  27. **Share Trip**: a traveller posts a trip with a star rating and an optional caption; a copied trip they changed asks whether to link back to the original.
  28. **Browse Feed**: a traveller reads the Friends or Everyone feed, optionally for one city, or one traveller's posts.
  29. **Like Post**: a traveller likes a post.
  30. **Unlike Post**: a traveller takes back their like.
  31. **Add Comment**: a traveller comments on a post.
  32. **Remove Comment**: a traveller removes their comment; a post's author can remove any comment on it.
  33. **Delete Post**: a post's author deletes it; copies linked to it become posts of their own.
  34. **Copy Shared Trip**: a traveller copies a shared trip into their own trips on new dates.
  35. **See Who Took a Trip**: a traveller lists who shared a trip, with each one's rating and caption.
- Use cases for feature 9: **Trip map**
  36. **View Trip Map**: a traveller sees a day's stops, the route, their position and the distance to the next stop.
  37. **Tick Off Stops on Arrival**: on the trip's day, arriving within 100 m of a stop marks it visited for everyone in the trip.
  38. **Share Location with Group**: a traveller in a group shares their position with the members who have the map open.
  39. **Stop Sharing Location**: the traveller stops sharing their position, and it leaves the other members' maps.
- Use cases for feature 10: **Nearby trips**
  40. **Find Nearby Trips**: a traveller sees open trips near them in the Groups tab's Nearby trips.
  41. **Ask to Join Trip**: a traveller asks to join an open trip's group, with an optional note.
  42. **Open Trip to Nearby Travellers**: the organizer opens a group trip to nearby travellers.
  43. **Close Trip to Nearby Travellers**: the organizer closes an open group trip, so nearby travellers no longer see it.
  44. **Accept Join Request**: the organizer accepts a request, adding the traveller to the group.
  45. **Decline Join Request**: the organizer declines a request.
- Use cases for feature 11: **Trip photos**
  46. **Add Trip Photo**: a traveller in a trip picks a photo on their phone and adds it to the trip; everyone in the trip sees it.
  47. **Remove Trip Photo**: a traveller removes a photo they added.

### **3.5. Formal Use Case Specifications (5 Most Major Use Cases)**

<a name="uc1"></a>

#### Use Case 1: Browse Activities

**Description**: The traveller lists a city's activities by community score, optionally for one interest, and opens an activity's reviews.

**Primary actor(s)**: Traveller (secondary: Google Places API)

**Main success scenario**:
1. The traveller taps Explore in the bottom navigation bar.
2. The app shows a city field prefilled with the traveller's home city, a Search button and interest filters (All, Museums, Outdoors, Food, Shopping, Landmarks, Nightlife, Family).
3. The traveller enters a city, optionally selects an interest filter, and taps Search.
4. The system gets the city's activities, asking Google Places when it has not loaded the city in the last week (NFR 3).
5. The app lists the activities, best community score first, each with its name, interests, score, review counts, visit length, today's opening hours and top tags.
6. The traveller optionally taps Reviews on an activity, and the app lists its reviews, verified ones first.

**Failure scenario(s)**:
- 3a. The city field is empty.
    - 3a1. The app shows "Enter a city to explore." and does not search.
- 4a. Google Places cannot be reached, and the city has never been loaded.
    - 4a1. The app shows "Could not load activities from Google Places".
    - 4a2. The traveller can tap Search again later.
- 4b. The app cannot reach TimeTravel.
    - 4b1. The app shows "Couldn't reach TimeTravel. Check your connection and try again."
- 5a. The city has no activities.
    - 5a1. The app shows "No activities found for &lt;city&gt;."

<a name="uc2"></a>

#### Use Case 2: Rate Activity

**Description**: The traveller rates an activity 1 to 5 stars, optionally with tags; a rating given at the place during their trip is verified.

**Primary actor(s)**: Traveller

**Main success scenario**:
1. On an activity's card in Explore & review, the traveller taps Rate.
2. The app opens a rating dialog with five stars, a review field and optional tags. Submit is disabled, and Cancel closes the dialog without saving.
3. The traveller selects a star rating. Submit becomes enabled.
4. The traveller optionally selects tags, then taps Submit.
5. The system saves the rating, replacing any earlier one by the traveller, and recomputes the activity's score and tags. A rating sent with a position within 150 m of the place, on a day the place is in one of the traveller's trips, is verified and counts double.
6. The app closes the dialog, updates the card and shows "Thanks! Your review of &lt;activity&gt; was saved.", adding "It has a Verified visit badge and counts double." for a verified rating.

**Failure scenario(s)**:
- 5a. The activity no longer exists.
    - 5a1. The dialog shows "Activity not found" and stays open.
- 5b. The app cannot reach TimeTravel.
    - 5b1. The dialog shows "Couldn't reach TimeTravel. Check your connection and try again." and stays open, so the traveller can submit again.

<a name="uc3"></a>

#### Use Case 3: Create Trip

**Description**: The traveller enters the destination, dates, hours, lodging, interests, pace, way of getting around, budget, and places to see or avoid, and receives the trip's day-by-day plan with how its stops were picked.

**Primary actor(s)**: Traveller (secondary: Google Places API, Google Routes API)

**Main success scenario**:
1. The traveller taps "Create a trip" on the home screen.
2. The app shows the Trip Builder, with the destination and interests prefilled from the traveller's profile.
3. The traveller enters the destination city and chooses the trip's first and last day.
4. The traveller optionally changes the daily start and end times, sets arrival and departure times, enters their lodging, and changes the interests and pace.
5. The traveller optionally chooses how they get around (Walk, Transit or Drive) and a budget per activity (Any, $ or $$), and taps "Choose places" to search the city's places (live on Google Places from 3 characters) and mark any of them Must-see or Avoid.
6. The traveller taps "Generate trip".
7. The system leaves out avoided and over-budget places, ranks the rest with must-see places first, gets travel times from Google Routes, and schedules each day around opening hours, travel time, the day's hours and the pace, starting and ending at the lodging.
8. The app shows a day-by-day timeline with each stop's time, name, score and interests, the travel time between stops (for example "12 min walk"), and when the traveller is back at the lodging. The summary says whether travel times come from Google Routes or are estimated, and lists how the stops were picked: community rating raised for matching interests, must-see places first, avoided and over-budget places left out, and places within 25 km of the lodging fitted around opening hours and travel time.

**Failure scenario(s)**:
- 5a. The destination is empty when the traveller taps "Choose places".
    - 5a1. The app shows "Enter a destination city." and does not open the list.
- 6a. The destination is empty.
    - 6a1. The app shows "Enter a destination city." and does not generate.
- 6b. No dates are chosen.
    - 6b1. The app shows "Choose your trip dates." and does not generate.
- 6c. The trip is longer than 7 days.
    - 6c1. The app shows "Trips can be at most 7 days." and does not generate.
- 6d. The day ends less than 2 hours after it starts.
    - 6d1. The app shows "Your day must end at least 2 hours after it starts." and does not generate.
- 7a. The city has no activities.
    - 7a1. The app shows "No activities found for &lt;city&gt;" under the form.
- 7b. The lodging cannot be found.
    - 7b1. The system plans the days from the centre of the city's activities.
    - 7b2. The trip shows a warning: "Could not find "&lt;lodging&gt;"; days start and end at the &lt;city&gt; centre."
- 7c. No activity fits a day (for example, the hours are outside every opening time).
    - 7c1. That day shows "Nothing fits this day. Try longer days or other interests." If no day has a stop, the trip also warns "No activity fits these dates and hours; try longer days or different interests."
- 7d. A must-see place fits no day (for example, it is closed on every day of the trip).
    - 7d1. The trip shows a warning: "&lt;place&gt; did not fit your days: check its opening hours."
- 7e. Google Routes cannot be reached.
    - 7e1. The system uses its offline travel-time estimate, and the summary says "estimated travel times".
- 7f. The app cannot reach TimeTravel.
    - 7f1. The app shows "Couldn't reach TimeTravel. Check your connection and try again." and the traveller can tap "Generate trip" again.

<a name="uc4"></a>

#### Use Case 4: Adjust Trip

**Description**: A traveller in a trip locks, moves or removes a stop, or re-plans a day; everyone in the trip sees the change live.

**Primary actor(s)**: Traveller

**Main success scenario**:
1. The traveller opens a trip (View Trip), and the app shows its timeline with "Live".
2. The traveller opens a stop's menu and locks, unlocks, moves (earlier or later) or removes it, or taps "Re-plan" on a day.
3. The system re-plans the affected part of the day. Locked stops keep their times, a removed stop's time goes to another activity, and re-planning today keeps the stops already started.
4. Every app with the trip open, including the traveller's, shows the updated timeline within 2 seconds (NFR 2); the others also see who changed what (for example "Ava removed English Bay Beach").

**Failure scenario(s)**:
- 3a. No feasible plan keeps the requested change (for example, a moved stop would miss its opening hours).
    - 3a1. The app shows "&lt;stop&gt; cannot go there: a stop would miss its opening hours or the day would run late" and keeps the previous plan.
- 3b. Another traveller changed the trip after this one loaded it.
    - 3b1. The change is refused, the app shows "Someone changed this plan first. Here is the latest version." and reloads it.
- 3c. The app cannot reach TimeTravel.
    - 3c1. The app shows "Couldn't reach TimeTravel. Check your connection and try again." and the plan stays as it was.

<a name="uc5"></a>

#### Use Case 5: Accept Disruption Suggestion

**Description**: When rain threatens an outdoor stop or a venue closes, a traveller in the trip compares the suggested day with the day as it is, then accepts it; the trip changes for everyone.

**Primary actor(s)**: Traveller (secondary: OpenWeather API, Google Places API)

**Main success scenario**:
1. A traveller in a trip under way opens it after the system has found a disruption (rain during an outdoor stop, or a closed venue) and suggested a new day. A suggestion made while the trip was closed or the device offline appears when they open it, and the Trips tab shows a red dot until they look.
2. The app shows a suggestion card above the trip, for example "Rain is likely at 10:45 during VanDusen Botanical Garden. Swap it for Canada Place?" (or "Take it out and keep the time free?" when no other activity fits), with a preview of the day if they accept: every stop with its new time, the removed stop struck through, the new one marked New, and moved ones with their old time.
3. The traveller taps Accept.
4. The system saves the new day, and every app with the trip open shows it with "Ava accepted a suggestion: swapped VanDusen Botanical Garden for Canada Place".

**Failure scenario(s)**:
- 3a. Someone changed the trip after the suggestion was made, or 12 hours passed.
    - 3a1. The suggestion is no longer shown; accepting it anyway shows "The trip changed since this suggestion; it no longer applies".
- 3b. The app cannot reach TimeTravel.
    - 3b1. The app shows "Couldn't reach TimeTravel. Check your connection and try again."; the trip stays as it is, and the suggestion is shown again the next time the trip opens.

### **3.6. Screen Mock-ups**

Screens from the CP3 build, signed in as a demo traveller:

| Sign in | Trips | Trip Builder | Trip | Trip map |
| --- | --- | --- | --- | --- |
| <img src="images/screen_sign_in.png" width="150"/> | <img src="images/screen_trips.png" width="150"/> | <img src="images/screen_trip_builder.png" width="150"/> | <img src="images/screen_trip.png" width="150"/> | <img src="images/screen_trip_map.png" width="150"/> |

| Explore & review | Group | Feed | Shared trip | Profile |
| --- | --- | --- | --- | --- |
| <img src="images/screen_explore.png" width="150"/> | <img src="images/screen_group.png" width="150"/> | <img src="images/screen_feed.png" width="150"/> | <img src="images/screen_shared_trip.png" width="150"/> | <img src="images/screen_profile.png" width="150"/> |

### **3.7. Non-Functional Requirements**

<a name="nfr1"></a>

1. **Trip generation time**
    - **Description**: Generating a 5-day trip takes under 3 seconds at the 95th percentile, measured at the back-end from request received to response sent.
    - **Justification**: The traveller waits on "Generate trip", and Nielsen puts the limit for keeping a user's attention at 10 s ([Nielsen, *Response Times: The 3 Important Limits*](https://www.nngroup.com/articles/response-times-3-important-limits/)); 3 s stays well inside it, with room for the travel-time lookups. Five days is a typical city break, and trips are at most 7 days.

<a name="nfr2"></a>

2. **Live update latency**
    - **Description**: When a trip changes (a traveller's adjustment or an accepted suggestion), every other device with the trip open shows the new plan within 2 seconds at the 95th percentile, in a group of up to 12 members.
    - **Justification**: Travellers standing together must see the same plan, and Nielsen puts the limit for an uninterrupted flow of thought at 1 s ([Nielsen, *Response Times: The 3 Important Limits*](https://www.nngroup.com/articles/response-times-3-important-limits/)). Nobody is waiting on another traveller's change, so twice that limit is enough, and 12 is the largest group the app allows.

<a name="nfr3"></a>

3. **Google Places cost**
    - **Description**: A city's activities cost at most 7 Google Places Text Search calls per week, however many travellers search or plan trips there; a live place search, at most 1 call per city per week, however often it is repeated; and an entered lodging, 1 call.
    - **Justification**: Text Search costs $32 per 1,000 calls beyond 5,000 free calls a month ([Google Maps Platform pricing](https://developers.google.com/maps/billing-and-pricing/pricing)), so the cost must not grow with how often travellers search; 7 calls (one per interest tag, as one search returns at most 20 places) a week is about 30 a month per city, so over 100 cities fit in the free calls. A week keeps opening hours and ratings current, as they rarely change faster.

---

## 4. Designs Specification

### **4.1. Main Components**

1. **User Service**
    - **Purpose**: Verifies Google ID tokens, issues session tokens and stores profiles. It is separate because every component depends on its session check and on its travellers, and it keeps all Google Identity code in one place.
    - **Interfaces**:
        1. `POST /api/auth/google` body `{ idToken: string }` returns `{ token: string, user: UserProfile }`
            - **Purpose**: Verifies the ID token with Google, creates or updates the user, and returns a 7-day session token. An invalid token is 401, and when Google cannot check it (not configured, or not reachable) it is 503, so the error blames the server rather than the traveller.
        2. `GET /api/users/me` returns `UserProfile { id, email, name, homeCity, interests }`
            - **Purpose**: Returns the signed-in traveller's profile; the app also uses it to validate a stored session.
        3. `PUT /api/users/me` body `{ homeCity?: string, interests?: string[] }` returns `UserProfile`
            - **Purpose**: Sets the traveller's home city and interests.
        4. `String verifySessionToken(String token)`
            - **Purpose**: Called by every component on each request; returns the token's user id or rejects the request with 401.
        5. `User findUser(String userId)`
            - **Purpose**: Returns one traveller (null if there is none), for the Friend Service, the Group Service, the Trip Engine and the Trip Sync Service.
        6. `String findUserName(String userId)`
            - **Purpose**: Returns one traveller's name, for the Live Event Service's texts and the Trip Engine's photo credits.
        7. `Map<String, String> userNames(String[] userIds)`
            - **Purpose**: Returns travellers' names by id, for the lists the Activity, Group, Nearby and Feed services and the Trip Engine return.
        8. `User[] findUsers(String[] userIds)`
            - **Purpose**: Returns travellers sorted by name, for the Friend Service's lists of friends and requests.
        9. `User[] searchUsers(String exceptId, String text, int limit)`
            - **Purpose**: Finds travellers whose name contains the text or whose email matches it, for the Friend Service's search.
        10. `String[] privateUserIds(String[] exceptIds)`
            - **Purpose**: Returns the private accounts outside the given travellers, for the Friend Service's feed audience.
        11. `User setUserPrivacy(String userId, boolean isPrivate)`
            - **Purpose**: Saves a traveller's privacy setting, for the Friend Service.
2. **Activity Service**
    - **Purpose**: Keeps each city's activities from Google Places, stores reviews, and computes community scores and tags. Keeping whole catalogues, and each live search, for 7 days bounds Places cost and latency (NFR 3).
    - **Interfaces**:
        1. `GET /api/activities?city=<city>&interest=<tag>` returns `{ city: string, activities: ActivityDto[] }`
            - **Purpose**: Returns a city's activities, best community score first, optionally for one interest. `ActivityDto` is `{ id, name, address, location, interests, durationMinutes, communityTags, googleRating, googleRatingCount, reviewCount, communityScore, openingHours, cost, verifiedReviewCount }`.
        2. `GET /api/activities/search?city=<city>&query=<text>` returns `{ city: string, activities: ActivityDto[] }`
            - **Purpose**: Live place search: up to 20 of the city's places whose name contains the text (at least 3 characters), with what Google Places Text Search finds for "&lt;text&gt; in &lt;city&gt;"; new places within 50 km join the city, and known ones never change. Google gets each search once per city every 7 days, and without Google only known places are searched.
        3. `POST /api/activities/{activityId}/reviews` body `{ rating: 1-5, comment?: string, tags?: { durationMinutes?, bestTimeOfDay?, cost?, setting? }, location?: { lat, lng } }` returns `{ review: ReviewDto, activity: ActivityDto }`
            - **Purpose**: Creates or edits the traveller's rating and review and returns the activity with its new score; two saves at once are applied one after the other, so the counts stay right. A `location` within 150 m of the place, on a day the place is in one of the traveller's trips, marks it verified, and it counts double.
        4. `GET /api/activities/{activityId}/reviews` returns `{ reviews: ReviewListItemDto[] }`
            - **Purpose**: Returns up to 50 reviews, verified first, then newest.
        5. `ActivityDto[] listActivities(String city, String interest)`
            - **Purpose**: Called by the Trip Engine for candidates (`interest` may be null); fetches the city from Google Places when it was not loaded in the last 7 days.
        6. `boolean isClosed(String activityId)`
            - **Purpose**: Called by the Disruption Service: whether a venue has closed, asking Google Places Place Details at most once every 6 hours per venue.
        7. Given at start-up: `ScheduledVisitCheck`, `boolean isScheduledOn(String userId, String activityId, String date)`
            - **Purpose**: Defined here and implemented by the Trip Engine, which knows the trips: whether the activity is a stop on that date in one of the traveller's trips, to verify a rating (3).
3. **Trip Engine**
    - **Purpose**: Plans trips with our own algorithm (candidate pruning, scoring and constrained day scheduling on a 15-minute grid, 4.8) and keeps them: it stores, adjusts, copies and deletes trips and their photos. Its scheduling core has no I/O, so the part we tune and test hardest is independent of transport and storage.
    - **Interfaces**:
        1. `POST /api/trips/generate` body `{ city, startDate, endDate, dayStart?, dayEnd?, arrivalTime?, departureTime?, interests?, pace?, lodging?, groupId?, transportMode?, budget?, mustSeeIds?, avoidIds? }` returns `TripDto`
            - **Purpose**: Creates a trip of up to 7 days and plans its days: `budget` leaves out pricier activities, `mustSeeIds` are scheduled first (with a warning for any that fit no day), `avoidIds` are left out, and with `groupId` the group's combined interests and vetoes replace the caller's. Dates are `YYYY-MM-DD`, times `HH:MM` and `transportMode` walk, transit or drive; `TripDto` holds the trip details, the resolved lodging, the days with timed stops and travel minutes, and any warnings.
        2. `GET /api/trips?groupId=<id>` returns `{ trips: TripSummary[] }`
            - **Purpose**: Returns the traveller's 20 most recent trips, or one group's with `groupId`; `mine` marks the trips the traveller planned, which they may delete.
        3. `GET /api/trips/{tripId}` returns `TripDto`
            - **Purpose**: Returns a trip the traveller owns or shares through a group (404 otherwise).
        4. `POST /api/trips/{tripId}/adjust` body `{ action, version, dayIndex, activityId?, toIndex?, fromTime? }` returns `TripDto`
            - **Purpose**: Serves Adjust Trip and Add Place to Trip: `action` is `lock`, `unlock`, `visit`, `unvisit`, `remove`, `add`, `move` (with `toIndex`) or `replan` (from an optional `fromTime`); locked and started stops keep their times, freed time goes to other activities, and `add` on a full day drops the lowest-ranked unlocked stops. A change that leaves no feasible day is refused (422), and `version` must be current (409 otherwise), so simultaneous edits never overwrite each other.
        5. `DELETE /api/trips/{tripId}` returns 204
            - **Purpose**: Deletes a trip and its photos; only the traveller who planned it may (403 otherwise), and a group trip goes for every member.
        6. `POST /api/trips/{tripId}/photos` with a JPEG or PNG body returns `TripPhotoDto`
            - **Purpose**: Adds a photo of up to 2 MB (413 above that) to a trip the caller can see (404 otherwise), up to 50 a trip (409 after that); photos never go on the feed or into a copied trip. `TripPhotoDto` is `{ id, tripId, addedBy: { id, name }, mine, createdAt }`.
        7. `GET /api/trips/{tripId}/photos` returns `{ photos: TripPhotoDto[] }`
            - **Purpose**: Returns the trip's photos, newest first, without their images; `mine` marks the caller's own.
        8. `GET /api/trips/{tripId}/photos/{photoId}` returns the `image/jpeg` or `image/png` bytes
            - **Purpose**: Returns one photo's image to a traveller who can see the trip.
        9. `DELETE /api/trips/{tripId}/photos/{photoId}` returns 204
            - **Purpose**: Removes a photo; only the traveller who added it may (403 otherwise).
        10. `TripDto getTrip(String userId, String tripId)`
            - **Purpose**: Called by the Trip Sync Service before a device subscribes to a trip or shares a position on it: the trip, if the traveller may see it (404 otherwise).
        11. `TripSnapshot snapshot(String userId, String tripId)`
            - **Purpose**: Called by the Feed Service to freeze a trip for a post.
        12. `TripDto copyTrip(String userId, TripSnapshot trip, String startDate, String note, CopiedFrom copiedFrom)`
            - **Purpose**: Called by the Feed Service to copy a shared trip onto new dates, re-timing each day for its weekday.
        13. `ProposedDay proposeReplacement(String tripId, int dayIndex, String activityId, Filter allowed)`
            - **Purpose**: Called by the Disruption Service: the day with one stop replaced by an allowed activity, or left free when none fits, without saving it.
        14. `TripDto applyProposedDay(String userId, String tripId, ProposedDay proposal, int dayIndex, String summary)`
            - **Purpose**: Called by the Disruption Service when a traveller accepts a suggestion: saves the day if the trip is unchanged (409 otherwise).
        15. `Trip findTrip(String tripId)`
            - **Purpose**: Returns a trip without an access check, for the Nearby and Disruption services, which check access themselves.
        16. `Trip[] tripsBetween(String from, String to)`
            - **Purpose**: Returns the trips under way between two dates, for the Disruption Service's timer.
        17. `Trip[] openTrips(String[] excludedGroupIds, String today, String lastStart)`
            - **Purpose**: Returns the group trips open to nearby travellers that start by `lastStart`, outside the given groups, for the Nearby Service.
        18. `void setOpenToJoin(String tripId, boolean openToJoin)`
            - **Purpose**: Opens a group trip to nearby travellers or closes it, for the Nearby Service.
        19. `void onTripChanged(TripListener listener)`, where `TripListener` is `void tripChanged(TripChange change)` and `TripChange` is `{ trip, actorId, summary }`
            - **Purpose**: The Trip Sync Service registers a listener here, which the Trip Engine calls after each saved change.
4. **Group Service**
    - **Purpose**: Manages groups, members, invite codes, and each member's interests and vetoes; group trips belong to the current members, so leaving a group removes access to its trips. It is separate because the Trip Engine and the Trip Sync Service need the same membership answer.
    - **Interfaces**:
        1. `POST /api/groups` body `{ name: string }` returns `GroupDto`
            - **Purpose**: Creates a group owned by the caller with a unique 6-character invite code. `GroupDto` is `{ id, name, inviteCode, myRole, members: [{ userId, name, role, interests, vetoedActivityIds }], createdAt }`.
        2. `GET /api/groups` returns `{ groups: GroupSummary[] }`
            - **Purpose**: Returns the caller's groups with their member counts and the caller's role.
        3. `POST /api/groups/join` body `{ inviteCode: string }` returns `GroupDto`
            - **Purpose**: Adds the caller to the group with that code, up to 12 members (409 only when it is full; joining twice at once joins once).
        4. `GET /api/groups/{groupId}` returns `GroupDto`
            - **Purpose**: Returns a group the caller belongs to (404 otherwise, so groups are not revealed).
        5. `PUT /api/groups/{groupId}/members/me` body `{ interests?: string[], vetoedActivityIds?: string[] }` returns `GroupDto`
            - **Purpose**: Sets the caller's interests and vetoes for the group's trips.
        6. `DELETE /api/groups/{groupId}/members/{userId}` returns 204
            - **Purpose**: A member leaves, or the owner removes a member; the owner cannot leave (409) and deletes the group instead.
        7. `DELETE /api/groups/{groupId}` returns 204
            - **Purpose**: The owner deletes the group and its trips (403 for other members).
        8. `GroupTripPreferences tripPreferences(String userId, String groupId)`
            - **Purpose**: Called by the Trip Engine: each interest weighted by the share of members who picked it, and all members' vetoes.
        9. `GroupTripPreferences preferencesOf(String groupId)`
            - **Purpose**: Returns the combined preferences without an access check, for callers that have already checked it.
        10. `String[] memberGroupIds(String userId)`
            - **Purpose**: Returns the groups a traveller belongs to, for the Trip Engine's visit check.
        11. `Group findGroup(String groupId)`
            - **Purpose**: Returns a group without an access check, for the Nearby and Disruption services.
        12. `Group[] findGroups(String[] groupIds)`
            - **Purpose**: Returns several groups at once, for the Nearby Service's list.
        13. `Group addMember(String groupId, String userId)`
            - **Purpose**: Adds a traveller with their profile interests in one atomic update (409 if full); used when joining by code and by the Nearby Service.
        14. `void onMembersLeft(MembersLeftListener listener)`, where `MembersLeftListener` is `void membersLeft(MembersLeft left)` and `MembersLeft` is `{ groupId, userIds, tripIds }`
            - **Purpose**: The Trip Sync Service registers a listener here, which the Group Service calls with who lost access to which trips after a member leaves or is removed, or the group is deleted.
        15. Given at start-up: `GroupTrips`, `String[] idsOf(String groupId)`
            - **Purpose**: Defined here and implemented by the Trip Engine, which keeps the trips: the group's trips, so members who leave lose them.
        16. Given at start-up: `GroupTrips`, `void deleteAll(String groupId)`
            - **Purpose**: Defined here and implemented by the Trip Engine: deletes the group's trips, with their photos, when the group is deleted.
5. **Trip Sync Service**
    - **Purpose**: A Socket.io hub with one room per trip and one per signed-in traveller. A persistent socket, rather than polling, delivers a change to every device within seconds (NFR 2).
    - **Interfaces**:
        1. Socket.io handshake `auth: { token }`
            - **Purpose**: Connects a device for the traveller whose session token it sends; a missing or invalid token is refused.
        2. Client event `subscribe { tripId }`, acknowledged with `{ ok: true }` or `{ ok: false, error }`
            - **Purpose**: Puts the device in the trip's room if its traveller may see the trip; changes themselves go through the REST API, so each is validated and versioned in one place.
        3. Client event `unsubscribe { tripId }`
            - **Purpose**: Takes the device out of the trip's room when the trip screen closes.
        4. Server event `tripUpdated { trip: TripDto, actorId, summary }`
            - **Purpose**: Sends every saved change to the trip's room, with a summary such as "Ava removed English Bay Beach".
        5. Client event `shareLocation { tripId, lat, lng }` (acknowledged)
            - **Purpose**: Relays a subscribed device's position to the trip's other subscribers, after checking again that its traveller can still see the trip; the server stores nothing.
        6. Client event `stopSharingLocation { tripId }`
            - **Purpose**: Stops relaying the device's position.
        7. Server events `memberLocation { tripId, userId, name, lat, lng, at }` and `memberLocationStopped { tripId, userId }`
            - **Purpose**: A shared position, and its end, on the other subscribers' maps.
        8. Server event `suggestionAdded { suggestion: SuggestionDto }`
            - **Purpose**: Pushes each new disruption suggestion to the trip's room, as the Disruption Service passes it on.
        9. Server event `tripAccessLost { tripId }`
            - **Purpose**: Sent to every device of a traveller who left the trip's group, was removed, or whose group was deleted; those devices leave the room and stop sharing their position at once.
        10. Server event `liveEvent { type, area, text, actorId, groupId?, tripId?, postId?, at }`
            - **Purpose**: Tells every device of a traveller about something another traveller (or the Disruption Service) did that concerns them, such as "Ava joined Crew": a friend request and its answer, a member joining or leaving, a join request and its answer, a like or comment, or a new suggestion. `area` is the tab it belongs to (`trips`, `groups`, `feed` or `profile`), and the traveller who acted never gets their own event.
6. **Disruption Service**
    - **Purpose**: A timer that checks trips under way for rain during outdoor stops and closed venues, and keeps each proposed change as a suggestion until a traveller in the trip answers it. It is separate so the Trip Engine never waits on weather or venue checks.
    - **Interfaces**:
        1. `int checkActiveTrips()`
            - **Purpose**: Runs every 30 minutes: checks the forecast and the venues of stops starting within 36 hours on trips under way, and makes a suggestion for each disrupted stop; one trip's failure never stops the others.
        2. `boolean suggest(String tripId, int dayIndex, String activityId, String reason)`
            - **Purpose**: Asks the Trip Engine for the day without the disrupted stop and keeps it as a suggestion for 12 hours, unless one is already waiting for that stop, then tells its listeners.
        3. `GET /api/suggestions?tripId=<id>` returns `{ suggestions: SuggestionDto[] }`
            - **Purpose**: Returns the trip's waiting suggestions for its current version. `SuggestionDto` is `{ id, tripId, dayIndex, date, activityId, activityName, reason, message, proposedStops, proposedDay, createdAt, expiresAt }`, where `proposedDay` is the whole day if accepted, for the preview.
        4. `POST /api/suggestions/{suggestionId}/accept` returns `TripDto`
            - **Purpose**: Saves the proposed day if the trip is unchanged (409 otherwise) and pushes it like any adjustment.
        5. `POST /api/suggestions/{suggestionId}/decline` returns 204
            - **Purpose**: Declines the suggestion and leaves the trip as it is; each suggestion is answered once (409 after that).
        6. `void onSuggestion(SuggestionListener listener)`, where `SuggestionListener` is `void suggestionAdded(SuggestionDto suggestion)`
            - **Purpose**: The Trip Sync Service registers a listener here, which the Disruption Service calls with each new suggestion.

7. **Friend Service**
    - **Purpose**: Manages traveller search, friend requests, friendships and account privacy. It is separate so the rule for who sees a traveller's details and posts lives in one place.
    - **Interfaces**:
        1. `GET /api/travellers?search=<text>` returns `{ travellers: TravellerDto[] }`
            - **Purpose**: Returns up to 20 travellers whose name contains the text or whose email matches it exactly. `TravellerDto` is `{ id, name, homeCity, isPrivate, friendship }`, where `friendship` is `self`, `none`, `requested`, `incoming` or `friends`, and a private non-friend's `homeCity` is empty.
        2. `GET /api/travellers/{userId}` returns `TravellerDto` with `friendCount`
            - **Purpose**: Returns one traveller's profile as the caller may see it.
        3. `GET /api/friends` returns `{ isPrivate, friends: TravellerDto[], incoming: TravellerDto[], outgoing: TravellerDto[] }`
            - **Purpose**: Returns the caller's friends, received and sent requests, and privacy setting.
        4. `POST /api/friends/requests` body `{ userId }` returns `TravellerDto`
            - **Purpose**: Sends a friend request, or accepts theirs if that traveller already asked the caller.
        5. `POST /api/friends/requests/{userId}/accept` returns `TravellerDto`
            - **Purpose**: Accepts that traveller's request.
        6. `DELETE /api/friends/{userId}` returns 204
            - **Purpose**: Removes the friend, the request the caller sent them, or the request they sent the caller (declining it).
        7. `PUT /api/friends/privacy` body `{ isPrivate: boolean }` returns `{ isPrivate }`
            - **Purpose**: Makes the caller's account private or public.
        8. `Audience audience(String viewerId)`
            - **Purpose**: Called by the Feed Service: whose posts the viewer may see (their own and friends' always, others' only if public).
        9. `boolean canSee(String viewerId, String authorId)`
            - **Purpose**: Called by the Feed Service: whether the viewer may see one author's posts.

8. **Feed Service**
    - **Purpose**: Manages posts, likes, comments and copying shared trips. It is separate because posts outlive their trips and follow the Friend Service's access rule, which keeps the Trip Engine focused on planning.
    - **Interfaces**:
        1. `POST /api/posts` body `{ tripId, rating: 1-5, caption?, linkToOriginal? }` returns `PostDetailDto`
            - **Purpose**: Shares a frozen copy of a trip with a rating and optional caption; a copy of a shared trip is linked to the first trip when its stops are unchanged or it says `linkToOriginal: true`, a changed copy that says neither is refused (400), and the original's planner gets a `tripTaken` live event. `PostDto` is `{ id, author: { id, name }, city, startDate, endDate, dayCount, stopCount, rating, caption, likeCount, likedByMe, commentCount, mine, takenBy, averageRating, original, createdAt }`, where `takenBy` counts the planner and every linked copy, `averageRating` averages their ratings and `original` is `{ postId, planner }` for a linked copy; `PostDetailDto` adds the `trip`.
        2. `GET /api/posts?feed=friends|everyone&city=<city>&authorId=<id>&before=<ISO time>` returns `{ posts: PostDto[] }`
            - **Purpose**: Returns 20 cards at a time, newest first: `friends` is the caller's and friends' posts plus the originals of trips their friends took, `everyone` leaves out private accounts the caller is not friends with, and a linked copy never has a card of its own. With `authorId`, a traveller's own posts include their linked copies with their own trip; `city` and `authorId` filter, and `before` pages.
        3. `GET /api/posts/{postId}` returns `PostDetailDto`
            - **Purpose**: Returns one post if the caller may see it (404 otherwise, so private posts are not revealed).
        4. `DELETE /api/posts/{postId}` returns 204
            - **Purpose**: The author deletes the post and its comments, leaving the source trip as it is; copies linked to it become posts of their own.
        5. `PUT /api/posts/{postId}/like` returns `{ likeCount, likedByMe }`
            - **Purpose**: Likes the post.
        6. `DELETE /api/posts/{postId}/like` returns `{ likeCount, likedByMe }`
            - **Purpose**: Takes back the caller's like.
        7. `GET /api/posts/{postId}/comments` returns `{ comments: CommentDto[] }`
            - **Purpose**: Returns the post's comments, oldest first. `CommentDto` is `{ id, author: { id, name }, text, mine, createdAt }`.
        8. `POST /api/posts/{postId}/comments` body `{ text }` returns `CommentDto`
            - **Purpose**: Adds a comment.
        9. `DELETE /api/posts/{postId}/comments/{commentId}` returns 204
            - **Purpose**: The comment's author or the post's author removes the comment.
        10. `POST /api/posts/{postId}/copy` body `{ startDate }` returns `TripDto`
            - **Purpose**: Copies the trip into the caller's trips from `startDate` with the Trip Engine's `copyTrip`, leaving out (with a warning) a stop that no longer fits; the copy remembers the first post of the trip (`copiedFrom`).
        11. `GET /api/posts/{postId}/takers` returns `{ takers: [{ postId, traveller: { id, name }, rating, caption, planner, createdAt }], hiddenCount }`
            - **Purpose**: Lists who took the trip of a post (or of the original it is linked to), planner first: public travellers, the caller's friends and the caller. Private travellers who are not friends are only counted.

9. **Nearby Service**
    - **Purpose**: Manages group trips opened to nearby travellers and requests to join them. It is separate because it applies one privacy rule across trip locations and group membership: nearby travellers see the plan, never where members stay or are.
    - **Interfaces**:
        1. `PUT /api/nearby/trips/{tripId}` body `{ openToJoin: boolean }` returns `{ openToJoin }`
            - **Purpose**: The group's owner opens or closes a group trip to nearby travellers, through the Trip Engine's `setOpenToJoin`.
        2. `GET /api/nearby/trips?lat=<lat>&lng=<lng>` returns `{ trips: NearbyTripDto[] }`
            - **Purpose**: Returns up to 20 open trips, nearest first, with a stop within 10 km that start within 7 days, leaving out the caller's groups. `NearbyTripDto` is `{ tripId, groupId, groupName, organizer, memberCount, city, startDate, endDate, stopNames, interests, distanceKm, myRequest }`, with no lodging or position.
        3. `POST /api/nearby/trips/{tripId}/requests` body `{ note? }` returns `JoinRequestDto`
            - **Purpose**: Asks to join the trip's group, refused if the trip is not open or the caller is already a member or has a pending request. `JoinRequestDto` is `{ id, tripId, groupId, requester: { id, name }, note, status, createdAt }`.
        4. `GET /api/nearby/requests?groupId=<id>` returns `{ requests: JoinRequestDto[] }`
            - **Purpose**: Returns the group's pending requests to its owner.
        5. `POST /api/nearby/requests/{requestId}/accept` returns `JoinRequestDto`
            - **Purpose**: The owner accepts a request once, adding the traveller through the Group Service's `addMember`.
        6. `POST /api/nearby/requests/{requestId}/decline` returns `JoinRequestDto`
            - **Purpose**: The owner declines a request once.
10. **Notification Service**
    - **Purpose**: Keeps every live event for each traveller it concerns, unread until they open the part of the app it belongs to, where the app shows a red dot. It is separate so the dots survive a restart without each service storing its own history.
    - **Interfaces**:
        1. `GET /api/notifications` returns `{ notifications: NotificationDto[], unread: { trips, groups, feed, profile } }`
            - **Purpose**: Returns the caller's 30 newest notifications and the unread count for each tab. `NotificationDto` is `{ id, type, area, text, actorId, groupId, tripId, postId, read, at }`.
        2. `POST /api/notifications/read` body `{ area?: "trips" | "groups" | "feed" | "profile" }` returns `{ unread }`
            - **Purpose**: Marks the caller's notifications in one area read (every area without one), when the traveller opens that tab.
        3. `void store(String[] recipientIds, LiveEvent event)`
            - **Purpose**: The listener it registers with the Live Event Service: keeps one notification per recipient of every live event for 30 days.
11. **Live Event Service**
    - **Purpose**: Carries live events from the services that cause them to their listeners: the Trip Sync Service pushes each to the recipients' devices, and the Notification Service keeps it for the red dots. It is separate so the services that publish events depend on it alone, not on the Socket.io hub.
    - **Interfaces**:
        1. `void publish(String[] recipientIds, LiveEvent event)`
            - **Purpose**: Called by the Friend, Group, Nearby, Feed and Disruption services after each change that concerns another traveller; a listener that fails is logged and never fails the change itself.
        2. `void subscribe(LiveEventListener listener)`, where `LiveEventListener` is `void liveEvent(String[] recipientIds, LiveEvent event)`
            - **Purpose**: The Trip Sync and Notification services register here to receive every live event.

### **4.2. Databases**

1. **MongoDB** (one database, accessed through Mongoose)
    - **Purpose**: Stores these collections:
        - `users`: Google identity, home city, interests and privacy.
        - `friendships`: friend requests and friendships, unique per pair of travellers.
        - `activities`: the cached catalogue and review counters, with a 2dsphere index on location.
        - `citycatalogues`: when each city was last fetched, for cache expiry, and when a refresh last failed.
        - `placesearches`: each live place search sent to Google for a city, with the places it found and when, so the same search is not sent again for 7 days.
        - `reviews`: ratings, comments and tags, each marked verified or not, with a version so two edits at once cannot both count.
        - `groups`: the invite code and each member's role, interests and vetoes.
        - `trips`: one document per trip with its days, stops, options and group, and for a copy the post it came from and whether its stops changed since. Stored as `itineraries` before CP3; the back-end moves old data on start.
        - `tripphotos`: each trip's photos (the image, its type, who added it and when), indexed by trip.
        - `joinrequests`: requests to join a group through a nearby trip, and their answers.
        - `suggestions`: proposed days for disrupted stops, with the trip version they were made from.
        - `traveltimes`: cached Google Routes times, deleted after a week by a time-to-live index.
        - `posts`: frozen trips with a rating, caption and likes, and for a linked copy its original post, indexed for the feed.
        - `comments`: comments on posts, indexed by post.
        - `notifications`: each traveller's live events with their tab and whether they were read, deleted after 30 days by a time-to-live index.
    - **Why MongoDB, not MySQL**: a trip is one nested, variable-shaped document per trip, and activities need 2dsphere geo queries. A relational schema would join five tables to read a single day.

### **4.3. External Modules**

1. **Google Identity Services**
    - **Purpose**: Signs the traveller in on the device and issues the ID token that the User Service verifies. Chosen because every Android user has a Google account and Credential Manager is Android's own sign-in API; Firebase Authentication would add a second service for the same token.
    - **Interfaces**: `Credential getCredential(GetSignInWithGoogleOption option)` on the device returns a Google ID token; `LoginTicket verifyIdToken({ idToken, audience })` (Google Auth Library) checks it on the back-end.
2. **Google Places API (New)**
    - **Purpose**: Supplies each city's activities (coordinates, types, rating, opening hours), finds the lodging, and reports whether a venue on a trip under way has closed. Chosen for worldwide opening hours and ratings in one API; OpenStreetMap has no ratings and patchy hours.
    - **Interfaces**: `POST https://places.googleapis.com/v1/places:searchText` body `{ textQuery, pageSize? }` returns `{ places: Place[] }` (at most 20); `GET https://places.googleapis.com/v1/places/{placeId}` returns `Place` with `businessStatus`.
3. **Google Routes API**
    - **Purpose**: Supplies travel times among the lodging and the best candidates, in batches kept for a week; if Routes fails, the engine uses an offline estimate (straight-line distance times a detour factor), so planning degrades instead of failing. Chosen because one matrix request returns every pair, where the Directions API needs one request per pair and OSRM would need a server of our own.
    - **Interfaces**: `POST https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix` body `{ origins, destinations, travelMode }` returns `RouteMatrixElement[] { originIndex, destinationIndex, duration }`.
4. **Google Maps SDK for Android**
    - **Purpose**: Draws the trip map, with a key restricted to the app's package and signing certificates. Chosen because it shares the Google project and key with the other Google APIs and has Compose support; osmdroid would need its own tile source.
    - **Interfaces**: `GoogleMap(cameraPositionState) { Marker(state, title); Polyline(points) }` (Maps Compose).
5. **Fused Location Provider** (Google Play services)
    - **Purpose**: Gives the traveller's position while the map is open, for distances, ticking off stops and sharing with the group. Chosen because it combines GPS, Wi-Fi and cell signals for less battery than Android's own `LocationManager`.
    - **Interfaces**: `void requestLocationUpdates(LocationRequest request, LocationCallback callback, Looper looper)` and `Task<Location> getCurrentLocation(CurrentLocationRequest request, CancellationToken token)`.
6. **OpenWeather API, 5-day forecast**
    - **Purpose**: Gives the 3-hour forecast at a trip's lodging, used to detect rain during outdoor stops. Chosen because its free plan includes a 5-day forecast with the chance of rain in each 3-hour slot, enough for stops in the next 36 hours.
    - **Interfaces**: `GET https://api.openweathermap.org/data/2.5/forecast?lat=<lat>&lon=<lng>&appid=<key>` returns `{ city: { timezone }, list: [{ dt, pop, weather }] }`.

### **4.4. Frameworks and Libraries**

Back-end:
1. **Express 5**
    - **Purpose**: HTTP server and routing for the REST API.
    - **Reason**: the course's standard Node.js framework; version 5 forwards errors from async handlers to the error handler.
2. **Mongoose 8**
    - **Purpose**: MongoDB schemas, validation and queries.
    - **Reason**: typed schemas with validation and 2dsphere index support.
3. **zod**
    - **Purpose**: Validates request bodies and query strings.
    - **Reason**: one schema gives both validation and the TypeScript type of the input.
4. **google-auth-library**
    - **Purpose**: Verifies Google ID tokens.
    - **Reason**: Google's official library; it checks the signature, audience and expiry.
5. **jsonwebtoken**
    - **Purpose**: Signs and verifies TimeTravel session tokens.
    - **Reason**: stateless tokens, so the back-end keeps no session table.
6. **Socket.io** (server, and `io.socket:socket.io-client` in the app)
    - **Purpose**: The live connection of the Trip Sync Service.
    - **Reason**: on the course's approved-library list, and it provides the rooms, acknowledgements and reconnection that plain WebSockets lack.
7. **Jest, Supertest and mongodb-memory-server**
    - **Purpose**: Back-end interface, unit and non-functional tests.
    - **Reason**: Jest is the course's testing framework; Supertest drives the Express app in-process; mongodb-memory-server gives every run a real, throwaway MongoDB.

Front-end:
1. **Jetpack Compose with Material 3**
    - **Purpose**: All screens.
    - **Reason**: required by the course; Material 3 theming carries the presentation's palette and serif headings.
2. **Navigation Compose and Lifecycle ViewModel**
    - **Purpose**: Screen navigation, and screen state that survives configuration changes.
    - **Reason**: the standard Jetpack architecture for Compose apps.
3. **Retrofit with Gson, on OkHttp**
    - **Purpose**: Calls the REST API; OkHttp adds the session token to every request.
    - **Reason**: the most common type-safe HTTP client for Android.
4. **Maps Compose and Play services location**
    - **Purpose**: The trip map screen and the device's position.
    - **Reason**: Maps Compose builds the map like any other Compose screen, and the fused location provider uses less battery than reading GPS directly.
5. **Credential Manager with the Google ID library**
    - **Purpose**: "Sign in with Google" on the device.
    - **Reason**: Android's recommended sign-in API, replacing the deprecated Google Sign-In for Android.

Deployment: **Docker Compose** runs the back-end and MongoDB together on a cloud VM.

### **4.5. Dependencies Diagram**

![Dependency diagram](images/dependency_diagram.png)

Each arrow points from a component to one it calls. A component that needs to hear about changes (the Trip Sync Service, for trip changes, members leaving and new suggestions) registers a listener with the component that makes them, and a component that needs something from one that depends on it (the Activity and Group services, from the Trip Engine) defines the interface it needs and is given an implementation, so every arrow points one way. Every component also checks each request's session with the User Service and gets travellers' names from it; those arrows are left out. The app calls every component except the Live Event Service, and every component except the Trip Sync and Live Event services keeps its data in MongoDB; each of these is drawn as one arrow so the diagram stays readable.

Source: [`res/dependency_diagram.svg`](res/dependency_diagram.svg), laid out from [`res/dependency_diagram.puml`](res/dependency_diagram.puml).

### **4.6. Use Case Sequence Diagram (5 Most Major Use Cases)**

1. [**Browse Activities**](#uc1)\
![Sequence diagram: Browse Activities](images/seq_browse_activities.png)
2. [**Rate Activity**](#uc2)\
![Sequence diagram: Rate Activity](images/seq_rate_activity.png)
3. [**Create Trip**](#uc3)\
![Sequence diagram: Create Trip](images/seq_create_trip.png)
4. [**Adjust Trip**](#uc4)\
![Sequence diagram: Adjust Trip](images/seq_adjust_trip.png)
5. [**Accept Disruption Suggestion**](#uc5)\
![Sequence diagram: Accept Disruption Suggestion](images/seq_accept_suggestion.png)

The PlantUML sources are in [`res/`](res/).

### **4.7. Design of Non-Functional Requirements**

1. [**Trip generation time**](#nfr1)
    - **Implementation**: The Trip Engine plans from at most 40 candidates near the lodging and loads every travel time before it starts, so planning makes no outside calls, and it improves each day with reorder and swap moves for at most 200 ms (4.8). The automatic check, `backend/tests/nfr/tripGenerationTime.test.ts`, times 20 generations of a 5-day trip from 40 candidates and fails if the 95th percentile reaches 3 s.
2. [**Live update latency**](#nfr2)
    - **Implementation**: Each open trip screen keeps one Socket.io connection in the trip's room, and a saved change is broadcast as `tripUpdated` with the whole trip, so devices re-render without another request. `backend/tests/nfr/liveUpdateLatency.test.ts` times 60 deliveries to the other members of a 4-member group, and the app test `LiveUpdateRenderTest` times a change made elsewhere until it is gone from the screen; both fail at 2 s.
3. [**Google Places cost**](#nfr3)
    - **Implementation**: The Activity Service keeps each city's activities and each live search for 7 days (`citycatalogues.fetchedAt`, `placesearches.searchedAt`) and waits an hour before retrying a failed refresh, and planning reads only stored activities, so only an entered lodging calls Places. `backend/tests/nfr/placesUsage.test.ts` counts a fake Places client's calls over two simulated weeks of searches, live searches and trips, and through an outage, and fails on any call beyond these limits.

### **4.8. Trip-Planning Algorithm**

The Trip Engine ([`backend/src/trips/engine/`](../backend/src/trips/engine/)) turns a trip's details into a day-by-day plan. Choosing and ordering stops to collect the most value without breaking opening hours or the day's hours is an Orienteering Problem with Time Windows, which is NP-hard, so the engine uses a fast heuristic that plans a 5-day trip in under 3 seconds (NFR 1).

1. **What the trip may contain.** The city's activities within the trip's budget, minus the places the organizer avoids and, for a group trip, every member's vetoes.
2. **How it prioritizes interests.** Each activity has a *community score*: a weighted average of the city's mean rating (worth 5 votes), Google's rating (worth up to 20 votes) and TimeTravel reviews, with verified reviews counting twice, so one 5-star review cannot outrank a well-reviewed landmark. The planner maximizes each activity's *utility*:
    - For a traveller: the score times 1.5 if the activity matches one of their interests, and times 0.5 if it does not. With no interests chosen, the utility is the score.
    - For a group: the multiplier grows from 0.5 to 1.5 with the share of members who picked the activity's best-matching interest.
    - A must-see place gets 1000 more, so it always comes first.
3. **Pruning.** Places more than 25 km from the lodging (unless must-see) and places never open long enough during the trip's hours are dropped. The 40 with the highest utility are kept, which keeps the search fast.
4. **How it manages time.** Every day starts and ends at the lodging, within the day's hours; the first day starts at the arrival time and the last ends by the departure time. A day is checked by walking its route in order:
    - Each stop is reached after the travel time from the previous place (from Google Routes between the lodging and the 12 best places, estimated from distance otherwise), plus the pace's buffer before every stop after the first (relaxed 30 minutes, moderate 15, packed 5).
    - The stop starts once the place is open, on the next quarter hour, unless waiting for the quarter hour would miss its closing time. A route is rejected if any visit misses its opening hours or the traveller cannot be back at the lodging before the day ends.
5. **Building each day.**
    - *Greedy insertion*: repeatedly add the stop, at the position in the route, with the best value per minute, utility / (visit length + extra travel)<sup>e</sup>, until the pace's limit (3, 5 or 7 stops) is reached or nothing else fits.
    - *Local search*, for up to 200 ms per day: reorder the stops (reverse a stretch, or move one stop) to get back to the lodging sooner, or swap a stop for an unscheduled one of higher utility; after each change, greedy insertion fills the freed time. It stops when no change helps.
    - The day is built three times, with e = 1, 0.5 and 0 (from value per minute to raw value), and the version with the most utility, then the least travel, is kept. A place used on one day is not used again in the trip.

```
planTrip(activities, request):
    ranked = prune(activities, request)                  // within 25 km, open during the trip, top 40 by utility
    used = {}
    for each day of the trip:
        pool = ranked without used
        best = none
        for e in [1, 0.5, 0]:
            day = greedyFill(empty day, pool, e)         // best utility / (visit + extra travel)^e, up to the pace's limit
            day = localSearch(day, pool, 200 ms / 3)     // reorder or swap, refill the freed time, while it helps
            best = better of best and day                // more utility, then less travel
        used = used + best's stops
    return the days
```

Adjusting a trip (removing, moving or adding a stop, re-planning a day, or accepting a suggestion) reuses steps 4 and 5 for that day only, keeping locked and already started stops where they are.
