package com.coco.dense

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

// Deliberately retained only while unlocked. Search terms never enter saved state.
internal class VaultFilters {
    var query by mutableStateOf("")
    var selectedFolder by mutableStateOf("")
    var priorityFilter by mutableStateOf("")
    var favoritesOnly by mutableStateOf(false)
    var multipleOnly by mutableStateOf(false)
    var missingAlias by mutableStateOf(false)
    val list = LazyListState()

    fun reset() {
        selectedFolder = ""
        priorityFilter = ""
        favoritesOnly = false
        multipleOnly = false
        missingAlias = false
    }
    fun top() = list.requestScrollToItem(0)
}

// Keep the composition structure stable while replacing the result holder
// synchronously. Work from an old query can never publish into the new holder.
@Composable
internal fun <T : Any> rememberVaultResult(vararg inputs: Any?, build: () -> T?): State<T?> {
    val result = remember(*inputs) { mutableStateOf<T?>(null) }
    LaunchedEffect(result) {
        result.value = withContext(Dispatchers.Default) { build() }
    }
    return result
}

@Composable
internal fun rememberAccountIndex(entries: List<JSONObject>, folders: List<JSONObject>) =
    rememberVaultResult(entries, folders) {
        val names = folders.associate { it.optString("id") to it.optString("name") }
        AccountIndex(entries, names) { item, field -> if (item.isNull(field)) "" else item.optString(field) }
    }

internal fun String.siteInitial(): String {
    val site = trim().ifEmpty { "?" }
    return site.substring(0, site.offsetByCodePoints(0, 1)).uppercase()
}

@Composable
internal fun AccountCard(row: AccountIndex.Row<JSONObject>, showFolder: Boolean,
                         open: (JSONObject) -> Unit, copy: ((String) -> Unit)? = null,
                         findings: Set<Finding> = emptySet(), estimatedAge: Boolean = false, modifier: Modifier = Modifier, current: Boolean = false) {
    val entry = row.entry
    val site = row.site.ifBlank { "未命名" }
    val colors = MaterialTheme.colorScheme
    val preview = listOf(row.maskedAccount, if (showFolder) row.folder else "")
        .filter(String::isNotBlank).joinToString(" · ")
    val distinction = row.distinction()
    Surface(onClick = { open(entry) }, modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(17.dp), color = if (current) colors.primaryContainer else colors.surface) {
        Row(Modifier.padding(start = 13.dp, top = 12.dp, bottom = 12.dp, end = 6.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).background(colors.primaryContainer, RoundedCornerShape(13.dp)),
                contentAlignment = Alignment.Center) {
                Text(site.siteInitial(),
                    color = colors.onPrimaryContainer, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(site, modifier = Modifier.weight(1f, fill = false),
                        style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold,
                        maxLines = 1, overflow = TextOverflow.Ellipsis)
                    if (entry.optBoolean("pinned")) Icon(painterResource(R.drawable.tb_pin), "置顶",
                        modifier = Modifier.padding(start = 5.dp).size(15.dp), tint = colors.primary)
                    if (entry.optBoolean("favorite")) Icon(painterResource(R.drawable.tb_star), "已收藏",
                        modifier = Modifier.padding(start = 5.dp).size(15.dp), tint = colors.secondary)
                }
                // Accounts on the same site often share a prefix. Keep the purpose
                // readable even when the title or email would fill the entire line.
                if (row.hint.isNotBlank() || distinction.isNotBlank()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (row.hint.isNotBlank()) Text(row.hint, modifier = Modifier.weight(1f, fill = false),
                            color = colors.secondary, style = MaterialTheme.typography.labelLarge,
                            maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (distinction.isNotBlank()) Text(distinction,
                            Modifier.padding(start = if (row.hint.isBlank()) 0.dp else 6.dp),
                            style = MaterialTheme.typography.labelSmall, color = colors.primary)
                    }
                }
                Text(preview.ifEmpty { "点击查看详情" }, style = MaterialTheme.typography.bodySmall,
                    color = colors.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (findings.isNotEmpty()) Text(findings.sortedBy { it.ordinal }.joinToString(" · ") {
                    if (it == Finding.OLD && estimatedAge) "长期未改（估算）" else it.title
                },
                    style = MaterialTheme.typography.labelMedium, color = colors.error)
            }
            if (current) {
                Text("当前", Modifier.padding(horizontal = 10.dp), color = colors.primary, style = MaterialTheme.typography.labelLarge)
            } else if (copy != null) {
                val name = listOf(site, row.hint, distinction, row.maskedAccount, row.folder).filter(String::isNotBlank).joinToString(" · ")
                IconButton(enabled = !entry.isNull("password") && entry.optString("password").isNotEmpty(),
                    onClick = { copy(entry.optString("password")) }) {
                    Icon(painterResource(R.drawable.tb_copy), "复制${name}的密码", tint = LocalContentColor.current, modifier = Modifier.size(20.dp))
                }
            } else Icon(painterResource(R.drawable.tb_chevron_right), null,
                modifier = Modifier.padding(horizontal = 10.dp).size(20.dp), tint = colors.onSurfaceVariant)
        }
    }
}

