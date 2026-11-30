package com.example.cpen321application.ui.trip

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.cpen321application.ui.common.ErrorNote
import com.example.cpen321application.ui.common.Neo
import com.example.cpen321application.ui.common.NeoButton
import com.example.cpen321application.ui.common.NeoCard
import com.example.cpen321application.ui.common.NeoDialog
import com.example.cpen321application.ui.common.NeoLoader
import com.example.cpen321application.ui.common.SectionLabel
import com.example.cpen321application.ui.common.TestTags
import com.example.cpen321application.ui.theme.Card
import com.example.cpen321application.ui.theme.Disabled
import com.example.cpen321application.ui.theme.ErrorInk
import com.example.cpen321application.ui.theme.Ink
import com.example.cpen321application.ui.theme.InkSoft
import com.example.cpen321application.ui.theme.Lime
import java.io.ByteArrayOutputStream

// Photos are sent at most this many pixels along their longer side, which keeps them well under the 2 MB limit.
private const val MAX_PHOTO_SIDE = 1600
private const val JPEG_QUALITY = 80
private const val THUMBNAIL_DP = 96
private const val FULL_PHOTO_MAX_DP = 420
private const val QUARTER_TURN = 90f
private const val HALF_TURN = 180f
private const val THREE_QUARTER_TURN = 270f

/** The trip's photos in a row, with a button to add one from the phone's photo picker. */
@Composable
fun PhotosSection(viewModel: TripPhotosViewModel) {
    val state by viewModel.state.collectAsState()
    val context = LocalContext.current
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        uri?.let { viewModel.add { jpegForUpload(context, it) } }
    }
    NeoCard(modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SectionLabel("Photos", color = Ink, modifier = Modifier.weight(1f))
                NeoButton(
                    if (state.adding) "Adding..." else "Add photo",
                    onClick = { pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) },
                    enabled = !state.adding,
                    color = Lime,
                    compact = true,
                    modifier = Modifier.testTag(TestTags.TRIP_PHOTOS_ADD),
                )
            }
            state.error?.let { ErrorNote(it) }
            if (state.photos.isEmpty()) {
                Text("No photos yet.", style = MaterialTheme.typography.bodySmall, color = InkSoft)
            }
            // A plain scrolling row (at most 50 photos), so the trip's timeline stays the screen's only list.
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                state.photos.forEach { photo ->
                    Thumbnail(state.thumbnails[photo.id], onClick = { viewModel.open(photo) })
                }
            }
        }
    }
}

// One square thumbnail, grey until its image arrives.
@Composable
private fun Thumbnail(image: androidx.compose.ui.graphics.ImageBitmap?, onClick: () -> Unit) {
    val modifier = Modifier
        .size(THUMBNAIL_DP.dp)
        .border(Neo.ThinBorder, Ink)
        .background(Disabled)
        .clickable(onClick = onClick)
        .testTag(TestTags.TRIP_PHOTO)
    if (image == null) {
        Box(modifier)
    } else {
        Image(bitmap = image, contentDescription = "Trip photo", contentScale = ContentScale.Crop, modifier = modifier)
    }
}

/** The open photo full size, with who added it, and Remove for the traveller's own. */
@Composable
fun PhotoDialog(viewModel: TripPhotosViewModel) {
    val state by viewModel.state.collectAsState()
    val photo = state.open ?: return
    NeoDialog(
        title = "Added by ${photo.addedBy.name}",
        onDismissRequest = viewModel::close,
        accent = Lime,
        buttons = {
            NeoButton("Close", onClick = viewModel::close, color = Card, compact = true)
            if (photo.mine) {
                NeoButton("Remove", onClick = viewModel::removeOpen, color = ErrorInk, compact = true, modifier = Modifier.testTag(TestTags.TRIP_PHOTO_REMOVE))
            }
        },
    ) {
        val image = state.openImage
        if (image == null) {
            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) { NeoLoader() }
        } else {
            Image(
                bitmap = image,
                contentDescription = "Trip photo",
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxWidth().heightIn(max = FULL_PHOTO_MAX_DP.dp),
            )
        }
    }
}

/**
 * Reads a picked image and shrinks it for sending: turned upright as the camera recorded it, at most 1600 pixels along
 * its longer side, as a JPEG. Null if the image cannot be read.
 */
fun jpegForUpload(context: Context, uri: Uri): ByteArray? {
    val resolver = context.contentResolver
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    val longest = maxOf(bounds.outWidth, bounds.outHeight)
    if (longest <= 0) {
        return null
    }
    var sample = 1
    while (longest / (sample * 2) >= MAX_PHOTO_SIDE) {
        sample *= 2
    }
    val decoded = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
        ?: return null
    val turn = resolver.openInputStream(uri)?.use { rotationOf(ExifInterface(it)) } ?: 0f
    val scale = minOf(1f, MAX_PHOTO_SIDE.toFloat() / maxOf(decoded.width, decoded.height))
    val matrix = Matrix().apply {
        postScale(scale, scale)
        postRotate(turn)
    }
    val upright = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    return ByteArrayOutputStream().use { out ->
        upright.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, out)
        out.toByteArray()
    }
}

// How far the camera says the image must turn to be upright.
private fun rotationOf(exif: ExifInterface): Float = when (exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
    ExifInterface.ORIENTATION_ROTATE_90 -> QUARTER_TURN
    ExifInterface.ORIENTATION_ROTATE_180 -> HALF_TURN
    ExifInterface.ORIENTATION_ROTATE_270 -> THREE_QUARTER_TURN
    else -> 0f
}
