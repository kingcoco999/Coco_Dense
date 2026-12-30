package com.coco.dense

import android.graphics.Bitmap
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Isolated component host. No MainActivity, storage, services, clipboard, or real accounts. */
class SyntheticScreensTest {
    @get:Rule val compose = createComposeRule()

    private fun saveComponent(name: String) {
        val dir = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir")
        if (dir.isNullOrBlank()) return
        val bitmap = compose.onNodeWithTag("synthetic-component").captureToImage().asAndroidBitmap()
        val output = File(dir, "dense-synthetic-$name.png")
        output.parentFile?.mkdirs()
        output.outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
    }

    @Test fun switchingAccountsSearchesOnlyTheCurrentSite() {
        val rows = (0..6).map { i ->
            JSONObject().put("id", "id-$i").put("site", if (i < 6) "GitHub" else "GitHub Enterprise")
                .put("alias", listOf("团队开发", "个人项目", "正式发布", "测试环境", "构建服务", "合作项目", "合作项目")[i])
                .put("pinned", i == 0).put("folderId", if (i == 1) "" else "team")
                .put("account", "fictional-${i + 10}@example.test")
                .put("password", "demo-only")
        }
        val index = AccountIndex(rows, mapOf("team" to "工作")) { entry, name -> entry.optString(name) }
        var chosen = ""
        compose.setContent {
            DenseTheme {
                Box(Modifier.fillMaxSize().safeDrawingPadding()) {
                    Box(Modifier.fillMaxSize().testTag("synthetic-component").background(MaterialTheme.colorScheme.background)) {
                        SitePicker(index.row("id-0"), index, back = {}, select = { chosen = it })
                    }
                }
            }
        }
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("当前")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("同站 · 6 个账号").assertIsDisplayed()
        compose.onNodeWithText("fictional-", substring = true).assertDoesNotExist()
        compose.onNodeWithText("demo-only", substring = true).assertDoesNotExist()
        saveComponent("switcher")
        compose.onNode(hasSetTextAction()).performTextInput("合作")
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("合作项目")).fetchSemanticsNodes().size == 1 &&
            compose.onAllNodes(hasText("当前")).fetchSemanticsNodes().isEmpty() }
        compose.onNodeWithText("合作项目").performClick()
        compose.runOnIdle { check(chosen == "id-5") }
    }

    @Test fun syntheticRowsAndHealthUseRealComponentsAndMaskAccounts() {
        check(InstrumentationRegistry.getInstrumentation().targetContext.packageName == "io.github.kingcoco999.cocodense.qa")
        val health = mutableStateOf(false)
        val folders = listOf(JSONObject().put("id", "work").put("name", "工作"))
        val examples = listOf("GitHub" to "正式发布", "GitHub" to "", "GitHub" to "个人项目",
            "Figma" to "设计评审", "Notion" to "协作文档", "Vercel" to "演示环境")
        val rows = examples.mapIndexed { i, (site, alias) ->
            JSONObject().put("site", site).put("id", "row-$i").put("alias", alias)
                .put("tags", if (i == 1) "团队协作，开发" else "")
                .put("folderId", if (i == 2) "" else "work")
                .put("account", "sample-team-${i + 10}@example.test")
                .put("password", if (i < 2) "demo-only" else "example-unique-sample-$i")
                .put("updatedAt", if (i == 2) "2020-01-01T00:00:00Z" else "")
                .put("pinned", i == 0).put("favorite", i == 1)
        }
        compose.setContent {
            DenseTheme {
                val index by rememberAccountIndex(rows, folders)
                Box(Modifier.fillMaxSize().safeDrawingPadding()) {
                    Box(Modifier.fillMaxSize().testTag("synthetic-component").background(MaterialTheme.colorScheme.background)) {
                        if (health.value) HealthScreen(rows, index, {})
                        else VaultList(rows, folders, index, remember { VaultFilters() }, false, {}, {}, {}, {}, {})
                    }
                }
            }
        }
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("#团队协作")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("正式发布").assertIsDisplayed()
        compose.onNodeWithText("sample-team-", substring = true).assertDoesNotExist()
        compose.onNodeWithText("demo-only", substring = true).assertDoesNotExist()
        saveComponent("accounts")
        compose.runOnIdle { health.value = true }
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("3 条需要关注")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("sample-team-", substring = true).assertDoesNotExist()
        compose.onNodeWithText("demo-only", substring = true).assertDoesNotExist()
        saveComponent("health")
    }
}
