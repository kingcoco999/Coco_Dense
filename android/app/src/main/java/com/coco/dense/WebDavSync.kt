package com.coco.dense

import android.content.Context
import org.json.JSONObject
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.Base64
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

const val DEFAULT_WEBDAV_PATH = "/CocoDense/vault.json"
data class SyncConfig(val server: String, val user: String, val password: String, val path: String = DEFAULT_WEBDAV_PATH)
const val DEFAULT_WEBDAV_SERVER = "https://dav.jianguoyun.com/dav/"
sealed class SyncResult {
    data class Done(val entries: Int, val unchanged: Boolean = false): SyncResult()
    data object MissingRemote : SyncResult()
    data class NeedsChoice(val conflicts: List<SyncConflict>): SyncResult()
}
enum class SyncAction { DOWNLOAD, UPLOAD, QUICK, RECREATE }

class WebDavSync(context: Context, private val repo: VaultRepository,
                 client: OkHttpClient = OkHttpClient.Builder().connectTimeout(15, TimeUnit.SECONDS).readTimeout(30, TimeUnit.SECONDS).build()) {
    private val client = client.newBuilder().followRedirects(false).build()
    private val secrets = DeviceSecrets(context)
    private class Reviewed(val local: java.lang.ref.WeakReference<JSONObject>, val remote: String)
    private var pendingChoice: Reviewed? = null
    val paused get() = secrets.contains("sync-manual")
    fun autoEnabled(): Boolean = !paused && config().let {
        it.server.isNotBlank() && it.user.isNotBlank() && it.password.isNotBlank()
    }
    fun config(): SyncConfig = SyncConfig(secrets.get("dav-server") ?: DEFAULT_WEBDAV_SERVER, secrets.get("dav-user") ?: "",
        secrets.get("dav-password") ?: "", secrets.get("dav-path") ?: DEFAULT_WEBDAV_PATH)
    fun saveConfig(config: SyncConfig) {
        val address = config.server.toHttpUrlOrNull()
        require(address != null && address.isHttps && address.username.isEmpty() && address.password.isEmpty() &&
            address.query == null && address.fragment == null) { "请输入不含账号、密码或查询参数的 HTTPS 地址" }
        require(config.path.isNotBlank() && !config.path.endsWith('/') &&
            config.path.split('/').none { it == "." || it == ".." }) { "请填写有效的远端文件路径" }
        val previous = config()
        val values = mutableMapOf<String, String?>(
            "dav-server" to config.server.trimEnd('/'), "dav-user" to config.user,
            "dav-password" to config.password, "dav-path" to config.path)
        if (previous.server.trimEnd('/') != config.server.trimEnd('/') ||
            previous.user != config.user || previous.path != config.path) {
            pendingChoice = null
            values["sync-base"] = null
        }
        secrets.putAll(values)
    }

    // A restored backup is a different vault. Its next edit must not trigger
    // a write to the previously configured server without a manual sync first.
    fun pauseForRestore() {
        pendingChoice = null
        secrets.putAll(mapOf("sync-base" to null, "sync-manual" to "1"))
    }

    private data class Response(val code: Int, val etag: String?, val bytes: ByteArray)
    private fun url(config: SyncConfig, path: String = config.path): String {
        val base = config.server.trimEnd('/') + "/"
        val segments = path.split('/').filter(String::isNotBlank).joinToString("/") { java.net.URLEncoder.encode(it, "UTF-8").replace("+", "%20") }
        return base + segments + if (path.endsWith('/')) "/" else ""
    }
    private fun request(config: SyncConfig, method: String, path: String = config.path,
                        body: ByteArray? = null, condition: Pair<String, String>? = null): Response {
        val builder = Request.Builder().url(url(config, path))
            .header("Authorization", "Basic " + Base64.getEncoder().encodeToString("${config.user}:${config.password}".toByteArray()))
            .header("Accept", "application/json")
        if (condition != null) builder.header(condition.first, condition.second)
        builder.method(method, body?.toRequestBody("application/json".toMediaType()) ?: if (method == "PUT") byteArrayOf().toRequestBody() else null)
        return client.newCall(builder.build()).execute().use {
            val bytes = if (method == "GET" && it.code == 200) {
                requireNotNull(it.body).byteStream().readBounded(MAX_VAULT_BYTES)
            } else byteArrayOf()
            Response(it.code, it.header("ETag"), bytes)
        }
    }
    private fun ensureDirectory(config: SyncConfig) {
        val parts = config.path.split('/').filter(String::isNotBlank).dropLast(1)
        var current = ""
        for (part in parts) {
            current += "/$part"
            val response = request(config, "MKCOL", "$current/")
            require(response.code in listOf(200, 201, 204, 405)) { "创建 WebDAV 目录失败（HTTP ${response.code}）" }
        }
    }

    private fun baseline(): JSONObject? {
        val saved = secrets.get("sync-base") ?: return null
        val master = repo.master ?: return null
        return try { VaultCodec.decrypt(master, JSONObject(saved), repo.dataKey).takePayload() }
            catch (_: Exception) { null }
    }
    private fun VaultCodec.Unlocked.takePayload(): JSONObject {
        vaultKey.fill(0)
        return payload
    }
    private fun remember(bytes: ByteArray, enableAuto: Boolean = true) {
        pendingChoice = null
        // The authenticated download / verified upload already is the encrypted
        // common snapshot. Avoid re-encrypting it and deriving the same key again.
        val updates = mutableMapOf<String, String?>("sync-base" to String(bytes, Charsets.UTF_8))
        if (enableAuto) updates["sync-manual"] = null
        secrets.putAll(updates)
    }
    // A choice belongs to the exact versions the user compared. A second client
    // can modify the remote vault while the conflict dialog is on screen.
    private fun merge(local: JSONObject, remote: JSONObject, download: Response,
                      choices: Map<String, Boolean>): Pair<JSONObject, List<SyncConflict>> {
        val fingerprint = Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(download.bytes))
        val reviewed = pendingChoice
        val valid = reviewed?.local?.get() === local && reviewed.remote == fingerprint
        val result = SyncMerger.merge(local, remote, baseline(), if (valid) choices else emptyMap())
        pendingChoice = if (result.second.isEmpty()) null else Reviewed(java.lang.ref.WeakReference(local), fingerprint)
        if (!valid && choices.isNotEmpty() && result.second.isEmpty()) {
            error("确认期间数据已变化，请重新同步")
        }
        return result
    }
    private fun decryptRemote(bytes: ByteArray, master: String, dataKey: String): VaultCodec.Unlocked {
        val wrapped = try { JSONObject(String(bytes, Charsets.UTF_8)) }
            catch (_: Exception) { throw IllegalArgumentException("云端文件不是有效的保险箱 JSON") }
        return try { VaultCodec.decrypt(master, wrapped, dataKey) }
            catch (e: Exception) {
                if (e.message == "请输入数据钥匙") throw IllegalArgumentException("云端保险箱需要数据钥匙，请在同步页面输入")
                throw IllegalArgumentException("无法解密云端保险箱：请核对云端主密码和数据钥匙；若凭据无误，请检查云端文件是否损坏")
            }
    }

    /** Read-only download first; replace the local vault only when it contains no records or folders. */
    fun importExisting(master: String, dataKey: String): Int {
        val local = requireNotNull(repo.payload) { "请先解锁本机保险箱" }
        require(repo.entries(true).isEmpty() && repo.folders().isEmpty()) { "本机已有记录或分组，已停止覆盖；请先备份并手动合并" }
        require(master.isNotBlank()) { "请输入云端保险箱的主密码" }
        val config = config()
        require(config.server.startsWith("https://") && config.user.isNotBlank() && config.password.isNotBlank()) { "请先保存 WebDAV 账号和应用密码" }
        val download = request(config, "GET")
        require(download.code == 200) { if (download.code == 404) "远端路径没有保险箱文件，请检查路径" else "下载失败：${download.code}" }
        val imported = decryptRemote(download.bytes, master, dataKey).takePayload()
        repo.import(download.bytes, master, dataKey, local)
        remember(download.bytes)
        return SyncMerger.entries(imported).size
    }

    /** Merge the cloud vault into the local vault without writing to WebDAV. */
    fun download(choices: Map<String, Boolean> = emptyMap()): SyncResult {
        val config = config()
        require(config.server.startsWith("https://") && config.user.isNotBlank() && config.password.isNotBlank()) { "请先配置 WebDAV" }
        val local = requireNotNull(repo.payload) { "保险箱未解锁" }
        val response = request(config, "GET")
        require(response.code == 200) {
            when (response.code) {
                404 -> "远端路径没有保险箱文件，请检查远端路径"
                401, 403 -> "WebDAV 账号或应用密码无效，无法下载"
                else -> "下载失败：${response.code}"
            }
        }
        repo.checkCurrent(local)
        val remote = decryptRemote(response.bytes, requireNotNull(repo.master), repo.dataKey).takePayload()
        val merged = if (repo.entries(true).isEmpty() && repo.folders().isEmpty() &&
            !secrets.contains("sync-base") && choices.isEmpty()) remote else {
            val (candidate, conflicts) = merge(local, remote, response, choices)
            if (conflicts.isNotEmpty()) return SyncResult.NeedsChoice(conflicts)
            candidate
        }
        repo.checkCurrent(local)
        val unchanged = SyncMerger.sameContent(local, merged)
        if (!unchanged) {
            repo.backup("before-download")
            repo.applySynced(merged, local)
        }
        remember(response.bytes, enableAuto = false)
        return SyncResult.Done(SyncMerger.entries(merged).size, unchanged)
    }

    /** choices maps entry ID to true for local or false for remote. Never writes unresolved conflicts. */
    fun sync(choices: Map<String, Boolean> = emptyMap(), recreate: Boolean = false): SyncResult {
        val config = config()
        require(config.server.startsWith("https://") && config.user.isNotBlank() && config.password.isNotBlank()) { "请先配置 WebDAV" }
        val local = requireNotNull(repo.payload) { "保险箱未解锁" }
        repeat(3) {
            val download = request(config, "GET")
            require(download.code == 200 || download.code == 404) {
                if (download.code == 401 || download.code == 403) "WebDAV 账号或应用密码无效，无法读取云端"
                else "下载失败：${download.code}"
            }
            repo.checkCurrent(local)
            val exists = download.code == 200
            if (!exists && repo.entries(true).isEmpty() && repo.folders().isEmpty())
                error("远端路径没有保险箱文件；已停止空库上传，请检查远端路径")
            if (recreate && exists) error("云端文件已重新出现，请重新同步")
            if (!exists && choices.isNotEmpty()) error("处理冲突期间云端文件已移除，请重新同步")
            if (!exists && !recreate && secrets.contains("sync-base")) return SyncResult.MissingRemote
            if (exists) require(download.etag?.let { it.length >= 2 && it.startsWith('"') && it.endsWith('"') && '"' !in it.drop(1).dropLast(1) } == true) {
                "服务器没有提供强 ETag，已停止上传以避免覆盖其他设备"
            }
            val remote = if (exists) decryptRemote(download.bytes, requireNotNull(repo.master), repo.dataKey).takePayload() else null
            val merged: JSONObject
            if (remote == null) merged = local
            else if (choices.isEmpty() && SyncMerger.sameContent(local, remote)) {
                repo.checkCurrent(local)
                remember(download.bytes)
                return SyncResult.Done(SyncMerger.entries(local).size, unchanged = true)
            } else {
                val (candidate, conflicts) = merge(local, remote, download, choices)
                if (conflicts.isNotEmpty()) return SyncResult.NeedsChoice(conflicts)
                merged = candidate
            }
            val ciphertext = VaultCodec.encrypt(requireNotNull(repo.master), merged, repo.dataKey).toString().toByteArray()
            require(ciphertext.size <= MAX_VAULT_BYTES) { "合并后的保险箱超过 32 MiB，未上传" }
            repo.checkCurrent(local)
            repo.backup("before-sync")
            if (!exists) ensureDirectory(config)
            repo.checkCurrent(local)
            val upload = request(config, "PUT", body = ciphertext,
                condition = if (exists) "If-Match" to requireNotNull(download.etag) else "If-None-Match" to "*")
            if (upload.code == 412) return@repeat
            require(upload.code in listOf(200, 201, 204)) { "上传失败：${upload.code}" }
            val verify = request(config, "GET")
            require(verify.code == 200 && verify.bytes.contentEquals(ciphertext)) { "无法确认云端写入，已保留本地数据" }
            repo.checkCurrent(local)
            if (!SyncMerger.sameContent(local, merged)) repo.applySynced(merged, local)
            remember(ciphertext)
            return SyncResult.Done(SyncMerger.entries(merged).size)
        }
        error("云端同时发生修改，请稍后再同步")
    }
}
