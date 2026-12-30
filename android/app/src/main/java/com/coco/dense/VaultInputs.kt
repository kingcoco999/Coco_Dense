package com.coco.dense

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

// Limit untrusted streams before buffering or parsing them. Content lengths can be absent.
internal const val MAX_VAULT_BYTES = 32 * 1024 * 1024

internal fun InputStream.readBounded(limit: Int): ByteArray {
    val output = ByteArrayOutputStream()
    val chunk = ByteArray(DEFAULT_BUFFER_SIZE)
    while (true) {
        val count = read(chunk)
        if (count == -1) break
        require(count <= limit - output.size()) { "文件超过大小限制（${limit / 1_000_000} MB）" }
        output.write(chunk, 0, count)
    }
    return output.toByteArray()
}

internal fun JSONObject.displayName(): String {
    val site = optString("site").ifBlank { optString("name").ifBlank { "未命名" } }
    val alias = if (isNull("alias")) "" else optString("alias").trim()
    return if (alias.isEmpty()) site else "$site · $alias"
}

internal fun JSONObject?.conflictHint(): String {
    if (this == null) return "已移除"
    val status = if (optString("deletedAt").isNotBlank()) "已删除" else ""
    val modified = runCatching {
        Instant.parse(optString("updatedAt")).atZone(ZoneId.systemDefault())
            .format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"))
    }.getOrNull().orEmpty()
    return listOf(displayName(), AccountIndex.mask(optString("account")), status, modified)
        .filter(String::isNotBlank).joinToString(" · ")
}
