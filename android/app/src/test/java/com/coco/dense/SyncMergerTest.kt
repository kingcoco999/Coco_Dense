package com.coco.dense

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

class SyncMergerTest {
    private fun payload(password: String, folder: String, deletedAt: String = "") = JSONObject("""
        {"version":1,"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-02T00:00:00Z",
        "entries":[{"id":"one","site":"示例","password":"$password","deletedAt":"$deletedAt"}],
        "settings":{"folders":[{"id":"f","name":"$folder"}]}}
    """.trimIndent())

    @Test fun simultaneousChangesRequireChoice() {
        val base = payload("a", "原名")
        val local = payload("b", "本机")
        val remote = payload("c", "云端")
        val (_, conflicts) = SyncMerger.merge(local, remote, base)
        assertEquals(setOf("one", "folder:f"), conflicts.map { it.id }.toSet())
        val (merged, resolved) = SyncMerger.merge(local, remote, base, mapOf("one" to false, "folder:f" to true))
        assertEquals(0, resolved.size)
        assertEquals("c", merged.getJSONArray("entries").getJSONObject(0).getString("password"))
        assertEquals("本机", merged.getJSONObject("settings").getJSONArray("folders").getJSONObject(0).getString("name"))
    }

    @Test fun tombstoneBeatsUnchangedEntry() {
        val base = payload("a", "原名")
        val remote = payload("a", "原名", "2026-01-03T00:00:00Z")
        val (merged, conflicts) = SyncMerger.merge(base, remote, base)
        assertEquals(0, conflicts.size)
        assertEquals("2026-01-03T00:00:00Z", merged.getJSONArray("entries").getJSONObject(0).getString("deletedAt"))
    }

    @Test fun missingPreviouslySyncedEntryIsNotSilentlyRestored() {
        val base = payload("a", "原名")
        val local = JSONObject(base.toString()).put("entries", org.json.JSONArray())
        val (_, conflicts) = SyncMerger.merge(local, base, base)
        assertEquals(listOf("one"), conflicts.map { it.id })
    }

    @Test fun duplicateOrMissingIdsDoNotSilentlyDropRecords() {
        val local = payload("a", "原名")
        local.getJSONArray("entries").put(JSONObject().put("id", "one"))
        assertEquals(true, runCatching { SyncMerger.entries(local) }.isFailure)
        val broken = payload("a", "原名")
        broken.getJSONObject("settings").getJSONArray("folders").getJSONObject(0).remove("id")
        assertEquals(true, runCatching { SyncMerger.merge(broken, payload("b", "测试"), null) }.isFailure)
    }

    @Test fun combinedMetadataSurvivesAnAliasOnlyEdit() {
        val base = payload("a", "原名")
        val remote = payload("a", "原名").put("updatedAt", "2026-01-02T00:00:00.150Z")
        val local = payload("a", "原名")
        remote.getJSONArray("entries").getJSONObject(0).put("alias", "副账号")
        remote.getJSONObject("settings").put("theme", "blue").put("remoteOnly", 1)
        local.getJSONObject("settings").put("theme", "gray").put("localOnly", 1)
        val (merged, conflicts) = SyncMerger.merge(local, remote, base)
        assertEquals(0, conflicts.size)
        assertEquals("副账号", merged.getJSONArray("entries").getJSONObject(0).getString("alias"))
        assertEquals("blue", merged.getJSONObject("settings").getString("theme"))
        assertEquals(1, merged.getJSONObject("settings").getInt("localOnly"))
        assertEquals(1, merged.getJSONObject("settings").getInt("remoteOnly"))
    }

    @Test fun copyingElsewhereDoesNotRevertAPasswordEdit() {
        val base = payload("a", "原名")
        val local = payload("b", "原名")
        val remote = payload("a", "原名")
        val latest = "2026-04-01T00:00:00Z"
        SyncMerger.entries(remote).getValue("one").put("lastUsedAt", latest)
        val (merged, conflicts) = SyncMerger.merge(local, remote, base)
        assertEquals(0, conflicts.size)
        val entry = SyncMerger.entries(merged).getValue("one")
        assertEquals("b", entry.getString("password"))
        assertEquals(latest, entry.getString("lastUsedAt"))
        assertEquals(false, SyncMerger.entries(local).getValue("one").has("lastUsedAt"))
    }

    @Test fun legacyWriterKeepsAliasButExplicitClearingWins() {
        val base = payload("a", "原名")
        SyncMerger.entries(base).getValue("one").put("alias", "工作")
        val remote = payload("b", "原名")
        fun alias() = SyncMerger.entries(SyncMerger.merge(base, remote, base).first).getValue("one").getString("alias")
        assertEquals("工作", alias())
        SyncMerger.entries(remote).getValue("one").put("alias", "")
        assertEquals("", alias())
    }

