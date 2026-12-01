package com.example.cpen321application.e2e

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

private const val MAX_REVIEW_LENGTH = 500
private const val STARS = 4
// Every run writes a review no earlier run could have left, so finding it proves this run saved it.
private val REVIEW = "Great views, worth the walk (run ${System.currentTimeMillis()})."

/** Use case 8, Review Activity, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class ReviewActivityTest : E2eTest() {
    @Test
    fun writesAReviewOthersCanRead() {
        startOnHome()
        exploreCity("Vancouver")
        val activity = bestRatedName()

        // 1-2. Rate opens the dialog, and the traveller chooses stars.
        compose.onAllNodesWithTag(TestTags.RATE_BUTTON).onFirst().performClick()
        compose.onNode(hasText("Rate $activity")).assertIsDisplayed()
        tagged(TestTags.ratingStar(STARS)).performClick()

        // 3a. The review stops at 500 characters.
        tagged(TestTags.REVIEW_FIELD).performTextInput("a".repeat(MAX_REVIEW_LENGTH + 20))
        assertEquals(MAX_REVIEW_LENGTH, reviewFieldText().length)

        // 3. Write a review and submit.
        tagged(TestTags.REVIEW_FIELD).performTextClearance()
        tagged(TestTags.REVIEW_FIELD).performTextInput(REVIEW)
        tagged(TestTags.SUBMIT_RATING_BUTTON).performClick()

        // 4-5. The dialog closes with a confirmation, and the review is among the activity's reviews.
        waitFor(hasText("Thanks! Your review of $activity was saved.", substring = true), timeoutMs = 25_000L)
        waitForNo(hasTestTag(TestTags.SUBMIT_RATING_BUTTON))
        val card = hasTestTag(TestTags.ACTIVITY_CARD) and hasAnyDescendant(hasText(activity))
        click(hasTestTag(TestTags.REVIEWS_BUTTON) and hasAnyAncestor(card))
        waitFor(hasText(REVIEW))
        compose.onNode(hasText("Reviews of $activity")).assertIsDisplayed()
        compose.onNode(hasText(REVIEW)).assertIsDisplayed()
        clickText("Close")
    }

    private fun reviewFieldText(): String =
        tagged(TestTags.REVIEW_FIELD).fetchSemanticsNode().config.getOrNull(SemanticsProperties.EditableText)?.text.orEmpty()
}
