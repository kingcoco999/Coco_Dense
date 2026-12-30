package com.coco.dense

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import android.util.Log
import org.json.JSONObject
import org.junit.Rule
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class VaultSmokeTest {
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    @get:Rule val vault = QaVaultRule()

    @Test fun vaultAndPatternRoundTrip() {
        Log.i("CocoQa", "create")
        val repo = VaultRepository(context)
        repo.create("fictional-master")
        Log.i("CocoQa", "entry")
        val entry = JSONObject().put("site", "example.test").put("account", "qa-user")
            .put("password", "fictional-password")
        repo.upsert(entry)
        val id = entry.getString("id")
        val passwordChangedAt = entry.getString("passwordChangedAt")
        assertFalse(entry.has("passwordChangedAtEstimated"))
        assertEquals(1, repo.entries().size)
        repo.trash(id)
        assertTrue(repo.entries().isEmpty())
        assertEquals(1, repo.entries(true).size)
        repo.trash(id, restore = true)
        assertEquals(1, repo.entries().size)
        assertEquals(passwordChangedAt, repo.entries().single().getString("passwordChangedAt"))
        Log.i("CocoQa", "data key")
        repo.setDataKey("fictional-key")
        Log.i("CocoQa", "pattern")
        val pattern = listOf(0, 1, 2, 4)
        PatternStore(context).set(pattern, "fictional-master", "fictional-key")
        assertEquals("fictional-master" to "fictional-key", PatternStore(context).unlock(pattern))
        assertThrows(IllegalArgumentException::class.java) { PatternStore(context).unlock(listOf(0, 3, 6, 7)) }
        Log.i("CocoQa", "reopen")
        repo.lock()
        repo.unlock("fictional-master", "fictional-key")
        assertEquals("fictional-password", repo.entries().single().getString("password"))
        repo.changeMaster("fictional-master", "fictional-next")
        Log.i("CocoQa", "new master")
        repo.lock()
        repo.unlock("fictional-next", "fictional-key")
        assertEquals(1, repo.entries().size)
        assertTrue(repo.backup()!!.exists())
        Log.i("CocoQa", "done")
        PatternStore(context).clear()
        assertFalse(PatternStore(context).enabled)
    }

    @Test fun patternSkipsMiddlePoint() {
        assertEquals(listOf(0, 1, 2), appendPatternPoint(listOf(0), 2))
        assertEquals(listOf(0, 4, 8), appendPatternPoint(listOf(0), 8))
        assertEquals(listOf(0, 1, 2), appendPatternPoint(listOf(0, 1), 2))
        assertFalse(PatternStore.valid(listOf(0, 1, 1, 2)))
    }

    @Test fun failedImportAndRejectedCredentialChangeLeaveSnapshotUntouched() {
        val repo = VaultRepository(context).apply { create("fictional-master") }
        repo.upsert(JSONObject().put("site", "GitHub").put("alias", "工作"))
        val original = repo.export()
        assertTrue(runCatching { repo.import(original, "incorrect") }.isFailure)
        assertTrue(runCatching { repo.changeMaster("incorrect", "changed") }.isFailure)
        assertArrayEquals(original, repo.export())
        assertEquals("fictional-master", repo.master)
        assertEquals("工作", repo.entries().single().optString("alias"))
    }

    @Test fun invalidEntryWriteDoesNotReplaceGoodVault() {
        val repo = VaultRepository(context).apply { create("fictional-master") }
        val original = repo.export()
        assertTrue(runCatching { repo.upsert(JSONObject().put("id", "  ").put("site", "invalid")) }.isFailure)
        assertTrue(repo.entries().isEmpty())
        assertArrayEquals(original, repo.export())
    }

    @Test fun staleDetailAndDraftCannotOverrideAnUpdatedEntry() {
        val repo = VaultRepository(context).apply { create("fictional-master") }
        repo.upsert(JSONObject().put("id", "one").put("site", "GitHub").put("alias", "旧版本"))
        val viewed = repo.entries().single()
        repo.upsert(JSONObject(viewed.toString()).put("alias", "同步版本"))
        val draft = JSONObject(viewed.toString()).put("alias", "未保存的编辑")
        assertTrue(runCatching { repo.upsert(draft, viewed) }.isFailure)
        assertTrue(runCatching { repo.trash("one", original = viewed) }.isFailure)
        assertEquals("同步版本", repo.entries().single().getString("alias"))
    }
}
