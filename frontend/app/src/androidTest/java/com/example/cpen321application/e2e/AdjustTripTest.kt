package com.example.cpen321application.e2e

import android.util.Log
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasProgressBarRangeInfo
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.espresso.Espresso.pressBack
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.testing.USER_B_INVITE_CODE
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val FIRST_DAY_OFFSET = 10L
private const val GROUP_DAY_OFFSET = 14L
private const val OPTIONS_FOR = "Options for "
private const val LOG_TAG = "TimeTravelE2E"
private const val USER_B_WAIT_MS = 180_000L

/**
 * Use Case 4, Adjust Trip, as designed in documentation/Testing.md section 4.2. `showsAnotherMembersChangeLive` runs only
 * when the run has a User B (`-e userBInviteCode <code>`), who removes a stop by hand while it waits.
 */
@RunWith(AndroidJUnit4::class)
class AdjustTripTest : E2eTest() {
    @Test
    fun locksMovesAndRemovesStops() {
        val firstDay = LocalDate.now().plusDays(FIRST_DAY_OFFSET)
        startOnHome()

        // The trip to adjust: two days in Vancouver from 11:00, when the places are open.
        clickTag(TestTags.HOME_CREATE_TRIP)
        typeInto(TestTags.TRIP_CITY_FIELD, "Vancouver")
        chooseTripDates(firstDay, firstDay.plusDays(1))
        chooseTime("Start", "11:00")
        clickTag(TestTags.GENERATE_BUTTON)
        waitFor(hasTestTag(TestTags.TRIP_DAY))
        pressBack()
        startOnHome()

        // 1. Open it from the recent trips; the timeline shows and is live.
        waitFor(hasTestTag(TestTags.RECENT_TRIP))
        compose.onAllNodesWithTag(TestTags.RECENT_TRIP).onFirst().performScrollTo().performClick()
        waitFor(hasTestTag(TestTags.LIVE_STATUS) and hasText("LIVE"))
        waitFor(stopTime())
        val first = stopName(0)
        val second = stopName(1)
        val firstTime = stopTimes().first()

        // 2-4. Lock the first stop: it is marked and keeps its time.
        openStopMenu(0)
        clickTag(TestTags.STOP_ACTION_LOCK)
        waitFor(hasTestTag(TestTags.STOP_LOCKED))
        assertEquals(firstTime, stopTimes().first())

        // 3a. Moving the second stop before the locked one cannot work: the app explains and keeps the plan.
        openStopMenu(1)
        clickTag(TestTags.STOP_ACTION_MOVE_EARLIER)
        waitFor(hasText("$second cannot go there", substring = true))
        assertEquals(listOf(first, second), listOf(stopName(0), stopName(1)))

        // 2-4. Remove the second stop: it is gone, and the locked stop has not moved.
        openStopMenu(1)
        clickTag(TestTags.STOP_ACTION_REMOVE)
        waitForNo(hasContentDescription(OPTIONS_FOR + second))
        assertEquals(first, stopName(0))
        assertEquals(firstTime, stopTimes().first())

        // 2-4. Re-plan the day: the locked stop keeps its place and time.
        compose.onAllNodesWithTag(TestTags.DAY_REPLAN_BUTTON).onFirst().performScrollTo().performClick()
        waitForNo(hasProgressBarRangeInfo(ProgressBarRangeInfo.Indeterminate))
        waitFor(stopTime())
        assertEquals(first, stopName(0))
        assertEquals(firstTime, stopTimes().first())

        // 2-4. Unlock it again.
        openStopMenu(0)
        clickTag(TestTags.STOP_ACTION_LOCK)
        waitForNo(hasTestTag(TestTags.STOP_LOCKED))
    }

    // 4. Another member's change reaches this device live: User B removes the first stop of a trip in their group.
    @Test
    fun showsAnotherMembersChangeLive() {
        val code = userBInviteCode()
        assumeTrue("Needs User B's group: run with -e $USER_B_INVITE_CODE <code>", code != null)
        val day = LocalDate.now().plusDays(GROUP_DAY_OFFSET)
        startOnHome()

        // A trip in User B's group, planned from the group's page.
        joinGroup(code.orEmpty())
        clickTag(TestTags.GROUP_CREATE_TRIP)
        fillTripBuilder("Vancouver", day, day)
        waitFor(hasTestTag(TestTags.LIVE_STATUS) and hasText("LIVE"))
        waitFor(stopTime())
        val first = stopName(0)
        Log.i(LOG_TAG, "User B: open the group's Vancouver trip on $day and remove $first")

        // Their change appears here without a refresh, saying who made it.
        waitFor(hasText("removed $first", substring = true), USER_B_WAIT_MS)
        waitForNo(hasContentDescription(OPTIONS_FOR + first))

        // Back on the group's page, leave the group again, so the next run joins anew.
        pressBack()
        waitFor(hasTestTag(TestTags.GROUP_LEAVE_BUTTON))
        leaveOpenGroup(asOwner = false)
    }

    // Stops are named in their menu button's description, "Options for <stop>".
    private fun stopName(index: Int): String {
        val button = compose.onAllNodesWithTag(TestTags.STOP_ACTIONS_BUTTON)[index].fetchSemanticsNode()
        return button.config.getOrNull(SemanticsProperties.ContentDescription).orEmpty().joinToString().removePrefix(OPTIONS_FOR)
    }

    private fun openStopMenu(index: Int) {
        compose.onAllNodesWithTag(TestTags.STOP_ACTIONS_BUTTON)[index].performScrollTo().performClick()
    }
}
