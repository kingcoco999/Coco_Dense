package com.coco.dense

import org.json.JSONObject

// Older Android backups kept folderId while desktop records retain the origin
// separately. An explicit empty folderId takes precedence over legacy aliases.
internal object RecycleFolders {
    fun membership(item: JSONObject): String = listOf("folderId", "groupId", "categoryId")
        .firstOrNull { !item.isNull(it) }?.let { item.optString(it).trim() }.orEmpty()

    fun destination(item: JSONObject, folders: Map<String, String>): String =
        item.optString("deletedFromFolderId").takeIf { it.isNotEmpty() && it in folders }
            ?: membership(item).takeIf { it in folders }.orEmpty()

    fun deleted(item: JSONObject, folders: Map<String, String>, time: String): JSONObject {
        val id = membership(item)
        return JSONObject(item.toString()).put("deletedAt", time)
            .put("deletedFromFolderId", id).put("deletedFromFolderName", folders[id].orEmpty())
            .put("folderId", "")
    }

    fun restored(item: JSONObject, folders: Map<String, String>): JSONObject =
        JSONObject(item.toString()).put("folderId", destination(item, folders))
            .put("deletedAt", "").put("deletedFromFolderId", "").put("deletedFromFolderName", "")
}
