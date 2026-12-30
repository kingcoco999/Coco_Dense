package com.coco.dense

import androidx.test.platform.app.InstrumentationRegistry
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import okhttp3.tls.HandshakeCertificates
import okhttp3.tls.HeldCertificate
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.util.concurrent.TimeUnit

class WebDavSyncTest {
    @get:Rule val vault = QaVaultRule()
    private lateinit var server: MockWebServer
    private lateinit var client: OkHttpClient
    private lateinit var repo: VaultRepository
    private lateinit var sync: WebDavSync

    @Before fun setUp() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val certificate = HeldCertificate.Builder().commonName("localhost").addSubjectAlternativeName("localhost").build()
        val serverTls = HandshakeCertificates.Builder().heldCertificate(certificate).build()
        val clientTls = HandshakeCertificates.Builder().addTrustedCertificate(certificate.certificate).build()
        server = MockWebServer().apply { useHttps(serverTls.sslSocketFactory(), false); start() }
        client = OkHttpClient.Builder().sslSocketFactory(clientTls.sslSocketFactory(), clientTls.trustManager)
            .callTimeout(10, TimeUnit.SECONDS).build()
        repo = VaultRepository(context).apply { create("qa-master") }
        sync = WebDavSync(context, repo, client)
        sync.saveConfig(SyncConfig(server.url("/dav/").toString(), "qa-user", "qa-password", "/qa/vault.json"))
    }

    @After fun tearDown() {
        if (::server.isInitialized) server.shutdown()
        if (::repo.isInitialized) repo.lock()
    }

    private fun entry(id: String) = JSONObject().put("id", id).put("site", id)
        .put("account", "qa").put("password", "fictional-only")

    private fun remoteVault(password: String = "qa-master") = VaultCodec.encrypt(password,
        VaultCodec.newPayload().put("entries", JSONArray().put(entry("remote")))).toString()

    @Test fun downloadMergesLocallyWithoutUploading() {
        repo.upsert(entry("local"))
        server.enqueue(MockResponse().setResponseCode(200).setBody(remoteVault()))

        val result = sync.download()

        assertTrue(result is SyncResult.Done)
        assertEquals(setOf("local", "remote"), repo.entries().map { it.getString("id") }.toSet())
        assertEquals("GET", server.takeRequest(3, TimeUnit.SECONDS)?.method)
        assertEquals(null, server.takeRequest(1, TimeUnit.SECONDS))
    }

    @Test fun wrongCloudPasswordKeepsLocalVault() {
        repo.upsert(entry("local"))
        server.enqueue(MockResponse().setResponseCode(200).setBody(remoteVault("other-master")))

        val failure = runCatching { sync.download() }.exceptionOrNull()

        assertTrue(failure?.message?.contains("无法解密云端保险箱") == true)
        assertEquals(listOf("local"), repo.entries().map { it.getString("id") })
        assertEquals("GET", server.takeRequest(3, TimeUnit.SECONDS)?.method)
        assertEquals(null, server.takeRequest(1, TimeUnit.SECONDS))
    }

    @Test fun uploadReadsRemoteAndUsesEtagCondition() {
        repo.upsert(entry("local"))
        var remote = remoteVault()
        val methods = mutableListOf<String>()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                methods += request.method ?: ""
                return when (request.method) {
                    "GET" -> MockResponse().setResponseCode(200).setHeader("ETag", "\"revision-1\"").setBody(remote)
                    "PUT" -> {
                        assertEquals("\"revision-1\"", request.getHeader("If-Match"))
                        remote = request.body.readUtf8()
                        MockResponse().setResponseCode(204)
                    }
                    else -> MockResponse().setResponseCode(405)
                }
            }
        }

        val result = sync.sync()

        assertTrue(result is SyncResult.Done)
        assertEquals(listOf("GET", "PUT", "GET"), methods)
        val cloud = VaultCodec.decrypt("qa-master", JSONObject(remote)).payload
        assertEquals(setOf("local", "remote"), SyncMerger.entries(cloud).keys)
    }

    @Test fun weakEtagNeverInitiatesUpload() {
        repo.upsert(entry("local"))
        server.enqueue(MockResponse().setResponseCode(200).setHeader("ETag", "W/\"weak\"").setBody(remoteVault()))
        val failure = runCatching { sync.sync() }.exceptionOrNull()
        assertTrue(failure?.message?.contains("ETag") == true)
        assertEquals(1, server.requestCount)
        assertEquals("local", repo.entries().single().getString("id"))
    }

    @Test fun staleChoicesStopBeforeOverwritingNewerRemote() {
        repo.upsert(entry("remote").put("alias", "本机"))
        val original = remoteVault()
        val changed = VaultCodec.encrypt("qa-master", VaultCodec.newPayload().put("entries",
            JSONArray().put(entry("remote").put("alias", "其他设备")))).toString()
        server.enqueue(MockResponse().setResponseCode(200).setHeader("ETag", "\"a\"").setBody(original))
        server.enqueue(MockResponse().setResponseCode(200).setHeader("ETag", "\"b\"").setBody(changed))
        assertTrue(sync.sync() is SyncResult.NeedsChoice)
        assertTrue(sync.sync(mapOf("remote" to true)) is SyncResult.NeedsChoice)
        assertEquals(2, server.requestCount)
        assertEquals("本机", repo.entries().single().getString("alias"))
    }

    @Test fun emptyFirstSyncNeverCreatesACloudVault() {
        server.enqueue(MockResponse().setResponseCode(404))
        assertTrue(runCatching { sync.sync() }.isFailure)
        assertEquals(1, server.requestCount)
    }

    @Test fun competingUploadRequiresRefetchAndPreservesBothSides() {
        repo.upsert(entry("local"))
        val original = remoteVault()
        var updated = VaultCodec.encrypt("qa-master", VaultCodec.newPayload().put("entries",
            JSONArray().put(entry("remote")).put(entry("third")))).toString()
        val conditions = mutableListOf<String?>()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                return when (request.method) {
                    "GET" -> if (conditions.isEmpty())
                        MockResponse().setHeader("ETag", "\"a\"").setBody(original)
                    else MockResponse().setHeader("ETag", "\"b\"").setBody(updated)
                    "PUT" -> {
                        conditions.add(request.getHeader("If-Match"))
                        if (conditions.size == 1) return MockResponse().setResponseCode(412)
                        updated = request.body.readUtf8()
                        MockResponse().setResponseCode(204)
                    }
                    else -> MockResponse().setResponseCode(405)
                }
            }
        }
        assertTrue(sync.sync() is SyncResult.Done)
        assertEquals(listOf("\"a\"", "\"b\""), conditions)
        assertEquals(setOf("local", "remote", "third"), repo.entries().map { it.getString("id") }.toSet())
    }

    @Test fun missingCloudFileUsesCreateOnlyPrecondition() {
        repo.upsert(entry("local"))
        var created: String? = null
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse = when (request.method) {
                "GET" -> created?.let { MockResponse().setBody(it) } ?: MockResponse().setResponseCode(404)
                "MKCOL" -> MockResponse().setResponseCode(201)
                "PUT" -> {
                    created = request.body.readUtf8()
                    MockResponse().setResponseCode(201)
                }
                else -> MockResponse().setResponseCode(405)
            }
        }
        assertTrue(sync.sync() is SyncResult.Done)
        assertEquals("GET", server.takeRequest(1, TimeUnit.SECONDS)?.method)
        assertEquals("MKCOL", server.takeRequest(1, TimeUnit.SECONDS)?.method)
        assertEquals("*", server.takeRequest(1, TimeUnit.SECONDS)?.getHeader("If-None-Match"))
    }

    @Test fun mismatchedReadBackDoesNotReplaceLocalVault() {
        repo.upsert(entry("local"))
        val previous = repo.export()
        server.enqueue(MockResponse().setHeader("ETag", "\"a\"").setBody(remoteVault()))
        server.enqueue(MockResponse().setResponseCode(204))
        server.enqueue(MockResponse().setBody(remoteVault()))
        assertTrue(runCatching { sync.sync() }.exceptionOrNull()?.message?.contains("无法确认") == true)
        assertTrue(repo.export().contentEquals(previous))
    }

    @Test fun identicalVaultSkipsPutAndDoesNotReplaceLocalCiphertext() {
        repo.upsert(entry("local"))
        val previous = repo.export()
        server.enqueue(MockResponse().setHeader("ETag", "\"same\"").setBody(String(previous)))
        val result = sync.sync() as SyncResult.Done
        assertTrue(result.unchanged)
        assertEquals(1, server.requestCount)
        assertTrue(repo.export().contentEquals(previous))
    }

    @Test fun absentRemoteAfterSuccessfulSyncRequiresExplicitRecreation() {
        server.enqueue(MockResponse().setBody(remoteVault()))
        assertTrue(sync.download() is SyncResult.Done)
        val original = repo.export()
        server.enqueue(MockResponse().setResponseCode(404))
        assertEquals(SyncResult.MissingRemote, sync.sync())
        assertEquals(2, server.requestCount)
        assertTrue(original.contentEquals(repo.export()))
        // The file could reappear while the confirmation dialog is visible.
        server.enqueue(MockResponse().setHeader("ETag", "\"changed\"").setBody(remoteVault()))
        assertTrue(runCatching { sync.sync(recreate = true) }.isFailure)
        assertEquals(3, server.requestCount)
    }

    @Test fun restorePauseSurvivesReadOnlyDownloadAndAppRestart() {
        sync.pauseForRestore()
        val restored = WebDavSync(InstrumentationRegistry.getInstrumentation().targetContext, repo, client)
        assertTrue(!restored.autoEnabled())
        server.enqueue(MockResponse().setBody(remoteVault()))
        restored.download()
        assertTrue(!restored.autoEnabled())
        server.enqueue(MockResponse().setHeader("ETag", "\"r\"").setBody(String(repo.export())))
        assertTrue(restored.sync() is SyncResult.Done)
        assertTrue(restored.autoEnabled())
        assertEquals(2, server.requestCount)
    }

    @Test fun lockDuringNetworkRequestCannotOverwriteLocalOrStartUpload() {
        repo.upsert(entry("local"))
        val original = repo.export()
        val remote = remoteVault()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                repo.lock()
                return MockResponse().setHeader("ETag", "\"revision\"").setBody(remote)
            }
        }
        assertTrue(runCatching { sync.sync() }.isFailure)
        assertEquals(1, server.requestCount)
        repo.unlock("qa-master")
        assertTrue(original.contentEquals(repo.export()))
    }

    @Test fun staleLocalChoiceDoesNotSurviveRelockAtSameTimestamp() {
        repo.upsert(entry("remote").put("alias", "本机"))
        val remote = remoteVault()
        repeat(2) { server.enqueue(MockResponse().setHeader("ETag", "\"r\"").setBody(remote)) }
        assertTrue(sync.download() is SyncResult.NeedsChoice)
        repo.lock()
        repo.unlock("qa-master")
        assertTrue(sync.download(mapOf("remote" to false)) is SyncResult.NeedsChoice)
        assertEquals("本机", repo.entries().single().getString("alias"))
        assertEquals(2, server.requestCount)
    }

    @Test fun downloadedPasswordChangeInvalidatesDraftEvenWithSameTimestamp() {
        val source = VaultCodec.newPayload().put("entries", JSONArray().put(
            entry("remote").put("updatedAt", "2026-01-01T00:00:00Z")))
        fun enqueueVersion() {
            server.enqueue(MockResponse().setBody(VaultCodec.encrypt("qa-master", source).toString()))
        }
        enqueueVersion()
        assertTrue(sync.download() is SyncResult.Done)
        val opened = JSONObject(repo.entries().single().toString())
        val draft = JSONObject(opened.toString()).put("alias", "编辑期间")
        SyncMerger.entries(source).getValue("remote").put("password", "replacement-qa-only")
        enqueueVersion()
        assertTrue(sync.download() is SyncResult.Done)
        val current = repo.export()
        val error = runCatching { repo.upsert(draft, original = opened) }.exceptionOrNull()
        assertTrue(error?.message?.contains("编辑期间记录已更新") == true)
        assertTrue(current.contentEquals(repo.export()))
        assertEquals("replacement-qa-only", repo.entries().single().getString("password"))
        assertEquals(2, server.requestCount)
    }
}
