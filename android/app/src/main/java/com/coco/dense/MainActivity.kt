package com.coco.dense

import android.os.Bundle
import android.os.SystemClock
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.selected
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.view.WindowCompat
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject
import java.security.SecureRandom
import java.text.Collator
import java.util.Locale

@Composable
internal fun DenseTheme(content: @Composable () -> Unit) {
    val colors = lightColorScheme(primary = Color(0xFF2955A8), onPrimary = Color.White, primaryContainer = Color(0xFFE4EDFE),
            onPrimaryContainer = Color(0xFF284D8A), secondary = Color(0xFF375F85), secondaryContainer = Color(0xFFE5EEFA),
            background = Color(0xFFF7F9FC), surface = Color.White, surfaceVariant = Color(0xFFEEF1F7),
            onSurface = Color(0xFF18213A), onSurfaceVariant = Color(0xFF566479), outline = Color(0xFFB2BDD0))
    MaterialTheme(colorScheme = colors, shapes = Shapes(small = RoundedCornerShape(12.dp), medium = RoundedCornerShape(20.dp), large = RoundedCornerShape(28.dp))) {
        content()
    }
}

class MainActivity : androidx.fragment.app.FragmentActivity() {
    private lateinit var repo: VaultRepository
    private var stoppedAt = 0L
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        repo = VaultRepository(this)
        setContent {
            SideEffect {
                WindowCompat.getInsetsController(window, window.decorView).apply {
                    isAppearanceLightStatusBars = true
                    isAppearanceLightNavigationBars = true
                }
            }
            DenseTheme { App(repo) }
        }
    }
    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) SensitiveClipboard.clearExpired(this)
    }
    override fun onStop() { super.onStop(); stoppedAt = SystemClock.elapsedRealtime() }
    override fun onStart() {
        super.onStart()
        if (::repo.isInitialized && stoppedAt > 0 && SystemClock.elapsedRealtime() - stoppedAt >= 300_000) {
            SensitiveClipboard.clearExpired(this, force = true)
            repo.lock()
            recreate()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun App(repo: VaultRepository) {
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    val sync = remember { WebDavSync(context, repo) }
    val scope = rememberCoroutineScope()
    var unlocked by remember { mutableStateOf(false) }
    var welcome by remember { mutableStateOf(true) }
    var revision by remember { mutableIntStateOf(0) }
    var tab by remember { mutableIntStateOf(0) }
    var editing by remember { mutableStateOf<JSONObject?>(null) }
    var viewing by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf("") }
    var tasks by remember { mutableIntStateOf(0) }
    val busy = tasks > 0
    var syncStatus by remember { mutableStateOf<SyncStatus?>(null) }
    val syncRunning = syncStatus?.running == true
    var missingRemote by remember { mutableStateOf(false) }
    var conflicts by remember { mutableStateOf<List<SyncConflict>>(emptyList()) }
    var changedReview by remember { mutableStateOf(false) }
    var conflictAction by remember { mutableStateOf(SyncAction.QUICK) }
    var pendingImport by remember { mutableStateOf<ByteArray?>(null) }
    var importPassword by remember { mutableStateOf("") }
    var importDataKey by remember { mutableStateOf("") }
    var pendingSync by remember { mutableStateOf<Job?>(null) }
    val operationMutex = remember { Mutex() }
    val snackbar = remember { SnackbarHostState() }
    val copySecret: (String) -> Unit = { value ->
        if (value.isNotEmpty()) {
            try {
                SensitiveClipboard.copy(context, value)
                scope.launch { snackbar.showSnackbar("已复制，30 秒后尝试清除") }
            } catch (_: SecurityException) { message = "系统不允许访问剪贴板" }
        }
    }
    val refresh: () -> Unit = { revision++; Unit }
    val runTask: (suspend () -> Unit) -> Unit = { block ->
        scope.launch {
            tasks++
            try { operationMutex.withLock { try { block() } finally { refresh() } } }
            catch (e: CancellationException) { throw e }
            catch (_: org.json.JSONException) { message = "无法读取数据结构，请确认文件完整且格式正确" }
            catch (e: Exception) { message = e.message ?: "操作失败" }
            finally { tasks-- }
        }
    }
    val resetSyncUi = {
        pendingSync?.cancel()
        pendingSync = null
        syncStatus = null
        missingRemote = false
        conflicts = emptyList()
    }
    val runSync: (SyncAction, SyncConfig?, Map<String, Boolean>) -> Unit = { action, candidate, selected ->
        pendingSync?.cancel()
        pendingSync = null
        runTask {
            val retry = if (action == SyncAction.RECREATE) SyncAction.QUICK else action
            var saved = candidate == null
            syncStatus = SyncStatus(if (action == SyncAction.DOWNLOAD) "正在下载并检查差异…" else "正在核对本机与云端…", running = true)
            try {
                if (candidate != null) {
                    withContext(Dispatchers.IO) { sync.saveConfig(candidate) }
                    saved = true
                }
                val result = withContext(Dispatchers.IO) {
                    if (action == SyncAction.DOWNLOAD) sync.download(selected)
                    else sync.sync(selected, recreate = action == SyncAction.RECREATE)
                }
                when (result) {
                    SyncResult.MissingRemote -> {
                        syncStatus = SyncStatus("云端文件已移除，请确认是否重建", retry, pending = true)
                        missingRemote = true
                    }
                    is SyncResult.NeedsChoice -> {
                        changedReview = selected.isNotEmpty()
                        conflictAction = retry
                        conflicts = result.conflicts
                        syncStatus = SyncStatus("${conflicts.size} 项冲突待处理", retry, pending = true)
                    }
                    is SyncResult.Done -> {
                        val text = when {
                            action == SyncAction.DOWNLOAD -> if (sync.paused) "仅下载，自动上传已暂停" else "仅下载，未上传"
                            result.unchanged -> "两端一致，未重复上传"
                            action == SyncAction.RECREATE -> "已重建云端文件"
                            else -> "双向同步完成"
                        }
                        val time = java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm"))
                        syncStatus = SyncStatus("$time · $text · ${result.entries} 条")
                    }
                }
            } catch (e: CancellationException) {
                syncStatus = null
                throw e
            } catch (e: Exception) {
                syncStatus = SyncStatus(syncFailure(e), retry.takeIf { saved }, failed = true)
            }
        }
    }
    val retrySync: (SyncAction) -> Unit = { action -> runSync(action, null, emptyMap()) }
    val afterMutation: () -> Unit = {
        pendingSync?.cancel()
        if (syncStatus?.retry == null && syncStatus?.failed != true) {
            syncStatus = null
            pendingSync = scope.launch {
                if (sync.paused) {
                    syncStatus = SyncStatus("已暂停自动上传，手动双向同步后恢复", SyncAction.QUICK, pending = true)
                } else if (withContext(Dispatchers.IO) { sync.autoEnabled() }) {
                    syncStatus = SyncStatus("已保存，等待同步", pending = true)
                    delay(700)
                    pendingSync = null
                    if (unlocked && conflicts.isEmpty()) retrySync(SyncAction.QUICK)
                }
            }
        }
    }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) runTask {
            pendingImport = withContext(Dispatchers.IO) {
                requireNotNull(context.contentResolver.openInputStream(uri)) { "无法打开备份文件" }.use { it.readBounded(MAX_VAULT_BYTES) }
            }
        }
    }
    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) runTask {
            withContext(Dispatchers.IO) {
                val bytes = repo.export()
                requireNotNull(context.contentResolver.openOutputStream(uri)) { "无法写入备份文件" }.use { it.write(bytes) }
            }
            message = "已导出加密备份"
        }
    }

    if (!unlocked) {
        AuthScreen(repo.exists, busy, RecoveryStore(context).question(), BiometricStore(context as androidx.fragment.app.FragmentActivity).enabled,
            PatternStore(context).enabled, { password, key ->
            runTask {
                withContext(Dispatchers.IO) { if (repo.exists) repo.unlock(password, key) else repo.create(password) }
                unlocked = true
                welcome = true
            }
        }, { answer, key -> runTask {
            withContext(Dispatchers.IO) { repo.unlock(RecoveryStore(context).recover(answer), key) }
            unlocked = true
            welcome = true
        } }, {
            BiometricStore(context as androidx.fragment.app.FragmentActivity).unlock({ password, key -> runTask {
                withContext(Dispatchers.IO) { repo.unlock(password, key) }; unlocked = true
                welcome = true
            } }, { message = it })
        }, { pattern -> runTask {
            val (password, key) = withContext(Dispatchers.IO) { PatternStore(context).unlock(pattern) }
            withContext(Dispatchers.IO) { repo.unlock(password, key) }
            unlocked = true
            welcome = true
        } })
        if (message.isNotEmpty()) ErrorDialog(message) { message = "" }
        return
    }
    val (entries, deleted) = remember(revision) { repo.entries(true).partition { it.optString("deletedAt").isEmpty() } }
    val folders = remember(revision) { repo.folders() }
    val index by rememberAccountIndex(entries, folders)
    val filters = remember { VaultFilters() }
    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            Row(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.background).statusBarsPadding()
                .padding(start = 20.dp, end = 16.dp, top = 4.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Image(painterResource(R.drawable.coco_brand), null, modifier = Modifier.size(28.dp))
                Spacer(Modifier.width(8.dp))
                Column(Modifier.weight(1f)) {
                    Text("Coco_Dense", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.Bold)
                    Text(when (tab) { 0 -> "保险箱"; 2 -> "密码健康"; else -> "设置" }, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                }
                if (busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                if (tab == 0) IconButton(onClick = { runSync(SyncAction.QUICK, null, emptyMap()) }, enabled = !busy) {
                    Icon(painterResource(R.drawable.tb_refresh), "双向同步")
                }
                IconButton(onClick = {
                    focus.clearFocus(force = true)
                    resetSyncUi()
                    SensitiveClipboard.clearExpired(context, force = true)
                    editing = null
                    viewing = null
                    pendingImport = null
                    importPassword = ""
                    importDataKey = ""
                    tab = 0
                    repo.lock()
                    unlocked = false
                }, enabled = !busy,
                    modifier = Modifier.size(42.dp).background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)) { Icon(painterResource(R.drawable.tb_lock), "锁定", modifier = Modifier.size(21.dp)) }
            }
        },
        bottomBar = {
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp) {
                Row(Modifier.fillMaxWidth().navigationBarsPadding().height(62.dp).padding(horizontal = 24.dp), verticalAlignment = Alignment.CenterVertically) {
                    val switchTab = { target: Int -> focus.clearFocus(force = true); tab = target }
                    BottomAction("保险箱", painterResource(R.drawable.tb_layout_dashboard), tab == 0, Modifier.weight(1f)) { switchTab(0) }
                    BottomAction("密码健康", painterResource(R.drawable.tb_shield_lock), tab == 2, Modifier.weight(1f)) { switchTab(2) }
                    BottomAction("设置", painterResource(R.drawable.tb_adjustments_horizontal), tab == 1, Modifier.weight(1f)) { switchTab(1) }
                }
            }
        },
        floatingActionButton = {
            if (tab == 0) FloatingActionButton(
                onClick = { editing = JSONObject() },
                modifier = Modifier.size(52.dp),
                shape = RoundedCornerShape(18.dp),
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                elevation = FloatingActionButtonDefaults.elevation(defaultElevation = 3.dp)
            ) {
                Icon(painterResource(R.drawable.tb_plus), "新增密码", modifier = Modifier.size(24.dp))
            }
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            if (tab != 2) SyncBanner(syncStatus, busy, retrySync, Modifier.padding(horizontal = 20.dp, vertical = 6.dp))
            when (tab) {
                0 -> PullToRefreshBox(isRefreshing = syncRunning, onRefresh = {
                    if (!busy) runSync(SyncAction.QUICK, null, emptyMap())
                }, modifier = Modifier.fillMaxSize()) { VaultList(entries, folders, index, filters, welcome, { welcome = it }, { viewing = it.getString("id") }, copySecret,
                    { folder -> runTask { withContext(Dispatchers.IO) { repo.putFolder(folder) }; afterMutation() } },
                    { id -> runTask { withContext(Dispatchers.IO) { repo.removeFolder(id) }; afterMutation() } }) }
                2 -> HealthScreen(entries, index) { viewing = it.getString("id") }
                else -> SettingsPage(repo, sync, { importLauncher.launch(arrayOf("application/json", "*/*")) },
                    { exportLauncher.launch("Coco_Dense-vault.json") }, runTask, { message = it }, refresh,
                    { action, config -> runSync(action, config, emptyMap()) },
                    syncStatus, busy, retrySync, resetSyncUi, deleted, { entry -> runTask { withContext(Dispatchers.IO) { repo.trash(entry.optString("id"), restore = true, original = entry) }; afterMutation() } })
            }
        }
    }
    val draft = editing
    val viewedId = viewing
    if (draft != null) EntryEditor(draft, folders, busy, onDismiss = { editing = null }, onSave = { entry ->
        runTask { withContext(Dispatchers.IO) { repo.upsert(entry, draft) }; editing = null; viewing = null; welcome = false; afterMutation() }
    })
    if (viewedId != null && draft == null) {
        // Resolve against the latest unlocked index. Sync may have changed or removed
        // the selected record, even if the modified timestamp did not advance.
        val source = index
        val selected = source?.row(viewedId)
        if (source != null && selected == null) {
            LaunchedEffect(viewedId, source) {
                viewing = null
                scope.launch { snackbar.showSnackbar("当前记录已移除") }
            }
        } else if (selected != null) key(selected.entry) {
            val detail = selected.entry
            EntryDetail(selected, source, onDismiss = { viewing = null },
                onSwitch = { viewing = it }, onEdit = { editing = JSONObject(detail.toString()) },
                onDelete = { runTask { withContext(Dispatchers.IO) { repo.trash(selected.id, original = detail) }; viewing = null; afterMutation() } },
                onCopy = copySecret)
        }
    }
    if (conflicts.isNotEmpty()) ConflictReview(conflicts, conflictAction, changedReview,
        cancel = { conflicts = emptyList() }, confirm = { selected ->
            conflicts = emptyList()
            runSync(conflictAction, null, selected)
        })
    if (missingRemote) DenseDialog(onDismissRequest = { missingRemote = false },
        title = { Text("云端文件已移除") },
        text = { Text("上次同步的文件已找不到。请核对远端路径。重建将把本机保险箱上传到原路径，不会覆盖已存在的文件。") },
        dismissButton = { TextButton(onClick = { missingRemote = false }) { Text("取消") } },
        confirmButton = { Button(onClick = { missingRemote = false; retrySync(SyncAction.RECREATE) }) { Text("重建云端") } })
    val cancelImport: () -> Unit = { pendingImport = null; importPassword = ""; importDataKey = "" }
    if (pendingImport != null) DenseDialog(onDismissRequest = cancelImport, title = { Text("导入加密保险箱") },
        text = { Column {
            Text("导入前会备份当前保险箱。请输入备份文件原本使用的凭据。")
            OutlinedTextField(importPassword, { importPassword = it }, label = { Text("备份主密码") }, visualTransformation = PasswordVisualTransformation())
            OutlinedTextField(importDataKey, { importDataKey = it }, label = { Text("备份数据钥匙（如有）") }, visualTransformation = PasswordVisualTransformation())
        } }, confirmButton = { Button(enabled = importPassword.isNotBlank(), onClick = {
            val bytes = pendingImport!!
            val password = importPassword
            val key = importDataKey
            cancelImport()
            resetSyncUi()
            runTask {
                withContext(Dispatchers.IO) {
                    repo.import(bytes, password, key)
                    sync.pauseForRestore()
                    RecoveryStore(context).clear()
                    DeviceSecrets(context).put("remembered-data-key", null)
                    PatternStore(context).clear()
                }
                BiometricStore(context as androidx.fragment.app.FragmentActivity).clear()
                filters.reset()
                filters.query = ""
                filters.top()
                message = "已导入保险箱，请重新设置安全问题和快捷解锁。已暂停自动上传，手动双向同步后恢复。"
            }
        }) { Text("导入") } }, dismissButton = { TextButton(onClick = cancelImport) { Text("取消") } })
    if (message.isNotEmpty()) ErrorDialog(message) { message = "" }
}

