package com.coco.dense

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

internal data class SyncStatus(val text: String, val retry: SyncAction? = null, val running: Boolean = false,
                               val failed: Boolean = false, val pending: Boolean = false)

internal fun syncFailure(error: Exception): String = when (error) {
    is java.net.SocketTimeoutException -> "连接超时，请检查网络后重试"
    is javax.net.ssl.SSLException -> "安全连接失败，请检查服务器地址和证书"
    is java.io.IOException -> "连接中断或文件读写失败，请检查后重试"
    is org.json.JSONException -> "无法读取同步数据，请核对文件"
    is IllegalArgumentException, is IllegalStateException -> error.message ?: "同步未完成"
    else -> "同步未完成，请检查设置"
}

@Composable
internal fun SyncBanner(status: SyncStatus?, busy: Boolean, retry: (SyncAction) -> Unit,
                        modifier: Modifier = Modifier) {
    if (status == null) return
    val colors = MaterialTheme.colorScheme
    val tint = if (status.failed) colors.error else colors.onPrimaryContainer
    Surface(modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
        shape = RoundedCornerShape(14.dp), color = if (status.failed) colors.errorContainer else colors.primaryContainer) {
        Row(Modifier.padding(start = 12.dp, end = 6.dp).heightIn(min = 42.dp), verticalAlignment = Alignment.CenterVertically) {
            if (status.running) CircularProgressIndicator(Modifier.size(17.dp), color = tint, strokeWidth = 2.dp)
            else Icon(painterResource(when {
                status.failed -> R.drawable.tb_alert_triangle
                status.pending -> R.drawable.tb_refresh
                else -> R.drawable.tb_cloud_check
            }), null, Modifier.size(18.dp), tint = tint)
            Text(status.text, Modifier.weight(1f).padding(8.dp), color = tint, style = MaterialTheme.typography.bodySmall)
            if (status.retry != null) TextButton(enabled = !busy, onClick = { retry(status.retry) }) {
                Text(when {
                    status.pending -> "继续"
                    status.retry == SyncAction.DOWNLOAD -> "重试下载"
                    else -> "重试"
                })
            }
        }
    }
}

@Composable
internal fun ConflictReview(conflicts: List<SyncConflict>, action: SyncAction, changed: Boolean,
                            cancel: () -> Unit, confirm: (Map<String, Boolean>) -> Unit) {
    var index by remember(conflicts) { mutableIntStateOf(0) }
    val choices = remember(conflicts) { mutableStateMapOf<String, Boolean>() }
    val current = conflicts[index]
    val download = action == SyncAction.DOWNLOAD
    val colors = MaterialTheme.colorScheme
    Dialog(onDismissRequest = cancel, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.padding(16.dp).widthIn(max = 500.dp).fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
            Column(Modifier.padding(20.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("同步冲突", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text("已选 ${choices.size} / ${conflicts.size}", color = colors.onSurfaceVariant,
                        style = MaterialTheme.typography.labelMedium)
                }
                Spacer(Modifier.height(12.dp))
                LinearProgressIndicator(progress = { choices.size.toFloat() / conflicts.size }, modifier = Modifier.fillMaxWidth())
                key(index) {
                    Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (changed) Text("数据已变化，请重新核对。", color = colors.error)
                        Text("第 ${index + 1} 项 · ${if (current.folder) "分组" else "记录"}",
                            style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text("差异 · ${current.fields}", color = colors.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                        for (local in listOf(true, false)) {
                            val selected = choices[current.id] == local
                            Surface(shape = RoundedCornerShape(16.dp),
                                color = if (selected) colors.primaryContainer else colors.surfaceVariant) {
                                Row(Modifier.fillMaxWidth().selectable(selected, role = Role.RadioButton,
                                    onClick = { choices[current.id] = local }).padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically) {
                                    RadioButton(selected = selected, onClick = null)
                                    Spacer(Modifier.width(12.dp))
                                    Column {
                                        Text(if (local) "保留本机" else "保留云端", fontWeight = FontWeight.SemiBold)
                                        Text(if (local) current.local else current.remote,
                                            style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                        Text(if (download) "确认后只更新本机，不上传云端。" else "确认后保留选中的完整版本，并写入本机和云端。",
                            color = colors.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                        if (conflicts.size > 1) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            TextButton(onClick = { index-- }, enabled = index > 0) { Text("上一项") }
                            TextButton(onClick = { index++ }, enabled = index < conflicts.lastIndex) { Text("下一项") }
                        }
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    TextButton(onClick = cancel) { Text("稍后处理") }
                    if (choices.size == conflicts.size) {
                        Button(onClick = { confirm(choices.toMap()) }) { Text(if (download) "合并到本机" else "确认同步") }
                    } else Button(enabled = current.id in choices, onClick = {
                        index = conflicts.indexOfFirst { it.id !in choices }.coerceAtLeast(0)
                    }) { Text("下一待选项") }
                }
            }
        }
    }
}
