package com.coco.dense

import android.content.Context
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

class ApkUpdater(private val context: Context) {
    private val client = OkHttpClient.Builder().followSslRedirects(false).build()
    data class Release(val name: String, val url: String, val sha256: String, val tag: String)

    private fun newer(remote: String): Boolean {
        val a = remote.split('.').map { it.toIntOrNull() ?: return false }
        val b = BuildConfig.VERSION_NAME.split('.').map { it.toIntOrNull() ?: 0 }
        return (0 until maxOf(a.size, b.size)).firstNotNullOfOrNull { index ->
            val comparison = (a.getOrNull(index) ?: 0).compareTo(b.getOrNull(index) ?: 0)
            if (comparison == 0) null else comparison > 0
        } ?: false
    }

    fun latest(): Release? {
        val request = Request.Builder().url("https://api.github.com/repos/$REPOSITORY/releases?per_page=30")
            .header("Accept", "application/vnd.github+json").build()
        val releases = client.newCall(request).execute().use {
            require(it.code != 404 && it.code != 401) { "无法匿名读取新版发布页。若仓库为私有，请登录 GitHub 手动查看 Releases。" }
            require(it.isSuccessful) { "更新检查失败（HTTP ${it.code}）" }
            JSONArray(requireNotNull(it.body).string())
        }
        for (index in 0 until releases.length()) {
            val raw = releases.getJSONObject(index)
            val tag = raw.optString("tag_name")
            val version = TAG.matchEntire(tag)?.groupValues?.get(1) ?: continue
            if (raw.optBoolean("draft") || (raw.optBoolean("prerelease") && !tag.startsWith("android-v")) || !newer(version)) continue
            val assets = raw.optJSONArray("assets") ?: continue
            val name = "Coco_Dense-android-v$version.apk"
            for (i in 0 until assets.length()) {
                val asset = assets.getJSONObject(i)
                if (asset.optString("name") != name) continue
                val url = asset.optString("browser_download_url")
                require(url == "$DOWNLOADS$tag/$name") { "安装包地址不符，已取消更新" }
                val digest = asset.optString("digest")
                require(DIGEST.matches(digest)) { "发布页缺少有效的安装包校验值，已取消更新" }
                return Release(name, url, digest.removePrefix("sha256:"), tag)
            }
        }
        return null
    }

    fun download(release: Release): File {
        val tag = release.tag
        val version = requireNotNull(TAG.matchEntire(tag)?.groupValues?.get(1)) { "更新版本号无效" }
        require(release.name == "Coco_Dense-android-v$version.apk" &&
            release.url == "$DOWNLOADS$tag/${release.name}") { "安装包来源不符" }
        val target = File(context.cacheDir, "updates/${release.name}")
        target.parentFile?.mkdirs()
        val temporary = File.createTempFile("apk-", ".part", requireNotNull(target.parentFile))
        try {
            val digest = MessageDigest.getInstance("SHA-256")
            client.newCall(Request.Builder().url(release.url).build()).execute().use { response ->
                require(response.isSuccessful) { "下载失败（HTTP ${response.code}）" }
                val stream = requireNotNull(response.body).byteStream()
                FileOutputStream(temporary).use { output ->
                    val chunk = ByteArray(DEFAULT_BUFFER_SIZE)
                    var total = 0L
                    while (true) {
                        val size = stream.read(chunk)
                        if (size == -1) break
                        total += size
                        require(total <= 200L * 1024 * 1024) { "安装包超出大小限制" }
                        output.write(chunk, 0, size)
                        digest.update(chunk, 0, size)
                    }
                }
            }
            val actual = digest.digest().joinToString("") { "%02x".format(it) }
            require(actual.equals(release.sha256, ignoreCase = true)) { "APK 校验失败" }
            check(temporary.renameTo(target)) { "无法保存已校验的安装包" }
            return target
        } finally {
            temporary.delete()
        }
    }

    private companion object {
        const val REPOSITORY = "kingcoco999/Coco_Dense"
        const val DOWNLOADS = "https://github.com/$REPOSITORY/releases/download/"
        val TAG = Regex("(?:android-)?v([0-9]+[.][0-9]+[.][0-9]+)")
        val DIGEST = Regex("sha256:[0-9a-fA-F]{64}")
    }
}
