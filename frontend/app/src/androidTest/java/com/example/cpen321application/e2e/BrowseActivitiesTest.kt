package com.example.cpen321application.e2e

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performTextClearance
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val CITY = "Vancouver"

// A card's score sticker, such as "4.7".
private val SCORE = Regex("""\d\.\d""")

/**
 * Use Case 1, Browse Activities, as designed in documentation/Testing.md section 4.2: the main success scenario, the
 * interest filter, the reviews and each failure scenario the phone can trigger are separate tests.
 */
@RunWith(AndroidJUnit4::class)
class BrowseActivitiesTest : E2eTest() {
    // 1-2. Explore shows the city field, the Search button and the interest filters.
    private fun openExplore() {
        startOnHome()
        clickTag(TestTags.TAB_EXPLORE)
        tagged(TestTags.EXPLORE_CITY_FIELD).assertIsDisplayed()
        tagged(TestTags.EXPLORE_SEARCH_BUTTON).assertIsDisplayed()
        compose.onNode(hasText("All") and hasClickAction()).assertIsDisplayed()
    }

    // 3-5. Searching a city lists its activities.
    private fun searchCity() {
        typeInto(TestTags.EXPLORE_CITY_FIELD, CITY)
        clickTag(TestTags.EXPLORE_SEARCH_BUTTON)
        waitFor(hasTestTag(TestTags.ACTIVITY_CARD), timeoutMs = 25_000L)
    }

    @Test
    fun listsACitysActivitiesBestFirst() {
        openExplore()
        searchCity()

        compose.onNode(hasText("Best-rated in $CITY", ignoreCase = true)).assertIsDisplayed()
        val scores = scoresShown()
        assertTrue(scores.isNotEmpty())
        assertEquals(scores.sortedDescending(), scores)
    }

    @Test
    fun filtersByOneInterest() {
        openExplore()
        searchCity()

        click(hasText("Museums") and hasClickAction() and !hasAnyAncestor(hasTestTag(TestTags.ACTIVITY_CARD)))
        waitFor(hasTestTag(TestTags.ACTIVITY_CARD) and hasAnyDescendant(hasText("Museums")))
        val cards = compose.onAllNodes(hasTestTag(TestTags.ACTIVITY_CARD)).fetchSemanticsNodes().size
        val museums = compose.onAllNodes(hasTestTag(TestTags.ACTIVITY_CARD) and hasAnyDescendant(hasText("Museums"))).fetchSemanticsNodes().size
        assertEquals(cards, museums)
    }

    // 3a. The city field is empty.
    @Test
    fun refusesAnEmptyCity() {
        openExplore()

        tagged(TestTags.EXPLORE_CITY_FIELD).performTextClearance()
        clickTag(TestTags.EXPLORE_SEARCH_BUTTON)
        waitFor(hasTestTag(TestTags.EXPLORE_ERROR))
        compose.onNode(hasText("Enter a city to explore.")).assertIsDisplayed()
    }

    // 6. Reviews on an activity lists its reviews.
    @Test
    fun opensAnActivitysReviews() {
        openExplore()
        searchCity()

        val activity = bestRatedName()
        val card = hasTestTag(TestTags.ACTIVITY_CARD) and hasAnyDescendant(hasText(activity))
        click(hasTestTag(TestTags.REVIEWS_BUTTON) and hasAnyAncestor(card))
        waitFor(hasText("Reviews of $activity"))
        compose.onNode(hasText("Reviews of $activity")).assertIsDisplayed()
        clickText("Close")
    }

    // The score stickers of the cards on screen, top to bottom.
    private fun scoresShown(): List<Double> =
        compose.onAllNodes(score() and hasAnyAncestor(hasTestTag(TestTags.ACTIVITY_CARD))).fetchSemanticsNodes().map { node ->
            node.config.getOrNull(SemanticsProperties.Text).orEmpty().joinToString("") { it.text }.toDouble()
        }

    private fun score() = SemanticsMatcher("is a score sticker") { node ->
        node.config.getOrNull(SemanticsProperties.Text).orEmpty().any { SCORE.matches(it.text) }
    }
}
