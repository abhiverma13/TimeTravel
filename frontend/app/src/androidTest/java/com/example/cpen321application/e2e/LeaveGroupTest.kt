package com.example.cpen321application.e2e

import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.test.espresso.Espresso.pressBack
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.testing.USER_B_INVITE_CODE
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Use case 13, Leave Group, as designed in documentation/Testing.md section 4.2. Leaving needs a group another traveller
 * owns: User B creates one and the run passes its code as `-e userBInviteCode <code>`; without it the tests are skipped.
 */
@RunWith(AndroidJUnit4::class)
class LeaveGroupTest : E2eTest() {
    @Test
    fun leavesAGroup() {
        val code = joinUserBsGroup()
        val groupsBefore = groupsListed(code)

        leaveOpenGroup(asOwner = false)

        waitForNo(hasText("Leave this group?"))
        assertEquals(groupsBefore - 1, compose.onAllNodes(hasTestTag(TestTags.GROUP_CARD)).fetchSemanticsNodes().size)
    }

    // 2a. The member taps Cancel.
    @Test
    fun cancelKeepsTheMembership() {
        joinUserBsGroup()

        clickTag(TestTags.GROUP_LEAVE_BUTTON)
        waitFor(hasText("Leave this group?"))
        clickText("Cancel")

        waitForNo(hasText("Leave this group?"))
        tagged(TestTags.GROUP_LEAVE_BUTTON).assertExists()
        leaveOpenGroup(asOwner = false)
    }

    // Joins User B's group (a member of it either way) and stays on its page.
    private fun joinUserBsGroup(): String {
        val code = userBInviteCode()
        assumeTrue("Needs User B's group: run with -e $USER_B_INVITE_CODE <code>", code != null)
        startOnHome()
        joinGroup(code.orEmpty())
        return code.orEmpty()
    }

    // How many groups the Groups tab lists while the traveller is in User B's group (counted on the tab, then back to the group).
    private fun groupsListed(code: String): Int {
        pressBack()
        waitFor(hasTestTag(TestTags.GROUP_CARD))
        val count = compose.onAllNodes(hasTestTag(TestTags.GROUP_CARD)).fetchSemanticsNodes().size
        joinGroup(code)
        return count
    }
}
