package com.coco.dense

import android.app.Activity
import android.app.Instrumentation
import android.content.Intent
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class SettingsUiTest {
    @get:Rule(order = 0) val vault = QaVaultRule()
    @get:Rule(order = 1) val compose = createAndroidComposeRule<MainActivity>()

    @Test fun avatarPickerRequestsAnImageAndHandlesCancellation() {
        compose.onNode(hasSetTextAction()).performTextInput("fictional-master")
        // Activate the button via Compose semantics even while the IME is animating.
        compose.onNodeWithText("创建保险箱").performScrollTo().assertIsEnabled()
            .performSemanticsAction(SemanticsActions.OnClick)
        // The emulator runs the full credential derivation and disk verification.
        // Fail immediately on an app error instead of waiting for the success UI.
        compose.waitUntil(90_000) {
            compose.onAllNodes(hasText("设置") or hasText("知道了")).fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithText("知道了").assertDoesNotExist()
        compose.onNodeWithText("设置").performClick()

        // Stub the external activity instead of relying on a particular system picker.
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val request = AtomicReference<Intent>()
        val monitor = object : Instrumentation.ActivityMonitor() {
            override fun onStartActivity(intent: Intent): Instrumentation.ActivityResult {
                request.set(intent)
                return Instrumentation.ActivityResult(Activity.RESULT_CANCELED, null)
            }
        }
        instrumentation.addMonitor(monitor)
        try {
            compose.onNodeWithContentDescription("更换头像").performClick()
            compose.waitUntil(5_000) { request.get() != null }
            compose.waitForIdle()
            val intent = requireNotNull(request.get())
            assertEquals(Intent.ACTION_GET_CONTENT, intent.action)
            assertEquals("image/*", intent.type)
            assertTrue(intent.hasCategory(Intent.CATEGORY_OPENABLE))
            compose.onNodeWithContentDescription("更换头像").assertIsDisplayed()
            compose.onNodeWithText("移除本机头像").assertDoesNotExist()
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }
}
