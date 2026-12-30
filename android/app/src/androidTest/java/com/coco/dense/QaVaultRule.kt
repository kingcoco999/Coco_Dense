package com.coco.dense

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.rules.ExternalResource

/** Run as the outermost rule, before the activity reads credentials and after it closes. */
class QaVaultRule(private val seed: (Context) -> Unit = {}) : ExternalResource() {
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

    override fun before() {
        reset()
        try {
            seed(context)
        } catch (error: Throwable) {
            reset()
            throw error
        }
    }

    override fun after() = reset()

    private fun reset() {
        val app = context
        check(app.packageName == "io.github.kingcoco999.cocodense.qa") { "Refusing to reset a non-QA app" }
        val files = app.filesDir
        val targets = listOf("vault.json", "vault.json.new", "vault.json.bak", "recovery.json", "avatar.png")
        for (name in targets) {
            val file = files.resolve(name)
            check(!file.exists() || file.delete()) { "Cannot reset QA file $name" }
        }
        files.resolve("backups").listFiles()?.filter {
            it.isFile && it.name.startsWith("vault-") && it.extension == "json"
        }?.forEach { check(it.delete()) { "Cannot reset QA backup" } }
        for (name in listOf("device-secrets", "pattern-unlock", "biometric-unlock")) {
            check(app.getSharedPreferences(name, Context.MODE_PRIVATE).edit().clear().commit()) {
                "Cannot reset QA preferences $name"
            }
        }
    }
}
