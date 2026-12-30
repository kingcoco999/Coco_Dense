package com.coco.dense

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class RecycleFoldersTest {
    private val folders = mapOf("work" to "工作", "home" to "个人")
    private val live = JSONObject("""{"id":"a","site":"Website","folderId":"work","custom":"unchanged"}""")

    @Test fun deletionUsesDesktopFormatWithoutChangingOriginal() {
        val trash = RecycleFolders.deleted(live, folders, "now")
        assertFalse(live.has("deletedAt"))
        assertEquals("work", live.getString("folderId"))
        assertEquals("", trash.getString("folderId"))
        assertEquals("work", trash.getString("deletedFromFolderId"))
        assertEquals("工作", trash.getString("deletedFromFolderName"))
        assertEquals("now", trash.getString("deletedAt"))
        val restored = RecycleFolders.restored(trash, mapOf("work" to "重命名"))
        assertEquals("work", restored.getString("folderId"))
        assertEquals("unchanged", restored.getString("custom"))
        for (key in listOf("deletedAt", "deletedFromFolderId", "deletedFromFolderName")) {
            assertEquals("", restored.getString(key))
        }
    }

    @Test fun restorePrefersValidDesktopOriginThenLegacyAndroidMembership() {
        val record = JSONObject(live.toString()).put("deletedAt", "then")
        assertEquals("work", RecycleFolders.destination(record, folders))
        record.put("deletedFromFolderId", "home")
        assertEquals("home", RecycleFolders.destination(record, folders))
        record.put("deletedFromFolderId", "gone")
        assertEquals("work", RecycleFolders.destination(record, folders))
        assertEquals("", RecycleFolders.restored(record, emptyMap()).getString("folderId"))
        record.remove("folderId")
        record.put("groupId", "work")
        assertEquals("work", RecycleFolders.destination(record, folders))
        record.put("folderId", "")
        assertEquals("", RecycleFolders.destination(record, folders))
    }
}
