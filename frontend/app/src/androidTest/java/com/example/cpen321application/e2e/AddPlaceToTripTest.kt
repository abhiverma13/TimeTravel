package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.test.espresso.Espresso.pressBack
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import org.junit.Test
import org.junit.runner.RunWith

private const val CITY = "Vancouver"
private const val FIRST_DAY_OFFSET = 21L

// How the trip list and the day choices write dates: "Dec 20 to Dec 21", "Sunday, Dec 20".
private val SHORT_DATE: DateTimeFormatter = DateTimeFormatter.ofPattern("MMM d")
private val DAY_CHOICE: DateTimeFormatter = DateTimeFormatter.ofPattern("EEEE, MMM d")

/**
 * Use case 8, Add Place to Trip, as designed in documentation/Testing.md section 4.2. Each test creates a two-day trip
 * to Vancouver with the city's best-rated place marked, then adds that place to the trip's first day from Explore.
 */
@RunWith(AndroidJUnit4::class)
class AddPlaceToTripTest : E2eTest() {
    private val firstDay = LocalDate.now().plusDays(FIRST_DAY_OFFSET)
    private val lastDay = firstDay.plusDays(1)

    @Test
    fun addsAPlaceToADayOfATrip() {
        startOnHome()
        exploreCity(CITY)
        val place = bestRatedName()
        clickTag(TestTags.TAB_TRIPS)
        createTrip(CITY, firstDay, lastDay, avoid = place)
        pressBack()

        addToFirstDay(place)
        waitFor(hasText("Added $place to your $CITY trip", substring = true))

        clickTag(TestTags.TAB_TRIPS)
        openNewestTrip()
        scrollListTo(hasText(place))
        compose.onNode(hasText(place)).assertIsDisplayed()
    }

    // 3a. The place is already in the trip.
    @Test
    fun refusesAPlaceAlreadyInTheTrip() {
        startOnHome()
        exploreCity(CITY)
        val place = bestRatedName()
        clickTag(TestTags.TAB_TRIPS)
        createTrip(CITY, firstDay, lastDay, mustSee = place)
        pressBack()

        addToFirstDay(place)
        waitFor(hasText("That place is already in this trip"))
        compose.onNode(hasText("That place is already in this trip")).assertIsDisplayed()
        clickText("Cancel")
    }

    // 1-3. Add to trip on the place's card in Explore, then the newest trip with these dates, then its first day.
    private fun addToFirstDay(place: String) {
        exploreCity(CITY)
        val card = hasTestTag(TestTags.ACTIVITY_CARD) and hasAnyDescendant(hasText(place))
        click(hasTestTag(TestTags.ADD_TO_TRIP_BUTTON) and hasAnyAncestor(card))
        waitFor(hasText("Add $place"))
        val dates = "${firstDay.format(SHORT_DATE)} to ${lastDay.format(SHORT_DATE)}"
        val trip = hasTestTag(TestTags.ADD_TRIP_CHOICE) and hasText("$CITY, $dates", substring = true)
        waitFor(trip)
        compose.onAllNodes(trip).onFirst().performClick()
        val day = hasTestTag(TestTags.ADD_DAY_CHOICE) and hasText(firstDay.format(DAY_CHOICE), substring = true)
        waitFor(day)
        compose.onNode(day).performClick()
    }
}
