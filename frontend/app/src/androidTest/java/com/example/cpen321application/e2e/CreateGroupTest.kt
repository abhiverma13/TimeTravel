package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val INVITE_CODE_LENGTH = 6

/** Use case 14, Create Group, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class CreateGroupTest : E2eTest() {
    @Test
    fun createsAGroupWithAnInviteCode() {
        val name = "Crew ${System.currentTimeMillis() % 100_000}"
        startOnHome()

        createGroup(name)

        compose.onNode(hasText(name)).assertIsDisplayed()
        val code = inviteCodeShown()
        assertEquals(INVITE_CODE_LENGTH, code.length)
        assertTrue(code.all { it.isLetterOrDigit() })
        assertEquals(1, membersShown())
        leaveOpenGroup(asOwner = true)
    }

    // 2a. The name is empty.
    @Test
    fun refusesAGroupWithoutAName() {
        startOnHome()
        clickTag(TestTags.TAB_GROUPS)
        clickTag(TestTags.GROUPS_CREATE_BUTTON)

        clickTag(TestTags.GROUP_DIALOG_CONFIRM)

        waitFor(hasTestTag(TestTags.GROUP_DIALOG_ERROR))
        compose.onNode(hasText("Give your group a name.")).assertIsDisplayed()
        clickText("Cancel")
    }
}
