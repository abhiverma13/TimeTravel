package com.example.cpen321application.testing

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.test.platform.app.InstrumentationRegistry
import com.example.cpen321application.MainActivity
import com.example.cpen321application.ui.common.TestTags
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import org.junit.Rule

private const val START_TIMEOUT_MS = 20_000L
private const val SERVER_TIMEOUT_MS = 10_000L
// Generating a plan, or a city's first search, can call Google.
private const val PLAN_TIMEOUT_MS = 25_000L
private const val FIRST_PICKER_YEAR = 1900
private const val MONTHS_PER_YEAR = 12

/** The instrumentation argument naming User B's group, for the tests a second traveller takes part in. */
const val USER_B_INVITE_CODE = "userBInviteCode"

// How the date pickers describe a day, for example "November 2, 2026" inside "Monday, November 2, 2026".
private val PICKER_DAY: DateTimeFormatter = DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.US)

// A stop's "13:05 to 14:35" line.
private val STOP_TIME = Regex("""\d{2}:\d{2} to \d{2}:\d{2}""")

/**
 * Shared steps for the end-to-end tests in androidTest/e2e. As the course requires, each test starts on the home screen
 * with a signed-in user (sign in once in the app before running them; the session is kept) and runs against the real
 * back-end, so waits allow for the server.
 */
abstract class E2eTest {
    @get:Rule
    val compose = createAndroidComposeRule<MainActivity>()

    /** Waits for the signed-in home screen (the Trips tab). */
    fun startOnHome() {
        waitFor(hasTestTag(TestTags.HOME_CREATE_TRIP), START_TIMEOUT_MS)
    }

    fun waitFor(matcher: SemanticsMatcher, timeoutMs: Long = SERVER_TIMEOUT_MS) {
        compose.waitUntil(timeoutMs) { compose.onAllNodes(matcher).fetchSemanticsNodes().isNotEmpty() }
    }

    fun waitForNo(matcher: SemanticsMatcher, timeoutMs: Long = SERVER_TIMEOUT_MS) {
        compose.waitUntil(timeoutMs) { compose.onAllNodes(matcher).fetchSemanticsNodes().isEmpty() }
    }

    fun tagged(tag: String) = compose.onNodeWithTag(tag)

    /** Clicks a node, first scrolling it into view if it is in a scrolling screen. */
    fun click(matcher: SemanticsMatcher) {
        if (compose.onAllNodes(matcher and hasAnyAncestor(hasScrollAction())).fetchSemanticsNodes().isNotEmpty()) {
            compose.onNode(matcher).performScrollTo()
        }
        compose.onNode(matcher).performClick()
    }

    fun clickTag(tag: String) = click(hasTestTag(tag))

    fun clickText(text: String) = click(hasText(text) and hasClickAction())

    /** Replaces a text field's contents. */
    fun typeInto(tag: String, text: String) {
        tagged(tag).performScrollTo().performTextClearance()
        tagged(tag).performTextInput(text)
    }

    /** Scrolls the screen's list (the trip, the activities, ...) until a matching item is composed. */
    fun scrollListTo(matcher: SemanticsMatcher) {
        compose.onNode(hasScrollToIndexAction()).performScrollToNode(matcher)
    }

    /** Opens the Trip Builder's date picker and chooses the first and last day of the trip. */
    fun chooseTripDates(start: LocalDate, end: LocalDate) {
        clickTag(TestTags.TRIP_DATES_BUTTON)
        pickDay(start)
        pickDay(end)
        compose.onNode(hasText("Done") and hasClickAction()).performClick()
    }

    /** Opens one of the Trip Builder's time dropdowns ("Start", "Arrive", ...) and picks a time from its menu. */
    fun chooseTime(field: String, time: String) {
        click(hasText(field))
        click(hasText(time) and hasClickAction())
    }

    /** The "13:05 to 14:35" lines of the stops shown, in order. */
    fun stopTimes(): List<String> = compose.onAllNodes(stopTime()).fetchSemanticsNodes().map { node ->
        node.config.getOrNull(SemanticsProperties.Text).orEmpty().joinToString(" ") { it.text }
    }

    fun stopTime() = SemanticsMatcher("is a stop's time") { node ->
        node.config.getOrNull(SemanticsProperties.Text).orEmpty().any { STOP_TIME.matches(it.text) }
    } and hasAnyAncestor(hasTestTag(TestTags.TRIP_STOP))

    /**
     * Creates a trip to `city` in the Trip Builder, from the home screen, and waits for its plan. `avoid` and `mustSee`
     * name a place to mark in "Choose places", and `arrive` is an arrival time on the first day. The trip is left open.
     */
    fun createTrip(
        city: String,
        firstDay: LocalDate,
        lastDay: LocalDate,
        avoid: String? = null,
        mustSee: String? = null,
        arrive: String? = null,
    ) {
        clickTag(TestTags.HOME_CREATE_TRIP)
        fillTripBuilder(city, firstDay, lastDay, avoid, mustSee, arrive)
    }