// The picker replaces the detail content in the same protected window. It never
// borrows the vault's filter or exposes a copy action on an adjacent account.
@Composable
internal fun SitePicker(row: AccountIndex.Row<JSONObject>, index: AccountIndex<JSONObject>,
                        back: () -> Unit, select: (String) -> Unit) {
    var query by remember { mutableStateOf("") }
    val focus = LocalFocusManager.current
    val text = query
    val results by rememberVaultResult(row, index, text) { index.sameSite(row.id, text) }
    val rows = results.orEmpty()
    Column(Modifier.fillMaxSize().imePadding()) {
        Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = back) { Icon(painterResource(R.drawable.tb_arrow_left), "返回记录详情") }
            Text(row.site, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge,
                maxLines = 1, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.Bold)
            Text("同站 · ${row.siteCount()} 个账号", Modifier.padding(horizontal = 8.dp),
                color = MaterialTheme.colorScheme.secondary, style = MaterialTheme.typography.bodyMedium)
        }
        if (row.siteCount() > 4) OutlinedTextField(query, { query = it }, singleLine = true,
            shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp),
            placeholder = { Text("搜索同站账号") },
            leadingIcon = { Icon(painterResource(R.drawable.tb_search), null) },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { focus.clearFocus() }),
            trailingIcon = {
                if (query.isNotEmpty()) IconButton(onClick = { query = "" }) {
                    Icon(painterResource(R.drawable.tb_x), "清除同站搜索")
                }
            })
        if (results == null) {
            LinearProgressIndicator(Modifier.fillMaxWidth().padding(18.dp))
        } else if (rows.isEmpty()) {
            Text("没有匹配的同站账号", Modifier.padding(22.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            val list = remember(query, rows) { LazyListState(if (query.isEmpty()) rows.indexOf(row).coerceAtLeast(0) else 0) }
            LazyColumn(state = list, contentPadding = PaddingValues(horizontal = 18.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(9.dp)) {
                items(rows, key = { it.id }) { candidate ->
                    val active = candidate.id == row.id
                    AccountCard(candidate, true, open = { select(candidate.id) }, current = active,
                        modifier = Modifier.semantics { selected = active })
                }
            }
        }
    }
}

@Composable
internal fun HealthScreen(entries: List<JSONObject>, index: AccountIndex<JSONObject>?, open: (JSONObject) -> Unit) {
    var filter by remember { mutableStateOf<Finding?>(null) }
    var explain by remember { mutableStateOf(false) }
    val report = rememberVaultResult(entries) { PasswordHealth.inspect(entries) }.value
    if (report == null || index == null) {
        LinearProgressIndicator(Modifier.fillMaxWidth().padding(20.dp))
        return
    }
    val rows = remember(report, index, filter) {
        index.find("", "", "", false).filter { row ->
            report.issues[row.id]?.let { filter == null || it.contains(filter) } == true
        }.sortedByDescending { report.issues.getValue(it.id).size }
    }
    val colors = MaterialTheme.colorScheme
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(horizontal = 18.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item {
            Surface(shape = RoundedCornerShape(22.dp), color = colors.surface) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("本机检查 · ${report.checked} 条", style = MaterialTheme.typography.labelLarge, color = colors.secondary)
                            Text(when {
                                report.checked == 0 -> "暂无可检查的密码"
                                report.issues.isEmpty() -> "未发现以下问题"
                                else -> "${report.issues.size} 条需要关注"
                            }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        }
                        IconButton(onClick = { explain = true }) {
                            Icon(painterResource(R.drawable.tb_info_circle), "检查规则", tint = colors.onSurfaceVariant)
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                        for (finding in Finding.entries) {
                            val active = filter == finding
                            val background by animateColorAsState(if (active) colors.primary else colors.surfaceVariant, label = "筛选")
                            Surface(onClick = { filter = if (active) null else finding }, shape = RoundedCornerShape(14.dp),
                                color = background, contentColor = if (active) colors.onPrimary else colors.onSurface,
                                modifier = Modifier.weight(1f).semantics { selected = active }) {
                                Column(Modifier.padding(vertical = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(report.counts.getValue(finding).toString(), style = MaterialTheme.typography.titleLarge,
                                        fontWeight = FontWeight.SemiBold)
                                    Text(finding.title, style = MaterialTheme.typography.labelMedium)
                                }
                            }
                        }
                    }
                    Text("仅在本机检查，结果不会上传或保存。", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                }
            }
        }
        if (report.issues.isNotEmpty()) item {
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("${filter?.title ?: "全部问题"} · ${rows.size} 条", Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
                if (filter != null) TextButton(onClick = { filter = null }) { Text("清除筛选") }
            }
        }
        items(rows, key = { it.id }) { row ->
            AccountCard(row, true, open, findings = report.issues.getValue(row.id),
                estimatedAge = row.id in report.estimatedAge, modifier = Modifier.animateItem())
        }
    }
    if (explain) DenseDialog(onDismissRequest = { explain = false }, title = { Text("检查规则") },
        text = { Text("只检查未删除且密码非空的记录。一条记录可能同时命中多项，总数已去重。\n\n弱密码 · 少于 12 个 Unicode 码点，或所有字符相同。\n\n重复使用 · 两条及以上记录的密码完全相同，区分大小写和空格，涉及的记录都计入。\n\n长期未改 · 至少 365 天未更换。旧记录缺少密码修改日期时，依次按记录的修改、创建日期估算，日期未知则不计入。\n\n修改密码时，请先在对应网站或应用完成更换，再更新保险箱。") },
        confirmButton = { TextButton(onClick = { explain = false }) { Text("知道了") } })
}