@Composable
private fun BottomAction(label: String, icon: androidx.compose.ui.graphics.painter.Painter, selected: Boolean,
                         modifier: Modifier = Modifier, onClick: () -> Unit) {
    val tint by animateColorAsState(if (selected) MaterialTheme.colorScheme.primaryContainer else Color.Transparent, label = "导航")
    Column(modifier.fillMaxHeight().semantics { this.selected = selected }.clickable(onClick = onClick), horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center) {
        Box(Modifier.size(width = 52.dp, height = 30.dp)
            .background(tint, RoundedCornerShape(15.dp)),
            contentAlignment = Alignment.Center) {
            Icon(icon, label, modifier = Modifier.size(20.dp), tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.height(2.dp))
        Text(label, style = MaterialTheme.typography.labelSmall, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun ErrorDialog(text: String, close: () -> Unit) = DenseDialog(onDismissRequest = close, title = { Text("提示") }, text = { Text(text) }, confirmButton = { Button(onClick = close) { Text("知道了") } })

@Composable
internal fun DenseDialog(onDismissRequest: () -> Unit, title: @Composable () -> Unit,
                        text: @Composable () -> Unit, confirmButton: @Composable () -> Unit,
                        dismissButton: @Composable () -> Unit = {}) {
    Dialog(onDismissRequest = onDismissRequest) {
        Surface(shape = RoundedCornerShape(26.dp), color = MaterialTheme.colorScheme.surface,
            shadowElevation = 16.dp, modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(22.dp)) {
                ProvideTextStyle(MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)) { title() }
                Spacer(Modifier.height(14.dp))
                Box(Modifier.weight(1f, fill = false).heightIn(max = 390.dp).verticalScroll(rememberScrollState())) {
                    ProvideTextStyle(MaterialTheme.typography.bodyMedium.copy(color = MaterialTheme.colorScheme.onSurfaceVariant)) { text() }
                }
                Spacer(Modifier.height(22.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically) {
                    dismissButton(); Spacer(Modifier.width(8.dp)); confirmButton()
                }
            }
        }
    }
}

@Composable
private fun AuthScreen(hasVault: Boolean, busy: Boolean, recoveryQuestion: String?, biometricEnabled: Boolean,
                       patternEnabled: Boolean, submit: (String, String) -> Unit, recover: (String, String) -> Unit,
                       biometric: () -> Unit, patternUnlock: (List<Int>) -> Unit) {
    var password by remember { mutableStateOf("") }
    val focus = LocalFocusManager.current
    val context = LocalContext.current
    var dataKey by remember { mutableStateOf(DeviceSecrets(context).get("remembered-data-key") ?: "") }
    var dataKeyOpen by remember { mutableStateOf(dataKey.isNotEmpty()) }
    var passwordVisible by remember { mutableStateOf(false) }
    var recovery by remember { mutableStateOf(false) }
    var patternOpen by remember { mutableStateOf(false) }
    var answer by remember { mutableStateOf("") }
    val ink = Color(0xFF111A30)
    val mint = Color(0xFF2B7464)
    SideEffect {
        WindowCompat.getInsetsController((context as MainActivity).window, context.window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }
    }
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFFF8FAFC), Color(0xFFEFF3F8)))).systemBarsPadding()) {
        Box(Modifier.align(Alignment.TopEnd).offset(x = 85.dp, y = (-80).dp).size(220.dp)
            .background(Color(0xFFB7E5CC).copy(alpha = .35f), CircleShape))
        Column(Modifier.fillMaxSize().imePadding().verticalScroll(rememberScrollState())
            .padding(start = 28.dp, end = 28.dp, top = 24.dp, bottom = 90.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(painterResource(R.drawable.coco_brand), "Coco_Dense", modifier = Modifier.size(36.dp))
                Spacer(Modifier.width(10.dp))
                Text("Coco_Dense", color = ink, style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
            }
            Spacer(Modifier.height(60.dp))
            Text(if (hasVault) "欢迎回来。" else "从这里开始。", color = ink,
                style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(10.dp))
            Text(if (hasVault) "输入主密码，打开你的保险箱" else "创建主密码，收好所有账号",
                color = Color(0xFF566479), style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(36.dp))
            Text("主密码", color = ink, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(10.dp))
            SecretInput(password, { password = it }, "输入主密码", passwordVisible) { passwordVisible = !passwordVisible }
            if (hasVault) {
                Spacer(Modifier.height(14.dp))
                Row(Modifier.fillMaxWidth().clickable { dataKeyOpen = !dataKeyOpen }.height(46.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(painterResource(R.drawable.tb_key), null, modifier = Modifier.size(19.dp), tint = mint)
                    Spacer(Modifier.width(8.dp))
                    Text("使用数据钥匙", color = mint, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                    Icon(painterResource(if (dataKeyOpen) R.drawable.tb_chevron_up else R.drawable.tb_chevron_down), null,
                        modifier = Modifier.size(18.dp), tint = mint)
                }
                if (dataKeyOpen) SecretInput(dataKey, { dataKey = it }, "数据钥匙", false, null)
            }
            Spacer(Modifier.height(28.dp))
            Button(onClick = {
                focus.clearFocus(force = true)
                passwordVisible = false
                submit(password, dataKey)
            }, enabled = password.isNotBlank() && !busy,
                modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ink, contentColor = Color.White,
                    disabledContainerColor = Color(0xFFD9E0EA), disabledContentColor = Color(0xFF687588))) {
                if (busy) CircularProgressIndicator(Modifier.size(19.dp), strokeWidth = 2.dp, color = Color.White)
                else {
                    Text(if (hasVault) "解锁保险箱" else "创建保险箱", fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f).padding(start = 8.dp))
                    Icon(painterResource(R.drawable.tb_arrow_up_right), null, modifier = Modifier.size(21.dp))
                }
            }
            if (hasVault && biometricEnabled) {
                Spacer(Modifier.height(14.dp))
                Surface(onClick = biometric, modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(18.dp),
                    color = Color.White, border = BorderStroke(1.dp, Color(0xFFE0E6EE))) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                        Icon(painterResource(R.drawable.tb_fingerprint), null, modifier = Modifier.size(21.dp), tint = ink)
                        Spacer(Modifier.width(9.dp)); Text("使用生物识别", color = ink)
                    }
                }
            }
            if (hasVault && patternEnabled) {
                Spacer(Modifier.height(10.dp))
                Surface(onClick = { patternOpen = true }, modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(18.dp),
                    color = Color.White, border = BorderStroke(1.dp, Color(0xFFE0E6EE))) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                        Icon(painterResource(R.drawable.tb_grid_dots), null, modifier = Modifier.size(21.dp), tint = ink)
                        Spacer(Modifier.width(9.dp)); Text("使用图案解锁", color = ink)
                    }
                }
            }
            if (hasVault && recoveryQuestion != null) {
                Spacer(Modifier.height(14.dp))
                TextButton(onClick = { recovery = true }, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                    Text("忘记主密码？", color = Color(0xFF5B6A80))
                }
            }
        }
        Text("本机加密保存 · 你的密码只属于你", color = Color(0xFF7F8B9D),
            style = MaterialTheme.typography.labelMedium, modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 24.dp))
    }
    if (recovery) DenseDialog(onDismissRequest = { recovery = false; answer = "" }, title = { Text("安全问题找回") },
        text = { Column { Text(recoveryQuestion ?: ""); OutlinedTextField(answer, { answer = it }, label = { Text("答案") }, visualTransformation = PasswordVisualTransformation()) } },
        confirmButton = { Button(onClick = { recovery = false; recover(answer, dataKey); answer = "" }, enabled = answer.isNotBlank()) { Text("解锁") } },
        dismissButton = { TextButton(onClick = { recovery = false; answer = "" }) { Text("取消") } })
    if (patternOpen) Dialog(onDismissRequest = { patternOpen = false }) {
        Surface(shape = RoundedCornerShape(28.dp), color = Color.White) {
            Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text("绘制解锁图案", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(14.dp))
                PatternGrid { points -> patternUnlock(points) }
                TextButton(onClick = { patternOpen = false }) { Text("使用主密码") }
            }
        }
    }
}

