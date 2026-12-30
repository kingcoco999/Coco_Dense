package com.coco.dense

import android.content.Context
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

class VaultRepository(private val context: Context) {
    private val file = File(context.filesDir, "vault.json")
    private val atomic = AtomicFile(file)
    @Volatile private var session = 0L
    @Volatile var payload: JSONObject? = null; private set
    @Volatile var master: String? = null; private set
    @Volatile var dataKey: String = ""; private set
    private var vaultKey: ByteArray? = null
    val exists: Boolean get() = file.exists() || File(context.filesDir, "vault.json.bak").exists()

    fun create(password: String) {
        require(!exists) { "本机已有保险箱，请先解锁" }
        require(password.isNotBlank()) { "主密码不能为空" }
        commit(VaultCodec.newPayload(), password, "", null)
    }

    fun unlock(password: String, key: String = "") {
        val generation = session
        val raw = atomic.openRead().bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
        val unlocked = VaultCodec.decrypt(password, raw, key)
        install(generation, unlocked, password, key)
    }

    @Synchronized private fun install(generation: Long, checked: VaultCodec.Unlocked, password: String, key: String) {
        if (generation != session) {
            checked.vaultKey.fill(0)
            error("保险箱已锁定，请重新解锁")
        }
        vaultKey?.fill(0)
        vaultKey = checked.vaultKey
        master = password
        dataKey = if (checked.dataKeyVault) key.trim() else ""
        payload = checked.payload
    }

    @Synchronized fun lock() {
        session++
        payload = null
        master = null
        dataKey = ""
        vaultKey?.fill(0)
        vaultKey = null
    }

    // Copy only containers being changed. The original snapshot remains read-only until
    // the new ciphertext is verified and committed, including during password changes.
    private fun snapshot(current: JSONObject = requireNotNull(payload) { "保险箱未解锁" }): JSONObject {
        return JSONObject().also { copy -> current.keys().forEach { copy.put(it, current.get(it)) } }
    }

    private fun commit(next: JSONObject, password: String = requireNotNull(master) { "保险箱未解锁" },
                       key: String = dataKey, existing: ByteArray? = synchronized(this) { vaultKey?.copyOf() },
                       generation: Long = session, expected: JSONObject? = payload) {
        next.put("updatedAt", VaultCodec.now())
        val wrapped = try { VaultCodec.encrypt(password, next, key, existing) }
            finally { existing?.fill(0) }
        val bytes = wrapped.toString().toByteArray(Charsets.UTF_8)
        require(bytes.size <= MAX_VAULT_BYTES) { "保险箱超过 32 MiB，未写入，请先导出备份" }
        val checked = VaultCodec.decrypt(password, wrapped, key)
        try {
            // Encryption and network calls run outside this lock. An in-flight operation
            // may only replace the exact unlocked snapshot that it started from.
            synchronized(this) {
                require(generation == session) { "保险箱已锁定，请重新解锁" }
                checkCurrent(expected)
                val stream = atomic.startWrite()
                try {
                    stream.write(bytes)
                    stream.fd.sync()
                    atomic.finishWrite(stream)
                } catch (error: Exception) {
                    atomic.failWrite(stream)
                    throw error
                }
                check(atomic.readFully().contentEquals(bytes)) { "保险箱写入校验失败，请重新打开本机保险箱" }
                install(generation, checked, password, key)
            }
        } catch (error: Exception) {
            checked.vaultKey.fill(0)
            throw error
        }
    }

    internal fun checkCurrent(expected: JSONObject?) {
        check(payload === expected) { "本机保险箱已变化，请重新同步" }
    }

    fun backup(reason: String = "manual"): File? {
        if (!exists) return null
        val dir = File(context.filesDir, "backups").apply { mkdirs() }
        val backup = File(dir, "vault-${System.currentTimeMillis()}-${reason.replace(Regex("[^a-zA-Z0-9-]"), "-")}.json")
        file.copyTo(backup)
        dir.listFiles()?.sortedByDescending { it.lastModified() }?.drop(10)?.forEach { it.delete() }
        return backup
    }

    fun export(): ByteArray { requireNotNull(payload); return atomic.readFully() }