    /** Fills in the open Trip Builder, generates the trip and waits for its plan. */
    fun fillTripBuilder(
        city: String,
        firstDay: LocalDate,
        lastDay: LocalDate,
        avoid: String? = null,
        mustSee: String? = null,
        arrive: String? = null,
    ) {
        typeInto(TestTags.TRIP_CITY_FIELD, city)
        chooseTripDates(firstDay, lastDay)
        arrive?.let { chooseTime("Arrive", it) }
        avoid?.let { markPlace(it, "Avoid") }
        mustSee?.let { markPlace(it, "Must-see") }
        clickTag(TestTags.GENERATE_BUTTON)
        waitFor(hasTestTag(TestTags.TRIP_DAY), PLAN_TIMEOUT_MS)
    }

    /** Searches a city in Explore & review and waits for its activities. */
    fun exploreCity(city: String) {
        clickTag(TestTags.TAB_EXPLORE)
        typeInto(TestTags.EXPLORE_CITY_FIELD, city)
        clickTag(TestTags.EXPLORE_SEARCH_BUTTON)
        waitFor(hasTestTag(TestTags.ACTIVITY_CARD), PLAN_TIMEOUT_MS)
    }

    /** The name of the first, best-rated, activity card in Explore: its first line. */
    fun bestRatedName(): String {
        val name = compose.onAllNodes(hasAnyAncestor(hasTestTag(TestTags.ACTIVITY_CARD))).onFirst().fetchSemanticsNode()
        return name.config.getOrNull(SemanticsProperties.Text).orEmpty().joinToString(" ") { it.text }
    }

    /** Opens the newest trip from the home screen's recent trips and waits for its timeline. */
    fun openNewestTrip() {
        waitFor(hasTestTag(TestTags.RECENT_TRIP))
        compose.onAllNodesWithTag(TestTags.RECENT_TRIP).onFirst().performScrollTo().performClick()
        waitFor(stopTime(), PLAN_TIMEOUT_MS)
    }

    /** Creates a group from the Groups tab and waits for its page. */
    fun createGroup(name: String) {
        clickTag(TestTags.TAB_GROUPS)
        clickTag(TestTags.GROUPS_CREATE_BUTTON)
        tagged(TestTags.GROUP_NAME_FIELD).performTextInput(name)
        clickTag(TestTags.GROUP_DIALOG_CONFIRM)
        waitFor(hasTestTag(TestTags.GROUP_INVITE_CODE))
    }

    /** Joins a group with its invite code from the Groups tab and waits for its page. */
    fun joinGroup(inviteCode: String) {
        clickTag(TestTags.TAB_GROUPS)
        clickTag(TestTags.GROUPS_JOIN_BUTTON)
        tagged(TestTags.GROUP_CODE_FIELD).performTextInput(inviteCode)
        clickTag(TestTags.GROUP_DIALOG_CONFIRM)
        waitFor(hasTestTag(TestTags.GROUP_INVITE_CODE))
    }

    /** Leaves (as a member) or deletes (as its owner) the group whose page is open, confirming, back on the Groups tab. */
    fun leaveOpenGroup(asOwner: Boolean) {
        clickTag(if (asOwner) TestTags.GROUP_DELETE_BUTTON else TestTags.GROUP_LEAVE_BUTTON)
        clickTag(TestTags.CONFIRM_BUTTON)
        waitFor(hasTestTag(TestTags.GROUPS_CREATE_BUTTON))
    }

    /** The invite code shown on the open group's page. */
    fun inviteCodeShown(): String =
        tagged(TestTags.GROUP_INVITE_CODE).fetchSemanticsNode().config.getOrNull(SemanticsProperties.Text).orEmpty().joinToString("") { it.text }

    /** How many members the open group's page lists. */
    fun membersShown(): Int = compose.onAllNodes(hasTestTag(TestTags.GROUP_MEMBER)).fetchSemanticsNodes().size

    /** User B's invite code, from `-e userBInviteCode <code>`, or null when the run has no User B. */
    fun userBInviteCode(): String? = InstrumentationRegistry.getArguments().getString(USER_B_INVITE_CODE)

    // Marks one place in the Trip Builder's "Choose places" list, found with its search box.
    private fun markPlace(name: String, choice: String) {
        clickTag(TestTags.TRIP_PLACES_BUTTON)
        waitFor(hasTestTag(TestTags.PLACE_PICKER_SEARCH))
        tagged(TestTags.PLACE_PICKER_SEARCH).performTextInput(name)
        val row = hasTestTag(TestTags.PLACE_PICKER_ROW) and hasAnyDescendant(hasText(name))
        waitFor(row, PLAN_TIMEOUT_MS)
        compose.onAllNodes(hasText(choice) and hasClickAction() and hasAnyAncestor(row)).onFirst().performClick()
        clickTag(TestTags.PLACE_PICKER_DONE)
    }

    // The picker lists every month from January 1900 (Material's default year range), so the date's month is at a known index.
    private fun pickDay(date: LocalDate) {
        val month = (date.year - FIRST_PICKER_YEAR) * MONTHS_PER_YEAR + date.monthValue - 1
        compose.onNode(hasScrollToIndexAction()).performScrollToIndex(month)
        compose.onNode(hasText(date.format(PICKER_DAY), substring = true) and hasClickAction()).performClick()
    }
}
