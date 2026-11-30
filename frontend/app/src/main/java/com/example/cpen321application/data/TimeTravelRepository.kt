package com.example.cpen321application.data

import android.app.Activity
import kotlinx.coroutines.flow.Flow

private const val HTTP_UNAUTHORIZED = 401
private const val HTTP_NOT_FOUND = 404

/** A place search this short is filtered on the phone; longer ones also ask Google Places through the back-end. */
const val MIN_PLACE_SEARCH_LENGTH = 3

/** How long typing must pause before a place search is sent, so one search goes out per word, not per letter. */
const val PLACE_SEARCH_DELAY_MS = 400L

/** The app's single entry point to the back-end and the stored session. */
class TimeTravelRepository(
    private val api: TimeTravelApi,
    private val sessionStore: SessionStore,
    private val googleSignIn: GoogleSignInClient,
) {
    /** Fires when the back-end turns the stored session down, so the app can ask the traveller to sign in again. */
    val sessionExpired: Flow<Unit> = sessionStore.expired

    val isSignInConfigured: Boolean
        get() = googleSignIn.isConfigured

    /** Google sign-in, then exchange of the Google ID token for a TimeTravel session. */
    suspend fun signIn(activity: Activity): Result<UserProfile> {
        val idToken = try {
            googleSignIn.requestIdToken(activity)
        } catch (error: SignInException) {
            return Result.failure(error)
        }
        return apiCall { api.signInWithGoogle(GoogleSignInRequest(idToken)) }.map { response ->
            sessionStore.save(response.token)
            response.user
        }
    }

    /** The traveller of the stored session, or null when there is none or it has expired. */
    suspend fun restoreSession(): Result<UserProfile?> {
        if (sessionStore.token == null) {
            return Result.success(null)
        }
        val result: Result<UserProfile?> = apiCall { api.currentUser() }
        val error = result.exceptionOrNull()
        val sessionRejected = error is ApiException && (error.status == HTTP_UNAUTHORIZED || error.status == HTTP_NOT_FOUND)
        if (sessionRejected) {
            sessionStore.clear()
        }
        return if (sessionRejected) Result.success(null) else result
    }

    fun signOut() {
        sessionStore.clear()
    }

    /** Saves the traveller's home city and interest tags. */
    suspend fun updateProfile(homeCity: String, interests: List<String>): Result<UserProfile> =
        apiCall { api.updateProfile(ProfileUpdateRequest(homeCity.trim(), interests)) }

    /** A city's activities, best community score first; `interest` narrows them to one tag. */
    suspend fun activities(city: String, interest: String?): Result<List<TravelActivity>> =
        apiCall { api.activities(city, interest) }.map { response -> response.activities }

    /** Live place search: the city's places whose name contains `query`, with what Google Places finds for it. */
    suspend fun searchActivities(city: String, query: String): Result<List<TravelActivity>> =
        apiCall { api.searchActivities(city, query) }.map { response -> response.activities }

    /**
     * Saves the traveller's rating and tags, with where they are (if known) so a visit can be verified. Returns the review
     * and the activity with its updated community score.
     */
    suspend fun reviewActivity(activityId: String, rating: Int, comment: String, tags: ReviewTags, location: GeoPoint?): Result<ReviewResponse> =
        apiCall { api.reviewActivity(activityId, ReviewRequest(rating, comment, tags, location)) }

    /** Suggestions waiting for an answer on this trip. */
    suspend fun suggestions(tripId: String): Result<List<Suggestion>> = apiCall { api.suggestions(tripId) }.map { it.suggestions }

    /** Accepts a suggestion; the trip changes for every member. */
    suspend fun acceptSuggestion(suggestionId: String): Result<Trip> = apiCall { api.acceptSuggestion(suggestionId) }

    suspend fun declineSuggestion(suggestionId: String): Result<Unit> = apiCall { api.declineSuggestion(suggestionId) }

    /** An activity's reviews, verified ones first. */
    suspend fun reviews(activityId: String): Result<List<ReviewListItem>> = apiCall { api.reviews(activityId) }.map { it.reviews }

    /** Asks the Trip Engine for a day-by-day plan; the plan is stored and returned. */
    suspend fun generateTrip(request: GenerateTripRequest): Result<Trip> =
        apiCall { api.generateTrip(request) }

    /** The traveller's most recent personal and group trips, newest first; only one group's with `groupId`. */
    suspend fun recentTrips(groupId: String? = null): Result<List<TripSummary>> =
        apiCall { api.trips(groupId) }.map { response -> response.trips }

    suspend fun trip(tripId: String): Result<Trip> = apiCall { api.trip(tripId) }

    /** View & Adjust Trip: locks, unlocks, removes or moves a stop, or re-plans a day; returns the new plan. */
    suspend fun adjustTrip(tripId: String, request: AdjustRequest): Result<Trip> =
        apiCall { api.adjustTrip(tripId, request) }

    /** Deletes a trip the traveller planned. */
    suspend fun deleteTrip(tripId: String): Result<Unit> = apiCall { api.deleteTrip(tripId) }
}
