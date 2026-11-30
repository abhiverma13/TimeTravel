package com.example.cpen321application.data

import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody

/** Trip photos: adding them as JPEGs, listing them, fetching their images, and removing the traveller's own. */
class TripPhotoRepository(private val api: TripPhotoApi) {
    /** Adds a JPEG photo to a trip the traveller can see. */
    suspend fun addPhoto(tripId: String, jpeg: ByteArray): Result<TripPhoto> =
        apiCall { api.addPhoto(tripId, jpeg.toRequestBody("image/jpeg".toMediaType())) }

    /** The trip's photos, newest first, without their images. */
    suspend fun photos(tripId: String): Result<List<TripPhoto>> = apiCall { api.photos(tripId) }.map { it.photos }

    /** One photo's image, as the bytes of its file. */
    suspend fun photoImage(tripId: String, photoId: String): Result<ByteArray> = apiCall { api.photoImage(tripId, photoId).use { it.bytes() } }

    /** Removes a photo the traveller added. */
    suspend fun removePhoto(tripId: String, photoId: String): Result<Unit> = apiCall { api.removePhoto(tripId, photoId) }
}
