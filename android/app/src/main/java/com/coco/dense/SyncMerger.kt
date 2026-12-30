package com.coco.dense

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

// The review UI gets masked summaries, never whole records or secret values.
class SyncConflict(
    val id: String, left: JSONObject?, right: JSONObject?, val folder: Boolean = false, inUse: Boolean = false,
) {
    val local = left.conflictHint()
    val remote = right.conflictHint()
    val fields = when {
        inUse -> "分组已被一端删除，选择删除会把关联记录移到未分组"
        left == null || right == null -> "有一端已移除"
        else -> SyncMerger.differences(left, right, folder)
            .map { labels[it] ?: "其他字段" }.distinct().joinToString("、")
    }
    companion object {
        private val labels = mapOf("site" to "名称", "name" to "组名", "alias" to "用途",
            "account" to "账号", "password" to "密码", "notes" to "备注", "url" to "网址",
            "tags" to "标签", "folderId" to "分组", "favorite" to "收藏", "pinned" to "置顶",
            "priority" to "优先级", "deletedAt" to "删除状态")
    }
}

/** Pure three-way merge shared by online sync and JVM tests. */
object SyncMerger {
    private fun unique(raw: JSONArray, kind: String): Map<String, JSONObject> {
        val result = linkedMapOf<String, JSONObject>()
        for (i in 0 until raw.length()) {
            val item = raw.getJSONObject(i)
            val id = if (item.isNull("id")) "" else item.optString("id").trim()
            require(id.isNotBlank() && !result.containsKey(id)) { "${kind}标识缺失或重复，已停止处理以保留原始文件" }
            result[id] = item
        }
        return result
    }
    fun entries(payload: JSONObject): Map<String, JSONObject> = unique(payload.getJSONArray("entries"), "记录")
    private fun canonical(value: Any?): String = when (value) {
        null, JSONObject.NULL -> "null"
        is JSONObject -> value.keys().asSequence().toList().sorted().joinToString(",", "{", "}") { "${JSONObject.quote(it)}:${canonical(value.opt(it))}" }
        is JSONArray -> (0 until value.length()).joinToString(",", "[", "]") { canonical(value.opt(it)) }
        is String -> JSONObject.quote(value)
        else -> value.toString()
    }
    internal fun same(a: JSONObject?, b: JSONObject?) = canonical(a) == canonical(b)
    // Vault-level update times are advanced by local commits. Never ignore
    // per-record metadata, folder edits, settings, or the actual entry contents.
    internal fun sameContent(a: JSONObject, b: JSONObject): Boolean =
        a.optInt("version", 1) == b.optInt("version", 1) &&
            same(a.optJSONObject("settings"), b.optJSONObject("settings")) &&
            a.getJSONArray("entries").let { left ->
                val right = b.getJSONArray("entries")
                left.length() == right.length() && (0 until left.length()).all {
                    same(left.getJSONObject(it), right.getJSONObject(it))
                }
            }

    internal fun folders(payload: JSONObject?): Map<String, JSONObject> {
        if (payload == null || !payload.has("settings")) return emptyMap()
        val settings = payload.getJSONObject("settings")
        if (!settings.has("folders")) return emptyMap()
        return unique(settings.getJSONArray("folders"), "分组")
    }
    private fun timestamp(payload: JSONObject): Instant =
        runCatching { Instant.parse(payload.optString("updatedAt")) }.getOrDefault(Instant.EPOCH)
    // The original encrypted baseline already contains all settings, so old
    // baselines work without migration. Missing keys can mean an older writer
    // does not recognize a preference. Only an explicit value clears one.
    // Match the defaults a desktop editor writes when opening an older file.
    private val defaults = mapOf("autoLockMinutes" to 5, "clipboardClearSeconds" to 30,
        "cloudCheckMinutes" to 5, "passwordLength" to 18, "copyConfirm" to true,
        "backupBeforeExport" to true, "recycleRetention" to "off")

