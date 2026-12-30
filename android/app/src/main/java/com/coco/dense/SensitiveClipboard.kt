package com.coco.dense

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.PersistableBundle
import android.os.SystemClock
import java.util.UUID

/** Keep the timer independent of the Activity and never capture the copied text. */
internal object SensitiveClipboard {
    private const val TOKEN = "io.github.kingcoco999.cocodense.clip"
    private const val TIMEOUT_MS = 30_000L
    private val handler = Handler(Looper.getMainLooper())
    private var pending: String? = null
    private var deadline = 0L

    fun copy(context: Context, value: String) {
        val app = context.applicationContext
        val id = UUID.randomUUID().toString()
        val clip = ClipData.newPlainText("Coco_Dense", value)
        clip.description.extras = PersistableBundle().apply {
            putString(TOKEN, id)
            // ClipDescription.EXTRA_IS_SENSITIVE, including Android 12.
            putBoolean("android.content.extra.IS_SENSITIVE", true)
        }
        (app.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(clip)
        pending = id
        deadline = SystemClock.elapsedRealtime() + TIMEOUT_MS
        handler.postDelayed({ if (pending == id) clearExpired(app) }, TIMEOUT_MS)
    }

    fun clearExpired(context: Context, force: Boolean = false) {
        val id = pending ?: return
        if (force) deadline = 0
        if (SystemClock.elapsedRealtime() < deadline) return
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        // Android can deny clipboard access while another app has focus. Retry on focus.
        try {
            val description = clipboard.primaryClipDescription ?: return
            if (description.extras?.getString(TOKEN) == id) clipboard.clearPrimaryClip()
            pending = null
        } catch (_: SecurityException) {
            // No clipboard access while in the background.
        }
    }
}
