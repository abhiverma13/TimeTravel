package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import org.junit.Test
import org.junit.runner.RunWith

private const val STARS = 4

/** Use Case 2, Rate Activity, as designed in documentation/Testing.md section 4.2. */
@RunWith(AndroidJUnit4::class)
class RateActivityTest : E2eTest() {
    @Test
    fun ratesAnActivityWithTags() {
        startOnHome()
        exploreCity("Vancouver")
        val activity = bestRatedName()

        // 1-2. Rate opens the dialog with Submit disabled.
        compose.onAllNodesWithTag(TestTags.RATE_BUTTON).onFirst().performClick()
        compose.onNode(hasText("Rate $activity")).assertIsDisplayed()
        tagged(TestTags.SUBMIT_RATING_BUTTON).assertIsNotEnabled()

        // 2. Cancel closes the dialog without saving.
        clickText("Cancel")
        waitForNo(hasTestTag(TestTags.SUBMIT_RATING_BUTTON))
        compose.onAllNodesWithTag(TestTags.RATE_BUTTON).onFirst().performClick()

        // 3. Choosing stars enables Submit.
        tagged(TestTags.ratingStar(STARS)).performClick()
        tagged(TestTags.SUBMIT_RATING_BUTTON).assertIsEnabled()

        // 4. Choose two tags and submit.
        clickText("Morning")
        clickText("Outdoor")
        tagged(TestTags.SUBMIT_RATING_BUTTON).performClick()

        // 5-6. The dialog closes with a confirmation.
        waitFor(hasText("Thanks! Your review of $activity was saved.", substring = true), timeoutMs = 25_000L)
        waitForNo(hasTestTag(TestTags.SUBMIT_RATING_BUTTON))
    }
}