    private fun mergePreferences(local: JSONObject, remote: JSONObject, base: JSONObject?): JSONObject {
        val left = local.optJSONObject("settings") ?: JSONObject()
        val right = remote.optJSONObject("settings") ?: JSONObject()
        val prior = base?.optJSONObject("settings")
        val preferLocal = timestamp(local) >= timestamp(remote)
        val keys = left.keys().asSequence().toSet() + right.keys().asSequence().toSet()
        val result = JSONObject()
        for (key in keys) {
            if (key == "folders") continue
            val source = when {
                !left.has(key) -> right
                !right.has(key) -> left
                base != null && (prior?.has(key) == true || key in defaults) -> {
                    val original = canonical(prior?.opt(key) ?: defaults[key])
                    when {
                        canonical(left.get(key)) == original -> right
                        canonical(right.get(key)) == original -> left
                        preferLocal -> left
                        else -> right
                    }
                }
                preferLocal -> left
                else -> right
            }
            result.put(key, source.get(key))
        }
        return result
    }

    private fun copyOf(item: JSONObject) = JSONObject().also { out ->
        item.keys().forEach { out.put(it, item.get(it)) }
    }

    private fun JSONObject.text(key: String) = if (isNull(key)) "" else optString(key)

    private fun membership(item: JSONObject): String = RecycleFolders.membership(item)

    // Normalize only for comparison. Always return the original winning data,
    // including extensions, instead of saving renderer defaults into the file.
    private val textFields = listOf("alias", "account", "password", "url", "tags", "notes",
        "deletedFromFolderId", "deletedFromFolderName")
    private fun normalized(item: JSONObject, folder: Boolean): JSONObject {
        val value = copyOf(item)
        value.remove("id")
        value.remove("updatedAt")
        value.remove("createdAt")
        if (folder) {
            value.put("name", item.text("name").trim())
            if (item.isNull("priority")) value.put("priority", item.text("color")
                .ifEmpty { item.text("priorityColor") }.ifEmpty { item.text("colorLevel") }.ifEmpty { "green" })
        } else {
            value.remove("lastUsedAt")
            value.remove("passwordChangedAt")
            value.remove("passwordChangedAtEstimated")
            value.remove("status")
            if (item.isNull("site")) value.put("site", item.text("name"))
            if (item.isNull("folderId")) value.put("folderId", membership(item))
            if (item.isNull("priority")) value.put("priority", item.text("priorityColor")
                .ifEmpty { item.text("priorityLevel") }.ifEmpty { item.text("colorLevel") }.ifEmpty { "green" })
            for (field in textFields) if (item.isNull(field)) value.put(field, "")
            value.put("deletedAt", item.text("deletedAt").isNotEmpty())
            value.put("favorite", item.optBoolean("favorite"))
            value.put("pinned", item.optBoolean("pinned"))
        }
        return value
    }

    private fun content(item: JSONObject?, folder: Boolean) = item?.let { canonical(normalized(it, folder)) }

    internal fun differences(left: JSONObject, right: JSONObject, folder: Boolean): List<String> {
        val a = normalized(left, folder)
        val b = normalized(right, folder)
        val fields = a.keys().asSequence().toSet() + b.keys().asSequence().toSet()
        return fields.filter { a.has(it) != b.has(it) || canonical(a.opt(it)) != canonical(b.opt(it)) }
    }

    private fun date(item: JSONObject, key: String) = item.text(key).takeIf { it.isNotEmpty() }
        ?.let { runCatching { Instant.parse(it) }.getOrNull() }

