package com.example.cpen321application.ui.trip

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.cpen321application.data.TripPhoto
import com.example.cpen321application.data.TripPhotoRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

// Thumbnails are decoded at a quarter of each side, so a trip's 50 photos stay light.
private const val THUMBNAIL_SAMPLE = 4

/** The trip's photos, their thumbnails, and the one open full size (with its image once loaded). */
data class TripPhotosState(
    val photos: List<TripPhoto> = emptyList(),
    val thumbnails: Map<String, ImageBitmap> = emptyMap(),
    val adding: Boolean = false,
    val open: TripPhoto? = null,
    val openImage: ImageBitmap? = null,
    val error: String? = null,
)

/** Trip photos: the travellers in a trip add photos to it and see each other's; each removes only their own. */
class TripPhotosViewModel(private val repository: TripPhotoRepository, private val tripId: String) : ViewModel() {
    private val mutableState = MutableStateFlow(TripPhotosState())
    val state: StateFlow<TripPhotosState> = mutableState.asStateFlow()

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            repository.photos(tripId).onSuccess { photos ->
                mutableState.update { it.copy(photos = photos, error = null) }
                photos.filter { it.id !in state.value.thumbnails }.forEach { loadThumbnail(it) }
            }
        }
    }

    /** Adds a photo; `jpeg` reads and shrinks the picked image off the main thread (null if it cannot be read). */
    fun add(jpeg: () -> ByteArray?) {
        mutableState.update { it.copy(adding = true, error = null) }
        viewModelScope.launch {
            val bytes = withContext(Dispatchers.IO) { jpeg() }
            val added = if (bytes == null) Result.failure(IllegalStateException("Couldn't read that photo.")) else repository.addPhoto(tripId, bytes)
            added.fold(
                onSuccess = { photo ->
                    mutableState.update { it.copy(adding = false, photos = listOf(photo) + it.photos) }
                    loadThumbnail(photo)
                },
                onFailure = { error -> mutableState.update { it.copy(adding = false, error = error.message) } },
            )
        }
    }

    /** Opens a photo full size. */
    fun open(photo: TripPhoto) {
        mutableState.update { it.copy(open = photo, openImage = null) }
        viewModelScope.launch {
            val image = repository.photoImage(tripId, photo.id).getOrNull()?.let { decode(it, sample = 1) }
            mutableState.update { if (it.open?.id == photo.id) it.copy(openImage = image) else it }
        }
    }

    fun close() = mutableState.update { it.copy(open = null, openImage = null) }

    /** Removes the open photo, which the traveller added. */
    fun removeOpen() {
        val photo = state.value.open ?: return
        viewModelScope.launch {
            repository.removePhoto(tripId, photo.id).fold(
                onSuccess = {
                    mutableState.update { current ->
                        current.copy(photos = current.photos.filterNot { it.id == photo.id }, thumbnails = current.thumbnails - photo.id, open = null, openImage = null)
                    }
                },
                onFailure = { error -> mutableState.update { it.copy(error = error.message) } },
            )
        }
    }

    // Fetches and decodes one photo's thumbnail.
    private fun loadThumbnail(photo: TripPhoto) {
        viewModelScope.launch {
            val thumbnail = repository.photoImage(tripId, photo.id).getOrNull()?.let { decode(it, THUMBNAIL_SAMPLE) }
            if (thumbnail != null) {
                mutableState.update { it.copy(thumbnails = it.thumbnails + (photo.id to thumbnail)) }
            }
        }
    }

    // Decodes image bytes off the main thread, keeping one pixel in `sample` along each side.
    private suspend fun decode(bytes: ByteArray, sample: Int): ImageBitmap? = withContext(Dispatchers.Default) {
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })?.asImageBitmap()
    }
}
