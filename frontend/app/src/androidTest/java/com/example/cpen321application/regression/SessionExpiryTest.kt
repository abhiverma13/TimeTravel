package com.example.cpen321application.regression

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.example.cpen321application.BuildConfig
import com.example.cpen321application.data.ApiClient
import com.example.cpen321application.data.SessionStore
import com.example.cpen321application.data.TimeTravelApi
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Regression test for the peer review's finding that an expired session failed on every screen (fixed in 0b6ed78): a
 * request the back-end turns down with 401 must forget the session, so the app goes back to sign-in.
 */
@RunWith(AndroidJUnit4::class)
class SessionExpiryTest {
    private val sessions = SessionStore(InstrumentationRegistry.getInstrumentation().targetContext)

    // The signed-in session the end-to-end tests use, put back after this test.
    private val savedToken = sessions.token

    @After
    fun restoreSession() {
        savedToken?.let(sessions::save)
    }

    @Test
    fun aTurnedDownSessionIsForgotten() {
        sessions.save("not-a-session")
        val api = ApiClient.create(BuildConfig.API_BASE_URL, sessions).create(TimeTravelApi::class.java)

        val result = runBlocking { runCatching { api.currentUser() } }

        assertTrue("The back-end should turn the session down", result.isFailure)
        assertNull(sessions.token)
    }
}