@Composable
private fun SecretInput(value: String, onValueChange: (String) -> Unit, placeholder: String,
                            visible: Boolean, toggle: (() -> Unit)?) {
    Surface(shape = RoundedCornerShape(18.dp), color = Color.White,
        border = BorderStroke(1.dp, Color(0xFFE0E6EE))) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(start = 18.dp, end = 7.dp), verticalAlignment = Alignment.CenterVertically) {
            BasicTextField(value = value, onValueChange = onValueChange, singleLine = true,
                visualTransformation = if (visible) androidx.compose.ui.text.input.VisualTransformation.None else PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                textStyle = TextStyle(color = Color(0xFF111A30), fontSize = 16.sp), cursorBrush = SolidColor(Color(0xFF2B7464)),
                modifier = Modifier.weight(1f), decorationBox = { inner ->
                    Box { if (value.isEmpty()) Text(placeholder, color = Color(0xFF8793A5)); inner() }
                })
            if (toggle != null) IconButton(onClick = toggle) {
                Icon(painterResource(if (visible) R.drawable.tb_eye_off else R.drawable.tb_eye), "显示或隐藏",
                    tint = Color(0xFF5B6A80), modifier = Modifier.size(21.dp))
            }
        }
    }
}

@Composable
internal fun VaultList(entries: List<JSONObject>, folders: List<JSONObject>, index: AccountIndex<JSONObject>?,
                      state: VaultFilters, welcome: Boolean, setWelcome: (Boolean) -> Unit,
                      open: (JSONObject) -> Unit,
                      copyPassword: (String) -> Unit, saveFolder: (JSONObject) -> Unit, deleteFolder: (String) -> Unit) {
    val query = state.query
    val selectedFolder = state.selectedFolder
    val focus = LocalFocusManager.current
    var newFolder by remember { mutableStateOf(false) }
    var folderName by remember { mutableStateOf("") }
    var folderPriority by remember { mutableStateOf("green") }
    var editingFolder by remember { mutableStateOf<JSONObject?>(null) }
    val priorityFilter = state.priorityFilter
    val favoritesOnly = state.favoritesOnly
    val multipleOnly = state.multipleOnly
    val missingAlias = state.missingAlias
    var filtersOpen by remember { mutableStateOf(false) }
    val sortedFolders = remember(folders) { orderedFolders(folders) }
    val names = remember(folders) { folders.associate { it.optString("id") to it.optString("name") } }
    val effectiveFolder = selectedFolder.takeIf { names.containsKey(it) }.orEmpty()
    val clearFilters = { state.reset(); state.top() }
    val filtered = priorityFilter.isNotEmpty() || favoritesOnly || effectiveFolder.isNotEmpty() || multipleOnly || missingAlias
    val listState = state.list
    val results by rememberVaultResult(index, query, effectiveFolder, priorityFilter, favoritesOnly, multipleOnly, missingAlias) {
        index?.find(query, effectiveFolder, priorityFilter, favoritesOnly, multipleOnly, missingAlias)
    }
    val shown = results.orEmpty()
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
            Row(Modifier.fillMaxWidth().height(50.dp).background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(17.dp))
                .padding(start = 14.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(painterResource(R.drawable.tb_search), null, modifier = Modifier.size(20.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.width(12.dp))
                BasicTextField(query, { state.query = it; state.top(); setWelcome(false) }, singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(onSearch = { focus.clearFocus() }),
                    modifier = Modifier.weight(1f).semantics { contentDescription = "搜索名称、用途或账号" },
                    textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                    decorationBox = { inner -> Box {
                        if (query.isEmpty()) Text("搜索名称、用途或账号", style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                        inner()
                    } })
                if (query.isNotEmpty()) IconButton(onClick = { state.query = ""; state.top() }, modifier = Modifier.size(44.dp)) {
                    Icon(painterResource(R.drawable.tb_x), "清除搜索")
                }
            }
        }
            if (welcome) {
                Box(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), contentAlignment = Alignment.Center) {
                    Column(Modifier.padding(horizontal = 26.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.size(82.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(27.dp)),
                            contentAlignment = Alignment.Center) {
                            Icon(painterResource(R.drawable.tb_shield_lock), null, Modifier.size(38.dp),
                                tint = MaterialTheme.colorScheme.primary)
                        }
                        Spacer(Modifier.height(24.dp))
                        Text("欢迎回来", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(7.dp))
                        Text("密码已准备好，需要时随时查找。", style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(24.dp))
                        Button(onClick = { setWelcome(false) }, shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.height(48.dp)) { Text("查看全部记录") }
                    }
                }
            } else {
            Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(if (results == null) "正在整理…" else "${shown.size} 条记录", style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                if (filtered) TextButton(onClick = clearFilters) { Text("清除筛选") }
                Spacer(Modifier.width(4.dp))
                Box {
                    IconButton(onClick = { filtersOpen = true }, modifier = Modifier.size(44.dp)) { Icon(painterResource(R.drawable.tb_adjustments_horizontal), "筛选和分组") }
                    DropdownMenu(expanded = filtersOpen, onDismissRequest = { filtersOpen = false }) {
                        DropdownMenuItem(text = { Text("新建分组") }, leadingIcon = { Icon(painterResource(R.drawable.tb_folder_plus), null) }, onClick = { folderName = ""; folderPriority = "green"; newFolder = true; filtersOpen = false })
                        HorizontalDivider()
                        DropdownMenuItem(text = { Text(if (favoritesOnly) "✓ 仅看收藏" else "仅看收藏") }, onClick = { state.favoritesOnly = !favoritesOnly; state.top(); filtersOpen = false })
                        listOf("red" to "紧急", "yellow" to "重要", "blue" to "蓝色", "green" to "绿色").forEach { (value, label) ->
                            DropdownMenuItem(text = { Text(if (priorityFilter == value) "✓ $label" else label) }, onClick = { state.priorityFilter = if (priorityFilter == value) "" else value; state.top(); filtersOpen = false })
                        }
                        if (filtered) DropdownMenuItem(text = { Text("清除筛选") }, onClick = { clearFilters(); filtersOpen = false })
                    }
                }
            }
        LazyRow(contentPadding = PaddingValues(horizontal = 20.dp, vertical = 2.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            item { VaultPill("全部 ${entries.size}", !filtered, onClick = clearFilters) }
            item { VaultPill("收藏", favoritesOnly) { state.favoritesOnly = !favoritesOnly; state.top() } }
            item { VaultPill("同站多账号", multipleOnly) { state.multipleOnly = !multipleOnly; state.top() } }
            item { VaultPill("待补用途", missingAlias) { state.missingAlias = !missingAlias; state.top() } }
            items(sortedFolders, key = { it.optString("id") }) { folder ->
                val id = folder.optString("id")
                val count = index?.count(id)?.let { " $it" }.orEmpty()
                VaultPill(folder.optString("name") + count, effectiveFolder == id,
                    onLongClick = {
                        editingFolder = folder
                        folderName = folder.optString("name")
                        folderPriority = folder.optString("priority", "green")
                    }) { state.selectedFolder = if (effectiveFolder == id) "" else id; state.top() }
            }
        }
        if (results == null) {
            LinearProgressIndicator(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp))
        } else if (shown.isEmpty()) Box(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(horizontal = 24.dp)) {
                Box(Modifier.size(64.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(20.dp)), contentAlignment = Alignment.Center) {
                    Icon(painterResource(if (entries.isEmpty()) R.drawable.tb_key else R.drawable.tb_search), null,
                        modifier = Modifier.size(29.dp), tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(16.dp))
                Text(if (entries.isEmpty()) "还没有记录" else "没有找到记录", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(5.dp))
                Text(if (entries.isEmpty()) "点击右下角的 +，添加第一个账号。" else "换个关键词，或清除当前筛选。",
                    color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                if (query.isNotEmpty() || filtered) TextButton(onClick = { state.query = ""; clearFilters() }) { Text("查看全部记录") }
            }
        } else LazyColumn(state = listState, contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 86.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
            items(shown, key = { it.id }) { row ->
                AccountCard(row, effectiveFolder.isEmpty(), open, copyPassword, modifier = Modifier.animateItem())
            }
        }
        }
    }
    if (newFolder) DenseDialog(onDismissRequest = { newFolder = false }, title = { Text("新建分组") },
        text = { Column { OutlinedTextField(folderName, { folderName = it }, label = { Text("名称") });
            FolderPriorityPicker(folderPriority) { folderPriority = it } } },
        confirmButton = { Button(onClick = { saveFolder(JSONObject().put("name", folderName.trim()).put("priority", folderPriority)); folderName = ""; newFolder = false }, enabled = folderName.isNotBlank()) { Text("保存") } },
        dismissButton = { TextButton(onClick = { newFolder = false }) { Text("取消") } })
    if (editingFolder != null) DenseDialog(onDismissRequest = { editingFolder = null }, title = { Text("编辑分组") },
        text = { Column { OutlinedTextField(folderName, { folderName = it }, label = { Text("名称") });
            FolderPriorityPicker(folderPriority) { folderPriority = it } } },
        confirmButton = { Button(enabled = folderName.isNotBlank(), onClick = {
            saveFolder(JSONObject(editingFolder.toString()).put("name", folderName.trim()).put("priority", folderPriority)); editingFolder = null
        }) { Text("保存") } },
        dismissButton = { TextButton(onClick = { deleteFolder(editingFolder!!.optString("id")); state.selectedFolder = ""; editingFolder = null }) { Text("删除分组") } })
}

