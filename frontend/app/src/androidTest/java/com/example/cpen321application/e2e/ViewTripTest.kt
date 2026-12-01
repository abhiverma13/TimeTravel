package com.example.cpen321application.e2e

import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.test.espresso.Espresso.pressBack
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import org.junit.Test
import org.junit.runner.RunWith

private const val FIRST_DAY_OFFSET = 12L

/** Use case 10, View Trip, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class ViewTripTest : E2eTest() {
    @Test
    fun showsATripsTimelineLive() {
        val firstDay = LocalDate.now().plusDays(FIRST_DAY_OFFSET)
        startOnHome()

        // The trip to view: one day in Vancouver.
        createTrip("Vancouver", firstDay, firstDay)
        pressBack()
        startOnHome()

        // 1-2. Open it from the recent trips; the timeline shows and is live.
        openNewestTrip()
        waitFor(hasTestTag(TestTags.LIVE_STATUS) and hasText("LIVE"))
        scrollListTo(hasText("Day 1 of 1", substring = true, ignoreCase = true))
        scrollListTo(hasText("Back at lodging by", substring = true, ignoreCase = true))
    }
}
