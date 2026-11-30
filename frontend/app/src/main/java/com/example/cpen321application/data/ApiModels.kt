package com.example.cpen321application.data

/** Request and response bodies of the TimeTravel back-end REST API. */

data class GoogleSignInRequest(val idToken: String)

data class UserProfile(
    val id: String,
    val email: String,
    val name: String,
    /** Prefills Explore and the Trip Builder; empty until the traveller sets it. */
    val homeCity: String,
    val interests: List<String>,
)

data class ProfileUpdateRequest(val homeCity: String, val interests: List<String>)

data class SignInResponse(val token: String, val user: UserProfile)

/** The JSON body the back-end sends with every 4xx/5xx response. */
data class ErrorResponse(val error: String?, val details: List<String>?)

data class GeoPoint(val lat: Double, val lng: Double)

/** An opening window on a weekday (0 = Sunday), in minutes after local midnight. */
data class OpeningPeriod(val day: Int, val openMinute: Int, val closeMinute: Int)

/** The most-reported structured tags for an activity; each is null until a traveller reports it. */
data class CommunityTags(val bestTimeOfDay: String?, val cost: String?, val setting: String?)

/** An activity in a city's catalogue ("Activity" alone would clash with android.app.Activity). */
data class TravelActivity(
    val id: String,
    val name: String,
    val address: String,
    val location: GeoPoint,
    val interests: List<String>,
    val durationMinutes: Int,
    val communityTags: CommunityTags?,
    val googleRating: Double?,
    val googleRatingCount: Int,
    /** free, low, medium or high, from travellers' tags or Google; null when unknown. */
    val cost: String?,
    val reviewCount: Int,
    val communityScore: Double,
    /** null when the opening hours are unknown. */
    val openingHours: List<OpeningPeriod>?,
    /** Reviews written at the place on a day it was in the reviewer's trip. */
    val verifiedReviewCount: Int = 0,
)

data class ActivitiesResponse(val city: String, val activities: List<TravelActivity>)

/** Optional structured tags a traveller attaches to a rating; null fields are left out of the request. */
data class ReviewTags(
    val durationMinutes: Int? = null,
    val bestTimeOfDay: String? = null,
    val cost: String? = null,
    val setting: String? = null,
)

/** `location` is where the traveller is while reviewing, sent so the visit can be verified; null leaves it out. */
data class ReviewRequest(val rating: Int, val comment: String, val tags: ReviewTags, val location: GeoPoint? = null)

data class Review(
    val id: String,
    val activityId: String,
    val rating: Int,
    val comment: String,
    val updatedAt: String,
    /** Written at the place on a day it was in the traveller's trip; it counts double. */
    val verified: Boolean = false,
)

/** A review as other travellers read it. */
data class ReviewListItem(
    val id: String,
    val author: String,
    val rating: Int,
    val comment: String,
    val verified: Boolean,
    val updatedAt: String,
)

data class ReviewsResponse(val reviews: List<ReviewListItem>)

data class ReviewResponse(val review: Review, val activity: TravelActivity)

/** A trip for the Trip Engine. Times are HH:MM; null optional fields are left out of the request. */
data class GenerateTripRequest(
    val city: String,
    val startDate: String,
    val endDate: String,
    val dayStart: String,
    val dayEnd: String,
    val arrivalTime: String?,
    val departureTime: String?,
    val interests: List<String>,
    val pace: String,
    val lodging: String?,
    /** Plans the trip for this group; the members' own interests and vetoes are used instead of `interests`. */
    val groupId: String? = null,
    /** walk, transit or drive. */
    val transportMode: String = "transit",
    /** any, low or medium. */
    val budget: String = "any",
    val mustSeeIds: List<String> = emptyList(),
    val avoidIds: List<String> = emptyList(),
)

/** Where each day starts and ends; source is "places" or "city-centre". */
data class Lodging(val label: String, val lat: Double, val lng: Double, val source: String)