private fun orderedFolders(folders: List<JSONObject>): List<JSONObject> {
    val names = Collator.getInstance(Locale.SIMPLIFIED_CHINESE)
    fun score(folder: JSONObject) = when (folder.optString("priority", "green")) {
        "red" -> 4; "yellow" -> 3; "blue" -> 2; else -> 1
    }
    return folders.sortedWith { a, b ->
        val priority = score(b) - score(a)
        if (priority != 0) priority else names.compare(a.optString("name"), b.optString("name"))
    }
}

@Composable
private fun FolderPriorityPicker(value: String, onChange: (String) -> Unit) {
    Spacer(Modifier.height(12.dp))
    Text("优先级", style = MaterialTheme.typography.labelMedium)
    Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        listOf("red" to "红", "yellow" to "黄", "blue" to "蓝", "green" to "绿").forEach { (key, label) ->
            FilterChip(selected = value == key, onClick = { onChange(key) }, label = { Text(label) })
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun VaultPill(label: String, selected: Boolean, onLongClick: (() -> Unit)? = null, onClick: () -> Unit) {
    val tone by animateColorAsState(if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface, label = "分组")
    Surface(modifier = Modifier.semantics { this.selected = selected }.combinedClickable(onClick = onClick,
        onLongClickLabel = if (onLongClick != null) "编辑分组" else null, onLongClick = onLongClick), shape = RoundedCornerShape(14.dp),
        color = tone,
        border = if (selected) null else BorderStroke(1.dp, MaterialTheme.colorScheme.surfaceVariant)) {
        Text(label, modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            style = MaterialTheme.typography.bodyMedium, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun RecycleList(entries: List<JSONObject>, folders: Map<String, String>, restore: (JSONObject) -> Unit) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).padding(horizontal = 22.dp)) {
        Text("误删的记录可以在这里找回", color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 10.dp, bottom = 22.dp))
        if (entries.isEmpty()) Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.size(84.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(26.dp)), contentAlignment = Alignment.Center) {
                    Icon(painterResource(R.drawable.tb_trash), null, modifier = Modifier.size(34.dp), tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(20.dp))
                Text("回收站是空的", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(7.dp))
                Text("这里没有待恢复的记录", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        } else LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp), contentPadding = PaddingValues(bottom = 20.dp)) {
            items(entries) { entry -> Surface(shape = RoundedCornerShape(20.dp), color = MaterialTheme.colorScheme.surface) {
                Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(44.dp).background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) {
                        Text(entry.optString("site").siteInitial(), color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(entry.displayName(), fontWeight = FontWeight.SemiBold)
                        Text(AccountIndex.mask(entry.optString("account")), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                        val destination = folders[RecycleFolders.destination(entry, folders)] ?: "未分组"
                        Text("将恢复到$destination", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                    }
                    TextButton(onClick = { restore(entry) }) { Text("恢复") }
                }
            } }
        }
    }
}

