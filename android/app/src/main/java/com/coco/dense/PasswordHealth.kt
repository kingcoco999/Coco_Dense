package com.coco.dense

import org.json.JSONObject
import java.time.Instant
import java.time.temporal.ChronoUnit

internal enum class Finding(val title: String) { WEAK("弱密码"), REUSED("重复使用"), OLD("长期未改") }

internal data class HealthReport(val checked: Int, val issues: Map<String, Set<Finding>>,
                                 val estimatedAge: Set<String>) {
    val counts = Finding.entries.associateWith { kind -> issues.values.count { kind in it } }
}

// Never include passwords, hashes, or entire records in the report. Even the
// duplicate lookup table is scoped to this one in-memory pass.
internal object PasswordHealth {
    private fun JSONObject.text(key: String) = if (isNull(key)) "" else optString(key)
    private data class Age(val date: Instant, val source: String, val estimated: Boolean)
    private fun changed(entry: JSONObject): Age? {
        for (field in listOf("passwordChangedAt", "updatedAt", "createdAt")) {
            val date = entry.text(field)
            if (date.isNotBlank()) runCatching { Instant.parse(date) }.getOrNull()?.let {
                return Age(it, date, field != "passwordChangedAt" || entry.optBoolean("passwordChangedAtEstimated"))
            }
        }
        return null
    }

    fun stamp(entry: JSONObject, previous: JSONObject?, now: String) {
        val same = previous != null && entry.text("password") == previous.text("password")
        val prior = if (same) previous?.let(::changed) else null
        entry.remove("passwordChangedAtEstimated")
        when {
            entry.text("password").isEmpty() -> entry.remove("passwordChangedAt")
            !same -> entry.put("passwordChangedAt", now)
            else -> {
                entry.put("passwordChangedAt", prior?.source)
                if (prior?.estimated == true) entry.put("passwordChangedAtEstimated", true)
            }
        }
    }

    fun weak(password: String): Boolean {
        if (password.isEmpty()) return false
        if (password.codePointCount(0, password.length) < 12) return true
        val first = password.codePointAt(0)
        val width = Character.charCount(first)
        for (index in width until password.length step width) if (password.codePointAt(index) != first) return false
        return true
    }

    fun inspect(entries: List<JSONObject>, now: Instant = Instant.now()): HealthReport {
        val cutoff = now.minus(365, ChronoUnit.DAYS)
        val firstId = HashMap<String, String>()
        val estimated = mutableSetOf<String>()
        val issues = linkedMapOf<String, MutableSet<Finding>>()
        fun mark(id: String, kind: Finding) { issues.getOrPut(id) { mutableSetOf() }.add(kind) }
        var checked = 0
        for (entry in entries) {
            val password = entry.text("password")
            if (entry.text("deletedAt").isNotEmpty() || password.isEmpty()) continue
            val id = entry.getString("id")
            checked++
            if (weak(password)) mark(id, Finding.WEAK)
            val earlier = firstId.putIfAbsent(password, id)
            if (earlier != null) {
                mark(earlier, Finding.REUSED)
                mark(id, Finding.REUSED)
            }
            changed(entry)?.let {
                if (it.estimated) estimated.add(id)
                if (it.date <= cutoff) mark(id, Finding.OLD)
            }
        }
        return HealthReport(checked, issues, estimated)
    }
}
