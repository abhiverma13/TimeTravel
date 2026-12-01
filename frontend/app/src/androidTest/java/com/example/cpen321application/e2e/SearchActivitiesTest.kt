package com.example.cpen321application.e2e

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performTextClearance
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.cpen321application.testing.E2eTest
import com.example.cpen321application.ui.common.TestTags
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

private const val CITY = "Vancouver"
// A search no place's name contains, which Google Places can only answer with places that are not activities.
private const val NO_SUCH_PLACE = "zzqqxx"

/**
 * Use Case 6, Search Activities, as designed in documentation/Testing.md section 4.2: the main success scenario and the
 * failure scenario the phone can trigger are separate tests. Each starts from the city's activities in Explore.
 */
@RunWith(AndroidJUnit4::class)
class SearchActivitiesTest : E2eTest() {
    // 1-3. A place search lists matching places, and clearing it shows the best-rated list again.
    @Test
    fun searchesPlacesByName() {
        startOnHome()
        exploreCity(CITY)

        typeInto(TestTags.EXPLORE_PLACE_SEARCH, "park")
        waitFor(hasTestTag(TestTags.EXPLORE_PLACE_RESULTS), timeoutMs = 25_000L)
        waitFor(hasTestTag(TestTags.ACTIVITY_CARD))
        val matching = hasAnyAncestor(hasTestTag(TestTags.ACTIVITY_CARD)) and hasText("park", substring = true, ignoreCase = true)
        assertTrue(compose.onAllNodes(matching).fetchSemanticsNodes().isNotEmpty())

        tagged(TestTags.EXPLORE_PLACE_SEARCH).performTextClearance()
        waitFor(hasText("Best-rated in $CITY", ignoreCase = true))
    }

    // 3a. No place matches.
    @Test
    fun saysWhenNoPlaceMatches() {
        startOnHome()
        exploreCity(CITY)

        typeInto(TestTags.EXPLORE_PLACE_SEARCH, NO_SUCH_PLACE)
        waitFor(hasText("No places match \"$NO_SUCH_PLACE\" in $CITY."), timeoutMs = 25_000L)
        compose.onNode(hasText("No places match \"$NO_SUCH_PLACE\" in $CITY.")).assertIsDisplayed()
    }
}
