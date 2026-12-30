package com.coco.dense

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AccountListUiTest {
    @get:Rule(order = 0) val vault = QaVaultRule { context ->
        val repo = VaultRepository(context)
        repo.create("fictional-master")
        for ((alias, user) in listOf("团队开发" to "cocoteam28", "正式发布" to "cocorelease63")) {
            repo.upsert(JSONObject().put("site", "GitHub").put("alias", alias)
                .put("account", "$user@example.com").put("password", "demo-only"))
        }
        repo.lock()
    }
    @get:Rule(order = 1) val compose = createAndroidComposeRule<MainActivity>()

    @Test fun recreatingAfterUnlockAndDuringSearchReturnsToAnEmptyLockedScreen() {
        repeat(2) { round ->
            compose.onNode(hasSetTextAction()).performTextInput("fictional-master")
            compose.onNodeWithText("解锁保险箱").performScrollTo().assertIsEnabled().performClick()
            compose.waitUntil(90_000) {
                compose.onAllNodes(hasText("查看全部记录") or hasText("知道了")).fetchSemanticsNodes().isNotEmpty()
            }
            compose.onNodeWithText("知道了").assertDoesNotExist()
            if (round == 1) {
                compose.onNodeWithContentDescription("搜索名称、用途或账号").performTextInput("团队")
                compose.waitUntil(10_000) { compose.onAllNodes(hasText("团队开发")).fetchSemanticsNodes().isNotEmpty() }
            }
            compose.activityRule.scenario.recreate()
            compose.waitUntil(20_000) { compose.onAllNodes(hasText("解锁保险箱")).fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText("解锁保险箱").assertIsNotEnabled()
            compose.onNodeWithContentDescription("搜索名称、用途或账号").assertDoesNotExist()
            compose.onNodeWithText("团队开发").assertDoesNotExist()
        }
    }

    @Test fun aliasSearchMasksTheListAndOpensTheCorrectAccount() {
        compose.onNode(hasSetTextAction()).performTextInput("fictional-master")
        compose.onNodeWithText("解锁保险箱").performScrollTo().assertIsEnabled().performClick()
        // The emulator runs the full credential derivation and disk verification.
        // Fail immediately on an app error instead of waiting for the success UI.
        compose.waitUntil(90_000) {
            compose.onAllNodes(hasText("查看全部记录") or hasText("知道了")).fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithText("知道了").assertDoesNotExist()
        compose.onNodeWithContentDescription("搜索名称、用途或账号").performTextInput("github 发布")
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("正式发布")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("co•••63@example.com", substring = true).assertIsDisplayed()
        compose.onNodeWithText("cocorelease63@example.com", substring = true).assertDoesNotExist()
        compose.onNodeWithText("团队开发").assertDoesNotExist()
        compose.onNodeWithText("正式发布").performClick()
        compose.onNodeWithText("GitHub · 正式发布").assertIsDisplayed()
        compose.onNodeWithText("demo-only").assertDoesNotExist()
        // The picker can reach a peer excluded by the main search. A revealed
        // password must be masked again, both on cancel and after switching.
        compose.onNodeWithContentDescription("显示或隐藏密码").performScrollTo().performClick()
        compose.onNodeWithText("demo-only").assertExists()
        compose.onNodeWithText("切换账号 · 2").performClick()
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("当前")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("demo-only").assertDoesNotExist()
        compose.onNodeWithText("cocorelease63@example.com", substring = true).assertDoesNotExist()
        compose.onNodeWithContentDescription("返回记录详情").performClick()
        compose.onNodeWithText("demo-only").assertDoesNotExist()
        compose.onNodeWithText("切换账号 · 2").performClick()
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("团队开发")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("团队开发").performClick()
        compose.onNodeWithText("GitHub · 团队开发").assertIsDisplayed()
        compose.onNodeWithText("demo-only").assertDoesNotExist()
        compose.onNodeWithContentDescription("返回").performClick()
        compose.onNodeWithText("正式发布").assertIsDisplayed()
        compose.onNodeWithText("团队开发").assertDoesNotExist()
    }

    @Test fun healthCountsDuplicatesWithoutShowingSecretsAndKeepsSearchInMemory() {
        compose.onNode(hasSetTextAction()).performTextInput("fictional-master")
        compose.onNodeWithText("解锁保险箱").performScrollTo().assertIsEnabled().performClick()
        compose.waitUntil(90_000) {
            compose.onAllNodes(hasText("查看全部记录") or hasText("知道了")).fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithContentDescription("搜索名称、用途或账号").performTextInput("团队")
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("团队开发")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("密码健康").performClick()
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("2 条需要关注")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("重复使用").performClick()
        compose.onNodeWithText("重复使用 · 2 条").assertIsDisplayed()
        compose.onNodeWithText("demo-only", substring = true).assertDoesNotExist()
        compose.onNodeWithText("cocorelease63@example.com", substring = true).assertDoesNotExist()
        compose.onNodeWithContentDescription("检查规则").performClick()
        compose.onNodeWithText("365 天", substring = true).assertExists()
        compose.onNodeWithText("知道了").performClick()
        compose.onNodeWithText("保险箱").performClick()
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("团队开发")).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("正式发布").assertDoesNotExist()
        compose.onNodeWithContentDescription("清除搜索").performClick()
        compose.onNodeWithText("同站多账号").performClick()
        compose.waitUntil(10_000) { compose.onAllNodes(hasText("2 条记录")).fetchSemanticsNodes().isNotEmpty() }
    }
}