    @Test fun firstLinkReviewUsesMaskedHintsAndFieldLabelsRegardlessOfDates() {
        val local = payload("synthetic-left", "原名")
        val remote = payload("synthetic-right", "原名")
        SyncMerger.entries(remote).getValue("one").put("account", "synthetic-person")
            .put("updatedAt", "2026-01-01T00:00:00Z").put("notes", "synthetic-notes")
        val conflict = SyncMerger.merge(local, remote, null).second.single()
        assertEquals(true, "密码" in conflict.fields && "备注" in conflict.fields)
        assertEquals(false, "synthetic" in conflict.remote + conflict.local + conflict.fields)
    }

    @Test fun folderAndRecordChoiceKeysCannotOverlap() {
        val local = payload("a", "甲")
        SyncMerger.entries(local).getValue("one").put("id", "folder:f")
        val remote = payload("b", "乙")
        SyncMerger.entries(remote).getValue("one").put("id", "folder:f")
        val review = SyncMerger.merge(local, remote, null).second
        assertEquals(listOf("folder:f", ":folder:f"), review.map { it.id })
        val (chosen, pending) = SyncMerger.merge(local, remote, null, mapOf("folder:f" to true, ":folder:f" to false))
        assertEquals(0, pending.size)
        assertEquals("a", SyncMerger.entries(chosen).getValue("folder:f").getString("password"))
        assertEquals("乙", SyncMerger.folders(chosen).getValue("f").getString("name"))
    }

    @Test fun sameContentChecksRecordsAndSettingsButNotVaultCommitTime() {
        val a = payload("a", "甲")
        val b = payload("a", "甲").put("updatedAt", "2026-01-02T10:00:00Z")
        assertEquals(true, SyncMerger.sameContent(a, b))
        assertEquals(false, SyncMerger.sameContent(a, payload("b", "甲")))
        assertEquals(false, SyncMerger.sameContent(a, payload("a", "乙")))
        SyncMerger.entries(b).getValue("one").put("deletedAt", "deleted")
        assertEquals(false, SyncMerger.sameContent(a, b))
    }

    @Test fun independentlyEditedPreferencesSurviveEitherDeviceClockWinning() {
        val base = payload("a", "原名")
        base.getJSONObject("settings").put("theme", "gray").put("autoLock", 300)
            .put("nested", JSONObject("""{"a":1,"b":2}""")).put("legacy", "preserve")
        val a = JSONObject(base.toString()).put("updatedAt", "2026-01-03T00:00:00Z")
        val b = JSONObject(base.toString()).put("updatedAt", "2026-01-04T00:00:00Z")
        a.getJSONObject("settings").put("theme", "navy").put("nested", JSONObject("""{"a":3,"b":2}"""))
        b.getJSONObject("settings").put("autoLock", 60).put("nested", JSONObject("""{"b":2,"a":1}""")).remove("legacy")
        for ((local, remote) in listOf(a to b, b to a)) {
            val (merged, conflicts) = SyncMerger.merge(local, remote, base)
            assertEquals(emptyList<SyncConflict>(), conflicts)
            val settings = merged.getJSONObject("settings")
            assertEquals("navy", settings.getString("theme"))
            assertEquals(60, settings.getInt("autoLock"))
            assertEquals(3, settings.getJSONObject("nested").getInt("a"))
            assertEquals("preserve", settings.getString("legacy"))
        }
    }

    @Test fun sameKeyConcurrentChangesUseClockButExplicitNullIsAChange() {
        val base = payload("a", "原名")
        base.getJSONObject("settings").put("theme", "gray").put("accent", "blue")
        val a = JSONObject(base.toString()).put("updatedAt", "2026-01-03T00:00:00Z")
        val b = JSONObject(base.toString()).put("updatedAt", "2026-01-04T00:00:00Z")
        a.getJSONObject("settings").put("theme", "navy").put("accent", JSONObject.NULL)
        b.getJSONObject("settings").put("theme", "green")
        val settings = SyncMerger.merge(a, b, base).first.getJSONObject("settings")
        assertEquals("green", settings.getString("theme"))
        assertEquals(true, settings.has("accent") && settings.isNull("accent"))
        assertEquals("blue", SyncMerger.merge(a, b, null).first.getJSONObject("settings").getString("accent"))
        val older = payload("a", "原名").also { it.remove("settings") }
        assertEquals("green", SyncMerger.merge(a, b, older).first.getJSONObject("settings").getString("theme"))
    }
    @Test fun comparisonOnlyDescribesActualChangesAndKeepsUnknownFieldNamesPrivate() {
        val left = payload("first", "原名")
        val right = payload("second", "原名")
        val entry = SyncMerger.entries(left).getValue("one").put("status", "已同步")
            .put("pinned", false).put("favorite", false).put("priority", "green").put("tags", "")
        assertEquals("密码", SyncMerger.merge(left, right, null).second.single().fields)
        entry.put("private-extension", true)
        val fields = SyncMerger.merge(left, right, null).second.single().fields
        assertEquals(true, fields.contains("密码") && fields.contains("其他字段"))
        assertEquals(false, fields.contains("private-extension"))
        left.getJSONArray("entries").put(JSONObject().put("id", " one "))
        assertEquals(true, runCatching { SyncMerger.entries(left) }.isFailure)
    }

