package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import java.time.LocalTime
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val TRIP_DAYS = 3
private const val FIRST_DAY_OFFSET = 7L
private const val TOO_LONG_EXTRA_DAYS = 8L

/**
 * Use Case 3, Create Trip, as designed in documentation/Testing.md section 4.2: the main success scenario and each failure
 * scenario the phone can trigger are separate tests, so a failure points at one step.
 */
@RunWith(AndroidJUnit4::class)
class CreateTripTest : E2eTest() {
    private val firstDay = LocalDate.now().plusDays(FIRST_DAY_OFFSET)
    private val lastDay = firstDay.plusDays(TRIP_DAYS - 1L)

    // 1-2. "Create a trip" opens the Trip Builder.
    private fun openTripBuilder() {
        startOnHome()
        clickTag(TestTags.HOME_CREATE_TRIP)
        tagged(TestTags.TRIP_CITY_FIELD).assertIsDisplayed()
        tagged(TestTags.GENERATE_BUTTON).performScrollTo().assertTextContains("Generate trip")
    }

    // 3a. No destination.
    @Test
    fun refusesATripWithoutADestination() {
        openTripBuilder()
        tagged(TestTags.TRIP_CITY_FIELD).performScrollTo().performTextClearance()
        clickTag(TestTags.GENERATE_BUTTON)
        tagged(TestTags.TRIP_ERROR).assertTextContains("Enter a destination city.")
        tagged(TestTags.TRIP_CITY_FIELD).assertExists()
    }

    // 3b. No dates.
    @Test
    fun refusesATripWithoutDates() {
        openTripBuilder()
        typeInto(TestTags.TRIP_CITY_FIELD, "Vancouver")
        clickTag(TestTags.GENERATE_BUTTON)
        tagged(TestTags.TRIP_ERROR).assertTextContains("Choose your trip dates.")
    }

    // 3c. Longer than 7 days.
    @Test
    fun refusesATripLongerThanSevenDays() {
        openTripBuilder()
        typeInto(TestTags.TRIP_CITY_FIELD, "Vancouver")
        chooseTripDates(firstDay, firstDay.plusDays(TOO_LONG_EXTRA_DAYS))
        clickTag(TestTags.GENERATE_BUTTON)
        tagged(TestTags.TRIP_ERROR).assertTextContains("Trips can be at most 7 days.")
    }

    // 4a. A day shorter than 2 hours (it starts at 17:00 and ends at 18:00).
    @Test
    fun refusesADayShorterThanTwoHours() {
        openTripBuilder()
        typeInto(TestTags.TRIP_CITY_FIELD, "Vancouver")
        chooseTripDates(firstDay, lastDay)
        chooseTime("Start", "17:00")
        clickTag(TestTags.GENERATE_BUTTON)
        tagged(TestTags.TRIP_ERROR).assertTextContains("Your day must end at least 2 hours after it starts.")
    }

    // 3-7. Three days a week from today, arriving at 13:00, museums, relaxed: a three-day timeline after the arrival.
    @Test
    fun generatesADayByDayPlanAfterTheArrival() {
        openTripBuilder()
        typeInto(TestTags.TRIP_CITY_FIELD, "Vancouver")
        chooseTripDates(firstDay, lastDay)
        tagged(TestTags.TRIP_DATES_BUTTON).assertTextContains("3 days", substring = true)
        chooseTime("Arrive", "13:00")
        clickText("Museums")
        clickText("Relaxed")

        clickTag(TestTags.GENERATE_BUTTON)
        waitFor(hasTestTag(TestTags.TRIP_DAY))
        waitFor(stopTime())
        val firstStart = LocalTime.parse(stopTimes().first().substringBefore(" to "))
        assertTrue("The first stop starts at $firstStart, before the 13:00 arrival", firstStart >= LocalTime.of(13, 0))
        scrollListTo(hasText("Back at lodging by", substring = true, ignoreCase = true))
        for (day in 1..TRIP_DAYS) {
            scrollListTo(hasText("Day $day of $TRIP_DAYS", substring = true, ignoreCase = true))
        }
    }
}