    private fun preserveMetadata(chosen: JSONObject, other: JSONObject?): JSONObject {
        if (other == null || chosen === other) return chosen
        val old = date(chosen, "lastUsedAt")
        val newer = date(other, "lastUsedAt")
        val addUsage = newer != null && (old == null || newer > old)
        val addAlias = chosen.isNull("alias") && !other.isNull("alias")
        val oldDate = date(chosen, "passwordChangedAt")
        val otherDate = date(other, "passwordChangedAt")
        val oldEstimate = chosen.optBoolean("passwordChangedAtEstimated")
        val otherEstimate = other.optBoolean("passwordChangedAtEstimated")
        val addDate = chosen.opt("password") == other.opt("password") && otherDate != null &&
            (oldDate == null || if (oldEstimate == otherEstimate) otherDate > oldDate else oldEstimate)
        if (!addUsage && !addAlias && !addDate) return chosen
        val copy = copyOf(chosen)
        if (addUsage) copy.put("lastUsedAt", other.get("lastUsedAt"))
        if (addAlias) copy.put("alias", other.get("alias"))
        if (addDate) {
            copy.put("passwordChangedAt", other.get("passwordChangedAt"))
            if (otherEstimate) copy.put("passwordChangedAtEstimated", true)
            else copy.remove("passwordChangedAtEstimated")
        }
        return copy
    }

    fun merge(local: JSONObject, remote: JSONObject, base: JSONObject?, choices: Map<String, Boolean> = emptyMap()): Pair<JSONObject, List<SyncConflict>> {
        val l = entries(local); val r = entries(remote); val priorEntries = base?.let(::entries) ?: emptyMap()
        val conflicts = mutableListOf<SyncConflict>()
        val referenced = mutableSetOf<String>()
        val removed = mutableSetOf<String>()

        fun choose(id: String, left: JSONObject?, right: JSONObject?, prior: JSONObject?, folder: Boolean): JSONObject? {
            if (prior == null && (left == null || right == null)) return left ?: right
            if (same(left, right)) return right
            val inUse = folder && (left == null || right == null) && id in referenced
            if (!inUse && (folder || (left != null && right != null))) {
                val a = content(left, folder)
                val b = content(right, folder)
                if (a == b) return right
                if (prior != null) {
                    val original = content(prior, folder)
                    if (a == original) return right
                    if (b == original) return left
                }
            }
            var key = id
            if (folder) {
                key = "folder:$id"
                while (key in l || key in r) key = ":$key"
            } else {
                // Both versions must lead to the same set of folder choices.
                if (left != null) referenced.add(membership(left))
                if (right != null) referenced.add(membership(right))
            }
            val selected = when (choices[key]) {
                true -> left
                false -> right
                null -> {
                    conflicts += SyncConflict(key, left, right, folder, inUse)
                    return null
                }
            }
            if (inUse && selected == null) removed.add(id)
            return selected
        }

        val result = JSONArray()
        for (id in r.keys + l.keys) {
            val left = l[id]; val right = r[id]
            val chosen = choose(id, left, right, priorEntries[id], false) ?: continue
            referenced.add(membership(chosen))
            result.put(preserveMetadata(chosen, if (chosen === left) right else left))
        }
        val lf = folders(local); val rf = folders(remote); val bf = folders(base)
        val mergedFolders = JSONArray()
        for (id in rf.keys + lf.keys) {
            val chosen = choose(id, lf[id], rf[id], bf[id], true)
            if (chosen != null) mergedFolders.put(chosen)
        }
        if (removed.isNotEmpty()) for (i in 0 until result.length()) {
            val item = result.getJSONObject(i)
            if (membership(item) !in removed) continue
            val ungrouped = copyOf(item).put("folderId", "")
            ungrouped.remove("groupId")
            ungrouped.remove("categoryId")
            result.put(i, ungrouped)
        }
        val settings = mergePreferences(local, remote, base).put("folders", mergedFolders)
        val merged = JSONObject().put("version", 1).put("createdAt", local.optString("createdAt", remote.optString("createdAt")))
            .put("updatedAt", VaultCodec.now()).put("entries", result).put("settings", settings)
        return merged to conflicts
    }
}
