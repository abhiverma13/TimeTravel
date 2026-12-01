package com.example.cpen321application.e2e

import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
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
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

private const val CITY = "Vancouver"
// A date no other test plans for, so the trip on it is the one this test created.
private const val DELETE_DAY_OFFSET = 30L
private const val CANCEL_DAY_OFFSET = 31L
private const val SERVER_WAIT_MS = 10_000L

// How a trip card writes a one-day trip: "Dec 29 · 4 stops".
private val SHORT_DATE: DateTimeFormatter = DateTimeFormatter.ofPattern("MMM d")

/** Use case 13, Delete Trip, as designed in documentation/Testing.md section 4.2. Each test creates a one-day trip first. */
@RunWith(AndroidJUnit4::class)
class DeleteTripTest : E2eTest() {
    @Test
    fun deletesATripTheyPlanned() {
        val card = tripCard(LocalDate.now().plusDays(DELETE_DAY_OFFSET))
        val before = compose.onAllNodes(card).fetchSemanticsNodes().size

        askToDelete(card)
        clickTag(TestTags.CONFIRM_BUTTON)

        waitForNo(hasText("Delete trip?"))
        compose.waitUntil(SERVER_WAIT_MS) { compose.onAllNodes(card).fetchSemanticsNodes().size == before - 1 }
        assertEquals(before - 1, compose.onAllNodes(card).fetchSemanticsNodes().size)
    }

    // 2a. The traveller taps Cancel.
    @Test
    fun cancelKeepsTheTrip() {
        val card = tripCard(LocalDate.now().plusDays(CANCEL_DAY_OFFSET))
        val before = compose.onAllNodes(card).fetchSemanticsNodes().size

        askToDelete(card)
        clickText("Cancel")

        waitForNo(hasText("Delete trip?"))
        assertEquals(before, compose.onAllNodes(card).fetchSemanticsNodes().size)

        // Leave nothing behind for the next run.
        askToDelete(card)
        clickTag(TestTags.CONFIRM_BUTTON)
        waitForNo(hasText("Delete trip?"))
    }

    // Creates a one-day trip on `day` and returns to the home screen; matches the cards of trips on that day.
    private fun tripCard(day: LocalDate): SemanticsMatcher {
        startOnHome()
        createTrip(CITY, day, day)
        pressBack()
        startOnHome()
        val card = hasTestTag(TestTags.RECENT_TRIP) and hasText("${day.format(SHORT_DATE)} · ", substring = true)
        waitFor(card)
        return card
    }

    // 1-2. The delete button on the newest such card asks to confirm, naming the city.
    private fun askToDelete(card: SemanticsMatcher) {
        compose.onAllNodes(hasTestTag(TestTags.DELETE_TRIP) and hasAnyAncestor(card)).onFirst().performClick()
        waitFor(hasText("Delete trip?"))
        compose.onNode(hasText("Delete your $CITY trip", substring = true)).assertIsDisplayed()
    }
}
