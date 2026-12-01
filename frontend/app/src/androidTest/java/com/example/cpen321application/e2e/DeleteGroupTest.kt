package com.example.cpen321application.e2e

import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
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
// A day no other test plans for, so the group trip on it is the one this test created.
private const val TRIP_DAY_OFFSET = 36L

// How a trip card writes a one-day trip: "Jan 4 · 4 stops".
private val SHORT_DATE: DateTimeFormatter = DateTimeFormatter.ofPattern("MMM d")

/** Use case 19, Delete Group, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class DeleteGroupTest : E2eTest() {
    @Test
    fun deletesAGroupAndItsTrips() {
        val day = LocalDate.now().plusDays(TRIP_DAY_OFFSET)
        val name = "Delete ${System.currentTimeMillis() % 100_000}"
        startOnHome()
        createGroup(name)
        clickTag(TestTags.GROUP_CREATE_TRIP)
        fillTripBuilder(CITY, day, day)
        pressBack()
        waitFor(hasTestTag(TestTags.GROUP_TRIP))

        askToDelete()
        clickTag(TestTags.CONFIRM_BUTTON)

        waitFor(hasTestTag(TestTags.GROUPS_CREATE_BUTTON))
        waitForNo(hasText(name))
        clickTag(TestTags.TAB_TRIPS)
        startOnHome()
        val groupTrip = hasTestTag(TestTags.RECENT_TRIP) and hasText("${day.format(SHORT_DATE)} · ", substring = true)
        assertEquals(0, compose.onAllNodes(groupTrip).fetchSemanticsNodes().size)
    }

    // 2a. The owner taps Cancel.
    @Test
    fun cancelKeepsTheGroup() {
        startOnHome()
        createGroup("Kept ${System.currentTimeMillis() % 100_000}")

        askToDelete()
        clickText("Cancel")

        waitForNo(hasText("Delete this group?"))
        tagged(TestTags.GROUP_DELETE_BUTTON).assertExists()
        leaveOpenGroup(asOwner = true)
    }

    // 1-2. Delete group asks to confirm.
    private fun askToDelete() {
        clickTag(TestTags.GROUP_DELETE_BUTTON)
        waitFor(hasText("Delete this group?"))
    }
}