data class TripStop(
    val activityId: String,
    val name: String,
    val address: String,
    val location: GeoPoint,
    val interests: List<String>,
    val startTime: String,
    val endTime: String,
    /** Travel from the previous stop, or from the lodging for the first stop. */
    val travelMinutes: Int,
    val communityScore: Double,
    /** A locked stop stays in place when the day is re-planned. */
    val locked: Boolean,
    /** Ticked off when a traveller was there, by hand or by the map when they arrive. */
    val visited: Boolean = false,
)

data class TripDay(val date: String, val weekday: Int, val stops: List<TripStop>, val returnTravelMinutes: Int)

data class Trip(
    val id: String,
    /** The group the trip belongs to, or null for a personal trip. */
    val groupId: String?,
    val city: String,
    val startDate: String,
    val endDate: String,
    val dayStart: String,
    val dayEnd: String,
    val arrivalTime: String?,
    val departureTime: String?,
    val interests: List<String>,
    val pace: String,
    val transportMode: String,
    val budget: String,
    val mustSeeIds: List<String>,
    val avoidIds: List<String>,
    /** google-routes or estimate. */
    val travelTimeSource: String,
    val lodging: Lodging,
    val days: List<TripDay>,
    val unscheduledCount: Int,
    val warnings: List<String>,
    /** Sent back with every adjustment, so an out-of-date copy cannot overwrite someone else's change. */
    val version: Int,
    val createdAt: String,
    val openToJoin: Boolean = false,
    /** For a copy of a shared trip: the post it came from. */
    val copiedFrom: CopiedFrom? = null,
    /** For a copy: whether its stops changed since it was copied, so sharing it asks whether to link back. */
    val modifiedSinceCopy: Boolean = false,
)

/** Where a copied trip came from: the shared trip's post and its planner. */
data class CopiedFrom(val postId: String, val authorId: String)

/**
 * One change to a day: action is lock, unlock, remove, move (with toIndex) or replan (with an optional fromTime).
 * Null fields are left out of the request.
 */
data class AdjustRequest(
    val action: String,
    val version: Int,
    val dayIndex: Int,
    val activityId: String? = null,
    val toIndex: Int? = null,
    val fromTime: String? = null,
)

/** A live update pushed by the back-end after anyone in the trip adjusts it. */
data class TripChange(val trip: Trip, val actorId: String, val summary: String)

/** A change proposed after a disruption (rain on an outdoor stop, or a closed venue); nothing changes until accepted. */
data class Suggestion(
    val id: String,
    val tripId: String,
    val dayIndex: Int,
    val date: String,
    val activityId: String,
    val activityName: String,
    /** rain or closed. */
    val reason: String,
    val message: String,
    /** The day's stops if accepted, in order. */
    val proposedStops: List<String>,
    /** The whole day if accepted, with times, for comparing with the day as it is. */
    val proposedDay: ProposedDay,
    val createdAt: String,
    val expiresAt: String,
)

data class SuggestionsResponse(val suggestions: List<Suggestion>)

/** The day a suggestion proposes. */
data class ProposedDay(val stops: List<ProposedStop>, val returnTravelMinutes: Int)

data class ProposedStop(val activityId: String, val name: String, val startTime: String, val endTime: String, val travelMinutes: Int)

data class TripSummary(
    val id: String,
    val groupId: String?,
    val city: String,
    val startDate: String,
    val endDate: String,
    val pace: String,
    val stopCount: Int,
    val createdAt: String,
    /** True when the group's owner opened the trip to travellers nearby. */
    val openToJoin: Boolean = false,
    /** True when the traveller planned this trip, so they may delete it. */
    val mine: Boolean = false,
)

data class TripsResponse(val trips: List<TripSummary>)

/** Who added a trip photo. */
data class PhotoAuthor(val id: String, val name: String)

/** A photo on a trip, as listed; its image is fetched on its own. */
data class TripPhoto(
    val id: String,
    val tripId: String,
    val addedBy: PhotoAuthor,
    /** True when the traveller added it, so they may remove it. */
    val mine: Boolean = false,
    val createdAt: String,
)

data class TripPhotosResponse(val photos: List<TripPhoto>)
