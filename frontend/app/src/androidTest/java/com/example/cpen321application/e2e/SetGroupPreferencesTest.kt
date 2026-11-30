package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.espresso.Espresso.pressBack
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import org.junit.Test
import org.junit.runner.RunWith

private const val CITY = "Vancouver"
private const val TRIP_DAY_OFFSET = 35L

/** Use case 12, Set Group Preferences, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class SetGroupPreferencesTest : E2eTest() {
    @Test
    fun savesInterestsForTheGroup() {
        startOnHome()
        createGroup("Interests ${System.currentTimeMillis() % 100_000}")

        click(hasText("Museums") and hasClickAction())
        clickTag(TestTags.GROUP_SAVE_INTERESTS)

        waitFor(hasText("Interests saved for this group."))
        leaveOpenGroup(asOwner = true)
    }

    @Test
    fun vetoesAStopAndClearsTheVetoes() {
        val day = LocalDate.now().plusDays(TRIP_DAY_OFFSET)
        startOnHome()
        createGroup("Vetoes ${System.currentTimeMillis() % 100_000}")
        compose.onNode(hasText("You haven't vetoed anything. Veto a stop from any group trip.")).performScrollTo().assertIsDisplayed()

        // A group trip, and a veto of its first stop.
        clickTag(TestTags.GROUP_CREATE_TRIP)
        fillTripBuilder(CITY, day, day)
        waitFor(stopTime())
        compose.onAllNodesWithTag(TestTags.STOP_ACTIONS_BUTTON).onFirst().performScrollTo().performClick()
        clickTag(TestTags.STOP_ACTION_VETO)
        waitFor(hasText("this group's next plans leave it out", substring = true))
        pressBack()

        // The group's page counts the veto, and Clear vetoes clears it.
        waitFor(hasText("You vetoed 1 place."))
        clickText("Clear vetoes")
        waitFor(hasText("Vetoes cleared."))
        compose.onNode(hasText("You haven't vetoed anything. Veto a stop from any group trip.")).performScrollTo().assertIsDisplayed()
        leaveOpenGroup(asOwner = true)
    }
}