@Composable
private fun EntryDetail(row: AccountIndex.Row<JSONObject>, index: AccountIndex<JSONObject>,
                        onDismiss: () -> Unit, onSwitch: (String) -> Unit, onEdit: () -> Unit,
                        onDelete: () -> Unit, onCopy: (String) -> Unit) {
    val entry = row.entry
    var switching by remember { mutableStateOf(false) }
    var showPassword by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    Dialog(onDismissRequest = { if (switching) switching = false else onDismiss() },
        properties = DialogProperties(usePlatformDefaultWidth = false)) {
        // Only compose the destination. Retaining an outgoing detail layer
        // during a crossfade could keep a revealed password on screen.
        val transition = remember(switching, row.id) { Animatable(0f) }
        LaunchedEffect(transition) { transition.animateTo(1f, tween(170)) }
        Surface(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().graphicsLayer {
            val remaining = 1f - transition.value
            translationY = 6.dp.toPx() * remaining
            alpha = 1f - .3f * remaining
        }, color = MaterialTheme.colorScheme.background) {
            if (switching) {
                SitePicker(row, index, back = { switching = false }, select = { id ->
                    switching = false
                    if (id != row.id) onSwitch(id)
                })
                return@Surface
            }
            Column(Modifier.fillMaxSize()) {
                Row(Modifier.fillMaxWidth().height(64.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onDismiss) { Icon(painterResource(R.drawable.tb_arrow_left), "返回") }
                    Text("记录详情", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    if (row.siteCount() > 1) TextButton(onClick = { showPassword = false; switching = true }) {
                        Text("切换账号 · ${row.siteCount()}")
                    }
                    IconButton(onClick = { confirmDelete = true }) { Icon(painterResource(R.drawable.tb_trash), "移入回收站", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                }
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 22.dp)) {
                    Spacer(Modifier.height(20.dp))
                    Box(Modifier.size(68.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(22.dp)), contentAlignment = Alignment.Center) {
                        Text(entry.optString("site").siteInitial(), style = MaterialTheme.typography.headlineLarge,
                            fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                    }
                    Spacer(Modifier.height(18.dp))
                    Text(entry.displayName(), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                    if (row.siteCount() > 1) Text(listOf(row.folder, row.hint.takeIf { row.alias.isBlank() }.orEmpty(),
                        row.distinction()).filter(String::isNotBlank).joinToString(" · "),
                        color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge)
                    Text(entry.optString("account"), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyLarge)
                    Spacer(Modifier.height(25.dp))
                    Button(enabled = entry.optString("password").isNotEmpty(), onClick = { onCopy(entry.optString("password")) }, modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(17.dp)) {
                        Icon(painterResource(R.drawable.tb_copy), null, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(10.dp)); Text("复制密码", fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(30.dp))
                    Text("登录信息", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(12.dp))
                    Surface(shape = RoundedCornerShape(22.dp), color = MaterialTheme.colorScheme.surface) {
                        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp)) {
                            DetailField("账号", entry.optString("account"), R.drawable.tb_user_circle) { onCopy(entry.optString("account")) }
                            HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
                            Row(Modifier.fillMaxWidth().heightIn(min = 78.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(painterResource(R.drawable.tb_key), null, tint = MaterialTheme.colorScheme.secondary, modifier = Modifier.size(21.dp))
                                Spacer(Modifier.width(14.dp))
                                Column(Modifier.weight(1f)) {
                                    Text("密码", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(if (showPassword) entry.optString("password") else "••••••••••••", style = MaterialTheme.typography.bodyLarge)
                                }
                                IconButton(onClick = { showPassword = !showPassword }) {
                                    Icon(painterResource(if (showPassword) R.drawable.tb_eye_off else R.drawable.tb_eye), "显示或隐藏密码")
                                }
                            }
                            if (entry.optString("url").isNotEmpty()) {
                                HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
                                DetailField("网址", entry.optString("url"), R.drawable.tb_arrow_up_right) { onCopy(entry.optString("url")) }
                            }
                        }
                    }
                    if (entry.optString("tags").isNotEmpty() || entry.optString("notes").isNotEmpty()) {
                        Spacer(Modifier.height(28.dp))
                        Text("其他信息", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(12.dp))
                        Surface(shape = RoundedCornerShape(22.dp), color = MaterialTheme.colorScheme.surface) {
                            Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp)) {
                                if (entry.optString("tags").isNotEmpty()) DetailField("标签", entry.optString("tags"), R.drawable.tb_bookmark) { onCopy(entry.optString("tags")) }
                                if (entry.optString("notes").isNotEmpty()) DetailField("备注", entry.optString("notes"), R.drawable.tb_edit) { onCopy(entry.optString("notes")) }
                            }
                        }
                    }
                    Spacer(Modifier.height(32.dp))
                }
                Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 8.dp) {
                    Button(onClick = onEdit, modifier = Modifier.fillMaxWidth().padding(horizontal = 22.dp, vertical = 12.dp).height(54.dp),
                        shape = RoundedCornerShape(17.dp), colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = MaterialTheme.colorScheme.onPrimaryContainer)) {
                        Icon(painterResource(R.drawable.tb_edit), null, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp)); Text("编辑记录", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
    if (confirmDelete) DenseDialog(onDismissRequest = { confirmDelete = false }, title = { Text("移入回收站？") },
        text = { Text("「${entry.displayName()}」之后仍可恢复。") }, confirmButton = { Button(onClick = onDelete) { Text("移入回收站") } },
        dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("取消") } })
}

@Composable
private fun DetailField(label: String, value: String, icon: Int, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).heightIn(min = 76.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(painterResource(icon), null, tint = MaterialTheme.colorScheme.secondary, modifier = Modifier.size(21.dp))
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f).padding(vertical = 12.dp)) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(value.ifEmpty { "未填写" }, style = MaterialTheme.typography.bodyLarge)
        }
        Icon(painterResource(R.drawable.tb_copy), "复制$label", modifier = Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun EntryEditor(original: JSONObject, folders: List<JSONObject>, busy: Boolean, onDismiss: () -> Unit, onSave: (JSONObject) -> Unit) {
    val screenHeight = LocalConfiguration.current.screenHeightDp
    var site by remember { mutableStateOf(original.optString("site")) }; var account by remember { mutableStateOf(original.optString("account")) }
    var alias by remember { mutableStateOf(original.optString("alias")) }
    var password by remember { mutableStateOf(original.optString("password")) }; var url by remember { mutableStateOf(original.optString("url")) }
    var tags by remember { mutableStateOf(original.optString("tags")) }; var notes by remember { mutableStateOf(original.optString("notes")) }
    var folder by remember { mutableStateOf(original.optString("folderId")) }; var priority by remember { mutableStateOf(original.optString("priority", "green")) }
    var favorite by remember { mutableStateOf(original.optBoolean("favorite")) }; var pinned by remember { mutableStateOf(original.optBoolean("pinned")) }
    var folderMenu by remember { mutableStateOf(false) }; var showPassword by remember { mutableStateOf(false) }
    val save: () -> Unit = {
        val next = JSONObject(original.toString())
        if (alias.isNotBlank() || original.has("alias")) next.put("alias", alias.trim())
        onSave(next.put("site", site.trim()).put("account", account.trim()).put("password", password)
            .put("url", url.trim()).put("tags", tags.trim()).put("notes", notes.trim())
            .put("folderId", folder).put("priority", priority).put("favorite", favorite).put("pinned", pinned))
    }
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.fillMaxWidth(0.92f).height((screenHeight - 100).coerceIn(380, 680).dp),
            shape = RoundedCornerShape(28.dp), color = MaterialTheme.colorScheme.surface) {
            Column(Modifier.fillMaxSize()) {
                Row(Modifier.fillMaxWidth().height(56.dp).padding(start = 18.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(if (original.optString("id").isEmpty()) "新建记录" else "编辑记录",
                        style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    IconButton(onClick = onDismiss) { Icon(painterResource(R.drawable.tb_x), "关闭") }
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("登录信息", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 12.dp, bottom = 2.dp))
                    EditField(site, { site = it }, "名称 *")
                    EditField(alias, { alias = it }, "用途别名（选填，如正式发布）")
                    EditField(account, { account = it }, "账号")
                    EditField(password, { password = it }, "密码",
                        transformation = if (showPassword) androidx.compose.ui.text.input.VisualTransformation.None else PasswordVisualTransformation(),
                        trailing = {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = { showPassword = !showPassword }) {
                                    Icon(painterResource(if (showPassword) R.drawable.tb_eye_off else R.drawable.tb_eye), "显示或隐藏")
                                }
                                IconButton(onClick = {
                                    val alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#%^&*"
                                    val random = SecureRandom()
                                    password = (1..18).map { alphabet[random.nextInt(alphabet.length)] }.joinToString("")
                                }) { Icon(painterResource(R.drawable.tb_wand), "生成密码") }
                            }
                        })
                    if (remember(password) { PasswordHealth.weak(password) }) {
                        Text("建议使用至少 12 个字符的独立密码，避免重复同一字符。", style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error)
                    }
                    EditField(url, { url = it }, "网址")
                    Spacer(Modifier.height(4.dp))
                    Text("整理", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Box {
                        Surface(onClick = { folderMenu = true }, shape = RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surface) {
                            Row(Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(painterResource(R.drawable.tb_folder), null, tint = MaterialTheme.colorScheme.secondary)
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text("分组", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(folders.firstOrNull { it.optString("id") == folder }?.optString("name") ?: "未分组")
                                }
                                Icon(painterResource(R.drawable.tb_chevron_right), null)
                            }
                        }
                        DropdownMenu(folderMenu, onDismissRequest = { folderMenu = false }) {
                            DropdownMenuItem(text = { Text("未分组") }, onClick = { folder = ""; folderMenu = false })
                            orderedFolders(folders).forEach { f -> DropdownMenuItem(text = { Text(f.optString("name")) }, onClick = { folder = f.optString("id"); folderMenu = false }) }
                        }
                    }
                    Text("优先级", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("red" to "红", "yellow" to "黄", "blue" to "蓝", "green" to "绿").forEach { (value, label) ->
                            VaultPill(label, priority == value) { priority = value }
                        }
                    }
                    Surface(shape = RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surface) {
                        Column {
                            Row(Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(painterResource(R.drawable.tb_star), null, tint = MaterialTheme.colorScheme.secondary)
                                Spacer(Modifier.width(12.dp)); Text("加入收藏", modifier = Modifier.weight(1f))
                                Switch(favorite, { favorite = it })
                            }
                            HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
                            Row(Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(painterResource(R.drawable.tb_pin), null, tint = MaterialTheme.colorScheme.secondary)
                                Spacer(Modifier.width(12.dp)); Text("置顶记录", modifier = Modifier.weight(1f))
                                Switch(pinned, { pinned = it })
                            }
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    Text("补充信息", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    EditField(tags, { tags = it }, "标签，以逗号分隔")
                    EditField(notes, { notes = it }, "备注", singleLine = false, minLines = 3)
                    Spacer(Modifier.height(12.dp))
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
                Surface(color = MaterialTheme.colorScheme.surface) {
                    Button(onClick = save, enabled = site.isNotBlank() && !busy, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 10.dp).height(48.dp),
                        shape = RoundedCornerShape(15.dp)) { Text("保存记录", fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}

@Composable
private fun EditField(value: String, onChange: (String) -> Unit, label: String, singleLine: Boolean = true,
                      minLines: Int = 1, transformation: androidx.compose.ui.text.input.VisualTransformation = androidx.compose.ui.text.input.VisualTransformation.None,
                      trailing: (@Composable () -> Unit)? = null) {
    TextField(value, onChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), singleLine = singleLine, minLines = minLines,
        visualTransformation = transformation, trailingIcon = trailing, shape = RoundedCornerShape(18.dp),
        colors = TextFieldDefaults.colors(focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent,
            focusedContainerColor = MaterialTheme.colorScheme.surface, unfocusedContainerColor = MaterialTheme.colorScheme.surface))
}