    @Test fun legacyVaultDefaultsCannotRollBackAnExplicitPreferenceChange() {
        val base = payload("a", "原名")
        val a = payload("a", "原名").put("updatedAt", "2025-01-01T00:00:00Z")
        val b = payload("a", "原名")
        a.getJSONObject("settings").put("autoLockMinutes", 10).put("copyConfirm", true).put("recycleRetention", "7d")
        b.getJSONObject("settings").put("autoLockMinutes", 5).put("copyConfirm", false).put("recycleRetention", "off")
        for ((l, r) in listOf(a to b, b to a)) {
            val settings = SyncMerger.merge(l, r, base).first.getJSONObject("settings")
            assertEquals(10, settings.getInt("autoLockMinutes"))
            assertEquals(false, settings.getBoolean("copyConfirm"))
            assertEquals("7d", settings.getString("recycleRetention"))
        }
    }

    @Test fun rendererFieldsAndApproximateDatesNeverBlockOrRevertActualChanges() {
        val base = payload("a", "原名")
        val left = payload("a", "原名")
        val right = payload("b", "新名称")
        SyncMerger.entries(left).getValue("one")
            .put("status", "已同步").put("pinned", false).put("tags", "").put("priority", "green")
            .put("updatedAt", "2031-09-08T12:00:00Z").put("lastUsedAt", "2031-09-08T12:00:00Z")
            .put("passwordChangedAt", "2031-09-08T12:00:00Z").put("passwordChangedAtEstimated", true)
        SyncMerger.folders(left).getValue("f").put("priority", "green").put("updatedAt", "2031-09-08T12:00:00Z")
        for ((l, r) in listOf(left to right, right to left)) {
            val (combined, conflicts) = SyncMerger.merge(l, r, base)
            assertEquals(0, conflicts.size)
            val item = SyncMerger.entries(combined).getValue("one")
            assertEquals("b", item.getString("password"))
            assertEquals("2031-09-08T12:00:00Z", item.getString("lastUsedAt"))
            assertEquals(false, item.has("passwordChangedAt"))
            assertEquals("新名称", SyncMerger.folders(combined).getValue("f").getString("name"))
        }
        val measured = "2025-01-01T00:00:00Z"
        SyncMerger.entries(right).getValue("one").put("password", "a").put("passwordChangedAt", measured)
        for ((l, r) in listOf(left to right, right to left)) {
            val (merged, conflicts) = SyncMerger.merge(l, r, base)
            assertEquals(0, conflicts.size)
            val item = SyncMerger.entries(merged).getValue("one")
            assertEquals(measured, item.getString("passwordChangedAt"))
            assertEquals(false, item.has("passwordChangedAtEstimated"))
        }
    }

    @Test fun newMemberOfDeletedFolderNeedsAnExplicitFolderChoice() {
        val base = payload("a", "原名")
        val removed = payload("a", "原名")
        removed.getJSONObject("settings").put("folders", org.json.JSONArray())
        val added = payload("a", "原名")
        val item = JSONObject("""{"id":"two","password":"new","folderId":"f","groupId":"f"}""")
        added.getJSONArray("entries").put(item)
        for ((l, r) in listOf(removed to added, added to removed)) {
            val review = SyncMerger.merge(l, r, base).second.single()
            assertEquals("folder:f", review.id)
            assertEquals(true, "未分组" in review.fields)
            val keep = l === added
            val restored = SyncMerger.merge(l, r, base, mapOf(review.id to keep)).first
            assertEquals("f", SyncMerger.entries(restored).getValue("two").getString("folderId"))
            assertEquals(1, SyncMerger.folders(restored).size)
            val deleted = SyncMerger.merge(l, r, base, mapOf(review.id to !keep)).first
            val retained = SyncMerger.entries(deleted).getValue("two")
            assertEquals("new", retained.getString("password"))
            assertEquals("", retained.optString("folderId") + retained.optString("groupId"))
            assertEquals("f", item.getString("folderId"))
            assertEquals(0, SyncMerger.folders(deleted).size)
            val (again, pending) = SyncMerger.merge(deleted, deleted, deleted)
            assertEquals(0, pending.size)
            assertEquals(true, SyncMerger.sameContent(again, deleted))
        }
    }
}
