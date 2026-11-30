package com.example.cpen321application.data

import okhttp3.RequestBody
import okhttp3.ResponseBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path

/** Retrofit description of the Trip Engine's photo endpoints. */
interface TripPhotoApi {
    @POST("api/trips/{tripId}/photos")
    suspend fun addPhoto(@Path("tripId") tripId: String, @Body image: RequestBody): TripPhoto

    @GET("api/trips/{tripId}/photos")
    suspend fun photos(@Path("tripId") tripId: String): TripPhotosResponse

    @GET("api/trips/{tripId}/photos/{photoId}")
    suspend fun photoImage(@Path("tripId") tripId: String, @Path("photoId") photoId: String): ResponseBody

    @DELETE("api/trips/{tripId}/photos/{photoId}")
    suspend fun removePhoto(@Path("tripId") tripId: String, @Path("photoId") photoId: String)
}