    fun import(bytes: ByteArray, password: String, key: String = "", expected: JSONObject? = payload) {
        val generation = session
        requireNotNull(payload) { "请先解锁本机保险箱" }
        val raw = JSONObject(String(bytes, Charsets.UTF_8))
        val unlocked = VaultCodec.decrypt(password, raw, key)
        checkCurrent(expected)
        backup("before-import")
        commit(unlocked.payload, password, if (unlocked.dataKeyVault) key else "", unlocked.vaultKey, generation, expected)
    }

    fun changeMaster(old: String, next: String) {
        val generation = session
        require(old == master && next.isNotBlank()) { "主密码不正确或新密码为空" }
        backup("before-password-change")
        commit(snapshot(), password = next, generation = generation)
    }

    fun setDataKey(next: String) {
        val candidate = snapshot()
        backup("before-data-key-change")
        commit(candidate, key = next.trim())
    }

    fun entries(includeDeleted: Boolean = false): List<JSONObject> {
        val raw = payload?.optJSONArray("entries") ?: return emptyList()
        return (0 until raw.length()).mapNotNull {
            raw.getJSONObject(it).takeIf { item -> includeDeleted || item.optString("deletedAt").isEmpty() }
        }
    }

    fun upsert(entry: JSONObject, original: JSONObject? = null) {
        val expected = requireNotNull(payload) { "保险箱未解锁" }
        val next = snapshot(expected)
        val previous = entries(true)
        if (original != null && original.optString("id").isNotBlank()) {
            val current = previous.firstOrNull { it.optString("id") == original.optString("id") }
            require(SyncMerger.same(current, original)) { "编辑期间记录已更新，请重新打开后修改" }
        }
        if (entry.optString("id").isEmpty()) entry.put("id", UUID.randomUUID().toString())
        val now = VaultCodec.now()
        PasswordHealth.stamp(entry, previous.firstOrNull { it.optString("id") == entry.optString("id") }, now)
        if (entry.optString("createdAt").isEmpty()) entry.put("createdAt", now)
        entry.put("updatedAt", now)
        val items = JSONArray()
        previous.filterNot { it.optString("id") == entry.getString("id") }.forEach(items::put)
        commit(next.put("entries", items.put(entry)), expected = expected)
    }

    fun trash(id: String, restore: Boolean = false, original: JSONObject? = null) {
        val item = entries(true).firstOrNull { it.optString("id") == id } ?: return
        require(original == null || SyncMerger.same(item, original)) { "记录已更新，请重新确认" }
        if (restore != item.optString("deletedAt").isNotEmpty()) return
        val names = folders().associate { it.optString("id") to it.optString("name") }
        val changed = if (restore) RecycleFolders.restored(item, names)
            else RecycleFolders.deleted(item, names, VaultCodec.now())
        upsert(changed, original = item)
    }

    fun folders(): List<JSONObject> {
        val raw = payload?.optJSONObject("settings")?.optJSONArray("folders") ?: return emptyList()
        return (0 until raw.length()).map { raw.getJSONObject(it) }
    }

    private fun withoutFolder(id: String): JSONObject {
        val next = snapshot()
        val settings = next.optJSONObject("settings")?.let { JSONObject(it.toString()) } ?: JSONObject()
        val items = JSONArray()
        folders().filterNot { it.optString("id") == id }.forEach(items::put)
        return next.put("settings", settings.put("folders", items))
    }

    fun putFolder(folder: JSONObject) {
        if (folder.optString("id").isEmpty()) folder.put("id", UUID.randomUUID().toString())
        val next = withoutFolder(folder.getString("id"))
        next.getJSONObject("settings").getJSONArray("folders").put(folder.put("updatedAt", VaultCodec.now()))
        commit(next)
    }

    fun removeFolder(id: String) {
        val next = withoutFolder(id)
        val items = JSONArray()
        val now = VaultCodec.now()
        entries(true).forEach { entry ->
            items.put(if (entry.optString("folderId") == id)
                JSONObject(entry.toString()).put("folderId", "").put("updatedAt", now).also {
                    PasswordHealth.stamp(it, entry, now)
                } else entry)
        }
        commit(next.put("entries", items))
    }

    fun applySynced(merged: JSONObject, expected: JSONObject? = payload) {
        checkCurrent(expected)
        val copy = JSONObject().also { next -> merged.keys().forEach { next.put(it, merged.get(it)) } }
        commit(copy, existing = null, expected = expected)
    }
}
