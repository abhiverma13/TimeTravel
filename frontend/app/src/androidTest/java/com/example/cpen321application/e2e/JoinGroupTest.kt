package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.testing.USER_B_INVITE_CODE
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Use case 11, Join Group, as designed in documentation/Testing.md section 4.2. Joining needs a group another traveller
 * owns: User B creates one and the run passes its code as `-e userBInviteCode <code>`; without it that test is skipped.
 */
@RunWith(AndroidJUnit4::class)
class JoinGroupTest : E2eTest() {
    @Test
    fun joinsAGroupWithItsCode() {
        val code = userBInviteCode()
        assumeTrue("Needs User B's group: run with -e $USER_B_INVITE_CODE <code>", code != null)
        startOnHome()

        joinGroup(code.orEmpty())

        assertEquals(code, inviteCodeShown())
        assertTrue(membersShown() >= 2)
        tagged(TestTags.GROUP_LEAVE_BUTTON).assertExists()
        // Leave again, so the next run joins anew.
        leaveOpenGroup(asOwner = false)
    }

    // 2a. The code is not 6 characters.
    @Test
    fun refusesAShortCode() {
        tryCode("ABC")

        compose.onNode(hasText("Invite codes are 6 characters.")).assertIsDisplayed()
        clickText("Cancel")
    }

    // 3a. No group has the code.
    @Test
    fun refusesAnUnknownCode() {
        tryCode("QQQQQQ")

        compose.onNode(hasText("No group has that invite code")).assertIsDisplayed()
        clickText("Cancel")
    }

    // 1-2. Join with a code on the Groups tab, then the code.
    private fun tryCode(code: String) {
        startOnHome()
        clickTag(TestTags.TAB_GROUPS)
        clickTag(TestTags.GROUPS_JOIN_BUTTON)
        tagged(TestTags.GROUP_CODE_FIELD).performTextInput(code)
        clickTag(TestTags.GROUP_DIALOG_CONFIRM)
        waitFor(hasTestTag(TestTags.GROUP_DIALOG_ERROR))
    }
}
