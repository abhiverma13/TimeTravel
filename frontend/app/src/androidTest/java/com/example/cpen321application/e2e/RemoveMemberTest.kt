package com.example.cpen321application.e2e

import android.util.Log
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.testing.USER_B_INVITE_CODE
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val LOG_TAG = "TimeTravelE2E"
// How long User B has to join the new group by hand.
private const val USER_B_WAIT_MS = 180_000L
private const val SERVER_WAIT_MS = 10_000L

/**
 * Use case 14, Remove Member, as designed in documentation/Testing.md section 4.2. The test creates a group and waits for
 * User B to join it with the invite code on the emulator's screen (also written to logcat under TimeTravelE2E). It runs
 * only when the run has a User B (`-e userBInviteCode <code>`).
 */
@RunWith(AndroidJUnit4::class)
class RemoveMemberTest : E2eTest() {
    @Test
    fun removesAMemberAfterCancellingOnce() {
        assumeTrue("Needs User B: run with -e $USER_B_INVITE_CODE <code>", userBInviteCode() != null)
        startOnHome()
        createGroup("Removal ${System.currentTimeMillis() % 100_000}")
        Log.i(LOG_TAG, "User B: join the group with the invite code ${inviteCodeShown()}")
        compose.waitUntil(USER_B_WAIT_MS) { membersShown() == 2 }

        // 2a. Cancel keeps the member.
        askToRemove()
        clickText("Cancel")
        waitForNo(hasText("They lose access to the group's trips."))
        assertEquals(2, membersShown())

        // 3-4. Remove takes them out of the group.
        askToRemove()
        clickTag(TestTags.CONFIRM_BUTTON)
        compose.waitUntil(SERVER_WAIT_MS) { membersShown() == 1 }
        assertEquals(1, membersShown())
        leaveOpenGroup(asOwner = true)
    }

    // 1-2. Remove on the member's row asks to confirm.
    private fun askToRemove() {
        click(hasText("Remove") and hasClickAction())
        waitFor(hasText("They lose access to the group's trips."))
    }
}
