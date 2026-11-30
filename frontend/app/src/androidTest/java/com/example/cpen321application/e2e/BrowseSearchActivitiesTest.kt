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
// A search no place's name contains, which Google Places can only answer with places that are not activities.
private const val NO_SUCH_PLACE = "zzqqxx"

// A card's score sticker, such as "4.7".
private val SCORE = Regex("""\d\.\d""")

/**
 * Use Case 1, Browse & Search Activities, as designed in documentation/Testing.md section 4.2: the main success scenario,
 * the interest filter, the place search and each failure scenario the phone can trigger are separate tests.
 */
@RunWith(AndroidJUnit4::class)
class BrowseSearchActivitiesTest : E2eTest() {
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

    // 6-8. A place search lists matching places, and clearing it shows the best-rated list again.
    @Test
    fun searchesPlacesByName() {
        openExplore()
        searchCity()

        typeInto(TestTags.EXPLORE_PLACE_SEARCH, "park")
        waitFor(hasTestTag(TestTags.EXPLORE_PLACE_RESULTS), timeoutMs = 25_000L)
        waitFor(hasTestTag(TestTags.ACTIVITY_CARD))
        val matching = hasAnyAncestor(hasTestTag(TestTags.ACTIVITY_CARD)) and hasText("park", substring = true, ignoreCase = true)
        assertTrue(compose.onAllNodes(matching).fetchSemanticsNodes().isNotEmpty())

        tagged(TestTags.EXPLORE_PLACE_SEARCH).performTextClearance()
        waitFor(hasText("Best-rated in $CITY", ignoreCase = true))
    }

    // 8a. No place matches.
    @Test
    fun saysWhenNoPlaceMatches() {
        openExplore()
        searchCity()

        typeInto(TestTags.EXPLORE_PLACE_SEARCH, NO_SUCH_PLACE)
        waitFor(hasText("No places match \"$NO_SUCH_PLACE\" in $CITY."), timeoutMs = 25_000L)
        compose.onNode(hasText("No places match \"$NO_SUCH_PLACE\" in $CITY.")).assertIsDisplayed()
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
