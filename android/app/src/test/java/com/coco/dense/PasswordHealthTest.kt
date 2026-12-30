package com.coco.dense

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.time.Instant
import java.time.temporal.ChronoUnit

class PasswordHealthTest {
    private val now = Instant.parse("2026-11-01T12:00:00Z")
    private val cutoff = now.minus(365, ChronoUnit.DAYS)
    private fun item(id: String, password: String) = JSONObject().put("id", id).put("password", password)

    @Test fun exactDuplicatesCountEachLiveRecordAndNeverLeak() {
        val report = PasswordHealth.inspect(listOf(
            item("1", "demo-only"), item("2", "demo-only"), item("3", "demo-only"),
            item("4", "Demo-only"), item("5", "Demo-only "), item("6", "Demo-only").put("deletedAt", "deleted"),
            item("7", ""), item("8", "x").put("password", JSONObject.NULL), item("9", "   ")), now)
        assertEquals(6, report.checked)
        assertEquals(3, report.counts[Finding.REUSED])
        assertEquals(6, report.counts[Finding.WEAK])
        assertEquals(6, report.issues.size)
        assertFalse(report.toString().contains("demo", ignoreCase = true))
    }

    @Test fun ageUsesFirstValidTimestampAndInclusiveBoundary() {
        val items = listOf(
            item("1", "a").put("passwordChangedAt", cutoff.toString()).put("updatedAt", now.toString()),
            item("2", "b").put("passwordChangedAt", cutoff.plusMillis(1).toString()).put("updatedAt", cutoff.toString()),
            item("3", "c").put("updatedAt", cutoff.toString()),
            item("4", "d").put("passwordChangedAt", "oops").put("updatedAt", "").put("createdAt", cutoff.toString()),
            item("5", "e").put("passwordChangedAt", "invalid"))
        val old = PasswordHealth.inspect(items, now).issues.filterValues { Finding.OLD in it }.keys
        assertEquals(setOf("1", "3", "4"), old)
    }

    @Test fun codePointsAndIdenticalCharacters() {
        assertTrue(PasswordHealth.weak("🪴".repeat(10) + "X"))
        assertFalse(PasswordHealth.weak("🪴".repeat(11) + "X"))
        assertTrue(PasswordHealth.weak("🪴".repeat(12)))
        assertTrue(PasswordHealth.weak("a".repeat(13)))
        assertFalse(PasswordHealth.weak("123456789012"))
        assertFalse(PasswordHealth.weak(""))
    }

    @Test fun metadataEditsDoNotRefreshThePasswordAge() {
        val old = item("1", "old").put("updatedAt", cutoff.toString())
        val edit = item("1", "old")
        PasswordHealth.stamp(edit, old, now.toString())
        assertEquals(cutoff.toString(), edit.getString("passwordChangedAt"))
        assertTrue(edit.getBoolean("passwordChangedAtEstimated"))
        assertEquals(setOf("1"), PasswordHealth.inspect(listOf(edit), now).estimatedAge)
        val next = JSONObject(edit.toString()).put("password", "new")
        PasswordHealth.stamp(next, edit, now.toString())
        assertEquals(now.toString(), next.getString("passwordChangedAt"))
        assertFalse(next.has("passwordChangedAtEstimated"))
        val removed = item("1", "").put("passwordChangedAt", now.toString())
        PasswordHealth.stamp(removed, next, now.toString())
        assertFalse(removed.has("passwordChangedAt"))
    }
}
