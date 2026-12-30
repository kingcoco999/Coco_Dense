const authScreen = document.getElementById("authScreen");
const vaultScreen = document.getElementById("vaultScreen");
const unlockForm = document.getElementById("unlockForm");
const togglePassword = document.getElementById("togglePassword");
const masterPassword = document.getElementById("masterPassword");
const authDataKeyField = document.getElementById("authDataKeyField");
const authDataKeyInput = document.getElementById("authDataKeyInput");
const manualAuthKey = document.getElementById("manualAuthKey");
let manualKeyRequired = false;
let unlocking = false;
const toggleAuthDataKey = document.getElementById("toggleAuthDataKey");
const bioBtn = document.getElementById("bioBtn");
const biometricUnlockBtn = document.getElementById("biometricUnlockBtn");
const toast = document.getElementById("toast");
const newEntryBtn = document.getElementById("newEntryBtn");
const saveContinueBtn = document.getElementById("saveContinueBtn");
const queueCount = document.getElementById("queueCount");
const startAliases = document.getElementById("startAliases");
const skipAlias = document.getElementById("skipAlias");
const saveError = document.getElementById("saveError");
const lockBtn = document.getElementById("lockBtn");
const searchInput = document.getElementById("searchInput");
const vaultList = document.getElementById("vaultList");
const emptyState = document.getElementById("emptyState");
const aliasInput = document.getElementById("aliasInput");
const folderScope = document.getElementById("folderScope");
const entryFolder = document.getElementById("entryFolder");
const returnToEntry = document.getElementById("returnToEntry");
const matchCount = document.getElementById("matchCount");
const clearSearch = document.getElementById("clearSearch");
const siteInput = document.getElementById("siteInput");
const accountInput = document.getElementById("accountInput");
const entryPasswordInput = document.getElementById("entryPasswordInput");
const toggleEntryPassword = document.getElementById("toggleEntryPassword");
const urlInput = document.getElementById("urlInput");
const tagsInput = document.getElementById("tagsInput");
const tagPreview = document.getElementById("tagPreview");
const tagSuggestions = document.getElementById("tagSuggestions");
const existingTagOptions = document.getElementById("existingTagOptions");
const tagFilterSelect = document.getElementById("tagFilterSelect");
const priorityFilterSelect = document.getElementById("priorityFilterSelect");
const notesInput = document.getElementById("notesInput");
const editEntryBtn = document.getElementById("editEntryBtn");
const favoriteEntryBtn = document.getElementById("favoriteEntryBtn");
const openUrlBtn = document.getElementById("openUrlBtn");
const generatePasswordBtn = document.getElementById("generatePasswordBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const deleteEntryBtn = document.getElementById("deleteEntryBtn");
const content = document.querySelector(".content");
const sidebar = document.querySelector(".sidebar");
const settingsBtn = document.getElementById("settingsBtn");
const topSyncStatus = document.getElementById("topSyncStatus");
const topSyncText = document.getElementById("topSyncText");
const lastSyncTimeText = document.getElementById("lastSyncTimeText");
const lastCheckTimeText = document.getElementById("lastCheckTimeText");
const readView = document.getElementById("readView");
const editView = document.getElementById("editView");
const emptyDetailState = document.getElementById("emptyDetailState");
const settingsView = document.getElementById("settingsView");
const settingsNav = document.getElementById("settingsNav");
const settingsSectionTitle = document.getElementById("settingsSectionTitle");
const settingsSectionHint = document.getElementById("settingsSectionHint");
const settingsSectionInfo = document.getElementById("settingsSectionInfo");
const settingsSectionInfoText = document.getElementById("settingsSectionInfoText");
const detailModeLabel = document.getElementById("detailModeLabel");
const recycleBinList = document.getElementById("recycleBinList");
const recycleBinSummary = document.getElementById("recycleBinSummary");
const recycleSearch = document.getElementById("recycleSearch");
const clearRecycleSearch = document.getElementById("clearRecycleSearch");
const recycleNoMatches = document.getElementById("recycleNoMatches");
const recycleBinEmptyState = document.getElementById("recycleBinEmptyState");
const recyclePagination = document.getElementById("recyclePagination");
const recyclePaginationText = document.getElementById("recyclePaginationText");
const recyclePrevPageBtn = document.getElementById("recyclePrevPageBtn");
const recycleNextPageBtn = document.getElementById("recycleNextPageBtn");
const entryContextMenu = document.getElementById("entryContextMenu");
const folderContextMenu = document.getElementById("folderContextMenu");
const sidebarContextMenu = document.getElementById("sidebarContextMenu");
const entryFolderMoveList = document.getElementById("entryFolderMoveList");
const siteValue = document.getElementById("siteValue");
const urlValue = document.getElementById("urlValue");
const accountValue = document.getElementById("accountValue");
const passwordValue = document.getElementById("passwordValue");
const toggleReadPassword = document.getElementById("toggleReadPassword");
const notesValue = document.getElementById("notesValue");
const readTags = document.getElementById("readTags");
const syncText = document.getElementById("syncText");
const footerStatusDot = document.querySelector(".sync-status .status-dot");
const syncBtn = document.getElementById("syncBtn");
const importVaultBtn = document.getElementById("importVaultBtn");
const changePasswordBtn = document.getElementById("changePasswordBtn");
const entryPasswordStrength = document.getElementById("entryPasswordStrength");
const priorityPicker = document.getElementById("priorityPicker");
const pinnedToggle = document.getElementById("pinnedToggle");
const autoLockMinutes = document.getElementById("autoLockMinutes");
const clipboardClearSeconds = document.getElementById("clipboardClearSeconds");
const cloudCheckMinutes = document.getElementById("cloudCheckMinutes");
const passwordLengthSetting = document.getElementById("passwordLengthSetting");
const copyConfirmSetting = document.getElementById("copyConfirmSetting");
const backupExportSetting = document.getElementById("backupExportSetting");
const recycleRetentionSetting = document.getElementById("recycleRetentionSetting");
const openRecycleBinBtn = document.getElementById("openRecycleBinBtn");
const closeRecycleBinBtn = document.getElementById("closeRecycleBinBtn");
const clearAllEntriesBtn = document.getElementById("clearAllEntriesBtn");
const emptyRecycleBinBtn = document.getElementById("emptyRecycleBinBtn");
const changePasswordModal = document.getElementById("changePasswordModal");
const changePasswordForm = document.getElementById("changePasswordForm");
const currentMasterPassword = document.getElementById("currentMasterPassword");
const nextMasterPassword = document.getElementById("nextMasterPassword");
const confirmMasterPassword = document.getElementById("confirmMasterPassword");
const changePasswordError = document.getElementById("changePasswordError");
const closePasswordModalBtn = document.getElementById("closePasswordModalBtn");
const cancelPasswordChangeBtn = document.getElementById("cancelPasswordChangeBtn");
const submitPasswordChangeBtn = document.getElementById("submitPasswordChangeBtn");
const forgotPasswordModal = document.getElementById("forgotPasswordModal");
const forgotPasswordForm = document.getElementById("forgotPasswordForm");
const forgotPasswordHelper = document.getElementById("forgotPasswordHelper");
const forgotPasswordUnavailable = document.getElementById("forgotPasswordUnavailable");
const forgotQuestion1 = document.getElementById("forgotQuestion1");
const forgotAnswer1 = document.getElementById("forgotAnswer1");
const forgotAnswerField = document.getElementById("forgotAnswerField");
const forgotDataKeyField = document.getElementById("forgotDataKeyField");
const forgotDataKeyInput = document.getElementById("forgotDataKeyInput");
const forgotPasswordError = document.getElementById("forgotPasswordError");
const closeForgotPasswordBtn = document.getElementById("closeForgotPasswordBtn");
const cancelForgotPasswordBtn = document.getElementById("cancelForgotPasswordBtn");
const submitForgotPasswordBtn = document.getElementById("submitForgotPasswordBtn");
const recoveryStatusText = document.getElementById("recoveryStatusText");
const recoveryStatusPill = document.getElementById("recoveryStatusPill");
const biometricStatusText = document.getElementById("biometricStatusText");
const biometricStatusPill = document.getElementById("biometricStatusPill");
const biometricToggleBtn = document.getElementById("biometricToggleBtn");
const dataKeyStatusText = document.getElementById("dataKeyStatusText");
const dataKeyStatusPill = document.getElementById("dataKeyStatusPill");
const dataKeyInput = document.getElementById("dataKeyInput");
const showDraftKey = document.getElementById("showDraftKey");
const copyDraftKey = document.getElementById("copyDraftKey");
const rememberDataKeySetting = document.getElementById("rememberDataKeySetting");
const generateDataKeyBtn = document.getElementById("generateDataKeyBtn");
const saveDataKeyBtn = document.getElementById("saveDataKeyBtn");
const clearDataKeyBtn = document.getElementById("clearDataKeyBtn");
const webdavStatusText = document.getElementById("webdavStatusText");
const webdavStatusPill = document.getElementById("webdavStatusPill");
const webdavServerUrl = document.getElementById("webdavServerUrl");
const webdavUsername = document.getElementById("webdavUsername");
const webdavAppPassword = document.getElementById("webdavAppPassword");
const webdavRemotePath = document.getElementById("webdavRemotePath");
const saveWebdavBtn = document.getElementById("saveWebdavBtn");
const testWebdavBtn = document.getElementById("testWebdavBtn");
const uploadWebdavBtn = document.getElementById("uploadWebdavBtn");
const downloadWebdavBtn = document.getElementById("downloadWebdavBtn");
const mergeWebdavBtn = document.getElementById("mergeWebdavBtn");
const connectionNotice = document.getElementById("connectionNotice");
const discardSyncDraft = document.getElementById("discardSyncDraft");
const syncConnection = document.getElementById("syncConnection");
const syncAdvanced = document.getElementById("syncAdvanced");
let connectionEdited = false;
let connectionRevision = 0;
let connectionTest = "";
let connectionOperation = "";
let syncConfigRequest = 0;
const updateStatusText = document.getElementById("updateStatusText");
const updateStatusPill = document.getElementById("updateStatusPill");
const currentVersionText = document.getElementById("currentVersionText");
const latestVersionText = document.getElementById("latestVersionText");
const updateAssetText = document.getElementById("updateAssetText");
const updateNotesPanel = document.getElementById("updateNotesPanel");
const updateNotesVersion = document.getElementById("updateNotesVersion");
const updateNotesBody = document.getElementById("updateNotesBody");
const updateProgressPanel = document.getElementById("updateProgressPanel");
const updateProgressPercent = document.getElementById("updateProgressPercent");
const updateProgressMeta = document.getElementById("updateProgressMeta");
const updateProgressTrack = updateProgressPanel?.querySelector(".update-progress-track");
const updateProgressBar = document.getElementById("updateProgressBar");
const updateProgressFile = document.getElementById("updateProgressFile");
const checkUpdateBtn = document.getElementById("checkUpdateBtn");
const downloadUpdateBtn = document.getElementById("downloadUpdateBtn");
const cancelUpdateBtn = document.getElementById("cancelUpdateBtn");
const openReleaseBtn = document.getElementById("openReleaseBtn");
const updateReminderModal = document.getElementById("updateReminderModal");
const updateReminderVersion = document.getElementById("updateReminderVersion");
const updateReminderName = document.getElementById("updateReminderName");
const updateReminderCopy = document.getElementById("updateReminderCopy");
const updateReminderNotes = document.getElementById("updateReminderNotes");
const dismissUpdateTodayBtn = document.getElementById("dismissUpdateTodayBtn");
const closeUpdateReminderBtn = document.getElementById("closeUpdateReminderBtn");
const confirmModal = document.getElementById("confirmModal");
const confirmModalMessage = document.getElementById("confirmModalMessage");
const confirmModalCancelBtn = document.getElementById("confirmModalCancelBtn");
const confirmModalConfirmBtn = document.getElementById("confirmModalConfirmBtn");
const BIOMETRIC_UNLOCK_LABEL = "Touch ID识别";
const BIOMETRIC_UNLOCK_PENDING_LABEL = "验证中";
const BIOMETRIC_OPENING_LABEL = "打开中";
const openRecoverySettingsBtn = document.getElementById("openRecoverySettingsBtn");
const recoverySettingsModal = document.getElementById("recoverySettingsModal");
const recoverySettingsForm = document.getElementById("recoverySettingsForm");
const recoverySettingsError = document.getElementById("recoverySettingsError");
const closeRecoverySettingsBtn = document.getElementById("closeRecoverySettingsBtn");
const cancelRecoverySettingsBtn = document.getElementById("cancelRecoverySettingsBtn");
const recoveryQuestion1 = document.getElementById("recoveryQuestion1");
const recoveryAnswer1 = document.getElementById("recoveryAnswer1");
const saveRecoveryBtn = document.getElementById("saveRecoveryBtn");
const clearRecoveryAnswersBtn = document.getElementById("clearRecoveryAnswersBtn");
const unlockPrimaryBtn = unlockForm.querySelector(".primary-btn");
const authHelper = unlockForm.querySelector(".helper");
const avatarPreview = document.getElementById("avatarPreview");
const uploadAvatarBtn = document.getElementById("uploadAvatarBtn");
const deleteAvatarBtn = document.getElementById("deleteAvatarBtn");
const avatarCropModal = document.getElementById("avatarCropModal");
const avatarCropContainer = document.getElementById("avatarCropContainer");
const avatarCropImage = document.getElementById("avatarCropImage");
const avatarCropMask = document.getElementById("avatarCropMask");
const closeAvatarCropBtn = document.getElementById("closeAvatarCropBtn");
const cancelAvatarCropBtn = document.getElementById("cancelAvatarCropBtn");
const confirmAvatarCropBtn = document.getElementById("confirmAvatarCropBtn");
const authAvatar = document.getElementById("authAvatar");
const welcomeAppIcon = document.getElementById("welcomeAppIcon");
const welcomeAppIconDefault = "../../assets/app-icon.png";
const authLockIcon = document.getElementById("authLockIcon");
const closeWindowBtn = document.getElementById("closeWindowBtn");
const minimizeWindowBtn = document.getElementById("minimizeWindowBtn");
const maximizeWindowBtn = document.getElementById("maximizeWindowBtn");

document.body.classList.toggle("native-window-controls", window.vault?.platform === "darwin");

const PRIORITY_ORDER = {
  red: 4,
  yellow: 3,
  blue: 2,
  green: 1,
};

const UPDATE_REMINDER_STORAGE_KEY = "coco-dense-update-reminder";

const SECRET_MASK = "●●●●●●●●";

const SETTINGS_SECTIONS = {
  security: {
    title: "安全",
    hint: "主密码、解锁和恢复。",
  },
  "data-key": {
    title: "数据钥匙",
    hint: "独立加密钥匙。",
    info: "启用后，解锁需要主密码和数据钥匙。勾选本机记住后，这台设备会在解锁时自动填写数据钥匙。请在其他安全位置保留一份。",
  },
  sync: {
    title: "云同步",
    hint: "通过 WebDAV 在多台设备间同步加密保险箱。",
    info: "可使用坚果云等支持 WebDAV 的服务。请填写服务商提供的地址、账号和应用密码。先测试连接，再保存配置。",
  },
  general: {
    title: "通用",
    hint: "编辑和显示习惯。",
  },
  update: {
    title: "更新",
    hint: "检查和下载新版本。",
  },
  backup: {
    title: "备份与迁移",
    hint: "导出、恢复和管理回收站。",
  },
  "recycle-bin": {
    title: "回收站",
    hint: "恢复或彻底删除已删除条目。",
  },
};

const RECYCLE_BIN_PAGE_SIZE = 5;
const RECYCLE_RETENTION_OPTIONS = new Set(["off", "1d", "3d", "7d", "15d", "1m", "6m", "1y"]);

const state = {
  entries: [],
  activeId: "",
  unlocked: false,
  editing: false,
  detailMode: "welcome",
  settingsSection: "general",
  editTags: [],
  pendingActions: {},
  recycleBinPage: 1,
  readPasswordVisible: false,
  vaultMeta: null,
  settings: {
    autoLockMinutes: 5,
    clipboardClearSeconds: 30,
    cloudCheckMinutes: 5,
    passwordLength: 18,
    copyConfirm: true,
    backupBeforeExport: true,
    recycleRetention: "off",
    folders: [],
  },
  folderUi: loadFolderUiState(),
  folderToggleAt: {},
  autoLockTimer: null,
  cloudCheckTimer: null,
  cloudCheckBusy: false,
  syncBusy: false,
  unlockSyncJob: null,
  persistJob: null,
  persistQueuedPayload: null,
  cloudSyncJob: null,
  cloudSyncQueued: false,
  conflict: null,
  syncError: "",
  pendingCloudUpdate: false,
  hasVaultFile: false,
  vaultCorrupted: false,
  lockedUntil: 0,
  activeFilter: "全部",
  activeTagFilter: "",
  activePriorityFilter: "",
  activePriority: "green",
  tagInputFocused: false,
  contextEntryId: "",
  contextFolderId: "",
  renamingEntryId: "",
  renamingFolderId: "",
  recoveryStatus: {
    configured: false,
    corrupted: false,
    questions: [],
    updatedAt: "",
  },
  biometricStatus: {
    supported: false,
    configured: false,
    corrupted: false,
    updatedAt: "",
    unavailableReason: "",
  },
  dataKeyStatus: {
    supported: false,
    remembered: false,
    sessionActive: false,
    corrupted: false,
    updatedAt: "",
    unavailableReason: "",
  },
  syncConfig: {
    configured: false,
    corrupted: false,
    serverUrl: "",
    username: "",
    remotePath: "/CocoDense/vault.json",
    updatedAt: "",
    lastSyncedAt: "",
    lastCheckedAt: "",
  },
  justCreatedVault: false,
  appInfo: {
    version: "",
    platform: "",
    arch: "",
  },
  updateInfo: null,
  updateDownloadProgress: null,
  downloadedFilePath: "",
  updateReminder: loadUpdateReminderState(),
  updateReminderShownVersion: "",
  updateAutoChecked: false,
  confirmResolver: null,
  confirmScope: "",
  avatarData: null,
};

function normalizePriority(priority) {
  const value = String(priority ?? "").trim().toLowerCase();
  if (Object.hasOwn(PRIORITY_ORDER, value)) return value;
  const alias = {
    "红色": "red",
    "黄色": "yellow",
    "蓝色": "blue",
    "绿色": "green",
    high: "red",
    medium: "yellow",
    mid: "yellow",
    normal: "blue",
    low: "green",
    1: "red",
    2: "yellow",
    3: "blue",
    4: "green",
  };
  return alias[value] || "green";
}

function toPinyinInitials(value) {
  try {
    return window.pinyinPro?.pinyin(String(value ?? ""), {
      pattern: "first", toneType: "none", separator: "",
    }).toLowerCase() || "";
  } catch { return ""; }
}

const vaultSorter = window.VaultList.createSorter(priorityScore);
const vaultSearch = window.VaultSearch.create({ toPinyinInitials, normalizePriority, parseTags });
const switchAccountBtn = document.getElementById("switchAccountBtn");
let foldedSites = new WeakSet(), renderedQuery = "";
const recordList = window.VaultList.attach({
  list: vaultList,
  empty: emptyState,
  renderRow: row => row.entry
    ? createEntryNode(row.entry, row.flat, row.folder, row.grouped)
    : row.members ? createSiteHeader(row) : createFolderNode(row.folder, row.items),
});
let filterKey = "", folderKey = "", cursor = -1, beforeSearch = 0;
let session = 0;
let revision;
let staleDraft = false;
let initialDraft = null;
let returnId = "";
let renderedFilters = "";
let composingTags = false;
const desktopUI = window.createDesktopUI({
  refresh(clearFilters) {
    if (!state.unlocked) return;
    if (clearFilters) state.activeTagFilter = state.activePriorityFilter = "";
    foldedSites = new WeakSet();
    renderEntries({revealId:state.activeId});
  },
  onMenuClose: () => cancelConfirmations(),
});
const copyFeedback = window.createCopyFeedback({beforeClear:cancelConfirmations, report:showToast});
const largeType = window.createLargeType();
const largePassword = document.getElementById("largePassword");
const editableFields = {account:accountInput, password:entryPasswordInput, url:urlInput};
const fillButtons = document.querySelectorAll("[data-fill]");
const entryPreview = window.createEntryPreview({
  icon:desktopUI.icon, normalizePriority, hint:vaultSearch.hint, copy:copyEntryField,
  open: async entry => {
    if (!state.unlocked || state.detailMode !== "welcome" || !state.entries.includes(entry)) return;
    if (await setActiveEntry(entry.id)) {
      const row = recordList.show(recordList.model.byId.get(entry.id));
      (row || editEntryBtn).focus({preventScroll:true});
    }
  },
});
function canOrganizeList() {
  return state.unlocked && !state.editing && !state.persistJob && !state.renamingEntryId &&
    !state.renamingFolderId && !isSettingsOpen() && !document.querySelector("dialog[open]");
}
const listInteractions = window.createListInteractions({
  list:vaultList, model:() => recordList.model, canChange:canOrganizeList,
  place:placeContextMenu, move:moveEntryToFolder, closeMenus:hideListMenus,
});
const generator = window.createPasswordGenerator({
  length: () => state.settings.passwordLength,
  copy: value => state.unlocked && state.editing && copyToClipboard(value, ""),
  confirmCopy: () => state.settings.copyConfirm,
  adopt(value) {
    if (!state.unlocked || !state.editing) return;
    hideEditorPassword();
    entryPasswordInput.value = value;
    syncDraftCopies();
    syncPasswordStrength();
    entryPasswordInput.focus();
    touchActivity();
  }
});

function getAllTags(entries = getVisibleEntries()) {
  const tags = new Set();
  entries.forEach((entry) => {
    parseTags(entry.tags).forEach((tag) => tags.add(tag));
  });
  return [...tags].sort((a, b) => a.localeCompare(b, "zh-CN"));
}

function getSuggestedTags(keyword = "") {
  const query = keyword.trim().toLowerCase();
  const queryInitials = toPinyinInitials(keyword.trim()) || "";
  return getAllTags().filter((tag) => {
    if (state.editTags.includes(tag)) return false;
    if (!query) return true;
    const lowerTag = tag.toLowerCase();
    const initials = toPinyinInitials(tag) || "";
    return lowerTag.includes(query) || (queryInitials && initials.includes(queryInitials));
  });
}

function syncSidebarFilters() {
  const tags = getAllTags();
  const key = JSON.stringify([tags, state.activeTagFilter, state.activePriorityFilter]);
  if (key === filterKey) return;
  filterKey = key;

  if (tagFilterSelect) {
    if (state.activeTagFilter && !tags.includes(state.activeTagFilter)) {
      state.activeTagFilter = "";
    }
    tagFilterSelect.innerHTML = "";
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "全部标签";
    tagFilterSelect.appendChild(defaultOption);
    tags.forEach((tag) => {
      const option = document.createElement("option");
      option.value = tag;
      option.textContent = tag;
      tagFilterSelect.appendChild(option);
    });
    tagFilterSelect.value = state.activeTagFilter;
  }

  if (priorityFilterSelect) {
    priorityFilterSelect.value = state.activePriorityFilter;
  }

  if (existingTagOptions) {
    existingTagOptions.innerHTML = "";
    tags.forEach((tag) => {
      const option = document.createElement("option");
      option.value = tag;
      existingTagOptions.appendChild(option);
    });
  }
}

function closeAllFilterMenus() { desktopUI.close(); }
function renderTagSuggestions() {
  if (!tagSuggestions) return;
  const shouldShow = state.tagInputFocused || Boolean(tagsInput?.value.trim());
  if (!shouldShow) {
    tagSuggestions.innerHTML = "";
    tagSuggestions.classList.add("hidden");
    return;
  }

  const suggestions = getSuggestedTags(tagsInput?.value || "").slice(0, 8);
  tagSuggestions.innerHTML = "";
  tagSuggestions.classList.toggle("hidden", suggestions.length === 0);
  suggestions.forEach((tag) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tag-suggestion";
    button.dataset.tagSuggestion = tag;
    button.textContent = tag;
    tagSuggestions.appendChild(button);
  });
}

function normalizeSettings(settings = {}) {
  const duration = (value, fallback) => {
    if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return fallback;
    return Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : fallback;
  };
  const cloudCheckMinutesValue = Number(settings.cloudCheckMinutes);
  const passwordLengthValue = Number(settings.passwordLength);
  const seenFolders = new Set();
  const folders = Array.isArray(settings.folders)
    ? settings.folders
      .map((folder) => ({
        ...folder,
        id: String(folder?.id || folder?.folderId || folder?.key || "").trim(),
        name: String(folder?.name || folder?.title || folder?.label || "").trim(),
        priority: normalizePriority(
          folder?.priority ?? folder?.color ?? folder?.priorityColor ?? folder?.colorLevel,
        ),
      }))
      .filter((folder) => {
        if (!folder.id || !folder.name || seenFolders.has(folder.id)) return false;
        seenFolders.add(folder.id);
        return true;
      })
    : [];
  return {
    ...settings,
    autoLockMinutes: duration(settings.autoLockMinutes,5),
    clipboardClearSeconds: duration(settings.clipboardClearSeconds,30),
    cloudCheckMinutes: Number.isFinite(cloudCheckMinutesValue) ? Math.min(240, Math.max(1, cloudCheckMinutesValue)) : 5,
    passwordLength: Math.min(64, Math.max(8, Number.isFinite(passwordLengthValue) ? Math.round(passwordLengthValue) : 18)),
    copyConfirm: settings.copyConfirm !== false,
    backupBeforeExport: settings.backupBeforeExport !== false,
    recycleRetention: RECYCLE_RETENTION_OPTIONS.has(String(settings.recycleRetention || "off")) ? String(settings.recycleRetention || "off") : "off",
    folders,
  };
}

function getRecycleRetentionMs(value) {
  switch (value) {
    case "1d":
      return 24 * 60 * 60 * 1000;
    case "3d":
      return 3 * 24 * 60 * 60 * 1000;
    case "7d":
      return 7 * 24 * 60 * 60 * 1000;
    case "15d":
      return 15 * 24 * 60 * 60 * 1000;
    case "1m":
      return 30 * 24 * 60 * 60 * 1000;
    case "6m":
      return 180 * 24 * 60 * 60 * 1000;
    case "1y":
      return 365 * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}

function retainEntries(entries, settings) {
  const retentionMs = getRecycleRetentionMs(settings?.recycleRetention);
  if (!retentionMs || !entries.length) return entries;
  const now = Date.now();
  return entries.filter((entry) => {
    if (!entry?.deletedAt) return true;
    const deletedAtMs = Date.parse(entry.deletedAt || "");
    if (!Number.isFinite(deletedAtMs)) return true;
    return now - deletedAtMs < retentionMs;
  });
}

function normalizeEntry(entry) {
  const priority = normalizePriority(entry?.priority ?? entry?.priorityColor ?? entry?.priorityLevel ?? entry?.colorLevel);
  return {
    ...entry,
    id: String(entry?.id || entry?.entryId || makeId()),
    site: String(entry?.site || entry?.name || ""),
    alias: String(entry?.alias || ""),
    account: entry?.account || "",
    password: entry?.password || "",
    url: entry?.url || "",
    tags: entry?.tags || "",
    notes: entry?.notes || "",
    folderId: String(entry?.folderId ?? entry?.groupId ?? entry?.categoryId ?? ""),
    favorite: Boolean(entry?.favorite),
    pinned: Boolean(entry?.pinned),
    priority,
    createdAt: entry?.createdAt || entry?.lastUsedAt || "",
    updatedAt: entry?.updatedAt || entry?.lastUsedAt || "",
    deletedAt: entry?.deletedAt || "",
    deletedFromFolderId: String(entry?.deletedFromFolderId || ""),
    deletedFromFolderName: String(entry?.deletedFromFolderName || ""),
    lastUsedAt: entry?.lastUsedAt || "",
    status: entry?.status || "已同步",
  };
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.add("hidden"), 2200);
}

function setSecretMask(input) {
  if (!input) return;
  input.value = SECRET_MASK;
  input.dataset.secretMasked = "true";
}

function clearSecretMask(input) {
  if (!input || input.dataset.secretMasked !== "true") return;
  input.value = "";
  delete input.dataset.secretMasked;
}

function getSecretInputValue(input) {
  if (!input || input.dataset.secretMasked === "true") return "";
  return input.value.trim();
}

function updateUnlockCooldown(lockedUntil) {
  state.lockedUntil = Number(lockedUntil || 0);
  const remaining = Math.ceil((state.lockedUntil - Date.now()) / 1000);
  if (remaining > 0) {
    unlockPrimaryBtn.disabled = true;
    unlockPrimaryBtn.textContent = `${remaining} 秒后重试`;
    authHelper.textContent = "主密码错误次数过多，请稍等再试。";
    clearTimeout(window.unlockCooldownTimer);
    window.unlockCooldownTimer = setTimeout(() => updateUnlockCooldown(state.lockedUntil), 1000);
    return;
  }

  clearTimeout(window.unlockCooldownTimer);
  unlockPrimaryBtn.disabled = state.vaultCorrupted || unlocking;
  unlockPrimaryBtn.textContent = state.vaultCorrupted ? "无法解锁" : unlocking ? "请稍候" : state.hasVaultFile ? "解锁" : "创建保险箱";
  syncAuthDataKeyField();
}

function setPasswordVisibility(input, button, name, reveal = false) {
  input.type = reveal ? "text" : "password";
  button.setAttribute("aria-label", (reveal ? "隐藏" : "显示") + name);
  button.setAttribute("aria-pressed", String(reveal));
  button.querySelector(".toggle-icon-show")?.classList.toggle("hidden", reveal);
  button.querySelector(".toggle-icon-hide")?.classList.toggle("hidden", !reveal);
}

function clearSensitiveInputs() {
  masterPassword.value = "";
  manualKeyRequired = unlocking = false;
  authHelper.classList.remove("is-error");
  if (dataKeyInput) {
    clearSecretMask(dataKeyInput);
    dataKeyInput.value = "";
    maskDraftKey();
  }
  if (authDataKeyInput) {
    authDataKeyInput.value = "";
    authDataKeyInput.type = "password";
  }
  currentMasterPassword.value = "";
  nextMasterPassword.value = "";
  confirmMasterPassword.value = "";
  entryPasswordInput.value = "";
  forgotAnswer1.value = "";
  if (forgotDataKeyInput) forgotDataKeyInput.value = "";
  recoveryAnswer1.value = "";
  setPasswordVisibility(masterPassword,togglePassword,"主密码");
  setPasswordVisibility(authDataKeyInput,toggleAuthDataKey,"数据钥匙");
  hideEditorPassword();
  updateUnlockCooldown(state.lockedUntil);
  syncPasswordStrength();
}

function leaveRecord() {
  largeType.close();
  cancelConfirmations();
  copyFeedback.reset();
  state.readPasswordVisible = false;
  passwordValue.textContent = getActiveEntry()?.password ? "••••••••" : "未填写";
  syncReadPasswordToggle();
}

function maskSensitiveFields() {
  leaveRecord();
  listInteractions.stop();
  hideListMenus();
  hideEditorPassword();
  maskDraftKey();
  generator.mask();
  if (masterPassword.type === "text") togglePassword.click();
  if (authDataKeyInput.type === "text") toggleAuthDataKey.click();
  desktopUI.close();
}
window.addEventListener("blur", maskSensitiveFields);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) maskSensitiveFields();
});

let detailMotion;
function animateSelection() {
  detailMotion?.cancel();
  if (!readView.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  detailMotion = readView.animate(
    [{ opacity:0.68, transform:"translateY(4px)" },{ opacity:1, transform:"translateY(0)" }],
    { duration:150, easing:"cubic-bezier(.2,.7,.25,1)" });
}

async function setActiveEntry(id) {
  if (id === state.activeId && state.editing) return false;
  const started = session;
  if (id !== state.activeId && !(await confirmDiscardUnsavedEntryChanges("当前编辑内容尚未保存，切换记录会丢失修改，确定继续吗？"))) {
    return false;
  }
  if (!state.unlocked || started !== session || !state.entries.some(item => item.id === id && !item.deletedAt)) return false;
  const changed = state.activeId !== id;
  leaveRecord();
  if (changed) desktopUI.collapseFields();
  returnId = "";
  state.activeId = id;
  recordList.select(id);
  fillForm(getActiveEntry());
  setDetailMode("read");
  if (changed) {
    content.scrollTop = 0;
    animateSelection();
  }
  return true;
}

// The current record is read repeatedly while typing. Cache only its position,
// not its data, and revalidate after every reorder, deletion or sync.
let selectedPosition = -1;
function getActiveEntry() {
  if (!state.activeId) return null;
  const entry = state.entries[selectedPosition];
  if (entry?.id === state.activeId && !entry.deletedAt) return entry;
  selectedPosition = state.entries.findIndex(e => e.id === state.activeId && !e.deletedAt);
  return state.entries[selectedPosition] ?? null;
}

function getVisibleEntries() {
  return state.entries.filter((entry) => !entry.deletedAt);
}

function getDeletedEntries() {
  return state.entries
    .filter((entry) => entry.deletedAt)
    .sort((a, b) => Date.parse(b.deletedAt || "") - Date.parse(a.deletedAt || ""));
}

function buildEntryDraftFromForm() {
  return {
    site: siteInput.value.trim(),
    alias: aliasInput.value.trim(),
    account: accountInput.value.trim(),
    password: entryPasswordInput.value,
    url: urlInput.value.trim(),
    tags: [...new Set([...state.editTags, ...parseTags(tagsInput.value)])].join(" / "),
    folderId: entryFolder.value,
    notes: notesInput.value.trim(),
    pinned: pinnedToggle?.getAttribute("aria-pressed") === "true",
    priority: normalizePriority(state.activePriority),
  };
}

function buildComparableEntrySnapshot(entry) {
  return {
    site: String(entry?.site || "").trim(),
    alias: String(entry?.alias || "").trim(),
    account: String(entry?.account || "").trim(),
    password: String(entry?.password || ""),
    url: String(entry?.url || "").trim(),
    tags: [...new Set(parseTags(entry?.tags))].join(" / "),
    folderId: entry?.folderId || "",
    notes: String(entry?.notes || "").trim(),
    pinned: Boolean(entry?.pinned),
    priority: normalizePriority(entry?.priority),
  };
}

function hasUnsavedEntryChanges() {
  if (!state.unlocked || !state.editing) return false;
  if (staleDraft) return true;
  const draft = buildEntryDraftFromForm();
  const activeEntry = getActiveEntry();
  if (!activeEntry) {
    return Boolean(
      draft.site !== (initialDraft?.site || "") ||
        draft.alias ||
        draft.account ||
        draft.password ||
        draft.url !== (initialDraft?.url || "") ||
        draft.tags ||
        draft.folderId !== (initialDraft?.folderId || "") ||
        draft.notes ||
        draft.pinned ||
        draft.priority !== "green"
    );
  }
  const saved = buildComparableEntrySnapshot(activeEntry);
  return JSON.stringify(draft) !== JSON.stringify(saved);
}

async function confirmDiscardUnsavedEntryChanges(message = "当前有未保存修改，确定放弃吗？") {
  if (!hasUnsavedEntryChanges()) return true;
  if (state.confirmResolver) return false;
  return await confirmAction(message, "discard");
}

async function markEntryLastUsed(entry) {
  if (!entry || entry.deletedAt || state.persistJob || !state.entries.includes(entry)) return false;
  const now = new Date().toISOString();
  // Save the timestamp without moving the row under the pointer between
  // copying a username and its password. Reorder on the next explicit view.
  const next = {...entry, updatedAt:entry.updatedAt || entry.createdAt || new Date(0).toISOString(), lastUsedAt:now};
  const entries = state.entries.map(item => item === entry ? next : item);
  if (!await persistVault({...getVaultPayload(),entries}) || !state.entries.includes(entry)) return false;
  entry.lastUsedAt = now;
  entry.updatedAt = next.updatedAt;
  vaultSorter.clear();
  return true;
}

async function copyToClipboard(text, successMessage, id = crypto.randomUUID()) {
  const token = session;
  try {
    // Electron owns timed clearing. A delayed renderer timer must never erase
    // a newer copy or another application's clipboard.
    if (!window.vault?.copyText || await window.vault.copyText(String(text ?? ""),id) === false) {
      throw new Error("clipboard");
    }
    if (token !== session) return false;
    copyFeedback.track(id);
    if (successMessage) showToast(successMessage);
    return true;
  } catch {
    if (token === session) showToast("复制失败");
    return false;
  }
}

function canContinueAliases() {
  return state.editing && !staleDraft && state.activeFilter === "待补用途" &&
    Boolean(state.activeId && recordList.model?.byId.has(state.activeId));
}

function updateAliasActions() {
  const show = canContinueAliases();
  saveContinueBtn.classList.toggle("hidden", !show);
  skipAlias.classList.toggle("hidden", !show || recordList.model.count < 2);
  queueCount.classList.toggle("hidden", !show);
  queueCount.textContent = show ? "剩余 " + recordList.model.count + " 条" : "";
  editEntryBtn.textContent = state.activeFilter === "待补用途" && recordList.model?.byId.has(state.activeId) ? "补充用途" : "编辑";
  saveContinueBtn.title = (window.vault?.platform === "darwin" ? "⌘⇧S" : "Ctrl+Shift+S") + " 保存并继续整理";
}

function nextMissingAlias(from = getActiveEntry()) {
  const {rows,byId} = recordList.model;
  const start = byId.get(from?.id) ?? -1;
  const group = from && vaultSearch.siteMembers(from);
  let fallback;
  for (let step = 1; step <= (start < 0 ? rows.length : rows.length-1); step++) {
    const row = rows[(start+step)%rows.length];
    const entry = row.entry || row.firstHidden;
    if (!entry) continue;
    if (!group || vaultSearch.siteMembers(entry) === group) return entry.id;
    if (!fallback) fallback = entry.id;
  }
  return fallback;
}

function editMissingAlias(id) {
  if (!state.unlocked || !id || state.activeFilter !== "待补用途") return false;
  if (!recordList.model.byId.has(id)) {
    const group = recordList.model.rows.find(row => row.firstHidden?.id === id);
    if (!group) return false;
    foldedSites.delete(group.members);
    renderEntries({keepScroll:true, revealId:id});
  }
  if (!recordList.model.byId.has(id)) return false;
  leaveRecord();
  showSaveError("");
  returnId = "";
  state.activeId = id;
  recordList.select(id);
  recordList.show(recordList.model.byId.get(id));
  fillForm(getActiveEntry());
  setDetailMode("edit");
  content.scrollTop = 0;
  aliasInput.focus();
  touchActivity();
  return true;
}

startAliases.onclick = () => {
  if (canOrganizeList() && state.detailMode === "welcome") editMissingAlias(nextMissingAlias(null));
};
skipAlias.onclick = async () => {
  if (!canContinueAliases() || state.persistJob) return;
  const model = recordList.model;
  const current = getActiveEntry();
  const next = nextMissingAlias();
  if (!next || !await confirmDiscardUnsavedEntryChanges("跳过会放弃对这条记录的修改，确定继续吗？")) return;
  if (model === recordList.model && current === getActiveEntry() && canContinueAliases()) editMissingAlias(next);
};

function showSaveError(message, control) {
  saveError.textContent = message;
  saveError.classList.toggle("hidden", !message);
  if (message) content.scrollTop = 0;
  control?.focus();
}

async function handlePrimaryAction(advance = false) {
  if (state.editing) {
    if (composingTags || newEntryBtn.disabled || state.confirmResolver) return;
    newEntryBtn.disabled = true;
    saveContinueBtn.disabled = true;
    newEntryBtn.textContent = "保存中";
    try {
      await upsertEntry(advance && canContinueAliases());
    } finally {
      newEntryBtn.disabled = false;
      saveContinueBtn.disabled = false;
      syncPrimaryActionButton();
    }
    return;
  }

  if (isSettingsOpen()) {
    closeSettingsView();
    return;
  }

  beginNewEntry();
}

function siteAddress(value) {
  const raw = String(value || "").trim();
  if (!raw || (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw))) return "";
  try {
    const url = new URL(normalizeUrl(raw));
    // Do not carry account-specific query parameters, fragments or user info.
    return url.origin + url.pathname;
  } catch { return ""; }
}

function beginNewEntry(sameSite = false) {
  const source = getActiveEntry();
  if (!state.unlocked || state.editing || (sameSite && (!source || state.detailMode !== "read"))) return;
  desktopUI.close();
  const folderId = sameSite ? getEntryFolderId(source)
    : folderScope.value.startsWith("f:") ? folderScope.value.slice(2) : "";
  clearForm();
  initialDraft = {
    previousId:source?.id, sameSite, folderId,
    site:sameSite ? source.site.trim() : "",
    url:sameSite ? siteAddress(source.url) : "",
  };
  siteInput.value = initialDraft.site;
  urlInput.value = initialDraft.url;
  setDraftFolder(folderId);
  setEditing(true);
  if (sameSite) aliasInput.focus({preventScroll:true});
  touchActivity();
}

function cancelConfirmations() {
  const keys = Object.keys(state.pendingActions);
  for (const key of keys) clearPendingAction(key);
  if (keys.length) {
    toast.classList.add("hidden");
    toast.textContent = "";
  }
}

function clearPendingAction(actionKey) {
  const pending = state.pendingActions[actionKey];
  if (!pending) return;
  clearTimeout(pending.timeoutId);
  clearInterval(pending.intervalId);
  pending.restore?.();
  delete state.pendingActions[actionKey];
}

function confirmWithin(actionKey, firstMessage, onConfirm, arm) {
  const windowMs = 3000;
  const now = Date.now();
  const pending = state.pendingActions[actionKey];
  if (pending && pending.expiresAt > now) {
    clearPendingAction(actionKey);
    toast.classList.add("hidden");
    onConfirm();
    return;
  }

  cancelConfirmations();
  const expiresAt = now + windowMs;
  const action = state.pendingActions[actionKey] = {
    expiresAt, restore:arm?.(), timeoutId:setTimeout(() => clearPendingAction(actionKey), windowMs),
  };
  if (!firstMessage) return;
  const renderCountdownToast = () => {
    const remaining = Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000));
    showToast(`${firstMessage}（${remaining}）`);
  };

  renderCountdownToast();
  action.intervalId = setInterval(() => {
    if (Date.now() >= expiresAt) {
      clearPendingAction(actionKey);
      return;
    }
    renderCountdownToast();
  }, 1000);
}

function makeId() {
  return crypto.randomUUID();
}


// 头像相关函数
let avatarCropState = { x: 0, y: 0, scale: 1, dragging: false, xOnly: false, startX: 0, startY: 0, imgW: 0, imgH: 0 };

function clampCropPosition() {
  if (!avatarCropContainer || !avatarCropImage) return;
  const containerW = avatarCropContainer.offsetWidth;
  const containerH = avatarCropContainer.offsetHeight;
  const imgW = avatarCropState.imgW * avatarCropState.scale;
  const imgH = avatarCropState.imgH * avatarCropState.scale;
  const maskSize = 200;
  
  // 限制拖拽范围：图片必须覆盖裁剪区域（中心mask）
  const maskX = (containerW - maskSize) / 2;
  const maskY = (containerH - maskSize) / 2;
  const minX = maskX + maskSize - imgW;
  const minY = maskY + maskSize - imgH;
  const maxX = maskX;
  const maxY = maskY;
  
  avatarCropState.x = Math.max(minX, Math.min(maxX, avatarCropState.x));
  avatarCropState.y = Math.max(minY, Math.min(maxY, avatarCropState.y));
}

async function loadAvatar() {
  const result = await window.vault?.getAvatar?.();
  if (result?.ok && result.avatar) {
    state.avatarData = result.avatar;
    applyAvatar(result.avatar);
  } else {
    state.avatarData = null;
    applyAvatar(null);
  }
}

function applyAvatar(base64Data) {
  const dataUrl = base64Data ? `data:image/png;base64,${base64Data}` : "";
  
  // 更新设置页面预览
  if (avatarPreview) {
    if (base64Data) {
      const image = document.createElement("img");
      image.alt = "头像";
      image.src = dataUrl;
      avatarPreview.replaceChildren(image);
      deleteAvatarBtn?.classList.remove("hidden");
    } else {
      avatarPreview.innerHTML = `<svg class="avatar-placeholder-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12Zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2c0 .7.5 1.2 1.2 1.2h16.8c.7 0 1.2-.5 1.2-1.2v-1.2c0-3.2-6.4-4.8-9.6-4.8Z" fill="currentColor"/></svg>`;
      deleteAvatarBtn?.classList.add("hidden");
    }
  }
  
  // 更新锁定页面
  if (authAvatar && authLockIcon) {
    const authMarkEl = authAvatar.closest(".auth-mark");
    if (base64Data) {
      authAvatar.removeAttribute("src");
      authAvatar.src = dataUrl;
      authAvatar.classList.remove("hidden");
      authLockIcon.classList.add("hidden");
      if (authMarkEl) authMarkEl.style.background = "transparent";
    } else {
      authAvatar.removeAttribute("src");
      authAvatar.classList.add("hidden");
      authLockIcon.classList.remove("hidden");
      if (authMarkEl) authMarkEl.style.background = "";
    }
  }

  // 更新欢迎页图标
  if (welcomeAppIcon) {
    const markContainer = welcomeAppIcon.closest(".empty-detail-mark");
    if (base64Data) {
      welcomeAppIcon.src = dataUrl;
      welcomeAppIcon.classList.add("avatar-mode");
      markContainer?.classList.add("avatar-active");
    } else {
      welcomeAppIcon.removeAttribute("src");
      welcomeAppIcon.src = welcomeAppIconDefault;
      welcomeAppIcon.classList.remove("avatar-mode");
      markContainer?.classList.remove("avatar-active");
    }
  }
}

function openSheet(sheet) {
  sheet.classList.remove("hidden");
  sheet.setAttribute("aria-hidden", "false");
  if (!sheet.open) sheet.showModal ? sheet.showModal() : sheet.setAttribute("open", "");
}

function hideSheet(sheet) {
  if (sheet.open) sheet.close ? sheet.close() : sheet.removeAttribute("open");
  sheet.classList.add("hidden");
  sheet.setAttribute("aria-hidden", "true");
}

function openAvatarCropModal(imageSrc) {
  if (!avatarCropModal || !avatarCropImage || !avatarCropContainer) return;
  if (!state.unlocked) return;
  openSheet(avatarCropModal);
  
  // 等图片加载后初始化裁剪位置
  avatarCropImage.onload = () => {
    if (!avatarCropModal.open) return;
    const containerW = avatarCropContainer.offsetWidth;
    const containerH = avatarCropContainer.offsetHeight;
    const imgW = avatarCropImage.naturalWidth;
    const imgH = avatarCropImage.naturalHeight;
    
    avatarCropState.imgW = imgW;
    avatarCropState.imgH = imgH;
    
    // 计算缩放比例，确保图片能覆盖裁剪区域
    const maskSize = 200;
    const scaleX = containerW / imgW;
    const scaleY = containerH / imgH;
    const fitScale = Math.max(scaleX, scaleY);
    const maskScale = Math.max(maskSize / imgW, maskSize / imgH);
    const scale = Math.max(maskScale, fitScale * 0.6);
    
    avatarCropState.scale = scale;
    avatarCropState.x = (containerW - imgW * scale) / 2;
    avatarCropState.y = (containerH - imgH * scale) / 2;
    
    updateCropImagePosition();
  };
  avatarCropImage.src = imageSrc;
}

function updateCropImagePosition() {
  if (!avatarCropImage) return;
  clampCropPosition();
  avatarCropImage.style.width = `${avatarCropState.imgW * avatarCropState.scale}px`;
  avatarCropImage.style.height = `${avatarCropState.imgH * avatarCropState.scale}px`;
  avatarCropImage.style.left = `${avatarCropState.x}px`;
  avatarCropImage.style.top = `${avatarCropState.y}px`;
}

function closeAvatarCropModal() {
  if (!avatarCropModal) return;
  hideSheet(avatarCropModal);
  avatarCropImage.onload = null;
  avatarCropImage.removeAttribute("src");
}

async function confirmAvatarCrop() {
  if (!avatarCropContainer || !avatarCropImage) return;
  
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const outputSize = 256;
  canvas.width = outputSize;
  canvas.height = outputSize;
  
  const containerW = avatarCropContainer.offsetWidth;
  const containerH = avatarCropContainer.offsetHeight;
  const maskSize = 200;
  const maskX = (containerW - maskSize) / 2;
  const maskY = (containerH - maskSize) / 2;
  
  // 计算裁剪区域在原图中的位置
  const imgX = (maskX - avatarCropState.x) / avatarCropState.scale;
  const imgY = (maskY - avatarCropState.y) / avatarCropState.scale;
  const imgSize = maskSize / avatarCropState.scale;
  
  ctx.drawImage(
    avatarCropImage,
    imgX, imgY, imgSize, imgSize,
    0, 0, outputSize, outputSize
  );
  
  const base64Data = canvas.toDataURL("image/png").split(",")[1];
  const token = session;
  const result = await window.vault?.saveAvatar?.(base64Data);
  if (!state.unlocked || token !== session) return;
  
  if (result?.ok) {
    state.avatarData = base64Data;
    applyAvatar(base64Data);
    showToast("头像已保存");
  } else {
    showToast(result?.error || "保存头像失败");
  }
  
  closeAvatarCropModal();
  touchActivity();
}

// 裁剪区域拖拽
// 双指捏合缩放（以容器中心为锚点）+ 双指滚动平移
avatarCropContainer?.addEventListener("wheel", (e) => {
  e.preventDefault();
  const containerW = avatarCropContainer.offsetWidth;
  const containerH = avatarCropContainer.offsetHeight;
  const minScale = Math.max(200 / avatarCropState.imgW, 200 / avatarCropState.imgH);

  if (e.ctrlKey) {
    // 捏合缩放，以容器中心为锚点
    const oldScale = avatarCropState.scale;
    const factor = e.deltaY > 0 ? 0.96 : 1.04;
    const newScale = Math.max(minScale, Math.min(5, oldScale * factor));
    const ratio = newScale / oldScale;
    const cx = containerW / 2;
    const cy = containerH / 2;
    avatarCropState.x = cx - ratio * (cx - avatarCropState.x);
    avatarCropState.y = cy - ratio * (cy - avatarCropState.y);
    avatarCropState.scale = newScale;
  } else {
    // 双指滚动平移
    avatarCropState.x -= e.deltaX;
    avatarCropState.y -= e.deltaY;
  }
  updateCropImagePosition();
}, { passive: false });

// 鼠标拖拽移动裁剪区域
avatarCropContainer?.addEventListener("mousedown", (e) => {
  avatarCropState.dragging = true;
  avatarCropState.xOnly = false;
  avatarCropState.startX = e.clientX - avatarCropState.x;
  avatarCropState.startY = e.clientY - avatarCropState.y;
});

window.addEventListener("mousemove", (e) => {
  if (!avatarCropState.dragging) return;
  avatarCropState.x = e.clientX - avatarCropState.startX;
  if (!avatarCropState.xOnly) {
    avatarCropState.y = e.clientY - avatarCropState.startY;
  }
  updateCropImagePosition();
});

window.addEventListener("mouseup", () => {
  avatarCropState.dragging = false;
  avatarCropState.xOnly = false;
});

// 三指触控拖拽（仅左右移动）
avatarCropContainer?.addEventListener("touchstart", (e) => {
  if (e.touches.length === 3) {
    e.preventDefault();
    avatarCropState.dragging = true;
    avatarCropState.xOnly = true;
    avatarCropState.startX = e.touches[0].clientX - avatarCropState.x;
  }
}, { passive: false });

avatarCropContainer?.addEventListener("touchmove", (e) => {
  if (!avatarCropState.dragging || !avatarCropState.xOnly) return;
  if (e.touches.length < 3) return;
  e.preventDefault();
  avatarCropState.x = e.touches[0].clientX - avatarCropState.startX;
  updateCropImagePosition();
}, { passive: false });

avatarCropContainer?.addEventListener("touchend", (e) => {
  if (e.touches.length === 0 && avatarCropState.xOnly) {
    avatarCropState.dragging = false;
    avatarCropState.xOnly = false;
  }
});


function getVaultPayload(options = {}) {
  const shouldTouchUpdatedAt = options.touchUpdatedAt !== false;
  return {
    version: 1,
    createdAt: state.vaultMeta?.createdAt || new Date().toISOString(),
    updatedAt: shouldTouchUpdatedAt
      ? new Date().toISOString()
      : state.vaultMeta?.updatedAt || new Date().toISOString(),
    entries: state.entries,
    settings: state.settings,
  };
}

function payloadHasMeaningfulData(payload) {
  const hasEntries = Array.isArray(payload?.entries) && payload.entries.some((entry) => entry && !entry.deletedAt);
  const hasFolders = Array.isArray(payload?.settings?.folders) && payload.settings.folders.some((folder) => folder?.id && folder?.name);
  return hasEntries || hasFolders;
}

function snapshotVaultPayload(payload = getVaultPayload()) {
  try {
    return structuredClone(payload);
  } catch {
    return JSON.parse(JSON.stringify(payload));
  }
}

function touchActivity() {
  if (!state.unlocked) return;
  clearTimeout(state.autoLockTimer);
  const autoLockMs = Number(state.settings.autoLockMinutes) * 60000;
  if (!autoLockMs) return;
  state.autoLockTimer = setTimeout(() => {
    if (state.unlocked) {
      lockVaultSilently();
    }
  }, autoLockMs);
}

function resetVaultState() {
  clearTimeout(state.autoLockTimer);
  hideShortcuts();
  copyFeedback.reset();
  copyFeedback.track();
  backupRestore.reset();
  clearCloudSyncTimer();
  state.cloudCheckBusy = false;
  state.syncBusy = false;
  state.syncError = "";
  ++session;
  clearPendingCloudUpdate();
  state.cloudSyncQueued = false;
  forgetConflict();
  review.clear();
  detailMotion?.cancel();
  closeSyncPanel();
  saveWebdavBtn.textContent = "保存配置";
  testWebdavBtn.textContent = "测试连接";
  connectionOperation = "";
  state.persistQueuedPayload = null;
  state.cloudSyncJob = state.persistJob = state.unlockSyncJob = null;
  state.renamingEntryId = state.renamingFolderId = "";
  state.contextEntryId = state.contextFolderId = "";
  cancelConfirmations();
  entryPreview.clear();
  listInteractions.reset();
  closeAllFilterMenus();
  if (state.confirmResolver) closeConfirmModal(false);
  vaultSearch.clear();
  vaultSorter.clear();
  state.activeTagFilter = state.activePriorityFilter = "";
  state.activeFilter = "全部";
  state.settings = normalizeSettings();
  toast.textContent = "";
  toast.classList.add("hidden");
  confirmModalMessage.textContent = "";
  entryFolderMoveList?.replaceChildren();
  resetRecycleBinView();
  state.folderUi = {};
  closeFolderDialog();
  folderScope.value = "*";
  filterKey = folderKey = "";
  beforeSearch = 0;
  state.justCreatedVault = false;
  state.syncConfig = { configured: false, remotePath: "/CocoDense/vault.json" };
  webdavAppPassword.value = "";
  webdavUsername.value = "";
  webdavServerUrl.value = "";
  webdavRemotePath.value = "";
  for (const field of [webdavServerUrl, webdavUsername, webdavAppPassword, webdavRemotePath, discardSyncDraft]) field.disabled = false;
  resetConnectionDraft();
  syncAdvanced.open = syncConnection.open = false;
  document.getElementById("configuredHost").textContent = "";
  document.getElementById("syncUpdated").textContent = "";
  webdavStatusText.textContent = "";
  state.unlocked = false;
  state.entries = [];
  state.activeId = "";
  state.editTags = [];
  state.vaultMeta = null;
  revision = undefined;
  staleDraft = false;
  state.readPasswordVisible = false;
  resetDetailSurface();
  sidebar.parentElement.inert = false;
  closeChangePasswordModal();
  closeAvatarCropModal();
  closeForgotPasswordModal();
  closeRecoverySettingsModal();
  closeUpdateReminder();
  changePasswordError.textContent = "";
  searchInput.value = "";
  renderEntries();
  clearForm();
  clearSensitiveInputs();
  syncEmptyDetailState();
  refreshStatusText();
  // 从磁盘重新加载头像，确保状态一致
  loadAvatar();
}

function lockVaultSilently() {
  resetVaultState();
  window.vault?.lockVault?.({ silent: true });
}

function lockVaultManually() {
  resetVaultState();
  window.vault?.lockVault?.({ silent: false });
}

function syncPriorityPicker() {
  priorityPicker?.querySelectorAll(".priority-choice").forEach((button) => {
    const active = button.dataset.priority === state.activePriority;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function syncPinnedToggle() {
  const entry = getActiveEntry();
  const pinned = Boolean(entry?.pinned);
  pinnedToggle?.setAttribute("aria-pressed", String(pinned));
  if (pinnedToggle) {
    pinnedToggle.querySelector("span:last-child").textContent = pinned ? "已置顶" : "不置顶";
  }
}

function syncPrimaryActionButton() {
  desktopUI.mode(state.detailMode, staleDraft);
  newEntryBtn.textContent = isSettingsOpen() ? "返回" : state.editing ? (staleDraft ? "另存副本" : "保存") : "新增";
}

function formatStatusTime(label, value) {
  if (!value) return `${label}：--`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return `${label}：--`;
  return `${label}：${formatStatusDate(date)}`;
}

function formatStatusDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  const options = sameYear
    ? { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }
    : { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" };
  return date.toLocaleString("zh-CN", options);
}

function isLocalVaultNewerThanSync() {
  if (!state.syncConfig?.configured) return false;
  if (typeof state.syncConfig.localPending === "boolean") return state.syncConfig.localPending;
  const localTime = Date.parse(state.vaultMeta?.updatedAt || "") || 0;
  const syncedTime = Date.parse(state.syncConfig?.lastSyncedAt || "") || 0;
  return Boolean(localTime && localTime > syncedTime);
}

function getSyncStatusMeta() {
  if (state.vaultCorrupted) {
    return { state: "error", label: "保险箱异常" };
  }
  if (state.syncConfig?.corrupted) {
    return { state: "error", label: "同步配置异常" };
  }
  if (syncRunning()) return { state: "busy", label:connectionOperation || (state.cloudCheckBusy ? "检查中" : "同步中") };
  if (state.conflict) return { state: "warn", label: state.conflict.conflicts.length + " 条待处理" };
  if (state.syncError) return { state: "error", label: "同步未完成" };
  if (!state.unlocked) {
    return { state: "warn", label: "未解锁" };
  }
  if (state.syncConfig?.pausedAfterImport) return { state: "warn", label: "同步已暂停" };
  if (!state.syncConfig?.configured) {
    return { state: "local", label: "未配置同步" };
  }
  if (state.pendingCloudUpdate) {
    return { state: "warn", label: "云端有更新" };
  }
  if (isLocalVaultNewerThanSync()) {
    return { state: "warn", label: "待同步" };
  }
  if (!state.syncConfig.lastSyncedAt) return { state: "local", label: "尚未同步" };
  return { state: "ok", label: "已同步" };
}

function syncTopSyncStatus() {
  const meta = getSyncStatusMeta();
  topSyncStatus?.setAttribute("data-sync-state", meta.state);
  const configured = canRunCloudSyncCheck();
  const busy = syncRunning();
  document.getElementById("syncDetail").textContent = state.syncError || (state.conflict
    ? "本机和云端有不同版本，请逐条选择要保留的内容。"
    : state.syncConfig.pausedAfterImport ? "导入后已暂停。核对云端账号和路径，再保存配置恢复同步。"
    : !configured ? "记录保存在这台设备上。可在设置中连接 WebDAV。"
    : state.editing ? "请先保存或退出编辑，再同步已保存的记录。"
    : state.pendingCloudUpdate ? "云端有更新。合并前会检查两端的差异。"
    : isLocalVaultNewerThanSync() ? "修改已保存在本机，等待上传到云端。"
    : meta.state === "ok" ? "上次同步已完成，可随时再次检查。" : meta.label);
  const action = document.getElementById("syncAction");
  action.classList.toggle("hidden", !configured);
  action.disabled = busy || Boolean(state.persistJob) || state.editing;
  action.textContent = state.conflict ? "查看差异" : state.syncError ? "重新同步" : "立即同步";
  saveWebdavBtn.disabled = testWebdavBtn.disabled = busy;
  for (const btn of [uploadWebdavBtn, downloadWebdavBtn, mergeWebdavBtn]) btn.disabled = busy || !configured;
  mergeWebdavBtn.textContent = action.textContent;
  mergeWebdavBtn.classList.toggle("hidden", !configured);
  syncAdvanced.classList.toggle("hidden", !configured);
  webdavStatusPill.textContent = meta.label;
  webdavStatusPill.dataset.syncState = meta.state;
  webdavStatusText.textContent = state.unlocked ? document.getElementById("syncDetail").textContent : "";
  document.getElementById("syncUpdated").textContent = configured && state.syncConfig.lastSyncedAt
    ? formatStatusTime("上次同步", state.syncConfig.lastSyncedAt) : "";
  footerStatusDot?.classList.toggle("status-dot-ok", meta.state === "ok");
  footerStatusDot?.classList.toggle("status-dot-warn", meta.state === "warn" || meta.state === "local");
  footerStatusDot?.classList.toggle("status-dot-error", meta.state === "error");
  if (topSyncText) topSyncText.textContent = meta.label;
  if (lastSyncTimeText) {
    document.getElementById("syncPreviewTime").textContent = lastSyncTimeText.textContent = state.syncConfig?.configured
      ? formatStatusTime("上次同步", state.syncConfig?.lastSyncedAt)
      : formatStatusTime("本地更新", state.vaultMeta?.updatedAt);
  }
  if (lastCheckTimeText) {
    document.getElementById("checkPreviewTime").textContent = lastCheckTimeText.textContent = state.syncConfig?.configured
      ? formatStatusTime("上次检查", state.syncConfig?.lastCheckedAt)
      : "上次检查：--";
  }
}

function setSyncBusy(isBusy) {
  state.syncBusy = Boolean(isBusy);
  refreshStatusText();
}

function clearSyncError() {
  state.syncError = "";
  refreshStatusText();
}

function markSyncChecked(result = {}) {
  const lastCheckedAt = result.lastCheckedAt || new Date().toISOString();
  state.syncConfig = {
    ...state.syncConfig,
    lastCheckedAt,
  };
}

function setSyncError(message = "同步失败") {
  state.syncError = message;
  refreshStatusText();
}

async function showDataKeySyncPrompt(result, options = {}) {
  if (!result?.needsDataKey) return false;
  const message = result.error || "同步需要数据钥匙，请到设置的数据钥匙页面输入后再试";
  setSyncError(message);
  showToast(message);
  if (options.openSettings) {
    await openSettingsView();
    if (!isSettingsOpen()) return true;
    setSettingsSection("data-key");
    requestAnimationFrame(() => dataKeyInput?.focus({ preventScroll: true }));
  }
  return true;
}

function markSyncSucceeded(result = {}) {
  const lastSyncedAt = result.lastSyncedAt || (result.localPending ? state.syncConfig.lastSyncedAt : new Date().toISOString());
  const lastCheckedAt = result.lastCheckedAt || lastSyncedAt;
  state.syncConfig = {
    ...state.syncConfig,
    lastSyncedAt,
    localPending: Boolean(result.localPending || state.cloudSyncQueued),
    lastCheckedAt,
  };
  clearSyncError();
}

function latestTimestampValue(currentValue, nextValue) {
  const currentTime = Date.parse(currentValue || "") || 0;
  const nextTime = Date.parse(nextValue || "") || 0;
  if (currentTime > nextTime) return currentValue || "";
  return nextValue || "";
}

function isSameSyncTarget(currentConfig = {}, nextConfig = {}) {
  return (
    Boolean(currentConfig.configured) === Boolean(nextConfig.configured) &&
    String(currentConfig.serverUrl || "") === String(nextConfig.serverUrl || "") &&
    String(currentConfig.username || "") === String(nextConfig.username || "") &&
    String(currentConfig.remotePath || "") === String(nextConfig.remotePath || "")
  );
}

function syncAuthSecondaryAction() {
  if (!bioBtn) return;
  bioBtn.textContent = state.vaultCorrupted || !state.hasVaultFile ? "导入备份" : "忘记密码";
}

function syncAuthBiometricAction() {
  const canUnlock = Boolean(
    state.hasVaultFile &&
      !state.vaultCorrupted &&
      state.biometricStatus.supported &&
      state.biometricStatus.configured,
  );
  biometricUnlockBtn?.classList.toggle("hidden", !canUnlock);
  if (biometricUnlockBtn) {
    biometricUnlockBtn.disabled = false;
    biometricUnlockBtn.textContent = BIOMETRIC_UNLOCK_LABEL;
  }
}

function syncAuthDataKeyField() {
  const configured = state.hasVaultFile && !state.vaultCorrupted && state.dataKeyStatus?.required;
  const canChoose = configured && state.dataKeyStatus?.remembered;
  if (!configured) manualKeyRequired = false;
  const needsDataKey = Boolean(configured && (!state.dataKeyStatus?.remembered || manualKeyRequired));
  manualAuthKey.classList.toggle("hidden", !canChoose);
  manualAuthKey.setAttribute("aria-expanded", String(manualKeyRequired));
  manualAuthKey.textContent = manualKeyRequired ? "使用本机记住的钥匙" : "手动输入数据钥匙";
  authDataKeyField?.classList.toggle("hidden", !needsDataKey);
  if (!needsDataKey && authDataKeyInput) {
    authDataKeyInput.value = "";
    setPasswordVisibility(authDataKeyInput,toggleAuthDataKey,"数据钥匙");
  }
  if (state.lockedUntil > Date.now() || authHelper.classList.contains("is-error")) return;
  authHelper.textContent = state.vaultCorrupted ? "本地保险箱文件可能损坏，请从备份文件恢复。"
    : !state.hasVaultFile ? "首次输入主密码会创建新的加密保险箱。"
    : needsDataKey ? "请同时输入主密码和数据钥匙。"
    : "输入主密码解锁。忘记密码时可使用已设置的安全问题。";
}

function hasActiveSelection() {
  return Boolean(getActiveEntry());
}

function resolveDetailMode(mode) {
  if (mode === "settings") return "settings";
  if (mode === "edit") return "edit";
  if (mode === "read" && hasActiveSelection()) return "read";
  return hasActiveSelection() ? "read" : "welcome";
}

function syncDetailSurface() {
  const mode = resolveDetailMode(state.detailMode);
  const showWelcome = mode === "welcome";
  const showRead = mode === "read";
  const showEdit = mode === "edit";
  const showSettings = mode === "settings";
  const hasSelection = hasActiveSelection();

  if (state.detailMode !== mode) cancelConfirmations();
  state.detailMode = mode;
  if (state.editing !== showEdit && state.unlocked) window.vault?.setEditorOpen?.(showEdit);
  state.editing = showEdit;
  updateAliasActions();
  syncLocateButton();

  settingsNav?.classList.toggle("hidden", !showSettings);
  settingsView?.classList.toggle("hidden", !showSettings);
  sidebar?.classList.toggle("settings-mode", showSettings);
  content?.classList.toggle("settings-mode", showSettings);
  content?.classList.toggle("empty-detail-mode", showWelcome);
  if (showSettings) desktopUI.close();
  emptyDetailState?.classList.toggle("hidden", !showWelcome);
  readView?.classList.toggle("hidden", !showRead);
  editView?.classList.toggle("hidden", !showEdit);
  cancelEditBtn?.classList.toggle("hidden", !showEdit);
  document.getElementById("detailImport").classList.toggle("hidden", !showRead);
  document.getElementById("readTitle").classList.toggle("hidden", !showRead);
  document.getElementById("viewEntryBtn").textContent = hasSelection ? "查看" : "取消";
  generatePasswordBtn?.classList.toggle("hidden", !showEdit);
  openUrlBtn?.classList.toggle("hidden", !showRead);
  deleteEntryBtn?.classList.toggle("hidden", !hasSelection || showSettings || showWelcome || showEdit);

  const active = getActiveEntry();
  favoriteEntryBtn.classList.toggle("hidden", !showRead);
  favoriteEntryBtn.setAttribute("aria-pressed", String(Boolean(active?.favorite)));
  favoriteEntryBtn.title = active?.favorite ? "取消收藏" : "收藏";
  favoriteEntryBtn.setAttribute("aria-label", favoriteEntryBtn.title);
  if (!showEdit) {
    initialDraft = null;
    staleDraft = false;
    generator.close();
  }
  if (showWelcome) updateWelcome();
  else entryPreview.clear();
  document.getElementById("draftWarning").classList.toggle("hidden", !staleDraft);
  document.getElementById("copySite").classList.toggle("hidden", !showRead);
  document.getElementById("editTitle").classList.toggle("hidden", showRead);
  document.getElementById("editTitle").textContent = showEdit
    ? active ? "编辑记录" : initialDraft?.sameSite ? "新增同站账号" : "新增记录"
    : "账号详情";
  if (showRead) {
    const {label, badge} = vaultSearch.hint(active);
    desktopUI.identity(active,badge);
    const group = getFolderName(active.folderId);
    detailModeLabel.textContent = [group, !active.alias && label !== group ? label : ""].filter(Boolean).join(" · ");
  } else {
    detailModeLabel.textContent = "";
  }
  syncTopSyncStatus();

  syncPrimaryActionButton();
  if (showSettings) {
    syncSettingsNavigation();
  }
}

function setDetailMode(mode) {
  const enteringEdit = mode === "edit" && !state.editing;
  if (enteringEdit || mode === "settings") listInteractions.reset();
  if (state.detailMode !== mode) {
    maskDraftKey();
    content.scrollTop = 0;
    showSaveError("");
    cancelConfirmations();
    copyFeedback.reset();
    if (isSettingsOpen() && state.settingsSection === "recycle-bin") resetRecycleBinView();
    if (state.detailMode === "read" && state.readPasswordVisible) leaveRecord();
  }
  state.detailMode = resolveDetailMode(mode);
  syncDetailSurface();
  syncDraftCopies();
  if (enteringEdit) (canContinueAliases() ? aliasInput : siteInput).focus({ preventScroll: true });
}

function isSettingsOpen() {
  return state.detailMode === "settings";
}

function syncSettingsModeClass() {
  syncDetailSurface();
}

function normalizeSettingsSection(section) {
  return Object.hasOwn(SETTINGS_SECTIONS, section) ? section : "security";
}

const compactSection = document.getElementById("compactSection");
for (const button of settingsNav.querySelectorAll("[data-settings-section]")) {
  compactSection.add(new Option(button.querySelector("span").textContent, button.dataset.settingsSection));
}
compactSection.onchange = () => setSettingsSection(compactSection.value);

function syncSettingsNavigation() {
  const section = normalizeSettingsSection(state.settingsSection);
  state.settingsSection = section;
  const meta = SETTINGS_SECTIONS[section];
  if (settingsSectionTitle) settingsSectionTitle.textContent = meta.title;
  if (settingsSectionHint) settingsSectionHint.textContent = meta.hint;
  if (settingsSectionInfo && settingsSectionInfoText) {
    const info = String(meta.info || "").trim();
    settingsSectionInfo.classList.toggle("hidden", !info);
    settingsSectionInfoText.textContent = info || "--";
    settingsSectionInfo.setAttribute("aria-label", info ? `查看${meta.title}说明` : "查看说明");
  }

  compactSection.value = section === "recycle-bin" ? "backup" : section;
  settingsNav?.querySelectorAll("[data-settings-section]").forEach((button) => {
    const active = button.dataset.settingsSection === compactSection.value;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });

  settingsView?.querySelectorAll("[data-settings-page]").forEach((page) => {
    page.classList.toggle("hidden", page.dataset.settingsPage !== section);
  });
  if (section === "recycle-bin" && isSettingsOpen()) {
    renderRecycleBinView();
  }
}

function setSettingsSection(section) {
  if (state.settingsSection !== section) {
    cancelConfirmations();
    maskDraftKey();
  }
  if (state.settingsSection === "recycle-bin" && section !== "recycle-bin") resetRecycleBinView();
  state.settingsSection = normalizeSettingsSection(section);
  content.scrollTop = 0;
  syncSettingsNavigation();
}

function resetDetailSurface() {
  state.readPasswordVisible = false;
  setDetailMode("welcome");
}

function syncDuration(select, value, unit) {
  // Legacy and synced durations may be absent from this version's presets.
  // A blank select must never turn into "0" when another setting changes.
  const duration = String(value);
  const other = select.querySelector("option[data-custom]");
  if (other && other.value !== duration) other.remove();
  if (![...select.options].some(option => option.value === duration)) {
    const option = new Option(duration + " " + unit, duration);
    option.dataset.custom = "";
    select.add(option,0);
  }
  select.value = duration;
}
function syncSettingsForm() {
  syncDuration(autoLockMinutes,state.settings.autoLockMinutes,"分钟");
  syncDuration(clipboardClearSeconds,state.settings.clipboardClearSeconds,"秒");
  if (cloudCheckMinutes) cloudCheckMinutes.value = String(state.settings.cloudCheckMinutes);
  if (passwordLengthSetting) passwordLengthSetting.value = String(state.settings.passwordLength);
  if (copyConfirmSetting) copyConfirmSetting.checked = Boolean(state.settings.copyConfirm);
  if (backupExportSetting) backupExportSetting.checked = Boolean(state.settings.backupBeforeExport);
  if (recycleRetentionSetting) recycleRetentionSetting.value = String(state.settings.recycleRetention || "off");
  syncSettingsNavigation();
  syncDataKeySettings();
  syncUpdateSettings();
}

function syncRecoverySettings() {
  const status = state.recoveryStatus || {};
  const configured = Boolean(status.configured);
  if (recoveryStatusText) {
    recoveryStatusText.textContent = configured
      ? "已设置，忘记主密码时可以找回。"
      : "未设置，忘记主密码时无法找回。";
  }
  if (recoveryStatusPill) {
    recoveryStatusPill.textContent = configured ? "已设置" : "未设置";
    recoveryStatusPill.classList.toggle("is-live", configured);
  }
  const questions = status.questions || [];
  if (questions[0]) recoveryQuestion1.value = questions[0];
}

function syncBiometricSettings() {
  const status = state.biometricStatus || {};
  const supported = Boolean(status.supported);
  const configured = Boolean(status.configured);
  const corrupted = Boolean(status.corrupted);
  const isMac = window.vault?.platform === "darwin";
  biometricToggleBtn?.closest(".setting-card")?.classList.toggle("hidden", !isMac && !supported);

  if (biometricStatusText) {
    biometricStatusText.textContent = !supported
      ? status.unavailableReason || (isMac ? "当前设备或系统不支持 Touch ID 解锁。" : "当前系统不支持 Touch ID识别解锁。")
      : corrupted
        ? "配置文件异常，请关闭后重新启用。"
        : configured
          ? "已启用，可在登录页使用指纹解锁。"
          : "未启用，解锁时仍需输入主密码。";
  }
  if (biometricStatusPill) {
    biometricStatusPill.textContent = configured ? "已启用" : supported ? "未启用" : "不可用";
    biometricStatusPill.classList.toggle("is-live", configured);
  }
  if (biometricToggleBtn) {
    biometricToggleBtn.disabled = !supported || !state.unlocked;
    biometricToggleBtn.textContent = configured ? "关闭 Touch ID识别" : "启用 Touch ID识别";
  }
  syncAuthBiometricAction();
}

function maskDraftKey(show = false) {
  const hasDraft = Boolean(getSecretInputValue(dataKeyInput));
  const visible = Boolean(show && hasDraft);
  dataKeyInput.type = visible ? "text" : "password";
  showDraftKey.disabled = copyDraftKey.disabled = !hasDraft;
  showDraftKey.textContent = visible ? "隐藏" : "显示";
  showDraftKey.setAttribute("aria-pressed", String(visible));
}

function syncDataKeySettings() {
  const status = state.dataKeyStatus || {};
  const supported = Boolean(status.supported);
  const remembered = Boolean(status.remembered);
  const sessionActive = Boolean(status.sessionActive);
  const corrupted = Boolean(status.corrupted);

  if (dataKeyStatusText) {
    if (!supported) {
      dataKeyStatusText.textContent = "本机暂时无法记住数据钥匙。设置后，每次解锁都需要输入。";
    } else if (corrupted) {
      dataKeyStatusText.textContent = "本机数据钥匙状态异常，请重新保存一次。";
    } else if (remembered) {
      dataKeyStatusText.textContent = "本机已记住，进入软件时会自动加载。";
    } else if (sessionActive) {
      dataKeyStatusText.textContent = "当前会话已加载，锁定后需要重新输入。";
    } else {
      dataKeyStatusText.textContent = "未设置，当前默认使用主密码保护数据。";
    }
  }
  if (dataKeyStatusPill) {
    dataKeyStatusPill.textContent = remembered ? "已记住" : sessionActive ? "会话中" : "未设置";
    dataKeyStatusPill.classList.toggle("is-live", remembered || sessionActive);
  }
  if (rememberDataKeySetting) {
    if (!getSecretInputValue(dataKeyInput) || !supported) rememberDataKeySetting.checked = remembered;
    rememberDataKeySetting.disabled = !supported;
  }
  if (
    dataKeyInput &&
    (remembered || sessionActive) &&
    (dataKeyInput.dataset.secretMasked === "true" || dataKeyInput.value === "")
  ) {
    setSecretMask(dataKeyInput);
  }
  clearDataKeyBtn.disabled = !(sessionActive || remembered || status.required);
  maskDraftKey();
  syncAuthDataKeyField();
}

function getWebdavFormConfig() {
  return {
    serverUrl: webdavServerUrl?.value.trim() || "",
    username: webdavUsername?.value.trim() || "",
    appPassword: webdavAppPassword.dataset.secretMasked === "true" ? "" : webdavAppPassword.value,
    remotePath: webdavRemotePath?.value.trim() || "/CocoDense/vault.json",
  };
}

function syncWebdavSettingsForm() {
  const config = state.syncConfig || {};
  const configured = Boolean(config.configured) && !config.pausedAfterImport;
  const host = document.getElementById("configuredHost");
  try {
    host.textContent = config.serverUrl ? new URL(config.serverUrl).host : "";
  } catch { host.textContent = ""; }
  if (connectionEdited) return;
  syncConnection.open = !configured;
  saveWebdavBtn.classList.toggle("primary-btn", !configured);
  saveWebdavBtn.classList.toggle("secondary-btn", configured);
  if (webdavServerUrl) webdavServerUrl.value = config.serverUrl || "https://dav.jianguoyun.com/dav/";
  if (webdavUsername) webdavUsername.value = config.username || "";
  if (webdavRemotePath) webdavRemotePath.value = config.remotePath || "/CocoDense/vault.json";
  const paused = Boolean(config.pausedAfterImport);
  if (webdavAppPassword) {
    if ((configured || paused) && document.activeElement !== webdavAppPassword) {
      setSecretMask(webdavAppPassword);
    } else if (!configured && !paused) {
      clearSecretMask(webdavAppPassword);
      webdavAppPassword.value = "";
    }
  }
}

function connectionFeedback(text, warning = false) {
  connectionNotice.textContent = text;
  connectionNotice.classList.toggle("hidden", !text);
  connectionNotice.classList.toggle("warning", warning);
}
function resetConnectionDraft() {
  connectionEdited = false;
  connectionRevision++;
  connectionTest = "";
  discardSyncDraft.classList.add("hidden");
  connectionFeedback("");
}

function formatDownloadBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value >= 1024 * 1024 * 1024) return `${(value / 1024 / 1024 / 1024).toFixed(2)} GB`;
  if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

function formatDownloadSpeed(downloadedBytes, elapsedMs) {
  if (!downloadedBytes || !elapsedMs) return "";
  return `${formatDownloadBytes((downloadedBytes / elapsedMs) * 1000)}/s`;
}

function getUpdateProgressLabel(stage) {
  const labels = {
    checking: "正在检查版本",
    connecting: "正在连接下载",
    downloading: "正在下载",
    downloaded: "下载完成，正在准备打开",
    opening: "正在打开安装包",
    done: "下载完成",
    error: "下载失败",
  };
  return labels[stage] || "正在下载";
}

function syncUpdateDownloadProgress() {
  const progress = state.updateDownloadProgress;
  if (!updateProgressPanel || !progress) return;

  const totalBytes = Number(progress.totalBytes) || Number(state.updateInfo?.assetSize) || 0;
  const downloadedBytes = Number(progress.downloadedBytes) || 0;
  const hasTotal = totalBytes > 0;
  const percent = progress.stage === "done"
    ? 100
    : hasTotal
      ? Math.min(100, Math.max(0, Math.round((downloadedBytes / totalBytes) * 100)))
      : 0;
  const speed = formatDownloadSpeed(downloadedBytes, Number(progress.elapsedMs) || 0);
  const sizeText = hasTotal
    ? `${formatDownloadBytes(downloadedBytes)} / ${formatDownloadBytes(totalBytes)}`
    : downloadedBytes
      ? `已下载 ${formatDownloadBytes(downloadedBytes)}`
      : "等待数据";

  updateProgressPanel.classList.remove("hidden");
  updateProgressTrack?.classList.toggle("is-indeterminate", !hasTotal && progress.stage === "downloading");
  if (updateProgressTrack) updateProgressTrack.setAttribute("aria-valuenow", String(percent));
  if (updateProgressBar) updateProgressBar.style.width = hasTotal || progress.stage === "done" ? `${percent}%` : "42%";
  if (updateProgressPercent) updateProgressPercent.textContent = hasTotal || progress.stage === "done" ? `${percent}%` : "--";
  if (updateProgressMeta) { const src = progress.source ? ` · ${progress.source}` : ""; updateProgressMeta.textContent = speed ? `${sizeText} · ${speed}${src}` : `${sizeText}${src}`; }
  if (updateProgressFile) updateProgressFile.textContent = progress.filePath || state.updateInfo?.assetName || "--";
  if (updateStatusText && state.updateDownloading) {
    updateStatusText.textContent = getUpdateProgressLabel(progress.stage);
  }
}

function syncUpdateSettings() {
  const currentVersion = state.appInfo?.version || "";
  const latestVersion = state.updateInfo?.latestVersion || "";
  const updateAvailable = Boolean(state.updateInfo?.updateAvailable);
  const notes = String(state.updateInfo?.notes || "").trim();
  if (currentVersionText) currentVersionText.textContent = currentVersion ? `v${currentVersion}` : "--";
  if (latestVersionText) latestVersionText.textContent = latestVersion ? `v${latestVersion}` : "--";
  if (downloadUpdateBtn) downloadUpdateBtn.disabled = state.updateDownloading || !updateAvailable || !state.updateInfo?.assetUrl;
  if (updateStatusPill) {
    const progressStage = state.updateDownloadProgress?.stage || "";
    const failed = progressStage === "error";
    updateStatusPill.textContent = state.updateDownloading
      ? "下载中"
      : failed
        ? "下载失败"
        : progressStage === "done"
          ? "已下载"
          : updateAvailable
            ? "有新版"
            : latestVersion
              ? "已是最新"
              : "未检查";
    updateStatusPill.classList.toggle("is-live", (updateAvailable || progressStage === "done") && !state.updateDownloading && !failed);
    updateStatusPill.classList.toggle("is-busy", Boolean(state.updateDownloading));
    updateStatusPill.classList.toggle("is-error", failed);
  }
  if (updateStatusText && !state.updateChecking && !state.updateDownloading) {
    if (state.updateDownloadProgress?.stage === "done") {
      updateStatusText.textContent = `安装包已下载：${state.updateDownloadProgress.filePath || ""}`;
    } else if (updateAvailable) {
      updateStatusText.textContent = `发现新版本 v${latestVersion}，可下载并打开安装包。`;
    } else if (latestVersion) {
      updateStatusText.textContent = "当前已经是最新版本。";
    } else {
      updateStatusText.textContent = "检查 GitHub Release 中的最新版本。";
    }
  }
  if (updateAssetText) {
    updateAssetText.textContent = state.updateInfo?.assetName
      ? `将下载：${state.updateInfo.assetName}${state.updateInfo.assetSize ? `（${formatDownloadBytes(state.updateInfo.assetSize)}）` : ""}`
      : "发现新版后，会自动选择当前系统对应的安装包。";
  }
  if (updateNotesPanel && updateNotesBody && updateNotesVersion) {
    const showNotes = updateAvailable && Boolean(notes);
    updateNotesPanel.classList.toggle("hidden", !showNotes);
    updateNotesVersion.textContent = latestVersion ? `v${latestVersion}` : "--";
    updateNotesBody.textContent = showNotes ? notes : "--";
  }
  syncUpdateDownloadProgress();
}

async function refreshAppInfo() {
  const result = await window.vault?.getAppInfo?.();
  if (result?.ok) {
    state.appInfo = {
      version: result.version || "",
      platform: result.platform || "",
      arch: result.arch || "",
    };
  }
  syncUpdateSettings();
  return state.appInfo;
}

async function checkForAppUpdates({ automatic = false } = {}) {
  const token = session;
  state.updateChecking = true;
  if (checkUpdateBtn) {
    checkUpdateBtn.disabled = true;
    checkUpdateBtn.textContent = "检查中";
  }
  if (updateStatusText) updateStatusText.textContent = "正在连接 GitHub 检查最新版本...";
  try {
    const result = await window.vault?.checkForUpdates?.();
    if (token !== session || !state.unlocked) return false;
    if (!result?.ok) {
      if (!automatic) showToast(result?.error || "检查更新失败");
      if (updateStatusText) updateStatusText.textContent = result?.error || "检查更新失败";
      return false;
    }
    state.updateInfo = result;
    if (result.updateAvailable && !shouldMuteUpdateReminder(result)) {
      showUpdateReminder(result);
    }
    if (!automatic) showToast(result.updateAvailable ? `发现新版本 v${result.latestVersion}` : "当前已经是最新版本");
    syncUpdateSettings();
    return result.updateAvailable;
  } catch {
    if (token === session && state.unlocked) {
      if (updateStatusText) updateStatusText.textContent = "检查更新失败，请稍后重试";
      if (!automatic) showToast("检查更新失败，请稍后重试");
    }
    return false;
  } finally {
    state.updateChecking = false;
    if (checkUpdateBtn) {
      checkUpdateBtn.disabled = false;
      checkUpdateBtn.textContent = "检查更新";
    }
  }
}

async function downloadAppUpdate() {
  if (!state.updateInfo?.updateAvailable) {
    const hasUpdate = await checkForAppUpdates();
    if (!hasUpdate) return;
  }
  state.updateDownloading = true;
  state.updateDownloadProgress = {
    stage: "checking",
    downloadedBytes: 0,
    totalBytes: Number(state.updateInfo?.assetSize) || 0,
  };
  if (downloadUpdateBtn) {
    downloadUpdateBtn.disabled = true;
    downloadUpdateBtn.textContent = "下载中";
    delete downloadUpdateBtn.dataset.installMode;
  }
  state.downloadedFilePath = "";
  if (cancelUpdateBtn) {
    cancelUpdateBtn.classList.remove("hidden");
    cancelUpdateBtn.disabled = false;
    cancelUpdateBtn.textContent = "取消下载";
  }
  if (updateStatusText) updateStatusText.textContent = "正在下载安装包，完成后会自动打开。";
  syncUpdateSettings();
  try {
    const result = await window.vault?.downloadUpdate?.();
    if (!result?.ok) {
      state.updateDownloadProgress = { stage: "error", error: result?.error || "下载更新失败" };
      showToast(result?.error || "下载更新失败");
      if (updateStatusText) updateStatusText.textContent = result?.error || "下载更新失败";
      syncUpdateSettings();
      return;
    }
    state.updateInfo = result;
    state.downloadedFilePath = result.filePath || "";
    const installNow = await confirmAction(`下载完成，是否立即安装？

点击确定立即安装，点击取消稍后手动安装。`);
    if (installNow) {
      const installResult = await installDownloadedUpdate(state.downloadedFilePath);
      if (!installResult) return;
    } else {
      if (downloadUpdateBtn) {
        downloadUpdateBtn.disabled = false;
        downloadUpdateBtn.textContent = "安装更新";
        downloadUpdateBtn.dataset.installMode = "true";
      }
      if (updateStatusText) updateStatusText.textContent = `安装包已下载：${result.filePath || ""}`;
      showToast('安装包已下载，点击"安装更新"即可安装');
    }
    syncUpdateSettings();
  } finally {
    state.updateDownloading = false;
    if (downloadUpdateBtn && downloadUpdateBtn.dataset?.installMode !== "true") {
      downloadUpdateBtn.textContent = "下载并打开";
      downloadUpdateBtn.disabled = false;
    }
    if (cancelUpdateBtn) {
      cancelUpdateBtn.classList.add("hidden");
      cancelUpdateBtn.textContent = "取消下载";
      cancelUpdateBtn.disabled = false;
    }
    syncUpdateSettings();
  }
}

async function openReleasePage() {
  const targetUrl = state.updateInfo?.releaseUrl || "https://github.com/kingcoco999/Coco_Dense/releases";
  const result = await window.vault?.openExternal?.(targetUrl);
  showToast(result?.ok ? "已打开发布页" : result?.error || "无法打开发布页");
}

async function installDownloadedUpdate(filePath) {
  const result = await window.vault?.installDownloaded?.(filePath);
  if (!result?.ok) {
    if (updateStatusText) updateStatusText.textContent = result?.error || "打开安装包失败";
    showToast(result?.error || "打开安装包失败");
    return false;
  }
  if (updateStatusText) updateStatusText.textContent = "正在打开安装包...";
  return true;
}

async function autoCheckForAppUpdatesAfterUnlock() {
  if (!state.unlocked || state.updateChecking || state.updateDownloading || state.updateAutoChecked) return;
  state.updateAutoChecked = true;
  await checkForAppUpdates({automatic:true});
}

function getCloudSyncIntervalMs() {
  const minutes = Number(state.settings.cloudCheckMinutes);
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return Math.max(60000, minutes * 60000);
}

function clearCloudSyncTimer() {
  clearTimeout(state.cloudCheckTimer);
  state.cloudCheckTimer = null;
}

function clearPendingCloudUpdate() {
  state.pendingCloudUpdate = false;
}

function canRunCloudSyncCheck() {
  return state.unlocked && !state.vaultCorrupted && state.syncConfig?.configured &&
    !state.syncConfig.pausedAfterImport && !state.syncConfig.corrupted;
}

function syncRunning() {
  return Boolean(state.cloudCheckBusy || state.syncBusy || state.cloudSyncJob);
}

function scheduleCloudSyncCheck() {
  clearCloudSyncTimer();
  if (!canRunCloudSyncCheck() || state.conflict) return;
  const delay = getCloudSyncIntervalMs();
  if (!delay) return;
  state.cloudCheckTimer = setTimeout(async () => {
    state.cloudCheckTimer = null;
    await runCloudSyncCheck();
    scheduleCloudSyncCheck();
  }, delay);
}

function forgetConflict() {
  const token = state.conflict?.conflictToken;
  state.conflict = null;
  review.closeConflict();
  if (token) window.vault?.cancelSyncChoice?.(token)?.catch?.(() => {});
}

function deferConflict() {
  forgetConflict();
  state.pendingCloudUpdate = true;
  clearSyncError();
  scheduleCloudSyncCheck();
  showToast("已取消，未应用选择。可在同步状态中重新检查。");
}

// All sync modes use the committed file in the main process. Never queue a
// second plaintext copy or re-submit a decision after an intervening change.
async function reconcile(mode, { manual = false, resolution, message } = {}) {
  const token = session;
  const current = () => token === session && state.unlocked;
  const config = state.syncConfig;
  const api = window.vault;
  let result;
  try {
    if (mode === "upload") {
      result = await api.uploadSync(null, config);
      if (!current()) return false;
      if (result?.remoteMissing && manual) {
        const recreate = await confirmAction("云端文件已不存在。确认在 " + config.remotePath + " 重新创建文件并上传当前保险箱吗？");
        if (!current()) return false;
        if (recreate) result = await api.uploadSync(null, config, {confirmRecreate:true});
        if (!current()) return false;
      }
      if (result?.needsMerge && !manual) mode = "sync";
    }
    if (mode === "download") result = await api.downloadSync(config, resolution);
    if (mode === "sync") result = await api.syncNow(null, config, resolution);
    if (!current()) return false;
    if (result?.needsChoice && result.conflictToken && result.conflicts?.length) {
      if (state.cloudSyncQueued || state.persistJob) {
        await api.cancelSyncChoice?.(result.conflictToken);
        return false;
      }
      state.conflict = { mode, conflictToken: result.conflictToken, conflicts: result.conflicts };
      state.pendingCloudUpdate = true;
      clearCloudSyncTimer();
      clearSyncError();
      if (manual) review.openConflict(state.conflict, result.stale);
      return false;
    }
    if (!result?.ok) {
      if (result?.needsMerge || result?.stale) state.pendingCloudUpdate = true;
      if (result?.needsDataKey) {
        await showDataKeySyncPrompt(result, {openSettings:manual});
        return false;
      }
      setSyncError(result?.error || "同步失败，本机修改已保留");
      if (manual) showToast(state.syncError);
      return false;
    }
    clearPendingCloudUpdate();
    if (result.vault && result.merged && !state.persistJob && !state.cloudSyncQueued) {
      loadVaultPayload(result.vault, {preserveView:true, revision:result.revision});
    }
    markSyncSucceeded(result);
    state.justCreatedVault = false;
    if (result.statusWarning) {
      setSyncError(result.statusWarning);
      showToast(result.statusWarning);
    } else if (manual || message) {
      showToast(result.localPending ? "已合并到本机，仍有修改待上传" : message ||
        (mode === "download" ? "已合并到本机" : "同步完成"));
    }
    return true;
  } catch {
    if (current()) {
      setSyncError("同步未完成，请检查连接后重试");
      if (manual) showToast(state.syncError);
    }
    return false;
  }
}

async function runCloudSyncCheck() {
  const token = session;
  if (!canRunCloudSyncCheck() || syncRunning() || state.persistJob || state.conflict || backupRestore.busy) return false;
  state.cloudCheckBusy = true;
  refreshStatusText();
  try {
    const remote = await window.vault.peekSync(state.syncConfig);
    if (!state.unlocked || token !== session) return false;
    if (!remote?.ok) {
      if (remote?.needsDataKey) return showDataKeySyncPrompt(remote);
      setSyncError(remote?.error || "同步检查失败");
      return false;
    }
    markSyncChecked(remote);
    if (typeof remote.localPending === "boolean") state.syncConfig.localPending = remote.localPending;
    const changed = remote.exists && (remote.remoteChanged ?? true);
    state.pendingCloudUpdate = Boolean(changed);
    if (state.persistJob || state.cloudSyncQueued || state.editing) {
      clearSyncError();
      return false;
    }
    const local = isLocalVaultNewerThanSync();
    if (!changed && !local && remote.exists) {
      clearSyncError();
      return false;
    }
    // The main process separately protects previously linked files that disappeared.
    if (!remote.exists && !local) {
      setSyncError("未找到云端文件，请核对路径后手动同步");
      return false;
    }
    return await reconcile(changed ? (local ? "sync" : "download") : "upload");
  } catch {
    if (token === session) setSyncError("同步检查失败");
    return false;
  } finally {
    if (token === session) {
      state.cloudCheckBusy = false;
      finishSync();
    }
  }
}

function finishSync() {
  setSyncBusy(false);
  scheduleCloudSyncCheck();
  if (state.cloudSyncQueued && !state.conflict) queueCloudSync();
}

async function syncChangedKey(_payload, options = {}) {
  if (!canRunCloudSyncCheck()) return false;
  const token = session;
  const ok = await queueCloudSync();
  if (token === session && state.unlocked && ok) showToast(options.successMessage || "数据钥匙已保存并同步到云端");
  return ok;
}

async function syncCloudAfterUnlock() {
  const token = session;
  if (!state.unlocked || state.unlockSyncJob) return state.unlockSyncJob || false;
  let ownsSync = false;
  state.unlockSyncJob = (async () => {
    try {
      await refreshWebdavConfig();
      if (token !== session || !canRunCloudSyncCheck() || syncRunning() || state.conflict || state.persistJob) return false;
      ownsSync = true;
      setSyncBusy(true);
      if (state.justCreatedVault && !payloadHasMeaningfulData(getVaultPayload())) {
        const remote = await window.vault.peekSync(state.syncConfig);
        if (!state.unlocked || token !== session) return false;
        if (!remote?.ok) {
          setSyncError(remote?.error || "登录后同步失败");
          return false;
        }
        if (remote.exists) return await reconcile("download", { message:"已从云端恢复数据" });
      }
      return await reconcile("sync");
    } finally {
      if (token === session) {
        state.unlockSyncJob = null;
        if (ownsSync) finishSync();
      }
    }
  })();
  return state.unlockSyncJob;
}

function queueCloudSync() {
  if (!canRunCloudSyncCheck()) return Promise.resolve(false);
  state.syncConfig.localPending = true;
  state.cloudSyncQueued = true;
  if (state.cloudSyncJob) return state.cloudSyncJob;
  if (syncRunning() || state.conflict) return Promise.resolve(false);
  const token = session;
  state.cloudSyncJob = (async () => {
    let ok = false;
    while (token === session && canRunCloudSyncCheck() && state.cloudSyncQueued && !state.conflict) {
      state.cloudSyncQueued = false;
      ok = await reconcile(state.pendingCloudUpdate ? "sync" : "upload");
    }
    return ok;
  })().finally(() => {
    if (token !== session) return;
    state.cloudSyncJob = null;
    finishSync();
  });
  refreshStatusText();
  return state.cloudSyncJob;
}

async function refreshWebdavConfig() {
  if (!state.unlocked) return;
  const token = session;
  const request = ++syncConfigRequest;
  const result = await window.vault?.getSyncConfig?.();
  if (!state.unlocked || session !== token || request !== syncConfigRequest) return;
  const config = result?.config || {};
  const nextConfig = {
    configured: Boolean(config.configured),
    localPending: config.localPending,
    pausedAfterImport: Boolean(config.pausedAfterImport),
    corrupted: Boolean(config.corrupted),
    serverUrl: config.serverUrl || "",
    username: config.username || "",
    remotePath: config.remotePath || "/CocoDense/vault.json",
    updatedAt: config.updatedAt || "",
    lastSyncedAt: config.lastSyncedAt || "",
    lastCheckedAt: config.lastCheckedAt || "",
  };
  if (isSameSyncTarget(state.syncConfig, nextConfig)) {
    nextConfig.lastSyncedAt = latestTimestampValue(state.syncConfig?.lastSyncedAt, nextConfig.lastSyncedAt);
    nextConfig.lastCheckedAt = latestTimestampValue(state.syncConfig?.lastCheckedAt, nextConfig.lastCheckedAt);
  }
  state.syncConfig = {
    ...nextConfig,
  };
  syncWebdavSettingsForm();
  scheduleCloudSyncCheck();
  refreshStatusText();
  return state.syncConfig;
}

function syncDestination(config) {
  let endpoint;
  try { endpoint = new URL(config.serverUrl); } catch { return null; }
  if (!["http:","https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) return null;
  if (!endpoint.pathname.endsWith("/")) endpoint.pathname += "/";
  return {
    serverUrl:endpoint.href, username:config.username,
    remotePath:("/" + config.remotePath).replace(/\/{2,}/g, "/"),
    // Do not put query parameters or fragments in the confirmation sheet.
    address:endpoint.origin + endpoint.pathname,
  };
}

async function configureWebdav(save) {
  if (syncRunning() || !state.unlocked || state.confirmResolver) return false;
  const token = session;
  const config = getWebdavFormConfig();
  const target = syncDestination(config);
  const saved = syncDestination(state.syncConfig);
  const paused = state.syncConfig.pausedAfterImport;
  const sameAccount = (state.syncConfig.configured || paused) && saved && target &&
    saved.serverUrl === target.serverUrl && saved.username === target.username;
  function invalid(message,field) {
    syncConnection.open = true;
    connectionFeedback(message,true);
    field.focus();
    return false;
  }
  if (!target) return invalid("请填写有效的 WebDAV 地址，账号和密码需分开填写。",webdavServerUrl);
  if (!config.username) return invalid("请填写 WebDAV 用户名",webdavUsername);
  if (!config.appPassword && !sameAccount) {
    return invalid("请填写此账号的应用密码。修改地址或账号后需重新填写。",webdavAppPassword);
  }
  if (save && (paused || !sameAccount || saved.remotePath !== target.remotePath)) {
    const version = connectionRevision;
    const current = state.syncConfig.updatedAt;
    const lines = [
      "服务器　" + target.address,
      "用户名　" + target.username,
      "远端路径　" + target.remotePath,
      "",
      connectionTest || "当前连接尚未测试。",
      paused ? "确认后将恢复自动同步，可能合并本机与云端记录。" : "保存后自动同步将使用此连接，可能合并两端记录。",
    ];
    const approved = await confirmAction(lines.join("\n"), "sync-target");
    if (!approved || !state.unlocked || token !== session || syncRunning()) return false;
    if (version !== connectionRevision || current !== state.syncConfig.updatedAt) {
      connectionFeedback("连接信息已变化，请重新核对。",true);
      return false;
    }
    if (paused) config.confirmAfterImport = true;
  }
  const btn = save ? saveWebdavBtn : testWebdavBtn;
  connectionOperation = btn.textContent = save ? "保存中" : "测试中";
  if (!save) connectionTest = "";
  const fields = [webdavServerUrl, webdavUsername, webdavAppPassword, webdavRemotePath, discardSyncDraft];
  for (const field of fields) field.disabled = true;
  connectionFeedback("");
  setSyncBusy(true);
  try {
    const result = save ? await window.vault.saveSyncConfig(config) : await window.vault.testSyncConfig(config);
    if (token !== session || !state.unlocked) return false;
    if (!result?.ok) {
      connectionFeedback(result?.error || (save ? "保存同步配置失败" : "连接失败"), true);
      return false;
    }
    if (save) {
      resetConnectionDraft();
      forgetConflict();
      clearPendingCloudUpdate();
      clearSyncError();
      await refreshWebdavConfig();
      if (token !== session) return false;
    }
    if (save) showToast("同步配置已保存");
    else {
      connectionTest = result.remoteExists === false ? "服务器已响应，未找到该远端文件。" : "连接测试通过。";
      connectionFeedback(connectionTest + "测试未更改保存的配置。", result.remoteExists === false);
    }
    touchActivity();
    return true;
  } catch {
    if (token === session) connectionFeedback(save ? "未能保存配置" : "连接失败，请稍后重试", true);
    return false;
  } finally {
    if (token === session) {
      for (const field of fields) field.disabled = false;
      btn.textContent = save ? "保存配置" : "测试连接";
      connectionOperation = "";
      finishSync();
    }
  }
}

async function manualSync(mode, resolution) {
  if (!canRunCloudSyncCheck() || syncRunning() || state.persistJob) return false;
  if (state.editing) { showToast("请先保存或退出编辑"); return false; }
  if (isSettingsOpen() && state.settingsSection === "sync") {
    const form = getWebdavFormConfig();
    if (form.appPassword || !isSameSyncTarget(state.syncConfig, {...form, configured:true})) {
      showToast("配置有变动，请先保存配置");
      return false;
    }
  }
  if (state.conflict && !resolution) {
    review.openConflict(state.conflict);
    return false;
  }
  if (resolution && resolution.conflictToken !== state.conflict?.conflictToken) return false;
  const token = session;
  state.conflict = null;
  state.cloudSyncQueued = false;
  setSyncBusy(true);
  try {
    return await reconcile(mode, { manual:true, resolution });
  } finally {
    if (token === session) { finishSync(); touchActivity(); }
  }
}

function syncDetailMode() {
  syncDetailSurface();
}

function confirmAction(message, scope = "") {
  if (!confirmModal || !confirmModalMessage) {
    return Promise.resolve(window.confirm(message));
  }
  if (state.confirmResolver) {
    state.confirmResolver(false);
    state.confirmResolver = null;
  }
  confirmModalMessage.textContent = String(message || "请确认当前操作");
  document.getElementById("confirmModalTitle").textContent = scope === "sync-target" ? "核对同步目标" : "请确认";
  confirmModal.dataset.scope = scope;
  confirmModalCancelBtn.textContent = scope === "discard" ? "继续编辑" : "取消";
  const actions = {discard:"放弃修改", "clear-records":"移至回收站", retention:"启用并永久删除", "recycle-bin":"彻底删除"};
  confirmModalConfirmBtn.textContent = actions[scope] || (scope === "sync-target" ? "保存并关联" : "确认");
  confirmModalConfirmBtn.classList.toggle("destructive", Object.hasOwn(actions, scope));
  openSheet(confirmModal);
  return new Promise((resolve) => {
    state.confirmResolver = resolve;
    state.confirmScope = scope;
    requestAnimationFrame(() => {
      if (state.confirmResolver === resolve) confirmModalCancelBtn?.focus({ preventScroll: true });
    });
  });
}

function closeConfirmModal(confirmed = false) {
  if (!confirmModal) return;
  hideSheet(confirmModal);
  const resolver = state.confirmResolver;
  state.confirmResolver = null;
  state.confirmScope = "";
  confirmModalMessage.textContent = "";
  resolver?.(Boolean(confirmed));
}

function showFormError(message) {
  changePasswordError.textContent = message;
  changePasswordError.classList.remove("hidden");
}

function clearFormError() {
  changePasswordError.textContent = "";
  changePasswordError.classList.add("hidden");
}

function openChangePasswordModal() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  changePasswordForm.reset();
  clearFormError();
  openSheet(changePasswordModal);
  currentMasterPassword.focus({ preventScroll: true });
}

function closeChangePasswordModal() {
  hideSheet(changePasswordModal);
  changePasswordForm.reset();
  clearFormError();
}

function openForgotPasswordModal() {
  if (state.vaultCorrupted) {
    showToast("本地保险箱损坏，无法找回");
    return;
  }
  forgotPasswordForm?.reset();
  forgotPasswordError.textContent = "";
  forgotPasswordError.classList.add("hidden");
  forgotPasswordForm.classList.toggle("hidden", !state.recoveryStatus.configured);
  forgotPasswordUnavailable.classList.toggle("hidden", state.recoveryStatus.configured);
  if (state.recoveryStatus.configured) {
    forgotQuestion1.textContent = state.recoveryStatus.questions?.[0] || "安全问题";
  }
  setForgotRecoveryStep("answer");
  openSheet(forgotPasswordModal);
  (state.recoveryStatus.configured ? forgotAnswer1 : closeForgotPasswordBtn).focus({ preventScroll: true });
}

function closeForgotPasswordModal() {
  hideSheet(forgotPasswordModal);
  forgotQuestion1.textContent = "";
  forgotPasswordForm.reset();
  if (forgotDataKeyInput) forgotDataKeyInput.value = "";
  setForgotRecoveryStep("answer");
  forgotPasswordError.textContent = "";
  forgotPasswordError.classList.add("hidden");
}

function showForgotPasswordError(message) {
  forgotPasswordError.textContent = message;
  forgotPasswordError.classList.remove("hidden");
}

function setForgotRecoveryStep(step = "answer") {
  const needsDataKey = step === "data-key";
  if (forgotPasswordForm) {
    forgotPasswordForm.dataset.recoveryStep = needsDataKey ? "data-key" : "answer";
  }
  forgotAnswerField?.classList.toggle("hidden", needsDataKey);
  forgotDataKeyField?.classList.toggle("hidden", !needsDataKey);
  if (forgotPasswordHelper) {
    forgotPasswordHelper.classList.toggle("is-alert", needsDataKey);
    forgotPasswordHelper.textContent = needsDataKey
      ? "重要提醒：安全问题已验证，仍需输入数据钥匙才能解锁。"
      : "先验证你设置过的安全问题答案。";
  }
  if (submitForgotPasswordBtn) {
    submitForgotPasswordBtn.textContent = "解锁";
  }
}

function openRecoverySettingsModal() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  recoverySettingsError.textContent = "";
  recoverySettingsError.classList.add("hidden");
  openSheet(recoverySettingsModal);
  recoveryQuestion1.focus({ preventScroll: true });
}

function closeRecoverySettingsModal() {
  hideSheet(recoverySettingsModal);
  recoverySettingsForm.reset();
  recoverySettingsError.textContent = "";
  recoverySettingsError.classList.add("hidden");
}

function showRecoverySettingsError(message) {
  recoverySettingsError.textContent = message;
  recoverySettingsError.classList.remove("hidden");
}

function normalizeUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

function scorePassword(value) {
  const password = String(value ?? "");
  if (!password) return { level: 0, label: "未填写" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  if (score <= 2) return { level: 1, label: "偏弱" };
  if (score <= 4) return { level: 2, label: "一般" };
  return { level: 3, label: "很强" };
}

function priorityScore(priority) {
  return PRIORITY_ORDER[priority] ?? 0;
}

function sortEntries(entries) {
  return vaultSorter.sort(state.entries, entries, state.activeFilter === "最近");
}

function loadFolderUiState() {
  try {
    const raw = window.localStorage?.getItem("coco-dense-folder-ui") || "";
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object") return {};
    const next = {};
    Object.entries(parsed).forEach(([folderId, value]) => {
      if (folderId) {
        next[folderId] = {
          collapsed: Boolean(value?.collapsed),
        };
      }
    });
    return next;
  } catch {
    return {};
  }
}

function loadUpdateReminderState() {
  try {
    const raw = window.localStorage?.getItem(UPDATE_REMINDER_STORAGE_KEY) || "";
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object") return { mutedDate: "", mutedVersion: "" };
    return {
      mutedDate: String(parsed.mutedDate || ""),
      mutedVersion: String(parsed.mutedVersion || ""),
    };
  } catch {
    return { mutedDate: "", mutedVersion: "" };
  }
}

function saveUpdateReminderState() {
  try {
    window.localStorage?.setItem(UPDATE_REMINDER_STORAGE_KEY, JSON.stringify(state.updateReminder || {}));
  } catch {
    // ignore local persistence errors
  }
}

function getTodayReminderKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function closeUpdateReminder() {
  hideSheet(updateReminderModal);
}

function shouldMuteUpdateReminder(updateInfo) {
  if (!updateInfo?.updateAvailable || !updateInfo?.latestVersion) return true;
  const reminder = state.updateReminder || {};
  return (
    reminder.mutedDate === getTodayReminderKey() &&
    reminder.mutedVersion === String(updateInfo.latestVersion || "")
  );
}

function showUpdateReminder(updateInfo) {
  if (!state.unlocked || !updateReminderModal || !updateInfo?.updateAvailable ||
      state.editing || document.querySelector("dialog[open]")) return;
  const latestVersion = String(updateInfo.latestVersion || "").trim();
  const currentVersion = String(state.appInfo?.version || "").trim();
  const notes = String(updateInfo.notes || "").trim();
  const currentEl = document.getElementById("updateReminderCurrent");
  if (currentEl) {
    currentEl.textContent = currentVersion ? `当前：v${currentVersion}` : "当前：--";
  }
  if (updateReminderVersion) {
    updateReminderVersion.textContent = latestVersion ? `新版：v${latestVersion}` : "新版：--";
  }
  if (updateReminderCopy) {
    updateReminderCopy.textContent = updateInfo.assetName ? `安装包：${updateInfo.assetName}` : "以下是本次更新内容。";
  }
  if (updateReminderNotes) {
    updateReminderNotes.textContent = notes || "本次版本暂未填写更新日志。";
  }
  openSheet(updateReminderModal);
  state.updateReminderShownVersion = latestVersion;
}

function dismissUpdateReminderToday() {
  const latestVersion = String(state.updateInfo?.latestVersion || state.updateReminderShownVersion || "").trim();
  state.updateReminder = {
    mutedDate: getTodayReminderKey(),
    mutedVersion: latestVersion,
  };
  saveUpdateReminderState();
  closeUpdateReminder();
  showToast("今天不再提醒这个版本");
}

function saveFolderUiState() {
  try {
    window.localStorage?.setItem("coco-dense-folder-ui", JSON.stringify(state.folderUi || {}));
  } catch {
    // ignore local persistence errors
  }
}

function getFolders() {
  return Array.isArray(state.settings?.folders) ? state.settings.folders : [];
}

function getFolder(folderId) {
  return getFolders().find((folder) => folder.id === folderId) || null;
}

function sortFolders(folders = getFolders()) {
  return [...folders].sort((a, b) => {
    const priorityDelta = priorityScore(normalizePriority(b.priority)) - priorityScore(normalizePriority(a.priority));
    if (priorityDelta !== 0) return priorityDelta;
    return String(a.name || "").localeCompare(String(b.name || ""), "zh-CN", {
      numeric: true,
      sensitivity: "base",
    });
  });
}

function isValidFolderId(folderId) {
  return Boolean(folderId && getFolder(folderId));
}

function getEntryFolderId(entry) {
  return isValidFolderId(entry?.folderId) ? entry.folderId : "";
}

function getFolderName(folderId) {
  return folderId ? getFolder(folderId)?.name || "分组" : "未分组";
}

function getFolderPriority(folderId) {
  return normalizePriority(getFolder(folderId)?.priority);
}

function getFolderEntryCount(folderId, entries = getVisibleEntries()) {
  return entries.filter((entry) => getEntryFolderId(entry) === folderId).length;
}

function getFolderCollapsed(folderId) {
  return Boolean(state.folderUi?.[folderId]?.collapsed);
}

function setFolderCollapsed(folderId, collapsed) {
  if (!folderId) return;
  state.folderUi = {
    ...state.folderUi,
    [folderId]: {
      ...state.folderUi?.[folderId],
      collapsed: Boolean(collapsed),
    },
  };
  saveFolderUiState();
}

function reconcileFolderUiState() {
  const next = {};
  getFolders().forEach((folder) => {
    next[folder.id] = {
      collapsed: Boolean(state.folderUi?.[folder.id]?.collapsed),
    };
  });
  state.folderUi = next;
  saveFolderUiState();
}

function findFolderByName(name, excludeId = "") {
  const needle = String(name || "").trim().toLocaleLowerCase("zh-CN");
  if (!needle) return null;
  return getFolders().find((folder) => {
    if (excludeId && folder.id === excludeId) return false;
    return String(folder.name || "").trim().toLocaleLowerCase("zh-CN") === needle;
  }) || null;
}

function getNextFolderName() {
  let index = 1;
  while (findFolderByName(`分组${index}`)) {
    index += 1;
  }
  return `分组${index}`;
}

function markFolderToggle(folderId) {
  const now = Date.now();
  const lastAt = Number(state.folderToggleAt?.[folderId] || 0);
  if (now - lastAt < 220) return false;
  state.folderToggleAt = {
    ...state.folderToggleAt,
    [folderId]: now,
  };
  return true;
}

async function setFolderPriority(folderId, priority) {
  if (!folderId) return;
  const nextPriority = normalizePriority(priority);
  const settings = normalizeSettings({
    ...state.settings,
    folders: getFolders().map((folder) =>
      folder.id === folderId ? { ...folder, priority: nextPriority, updatedAt: new Date().toISOString() } : folder,
    ),
  });
  await commitMutation(state.entries, settings);
}

function applyPriority(priority) {
  state.activePriority = Object.hasOwn(PRIORITY_ORDER, priority) ? priority : "green";
  syncPriorityPicker();
}

function hideEntryContextMenu() {
  if (!entryContextMenu) return;
  entryContextMenu.onkeydown = null;
  entryFolderMoveList?.replaceChildren();
  entryContextMenu.classList.add("hidden");
  entryContextMenu.setAttribute("aria-hidden", "true");
  state.contextEntryId = "";
}

function hideFolderContextMenu() {
  if (!folderContextMenu) return;
  folderContextMenu.onkeydown = null;
  folderContextMenu.classList.add("hidden");
  folderContextMenu.setAttribute("aria-hidden", "true");
  state.contextFolderId = "";
}

function hideSidebarContextMenu() {
  if (!sidebarContextMenu) return;
  sidebarContextMenu.onkeydown = null;
  sidebarContextMenu.classList.add("hidden");
  sidebarContextMenu.setAttribute("aria-hidden", "true");
}

function placeContextMenu(menu, x, y) {
  if (!menu) return;
  menu.classList.remove("hidden");
  menu.setAttribute("aria-hidden", "false");
  const rect = menu.getBoundingClientRect();
  const margin = 10;
  const left = Math.min(x, window.innerWidth - rect.width - margin);
  const top = Math.min(y, window.innerHeight - rect.height - margin);
  menu.style.left = `${Math.max(margin, left)}px`;
  menu.style.top = `${Math.max(margin, top)}px`;
}

function hideListMenus() {
  hideEntryContextMenu();
  hideFolderContextMenu();
  hideSidebarContextMenu();
}

function syncEntryFolderMenu(entry, container = entryFolderMoveList) {
  if (!container) return;
  container.replaceChildren();
  const create = document.createElement("button");
  create.className = "new-folder-action";
  create.type = "button";
  create.setAttribute("role", "menuitem");
  create.dataset.menuAction = "create-folder";
  create.textContent = "新建分组并移入…";
  container.appendChild(create);
  const currentFolderId = getEntryFolderId(entry);
  const options = [{ id: "", name: "移出分组" }, ...sortFolders()];
  options.forEach((folder) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.menuAction = "move-folder";
    button.setAttribute("role", "menuitem");
    button.dataset.folderId = folder.id;
    if (!folder.id) {
      button.textContent = currentFolderId ? "移出当前分组" : "当前未分组";
    } else {
      button.textContent = currentFolderId === folder.id ? `已在${folder.name}` : `移到${folder.name}`;
    }
    button.disabled = currentFolderId === folder.id;
    container.appendChild(button);
  });
}

async function showEntryContextMenu(event, entry) {
  if (!entryContextMenu || !entry || event.target.closest("input")) return;
  event.preventDefault();
  event.stopPropagation();
  const anchor = event.target.closest("[data-entry]");
  desktopUI.close();
  hideListMenus();
  state.contextEntryId = entry.id;
  const switched = await setActiveEntry(entry.id);
  if (state.contextEntryId !== entry.id) return;
  if (!switched || getActiveEntry() !== entry || !anchor?.isConnected) return hideEntryContextMenu();

  const pinLabel = entryContextMenu.querySelector('[data-menu-action="toggle-pin"] .menu-label');
  if (pinLabel) pinLabel.textContent = entry.pinned ? "取消置顶" : "置顶";
  const favoriteLabel = entryContextMenu.querySelector('[data-menu-action="toggle-favorite"] .menu-label');
  if (favoriteLabel) favoriteLabel.textContent = entry.favorite ? "取消收藏" : "收藏";
  syncEntryFolderMenu(entry);
  entryContextMenu.querySelectorAll("[data-priority]").forEach((button) => {
    button.classList.toggle("active", button.dataset.priority === normalizePriority(entry.priority));
  });
  listInteractions.open(entryContextMenu, event, anchor);
}

function showFolderContextMenu(event, folderId) {
  if (!folderContextMenu || !getFolder(folderId) || event.target.closest("input")) return;
  event.preventDefault();
  event.stopPropagation();
  desktopUI.close();
  hideListMenus();
  state.contextFolderId = folderId;
  const priority = getFolderPriority(folderId);
  folderContextMenu.querySelectorAll("[data-folder-priority]").forEach((button) => {
    button.classList.toggle("active", button.dataset.folderPriority === priority);
  });
  const anchor = event.target.closest(".folder-menu-btn") || event.target.closest("[data-folder]").querySelector(".folder-toggle");
  listInteractions.open(folderContextMenu, event, anchor);
}

function showSidebarContextMenu(event) {
  if (!sidebarContextMenu) return;
  event.preventDefault();
  event.stopPropagation();
  desktopUI.close();
  hideListMenus();
  listInteractions.open(sidebarContextMenu, event, document.getElementById("quickFolder"));
}

// Structural edits use immutable rows. A failed save must never leave a
// deletion or rename in memory for an unrelated future save to commit.
function updateRecord(entry, patch, now = new Date().toISOString()) {
  const next = {...entry, ...patch, updatedAt:now};
  window.VaultHealth.stamp(next, entry, now);
  return next;
}

async function commitMutation(entries, settings = state.settings) {
  if (!state.unlocked || state.persistJob) {
    if (state.unlocked) showToast("正在保存，请稍后重试");
    return false;
  }
  const token = session;
  const previous = {entries:state.entries, settings:state.settings};
  state.entries = entries;
  state.settings = settings;
  const body = sidebar.parentElement;
  const focused = body.contains(document.activeElement) ? document.activeElement : null;
  body.inert = true;
  try {
    const saved = await persistVault();
    if (token !== session || !state.unlocked || state.entries !== entries) return false;
    if (!saved) Object.assign(state, previous);
    renderEntries();
    if (state.detailMode === "read" && getActiveEntry()) fillForm(getActiveEntry());
    if (isSettingsOpen()) syncSettingsForm();
    refreshStatusText();
    return saved;
  } finally {
    if (token === session) {
      body.inert = false;
      if (focused?.isConnected && document.activeElement === document.body && !focused.closest(".hidden")) {
        focused.focus({preventScroll:true});
      }
    }
  }
}

async function persistContextEntry(target, patch, message) {
  if (!state.entries.includes(target)) return;
  const entries = state.entries.map(e => e === target ? updateRecord(e, patch) : e);
  if (await commitMutation(entries) && message) showToast(message);
}

function renameContextEntry(entry) {
  if (!entry) return;
  state.renamingEntryId = entry.id;
  state.activeId = entry.id;
  renderEntries();
  requestAnimationFrame(() => {
    const input = vaultList.querySelector(`[data-rename-input="${CSS.escape(entry.id)}"]`);
    input?.focus({ preventScroll: true });
    input?.select();
  });
}

async function commitInlineRename(input, options = {}) {
  const id = input?.dataset.renameInput;
  if (!id || state.renamingEntryId !== id) return;
  const entry = state.entries.find((item) => item.id === id);
  const nextName = input.value.trim();

  state.renamingEntryId = "";
  if (!entry) {
    renderEntries();
    return;
  }
  if (options.cancel) {
    renderEntries();
    return;
  }
  if (!nextName) {
    showToast("名称不能为空");
    renderEntries();
    return;
  }
  if (nextName === entry.site) {
    renderEntries();
    return;
  }

  await persistContextEntry(entry, {site:nextName}, "名称已修改");
}

const folderDialog = document.getElementById("folderDialog");
const folderNameInput = document.getElementById("newFolderName");
const folderAssignment = document.getElementById("folderAssignment");
const folderSubmit = document.getElementById("confirmNewFolder");
const folderCancel = document.getElementById("cancelNewFolder");
const folderError = document.getElementById("folderError");
let folderDraft = null;

function showFolderError(message = "") {
  folderError.textContent = message;
  folderError.classList.toggle("hidden", !message);
  folderNameInput.setAttribute("aria-invalid", String(Boolean(message)));
  if (message) {
    folderNameInput.focus();
    folderNameInput.select();
  }
}

function closeFolderDialog() {
  if (!folderDraft) return;
  folderDraft = null;
  hideSheet(folderDialog);
  folderAssignment.textContent = folderNameInput.value = "";
  showFolderError();
}

function startNewFolder(entry = null) {
  desktopUI.close();
  hideListMenus();
  if (state.editing) return showToast("请先保存或退出编辑");
  if (!canOrganizeList() || (entry && !state.entries.includes(entry))) return;
  leaveRecord();
  folderDraft = { entry, id:makeId() };
  folderSubmit.disabled = folderCancel.disabled = folderNameInput.disabled = false;
  folderAssignment.classList.toggle("hidden", !entry);
  folderAssignment.textContent = entry ? "同时将「" + (entry.alias || entry.site) + "」移到新分组。" : "";
  folderSubmit.textContent = entry ? "创建并移入" : "创建";
  folderNameInput.value = getNextFolderName();
  openSheet(folderDialog);
  folderNameInput.focus();
  folderNameInput.select();
}

folderNameInput.oninput = () => showFolderError();
folderCancel.onclick = closeFolderDialog;
folderDialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!folderSubmit.disabled) closeFolderDialog();
});
document.getElementById("folderForm").onsubmit = async event => {
  event.preventDefault();
  const draft = folderDraft;
  if (!draft || !state.unlocked || folderSubmit.disabled) return;
  const name = folderNameInput.value.trim();
  if (!name) return showFolderError("请填写分组名称");
  if (findFolderByName(name)) return showFolderError("已存在同名分组，请换一个名称");
  const {entry, id} = draft;
  if (entry && !state.entries.includes(entry)) return closeFolderDialog();
  const folder = {id, name, updatedAt:new Date().toISOString(), priority:"green"};
  const settings = normalizeSettings({...state.settings, folders:[...getFolders(), folder]});
  const previous = getEntryFolderId(entry);
  const moved = entry && updateRecord(entry,{folderId:id});
  const entries = moved ? state.entries.map(item => item === entry ? moved : item) : state.entries;
  folderSubmit.disabled = folderCancel.disabled = folderNameInput.disabled = true;
  const saved = await commitMutation(entries, settings);
  if (folderDraft !== draft || !state.unlocked) return;
  folderSubmit.disabled = folderCancel.disabled = folderNameInput.disabled = false;
  if (!saved) return showFolderError("未能保存，请重试");
  closeFolderDialog();
  if (moved) {
    listInteractions.notify("已移至「" + name + "」", () => moveEntryToFolder(moved,previous,true));
  } else {
    const target = recordList.show(recordList.model.byFolder.get(id));
    target?.querySelector(".folder-toggle")?.focus({preventScroll:true});
    showToast("已创建分组「" + name + "」");
  }
  touchActivity();
};

async function moveEntryToFolder(entry, folderId, undo = false) {
  hideEntryContextMenu();
  if (!canOrganizeList() || !entry || entry.deletedAt || !state.entries.includes(entry) ||
      (folderId !== "" && !isValidFolderId(folderId))) {
    if (state.unlocked) showToast("记录或分组已变化，请重新选择");
    return;
  }
  const previous = getEntryFolderId(entry);
  if (folderId === previous) return;
  const moved = updateRecord(entry, {folderId});
  const entries = state.entries.map(item => item === entry ? moved : item);
  if (!await commitMutation(entries) || !state.entries.includes(moved)) return;
  touchActivity();
  if (undo) showToast("已撤销移动");
  else listInteractions.notify(folderId ? "已移至「" + getFolderName(folderId) + "」" : "已移出分组",
    () => moveEntryToFolder(moved, previous, true));
}

function renameContextFolder(folderId) {
  const folder = getFolder(folderId);
  if (!folder) return;
  resetFilters();
  state.renamingFolderId = folder.id;
  renderEntries();
  requestAnimationFrame(() => {
    const input = vaultList.querySelector(`[data-folder-rename-input="${CSS.escape(folder.id)}"]`);
    if (!input) return;
    input.focus({ preventScroll: true });
    const length = input.value.length;
    if (typeof input.setSelectionRange === "function") {
      input.setSelectionRange(length, length);
    }
  });
}

async function commitFolderRename(input, options = {}) {
  const folderId = input?.dataset.folderRenameInput;
  if (!folderId || state.renamingFolderId !== folderId) return;
  const nextName = input.value.trim();

  state.renamingFolderId = "";
  if (options.cancel) {
    renderEntries();
    return;
  }
  if (!nextName) {
    showToast("分组名称不能为空");
    renderEntries();
    return;
  }
  if (findFolderByName(nextName, folderId)) {
    showToast("已存在同名分组");
    renderEntries();
    return;
  }

  const folder = getFolder(folderId);
  if (!folder) {
    renderEntries();
    return;
  }
  if (nextName === folder.name) {
    renderEntries();
    return;
  }

  const settings = normalizeSettings({
    ...state.settings,
    folders: getFolders().map((item) =>
      item.id === folderId ? { ...item, name: nextName, updatedAt: new Date().toISOString() } : item,
    ),
  });
  await commitMutation(state.entries, settings);
}

async function deleteContextFolder(folderId) {
  const folder = getFolder(folderId);
  if (!folder) return;
  const movedCount = state.entries.filter((entry) => entry.folderId === folderId && !entry.deletedAt).length;
  const confirmed = await confirmAction(
    movedCount
      ? `删除分组「${folder.name}」后，${movedCount} 条记录会移到未分组，确定继续吗？`
      : `确定删除空分组「${folder.name}」吗？`,
  );
  if (!confirmed || !state.unlocked || getFolder(folderId) !== folder) return;
  const settings = normalizeSettings({...state.settings, folders:getFolders().filter(item => item.id !== folderId)});
  const entries = state.entries.map(entry =>
    entry.folderId === folderId ? updateRecord(entry, {folderId:""}) : entry);
  hideFolderContextMenu();
  if (await commitMutation(entries, settings)) reconcileFolderUiState();
}

function syncPasswordStrength() {
  if (!entryPasswordStrength) return;
  const result = scorePassword(entryPasswordInput.value);
  entryPasswordStrength.dataset.level = String(result.level);
  entryPasswordStrength.querySelector(".strength-text").textContent = `密码强度：${result.label}`;
}

async function refreshRecoveryStatus() {
  const status = await window.vault?.getRecoveryStatus?.();
  state.recoveryStatus = {
    configured: Boolean(status?.configured),
    corrupted: Boolean(status?.corrupted),
    questions: Array.isArray(status?.questions) ? status.questions : [],
    updatedAt: status?.updatedAt || "",
  };
  syncRecoverySettings();
  return state.recoveryStatus;
}

async function refreshBiometricStatus() {
  const status = await window.vault?.getBiometricStatus?.();
  state.biometricStatus = {
    supported: Boolean(status?.supported),
    configured: Boolean(status?.configured),
    corrupted: Boolean(status?.corrupted),
    updatedAt: status?.updatedAt || "",
    unavailableReason: status?.unavailableReason || "",
  };
  syncBiometricSettings();
  return state.biometricStatus;
}

async function refreshDataKeyStatus() {
  const status = await window.vault?.getDataKeyStatus?.();
  state.dataKeyStatus = {
    supported: Boolean(status?.supported),
    remembered: Boolean(status?.remembered),
    sessionActive: Boolean(status?.sessionActive),
    required: Boolean(status?.required),
    corrupted: Boolean(status?.corrupted),
    updatedAt: status?.updatedAt || "",
    unavailableReason: status?.unavailableReason || "",
  };
  syncDataKeySettings();
  return state.dataKeyStatus;
}

async function saveDataKeySettings() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  const dataKey = getSecretInputValue(dataKeyInput);
  if (!dataKey) {
    showToast(dataKeyInput?.dataset.secretMasked === "true" ? "如需修改数据钥匙，请输入新的数据钥匙" : "请输入数据钥匙");
    dataKeyInput?.focus();
    return;
  }

  maskDraftKey();
  const token = session;
  const remember = rememberDataKeySetting.checked;
  const effect = remember ? "本机会记住新钥匙。" : "每次解锁都需要输入这把钥匙。";
  const approved = await confirmAction("保存前会自动备份本机保险箱。" + effect +
    "\n请确认已在保险箱以外保管好新钥匙。", "save-key");
  if (!approved || token !== session || !state.unlocked || getSecretInputValue(dataKeyInput) !== dataKey) return;
  saveDataKeyBtn.disabled = true;
  saveDataKeyBtn.textContent = "正在保存";
  const result = await window.vault?.saveDataKey?.(dataKey, remember);
  saveDataKeyBtn.disabled = false;
  saveDataKeyBtn.textContent = "保存数据钥匙";
  if (token !== session || !state.unlocked) return;
  if (!result?.ok) {
    showToast(result?.error || "保存数据钥匙失败");
    return;
  }
  state.dataKeyStatus = {
    supported: Boolean(result.status?.supported),
    remembered: Boolean(result.status?.remembered),
    sessionActive: Boolean(result.status?.sessionActive),
    required: Boolean(result.status?.required),
    corrupted: Boolean(result.status?.corrupted),
    updatedAt: result.status?.updatedAt || "",
    unavailableReason: result.status?.unavailableReason || "",
  };
  if (result.vault) {
    loadVaultPayload(result.vault, { preserveView: true, revision:result.revision });
  }
  setSecretMask(dataKeyInput);
  syncDataKeySettings();
  if (result.vault && state.syncConfig?.configured) {
    await syncChangedKey(result.vault);
  } else {
    showToast(state.dataKeyStatus.remembered ? "数据钥匙已保存到本机" : "数据钥匙已在当前会话加载");
  }
  touchActivity();
}

async function generateDataKeySettings() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  const token = session;
  if (getSecretInputValue(dataKeyInput)) {
    maskDraftKey();
    if (!await confirmAction("生成新钥匙会替换尚未保存的输入，确定继续吗？","generate-key") ||
        session !== token || !state.unlocked) return;
  }
  const result = await window.vault?.generateDataKey?.();
  if (token !== session || !state.unlocked) return;
  if (!result?.ok) {
    showToast(result?.error || "生成数据钥匙失败");
    return;
  }
  if (dataKeyInput) {
    clearSecretMask(dataKeyInput);
    dataKeyInput.value = result.dataKey || "";
  }
  state.dataKeyStatus = {
    supported: Boolean(result.status?.supported),
    remembered: Boolean(result.status?.remembered),
    sessionActive: Boolean(result.status?.sessionActive),
    required: Boolean(result.status?.required),
    corrupted: Boolean(result.status?.corrupted),
    updatedAt: result.status?.updatedAt || "",
    unavailableReason: result.status?.unavailableReason || "",
  };
  syncDataKeySettings();
  showToast("已生成数据钥匙，尚未保存");
  touchActivity();
}

async function clearDataKeySettings() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  if (!(await confirmAction("清空后将取消数据钥匙保护，并尝试同步到已关联的云端。确定继续吗？"))) {
    return;
  }
  const token = session;
  const result = await window.vault?.clearDataKey?.();
  if (token !== session || !state.unlocked) return;
  if (!result?.ok) {
    showToast(result?.error || "清除数据钥匙失败");
    return;
  }
  if (dataKeyInput) {
    clearSecretMask(dataKeyInput);
    dataKeyInput.value = "";
  }
  state.dataKeyStatus = {
    supported: Boolean(result.status?.supported),
    remembered: Boolean(result.status?.remembered),
    sessionActive: Boolean(result.status?.sessionActive),
    required: Boolean(result.status?.required),
    corrupted: Boolean(result.status?.corrupted),
    updatedAt: result.status?.updatedAt || "",
    unavailableReason: result.status?.unavailableReason || "",
  };
  if (result.vault) {
    loadVaultPayload(result.vault, { preserveView: true, revision:result.revision });
  }
  syncDataKeySettings();
  if (result.vault && state.syncConfig?.configured) {
    await syncChangedKey(result.vault, {
      successMessage: "已清除数据钥匙并同步到云端",
      failureMessage: "数据钥匙已清除，但上传云端失败",
    });
  } else {
    showToast("已清除数据钥匙");
  }
  touchActivity();
}

async function toggleRememberDataKeySetting() {
  if (!rememberDataKeySetting) return;
  if (getSecretInputValue(dataKeyInput)) {
    showToast("记住选项会在保存新钥匙时生效");
    return;
  }
  const shouldRemember = rememberDataKeySetting.checked;
  const previousChecked = !shouldRemember;

  if (!shouldRemember && !state.dataKeyStatus?.remembered) {
    return;
  }
  if (shouldRemember && !state.dataKeyStatus?.sessionActive && !state.dataKeyStatus?.remembered) {
    rememberDataKeySetting.checked = false;
    showToast("请先保存数据钥匙，再开启本机记住");
    return;
  }

  rememberDataKeySetting.disabled = true;
  const token = session;
  const result = await window.vault?.setDataKeyRemembered?.(shouldRemember);
  rememberDataKeySetting.disabled = false;
  if (token !== session || !state.unlocked) return;
  if (!result?.ok) {
    rememberDataKeySetting.checked = previousChecked;
    showToast(result?.error || "更新本机记住状态失败");
    syncDataKeySettings();
    return;
  }

  state.dataKeyStatus = {
    supported: Boolean(result.status?.supported),
    remembered: Boolean(result.status?.remembered),
    sessionActive: Boolean(result.status?.sessionActive),
    required: Boolean(result.status?.required),
    corrupted: Boolean(result.status?.corrupted),
    updatedAt: result.status?.updatedAt || "",
    unavailableReason: result.status?.unavailableReason || "",
  };
  syncDataKeySettings();
  showToast(shouldRemember ? "已开启本机记住" : "已关闭本机记住");
  touchActivity();
}

async function saveRecoverySettings(event) {
  event?.preventDefault();
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  const questions = [recoveryQuestion1.value];
  const answers = [recoveryAnswer1.value];
  if (!answers[0].trim()) {
    showRecoverySettingsError("请填写答案");
    return;
  }

  saveRecoveryBtn.disabled = true;
  saveRecoveryBtn.textContent = "正在保存";
  const result = await window.vault?.setupRecovery?.(questions, answers);
  saveRecoveryBtn.disabled = false;
  saveRecoveryBtn.textContent = "保存";
  if (!result?.ok) {
    showRecoverySettingsError(result?.error || "安全问题保存失败");
    return;
  }

  recoveryAnswer1.value = "";
  state.recoveryStatus = {
    configured: Boolean(result.status?.configured),
    corrupted: Boolean(result.status?.corrupted),
    questions: Array.isArray(result.status?.questions) ? result.status.questions : [],
    updatedAt: result.status?.updatedAt || "",
  };
  syncRecoverySettings();
  closeRecoverySettingsModal();
  showToast("安全问题已保存");
  touchActivity();
}

async function recoverAndUnlock(event) {
  event?.preventDefault();
  const step = forgotPasswordForm?.dataset.recoveryStep || "answer";
  const answers = [forgotAnswer1.value];
  const dataKey = forgotDataKeyInput?.value.trim() || "";
  if (step === "answer") {
    if (!answers[0].trim()) {
      showForgotPasswordError("请填写答案");
      return;
    }
  } else if (!dataKey) {
    showForgotPasswordError("请输入数据钥匙");
    forgotDataKeyInput?.focus();
    return;
  }

  submitForgotPasswordBtn.disabled = true;
  submitForgotPasswordBtn.textContent = "解锁中";
  const result = await window.vault?.recoverWithAnswers?.(answers, dataKey);
  submitForgotPasswordBtn.disabled = false;
  submitForgotPasswordBtn.textContent = "解锁";
  if (!result?.ok) {
    if (result?.needsDataKey) {
      forgotPasswordError.textContent = "";
      forgotPasswordError.classList.add("hidden");
      setForgotRecoveryStep("data-key");
      requestAnimationFrame(() => forgotDataKeyInput?.focus({ preventScroll: true }));
      return;
    }
    showForgotPasswordError(result?.error || "验证失败");
    return;
  }

  closeForgotPasswordModal();
  masterPassword.value = "";
  await window.vault?.showVault?.();
  showToast("已通过安全问题解锁");
  touchActivity();
}

async function unlockWithBiometric() {
  if (state.vaultCorrupted) {
    showToast("本地保险箱损坏，请先导入备份");
    return;
  }

  biometricUnlockBtn.disabled = true;
  biometricUnlockBtn.textContent = BIOMETRIC_UNLOCK_PENDING_LABEL;
  const result = await window.vault?.unlockWithBiometric?.();
  biometricUnlockBtn.disabled = false;
  biometricUnlockBtn.textContent = BIOMETRIC_UNLOCK_LABEL;
  if (!result?.ok) {
    showToast(result?.error || "指纹解锁失败");
    return;
  }


  biometricUnlockBtn.textContent = BIOMETRIC_OPENING_LABEL;
  await window.vault?.showVault?.();
  showToast("已通过 Touch ID 解锁");
  touchActivity();
}

async function toggleBiometricUnlock() {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  if (!state.biometricStatus.supported) {
    showToast(state.biometricStatus.unavailableReason || "当前设备不支持 Touch ID");
    return;
  }

  biometricToggleBtn.disabled = true;
  biometricToggleBtn.textContent = state.biometricStatus.configured ? "关闭中" : "启用中";
  const result = state.biometricStatus.configured
    ? await window.vault?.disableBiometric?.()
    : await window.vault?.enableBiometric?.();
  biometricToggleBtn.disabled = false;
  if (!result?.ok) {
    biometricToggleBtn.textContent = state.biometricStatus.configured ? "关闭 Touch ID" : "启用 Touch ID";
    showToast(result?.error || "Touch ID 设置失败");
    return;
  }

  state.biometricStatus = {
    supported: Boolean(result.status?.supported),
    configured: Boolean(result.status?.configured),
    corrupted: Boolean(result.status?.corrupted),
    updatedAt: result.status?.updatedAt || "",
    unavailableReason: result.status?.unavailableReason || "",
  };
  syncBiometricSettings();
  showToast(state.biometricStatus.configured ? "已启用 Touch ID" : "已关闭 Touch ID");
  touchActivity();
}
const backupRestore = window.createBackupRestore({ notify:showToast, setupRecovery:openRecoverySettingsModal });
function importVaultFromFile() {
  if (state.editing || state.persistJob || syncRunning()) {
    showToast("请先完成编辑或等待同步结束");
    return;
  }
  leaveRecord();
  backupRestore.choose();
}
async function persistVault(payload = getVaultPayload()) {
  const token = session;
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return false;
  }
  state.persistQueuedPayload = snapshotVaultPayload(payload);
  if (state.persistJob) return state.persistJob;
  state.persistJob = (async () => {
    let lastResult = false;
    try {
      while (state.unlocked && token === session && state.persistQueuedPayload) {
        const payload = state.persistQueuedPayload;
        state.persistQueuedPayload = null;
        let result;
        try { result = await window.vault?.saveVault?.(payload, revision); }
        catch { result = null; }
        if (!state.unlocked || token !== session) return false;
        if (!result?.ok) {
          if (result?.stale && result.vault) {
            state.persistQueuedPayload = null;
            loadVaultPayload(result.vault, {preserveView:true, revision:result.revision, stale:true});
            showToast("保存前版本已变化，已载入最新内容");
            return false;
          }
          showToast(result?.error || "保存失败");
          lastResult = false;
          continue;
        }
        revision = result.revision ?? revision;
        state.vaultMeta = {
          createdAt: payload.createdAt,
          updatedAt: payload.updatedAt,
        };
        state.hasVaultFile = true;
        forgetConflict();
        refreshStatusText();
        // Resolve local saves independently of an offline or slow remote.
        queueCloudSync();
        lastResult = true;
      }
      return lastResult;
    } finally {
      if (token === session) {
        state.persistJob = null;
        syncTopSyncStatus();
        if (state.persistQueuedPayload) persistVault();
      }
    }
  })();
  return state.persistJob;
}

async function changeMasterPassword(event) {
  event?.preventDefault();
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }

  const currentPassword = currentMasterPassword.value;
  const nextPassword = nextMasterPassword.value;
  if (!nextPassword.trim()) {
    showFormError("新主密码不能为空");
    nextMasterPassword.focus();
    return;
  }

  const confirmPassword = confirmMasterPassword.value;
  if (nextPassword !== confirmPassword) {
    showFormError("两次新密码不一致");
    confirmMasterPassword.focus();
    return;
  }
  clearFormError();
  submitPasswordChangeBtn.disabled = true;
  submitPasswordChangeBtn.textContent = "正在保存";
  const token = session;
  const result = await window.vault?.changePassword?.(currentPassword, nextPassword);
  submitPasswordChangeBtn.disabled = false;
  submitPasswordChangeBtn.textContent = "保存新密码";
  if (token !== session || !state.unlocked) return;
  if (!result?.ok) {
    showFormError(result?.error || "修改主密码失败");
    return;
  }

  if (result.vault) {
    loadVaultPayload(result.vault, { revision:result.revision });
  }
  await queueCloudSync();
  if (token !== session || !state.unlocked) return;
  state.recoveryStatus = { configured: false, corrupted: false, questions: [], updatedAt: "" };
  syncRecoverySettings();
  closeChangePasswordModal();
  backupRestore.complete(result, true);
  touchActivity();
}

function loadVaultPayload(payload, options = {}) {
  listInteractions.reset();
  desktopUI.close();
  closeFolderDialog();
  state.renamingEntryId = state.renamingFolderId = "";
  if (["retention","clear-records","save-key","generate-key","sync-target"].includes(state.confirmScope)) closeConfirmModal(false);
  if (state.conflict) forgetConflict();
  desktopUI.collapseFields();
  if (options.preserveView) review.closeHealth();
  else review.resetHealth();
  review.accounts.close();
  generator.close();
  hideEditorPassword();
  leaveRecord();
  const preserveView = Boolean(options.preserveView);
  const previousMode = state.detailMode;
  const activeInResults = recordList.model?.byId.has(state.activeId);
  revision = options.revision;
  const original = getActiveEntry();
  const keepDraft = preserveView && state.editing && (!original || options.stale || hasUnsavedEntryChanges());
  const draftPinned = pinnedToggle.getAttribute("aria-pressed") === "true";
  const draftTags = [...state.editTags];
  const draftPriority = state.activePriority;
  const previousActiveId = state.activeId;
  const previousSettingsSection = state.settingsSection;
  clearPendingCloudUpdate();
  state.syncError = "";
  if (!preserveView) {
    resetDetailSurface();
  }
  if (!preserveView) {
    state.folderUi = loadFolderUiState();
    resetFilters();
  }
  vaultSearch.clear();
  vaultSorter.clear();
  state.entries = Array.isArray(payload?.entries) ? payload.entries.map(normalizeEntry) : [];
  state.settings = normalizeSettings(payload?.settings);
  const unpurged = state.entries;
  state.entries = retainEntries(unpurged, state.settings);
  if (!preserveView || !state.entries.some(e => returnId === e.id && !e.deletedAt)) returnId = "";
  const purgedCount = unpurged.length - state.entries.length;
  reconcileFolderUiState();
  state.vaultMeta = {
    createdAt: payload?.createdAt || new Date().toISOString(),
    updatedAt: payload?.updatedAt || new Date().toISOString(),
  };
  const activeEntryStillExists = state.entries.some((entry) => entry.id === previousActiveId && !entry.deletedAt);
  state.activeId = preserveView && activeEntryStillExists ? previousActiveId : "";
  applyPriority("green");
  syncSettingsForm();
  renderEntries({receivedUpdate:preserveView && activeInResults});
  if (keepDraft) {
    const current = getActiveEntry();
    if (original && (!current || options.stale ||
        JSON.stringify(buildComparableEntrySnapshot(current)) !== JSON.stringify(buildComparableEntrySnapshot(original)))) {
      staleDraft = true;
    }
    pinnedToggle.setAttribute("aria-pressed", String(draftPinned));
    pinnedToggle.querySelector("span:last-child").textContent = draftPinned ? "已置顶" : "不置顶";
    state.editTags = draftTags;
    state.activePriority = draftPriority;
    syncPriorityPicker();
    renderTagPreview();
    setDetailMode("edit");
    showToast("同步已完成，当前草稿已保留，请核对后再保存");
  } else if (preserveView && previousMode === "settings") {
    setDetailMode("settings");
    setSettingsSection(previousSettingsSection);
  } else if (preserveView && state.activeId) {
    fillForm(getActiveEntry());
    setDetailMode(previousMode === "edit" ? "edit" : "read");
  } else {
    clearForm(returnId);
  }
  refreshStatusText();
  refreshRecoveryStatus();
  refreshBiometricStatus();
  refreshDataKeyStatus();
  refreshWebdavConfig();
  touchActivity();
  if (purgedCount > 0 && state.unlocked) {
    const token = session;
    const pending = state.entries;
    queueMicrotask(async () => {
      if (token !== session || state.entries !== pending) return;
      if (await persistVault()) showToast(`已自动清理 ${purgedCount} 条过期回收站记录`);
      else if (token === session && state.entries === pending) {
        state.entries = unpurged;
        renderEntries();
        if (isSettingsOpen() && state.settingsSection === "recycle-bin") renderRecycleBinView();
      }
    });
  }
}

async function initAuthState() {
  const token = session;
  const status = await window.vault?.getStatus?.();
  if (token !== session) return;
  applyAuthStatus(status);
  await Promise.all([refreshRecoveryStatus(), loadAvatar(), refreshBiometricStatus(),
    refreshDataKeyStatus(), refreshWebdavConfig()]);
  if (token === session) refreshStatusText();
}

function shouldShowEmptyFolders(query) {
  return !query && !state.activeTagFilter && !state.activePriorityFilter && state.activeFilter === "全部";
}

function createSiteHeader(row) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "site-heading";
  button.setAttribute("aria-expanded", String(!row.collapsed));
  const icon = document.createElement("span");
  icon.className = "folder-chevron";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "›";
  const name = document.createElement("strong");
  name.textContent = row.title;
  desktopUI.highlight(name);
  const count = document.createElement("span");
  count.textContent = row.count + " 个账号";
  button.append(icon, name, count);
  button.onclick = () => {
    const index = Number(button.dataset.row);
    if (row.collapsed) foldedSites.delete(row.members);
    else foldedSites.add(row.members);
    renderEntries({searchChanged:true, keepScroll:true});
    recordList.show(index)?.focus({preventScroll:true});
  };
  return button;
}

function createEntryNode(entry, flat, folder, grouped) {
  const priority = normalizePriority(entry.priority);
  const isRenaming = state.renamingEntryId === entry.id;
  const isNested = !flat && Boolean(folder);
  const button = document.createElement("div");
  button.tabIndex = isRenaming ? -1 : 0;
  button.className = `vault-item${entry.id === state.activeId ? " active" : ""}${isNested ? " vault-item-nested" : ""}`;
  button.setAttribute("role", "listitem");
  button.setAttribute("aria-current", String(entry.id === state.activeId));
  button.dataset.entry = entry.id;
  const row = document.createElement(isRenaming ? "div" : "button");
  if (!isRenaming) { row.type = "button"; row.tabIndex = -1; }
  row.className = "vault-item-row";

  const dot = document.createElement("span");
  dot.className = `priority-dot ${priority}`;

  const itemMain = document.createElement("div");
  itemMain.className = "item-main";

  const { label, account, badge } = vaultSearch.hint(entry);
  const distinct = grouped || Boolean(entry.alias || vaultSearch.siteMembers(entry));
  if (isRenaming) {
    const renameInput = document.createElement("input");
    renameInput.className = "rename-input";
    renameInput.dataset.renameInput = entry.id;
    renameInput.value = entry.site || "";
    renameInput.setAttribute("aria-label", "修改名称");
    itemMain.appendChild(renameInput);
  } else {
    const heading = document.createElement("div");
    heading.className = "item-title";
    const strong = document.createElement("strong");
    strong.textContent = grouped ? (label || "待补用途") : entry.site || "未命名";
    desktopUI.highlight(strong);
    if (grouped && label) strong.className = "item-alias";
    if (label && !entry.alias) heading.classList.add("suggested");
    heading.append(strong);
    if (label && !grouped && (distinct || flat)) {
      const alias = document.createElement("span");
      alias.className = "item-alias";
      alias.textContent = label;
      desktopUI.highlight(alias);
      heading.append(alias);
    }
    itemMain.append(heading);
  }
  const hint = document.createElement("span");
  hint.className = "item-hint";
  const context = folder?.name || "未分组";
  const tags = parseTags(entry.tags).join(" · ");
  const subtitle = (distinct || flat ? account || tags : tags || account) || "无标签";
  hint.textContent = [subtitle, flat && context !== label ? context : ""].filter(Boolean).join(" · ");
  desktopUI.highlight(hint);
  itemMain.append(hint);
  row.append(dot, itemMain);
  if (grouped) {
    button.setAttribute("aria-label", [entry.site, label || "待补用途", hint.textContent].join("，"));
  }
  if (badge) {
    const number = document.createElement("span");
    number.className = "item-number";
    number.textContent = badge;
    row.append(number);
    button.setAttribute("aria-label", [entry.site, label, account, "编号 " + badge, entry.pinned ? "置顶" : ""].filter(Boolean).join("，"));
  }
  const priorityLabel = {red:"红色",yellow:"黄色",blue:"蓝色",green:"绿色"}[priority];
  dot.setAttribute("aria-label", priorityLabel + "优先级");
  button.title = [entry.site, label, badge, hint.textContent, subtitle !== account ? account : "",
    entry.pinned ? "已置顶" : "", entry.favorite ? "已收藏" : "", priorityLabel + "优先级"].filter(Boolean).join(" · ");
  for (const [property, icon] of [["pinned","pin"],["favorite","star"]]) {
    if (!entry[property]) continue;
    const flag = desktopUI.icon(icon);
    flag.classList.add("item-" + property);
    row.append(flag);
  }
  button.append(row);
  if (!isRenaming) {
    row.setAttribute("aria-label",button.getAttribute("aria-label") || button.title);
    button.append(entryPreview.listActions(entry));
  }
  button.addEventListener("click", async () => {
    if (state.renamingEntryId) return;
    await setActiveEntry(entry.id);
  });
  button.addEventListener("keydown", event => {
    if (event.target === button && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      button.click();
    }
  });
  button.addEventListener("contextmenu", (event) => {
    showEntryContextMenu(event, entry);
  });
  const renameInput = button.querySelector(".rename-input");
  renameInput?.addEventListener("click", (event) => event.stopPropagation());
  renameInput?.addEventListener("pointerdown", (event) => event.stopPropagation());
  renameInput?.addEventListener("blur", () => {
    commitInlineRename(renameInput);
  });
  renameInput?.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      renameInput.blur();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      commitInlineRename(renameInput, { cancel: true });
    }
  });
  return button;
}

function createFolderNode(folder, entries) {
  const folderId = folder?.id || "";
  if (!folderId) return null;
  const isCollapsed = getFolderCollapsed(folderId);
  const isRenaming = state.renamingFolderId === folderId;
  const wrapper = document.createElement("div");
  wrapper.className = `folder-item${isCollapsed ? " collapsed" : ""}`;
  wrapper.dataset.folder = folderId;
  wrapper.setAttribute("role", "listitem");
  wrapper.setAttribute("aria-expanded", String(!isCollapsed));

  const row = document.createElement("div");
  row.className = "folder-toggle";
  row.tabIndex = isRenaming ? -1 : 0;
  row.setAttribute("role", "button");
  row.setAttribute("aria-expanded", String(!isCollapsed));

  const chevron = document.createElement("span");
  chevron.className = "folder-chevron";
  chevron.textContent = "›";

  const priority = document.createElement("span");
  priority.className = `priority-dot ${normalizePriority(folder.priority)}`;
  priority.setAttribute("aria-hidden", "true");

  const main = document.createElement("span");
  main.className = "folder-main";

  const nameWrap = document.createElement("span");
  nameWrap.className = "folder-name-wrap";

  if (isRenaming) {
    const input = document.createElement("input");
    input.className = "folder-rename-input";
    input.dataset.folderRenameInput = folderId;
    input.value = folder.name || "";
    input.setAttribute("aria-label", "修改分组名称");
    nameWrap.appendChild(input);
  } else {
    const name = document.createElement("strong");
    name.textContent = folder.name;
    nameWrap.appendChild(name);
  }

  const count = document.createElement("small");
  count.className = "folder-count";
  count.textContent = `${entries.length}`;
  main.append(nameWrap, count);

  row.append(chevron, priority, main);
  wrapper.appendChild(row);

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "folder-menu-btn";
  menuButton.setAttribute("aria-label", `${folder.name} 菜单`);
  menuButton.textContent = "⋯";
  menuButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    showFolderContextMenu(event, folderId);
  });
  wrapper.appendChild(menuButton);

  const toggleFolder = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (state.renamingFolderId) return;
    if (event.type === "click" && !markFolderToggle(folderId)) return;
    setFolderCollapsed(folderId, !isCollapsed);
    renderEntries();
    touchActivity();
  };
  row.addEventListener("click", toggleFolder);
  row.addEventListener("keydown", (event) => {
    if (event.target !== row || !["Enter", " ", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    if (event.key === "ArrowLeft" && isCollapsed || event.key === "ArrowRight" && !isCollapsed) return;
    toggleFolder(event);
    recordList.show(recordList.model.byFolder.get(folderId))?.querySelector(".folder-toggle")?.focus({preventScroll:true});
  });
  wrapper.addEventListener("contextmenu", (event) => {
    showFolderContextMenu(event, folderId);
  });

  const input = wrapper.querySelector(".folder-rename-input");
  input?.addEventListener("click", (event) => event.stopPropagation());
  input?.addEventListener("pointerdown", (event) => event.stopPropagation());
  input?.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      commitFolderRename(input);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      commitFolderRename(input, { cancel: true });
    }
  });
  input?.addEventListener("blur", () => {
    if (input.isConnected && state.renamingFolderId === folderId) commitFolderRename(input);
  });
  return wrapper;
}

function updateFolderScope(folders) {
  const key = JSON.stringify(folders.map(f => [f.id, f.name]));
  if (key === folderKey) return;
  folderKey = key;
  const saved = folderScope.value;
  folderScope.replaceChildren(new Option("全部分组", "*"), new Option("未分组", "-"));
  for (const f of folders) folderScope.add(new Option(f.name, "f:" + f.id));
  folderScope.value = saved;
  if (folderScope.selectedIndex < 0) folderScope.value = "*";
  const selected = entryFolder.value;
  entryFolder.replaceChildren(new Option("未分组", ""));
  for (const folder of folders) entryFolder.add(new Option(folder.name, folder.id));
  setDraftFolder(selected);
}

function setDraftFolder(id) {
  entryFolder.querySelector("[data-missing]")?.remove();
  entryFolder.value = id;
  if (id && entryFolder.selectedIndex < 0) {
    const missing = new Option("原分组已删除", id, false, true);
    missing.dataset.missing = "";
    missing.disabled = true;
    entryFolder.add(missing);
  }
  document.getElementById("folderWarning").classList.toggle("hidden", !entryFolder.querySelector("[data-missing]"));
}
entryFolder.addEventListener("change", () => setDraftFolder(entryFolder.value));

function resetFilters() {
  searchInput.value = "";
  folderScope.value = "*";
  state.activeTagFilter = state.activePriorityFilter = "";
  state.activeFilter = "全部";
  closeAllFilterMenus();
}

function renderEntries({ searchChanged = false, revealId = "", keepScroll = false, receivedUpdate = false } = {}) {
  if (copyFeedback.quickActive) {
    cancelConfirmations();
    copyFeedback.reset();
  }
  listInteractions.stop();
  if (state.contextEntryId || state.contextFolderId || sidebarContextMenu.onkeydown) hideListMenus();
  if (searchChanged && !keepScroll) foldedSites = new WeakSet();
  if (!searchChanged) syncSidebarFilters();
  const query = searchInput.value.trim();
  renderedQuery = query;
  const folders = sortFolders();
  if (!searchChanged) vaultSearch.prepareHints(state.entries, folders);
  updateFolderScope(folders);
  const scope = folderScope.value === "*" ? null : folderScope.value.slice(2);
  const flat = !shouldShowEmptyFolders(query) || scope !== null;
  const grouping = state.renamingFolderId ? "folders" : desktopUI.grouping;
  const bySite = state.activeFilter === "同站" || (grouping === "sites" && state.activeFilter !== "最近");
  const wasFlat = recordList.model?.filtered;
  if (flat && !wasFlat) beforeSearch = vaultList.scrollTop;
  const filtered = sortEntries(vaultSearch.filter(state.entries, {
    query, folders, tag: state.activeTagFilter,
    priority: state.activePriorityFilter, filter: state.activeFilter,
  }));
  const model = window.VaultList.makeModel({ entries: filtered, folders, flat:flat || grouping === "flat", scope,
    isCollapsed:getFolderCollapsed, groupFor:bySite ? vaultSearch.siteMembers : null, folded:foldedSites,
    subgroupFor:grouping === "folders" && !flat ? vaultSearch.siteMembers : null,
    rowSize:desktopUI.compact ? 48 : 56, nestedSize:desktopUI.compact ? 44 : 48,
    headingSize:desktopUI.compact ? 30 : 36 });
  model.filtered = flat;
  let scrollTop = vaultList.scrollTop;
  if (flat && !keepScroll && (searchChanged || !wasFlat)) scrollTop = 0;
  if (!flat && wasFlat) scrollTop = beforeSearch;
  cursor = -1;
  searchInput.removeAttribute("aria-activedescendant");
  for (const button of document.querySelectorAll("[data-view]")) {
    button.setAttribute("aria-pressed", String(state.activeFilter === button.dataset.view));
  }
  document.getElementById("activeView").textContent = state.activeFilter;
  matchCount.textContent = model.count + " 条";
  if (model.siteCount) matchCount.title = model.siteCount + " 个站点";
  else matchCount.removeAttribute("title");
  clearSearch.classList.toggle("hidden", !flat);
  desktopUI.filters(query);
  const emptyHint = {收藏:"点击详情中的星标，收藏常用记录",最近:"复制账号、密码或打开网址后，记录会出现在这里",
    同站:"没有同一网站的多个账号",待补用途:"没有需要补充用途的记录"};
  const restricted = state.activeFilter !== "全部" || state.activeTagFilter || state.activePriorityFilter || scope !== null;
  const broaden = Boolean(!model.count && query && restricted);
  document.getElementById("broadenSearch").classList.toggle("hidden", !broaden);
  document.getElementById("emptyResults").textContent = broaden ? "当前范围内没有匹配的记录"
    : query ? "没有匹配的记录" : !state.activeTagFilter && !state.activePriorityFilter && scope === null
    ? emptyHint[state.activeFilter] || "暂无记录" : "没有匹配的记录，试试清除筛选";
  const reveal = state.renamingFolderId
    ? model.byFolder.get(state.renamingFolderId)
    : model.byId.get(state.renamingEntryId || revealId);
  recordList.update(model, { scrollTop, reveal });
  updateAliasActions();
  // A change of search scope is different from an intentional jump via the
  // account switcher. Never substitute a different credential for either.
  const filters = JSON.stringify([query, scope, state.activeFilter, state.activeTagFilter, state.activePriorityFilter]);
  const changedScope = renderedFilters !== filters;
  renderedFilters = filters;
  if ((changedScope || (receivedUpdate && flat)) && state.detailMode === "read" &&
      state.activeId && !model.byId.has(state.activeId)) {
    clearForm(state.activeId);
  }
  if (state.detailMode === "welcome") updateWelcome();
  syncLocateButton();
}

function updateWelcome() {
  const count = recordList.model?.count || 0;
  const empty = !state.entries.some(entry => !entry.deletedAt);
  const filtering = recordList.model?.filtered;
  const organizing = !empty && state.activeFilter === "待补用途" && count > 0;
  const rows = recordList.model?.rows;
  const match = state.unlocked && renderedQuery && count && !organizing &&
    (cursor >= 0 ? rows[cursor]?.entry : count === 1 && rows.find(row => row.entry)?.entry);
  entryPreview.render(match);
  const resting = !empty && !filtering && !returnId;
  emptyDetailState.classList.toggle("resting", resting);
  startAliases.classList.toggle("hidden", !organizing);
  vaultScreen.classList.toggle("first-entry", empty);
  document.getElementById("emptyTitle").textContent = empty ? "添加第一条记录"
    : match ? (count === 1 ? "找到 1 条记录" : "已预选记录")
    : organizing ? "还有 " + count + " 条记录待补用途"
    : resting ? "Coco_Dense" : filtering && !count ? "没有匹配的记录" : "选择一条记录";
  document.getElementById("emptyHint").textContent = empty
    ? "新建账号，或从已有的加密备份恢复。"
    : match ? (count === 1 ? "直接复制账号或密码，按 Enter 查看详情。" : "用 ↑ ↓ 切换，按 Enter 查看详情。")
    : resting ? ""
    : organizing ? "优先整理同一站点的账号。暂时跳过的记录会留在列表中。"
    : filtering && !count ? "试试其他关键词，或调整左侧的搜索范围。"
    : returnId && !recordList.model?.byId.has(returnId) ? "原记录不在当前结果中，请从左侧选择账号。"
    : renderedQuery && count > 1 ? "用 ↑ ↓ 预选搜索结果，按 Enter 打开详情。"
    : "从左侧选择账号，或搜索名称、用途和标签。";
  returnToEntry.classList.toggle("hidden", !returnId);
  document.getElementById("quickImport").classList.toggle("hidden", !empty);
  document.getElementById("quickFind").classList.toggle("hidden", empty || Boolean(returnId) || organizing || Boolean(match));
  document.getElementById("quickAdd").classList.toggle("hidden", organizing || Boolean(match));
}

returnToEntry.addEventListener("click", async () => {
  if (!state.unlocked || !returnId || state.detailMode !== "welcome") return;
  if (await setActiveEntry(returnId)) document.getElementById("locateActive").click();
});
const returnToList = document.getElementById("returnToList");
function showRecordList() {
  if (state.detailMode !== "read") return;
  const row = recordList.model?.byId.get(state.activeId);
  clearForm();
  const target = desktopUI.singlePane && row !== undefined ? recordList.show(row) : null;
  (target || searchInput).focus({preventScroll:true});
}
returnToList.addEventListener("click", showRecordList);

function syncLocateButton() {
  const entry = state.detailMode === "read" && getActiveEntry();
  const count = entry && vaultSearch.siteMembers(entry)?.length;
  switchAccountBtn.classList.toggle("hidden", !count);
  switchAccountBtn.setAttribute("aria-label", count ? "切换同站账号，共 " + count + " 个账号" : "切换同站账号");
  document.getElementById("siblingCount").textContent = count ? String(count) : "";
  const hidden = !state.activeId || state.detailMode !== "read" ||
    recordList.model?.byId.has(state.activeId);
  document.getElementById("locateActive").classList.toggle("hidden", hidden);
}

document.getElementById("locateActive").addEventListener("click", () => {
  const entry = getActiveEntry();
  if (!entry) return;
  resetFilters();
  foldedSites = new WeakSet();
  if (entry.folderId) setFolderCollapsed(entry.folderId, false);
  renderEntries({revealId:entry.id});
  recordList.show(recordList.model.byId.get(entry.id))?.focus({preventScroll:true});
});

function clearSidebarSearch() {
  resetFilters();
  renderEntries();
  searchInput.focus({preventScroll:true});
}

clearSearch.addEventListener("click", clearSidebarSearch);
document.getElementById("broadenSearch").onclick = () => {
  if (!state.unlocked || !searchInput.value.trim()) return;
  const query = searchInput.value;
  resetFilters();
  searchInput.value = query;
  foldedSites = new WeakSet();
  renderEntries();
  vaultList.scrollTop = 0;
  searchInput.focus({preventScroll:true});
};
document.getElementById("clearQuery").onclick = () => {
  searchInput.value = "";
  renderEntries({searchChanged:true});
  searchInput.focus();
};
document.querySelector(".view-switch").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (!button || !state.unlocked) return;
  desktopUI.close(true);
  foldedSites = new WeakSet();
  state.activeFilter = button.dataset.view;
  renderEntries();
  if (state.activeFilter !== "全部") vaultList.scrollTop = 0;
  touchActivity();
});
favoriteEntryBtn.addEventListener("click", async () => {
  const entry = getActiveEntry();
  if (!entry || state.editing) return;
  await persistContextEntry(entry, {favorite:!entry.favorite}, entry.favorite ? "已取消收藏" : "已收藏");
});
folderScope.addEventListener("change", () => {
  renderEntries();
  vaultList.scrollTop = 0;
});
function highlightSearchRow() {
  vaultList.querySelector(".keyboard-target")?.classList.remove("keyboard-target");
  const current = recordList.show(cursor);
  current.classList.add("keyboard-target");
  current.id = "result-" + cursor;
  searchInput.setAttribute("aria-activedescendant", current.id);
  return current;
}

searchInput.addEventListener("focus", () => {
  // Coming back from a copy button must not silently switch Enter to the
  // first result when a different account is still being previewed.
  if (!entryPreview.current || recordList.model?.count < 2) return;
  const index = recordList.model.byId.get(entryPreview.current.id);
  if (index === undefined) return;
  cursor = index;
  highlightSearchRow();
});
searchInput.addEventListener("keydown", event => {
  if (event.isComposing || event.keyCode === 229) return;
  const rows = recordList.model?.rows;
  if (!rows?.length || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
  event.preventDefault();
  const delta = event.key === "ArrowUp" ? -1 : 1;
  if (cursor < 0 || event.key !== "Enter") {
    let i = cursor < 0 && delta < 0 ? 0 : cursor;
    for (let n = 0; n < rows.length; n++) {
      i = (i + delta + rows.length) % rows.length;
      if (rows[i].entry) { cursor = i; break; }
    }
  }
  if (cursor < 0) return;
  const current = highlightSearchRow();
  if (state.detailMode === "welcome" && renderedQuery && event.key !== "Enter") {
    if (copyFeedback.quickActive) {
      cancelConfirmations();
      copyFeedback.reset();
    }
    updateWelcome();
  }
  if (event.key === "Enter") {
    const id = rows[cursor].entry.id;
    setActiveEntry(id).then(opened => {
      if (opened) (desktopUI.singlePane ? returnToList : current).focus({preventScroll:true});
    });
  }
});
searchInput.addEventListener("blur", () => {
  vaultList.querySelector(".keyboard-target")?.classList.remove("keyboard-target");
  searchInput.removeAttribute("aria-activedescendant");
  cursor = -1;
});
vaultList.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.target.matches("input")) return;
  const item = event.target.closest("[data-row]");
  if (!item) return;
  const i = Number(item.dataset.row);
  const {rows} = recordList.model;
  const row = rows[i];
  if (row.entry && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
    const targets = [item,...item.querySelectorAll("[data-quick-copy]:enabled")];
    const current = Math.max(0,targets.indexOf(event.target));
    const next = Math.max(0, Math.min(targets.length-1,current+(event.key === "ArrowRight" ? 1 : -1)));
    event.preventDefault();
    targets[next].focus({preventScroll:true});
    return;
  }
  if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
    if (row.entry) showEntryContextMenu(event, row.entry);
    else if (row.folder) showFolderContextMenu(event, row.folder.id);
    return;
  }
  if (event.key === "F2" && canOrganizeList() && !event.repeat) {
    event.preventDefault();
    if (row.entry) {
      setActiveEntry(row.entry.id).then(opened => {
        if (opened && getActiveEntry() === row.entry) renameContextEntry(row.entry);
      });
    } else if (row.folder) renameContextFolder(row.folder.id);
    return;
  }
  if (row.members && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
    event.preventDefault();
    if (row.collapsed === (event.key === "ArrowRight")) item.click();
    return;
  }
  if (!["ArrowDown","ArrowUp","Home","End","PageUp","PageDown"].includes(event.key)) return;
  event.preventDefault();
  const last = rows.length - 1;
  let next = {Home:0, End:last, ArrowDown:Math.min(last, i+1), ArrowUp:Math.max(0, i-1)}[event.key];
  if (event.key === "PageUp" || event.key === "PageDown") {
    const step = event.key === "PageUp" ? -1 : 1;
    const distance = Math.max(1, vaultList.clientHeight - row.size);
    next = i;
    while (rows[next+step] && Math.abs(rows[next].offset-row.offset) < distance) next += step;
  }
  const node = recordList.show(next);
  (node.querySelector(".folder-toggle") || node).focus({preventScroll:true});
});
const shortcutsDialog = document.getElementById("shortcutsDialog");
function hideShortcuts() {
  if (!shortcutsDialog.open) return;
  if (shortcutsDialog.close) shortcutsDialog.close();
  else shortcutsDialog.removeAttribute("open");
}
function openShortcuts() {
  if (!state.unlocked || document.querySelector("dialog[open]") || state.confirmResolver) return;
  maskSensitiveFields();
  closeSyncPanel();
  document.getElementById("shortcutNote").textContent = state.settings.copyConfirm
    ? "复制时请先选中账号，在 3 秒内按两次相同的快捷键。可在「设置 → 通用」关闭二次确认。"
    : "复制时请先选中账号。搜索框内可用方向键选中一条结果，直接按快捷键复制。";
  if (shortcutsDialog.showModal) shortcutsDialog.showModal();
  else shortcutsDialog.setAttribute("open","");
  shortcutsDialog.scrollTop = 0;
  document.getElementById("closeShortcuts").focus({preventScroll:true});
}
shortcutsDialog.oncancel = event => { event.preventDefault(); hideShortcuts(); };
document.getElementById("closeShortcuts").onclick = hideShortcuts;
for (const button of document.querySelectorAll("[data-shortcuts]")) button.onclick = openShortcuts;

window.addEventListener("keydown", event => {
  if (!state.unlocked || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key === "/") {
    event.preventDefault();
    if (!event.repeat) shortcutsDialog.open ? hideShortcuts() : openShortcuts();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "l") {
    event.preventDefault();
    if (!event.repeat) lockVaultManually();
    return;
  }
  if (document.querySelector("dialog[open]") || document.querySelector(".entry-context-menu:not(.hidden)") ||
      state.confirmResolver) return;
  if (event.key === "Escape" && Object.keys(state.pendingActions).length) {
    event.preventDefault();
    cancelConfirmations();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && !event.repeat &&
      event.key.toLowerCase() === "z" && !desktopUI.menuOpen &&
      !event.target.closest?.("input,textarea,select,[contenteditable]") && listInteractions.undoLast()) {
    event.preventDefault();
    return;
  }
  if (event.shiftKey && (event.ctrlKey || event.metaKey) && !event.altKey && !desktopUI.menuOpen &&
      !state.editing && !isSettingsOpen() && !state.renamingEntryId && !state.renamingFolderId &&
      ["p","u"].includes(event.key.toLowerCase())) {
    const field = event.key.toLowerCase() === "p" ? "password" : "account";
    const row = event.target.closest?.("[data-entry],#searchPreview") ||
      (event.target === searchInput && cursor >= 0 ? recordList.show(cursor) : null) ||
      (event.target === searchInput && recordList.model?.count === 1 && entryPreview.current ? document.getElementById("searchPreview") : null);
    const action = row ? row.querySelector("[data-quick-copy=" + field + "]") :
      state.detailMode === "read" && event.target !== searchInput ? document.querySelector("[data-copy-field=" + field + "]") : null;
    if (action) {
      event.preventDefault();
      if (!event.repeat) action.click();
    }
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "e" &&
      state.detailMode === "read" && canOrganizeList() && !desktopUI.menuOpen && event.target !== searchInput &&
      (!event.target.closest?.("[data-entry]") || event.target.closest("[data-entry]").dataset.entry === state.activeId)) {
    event.preventDefault();
    if (!event.repeat) editEntryBtn.click();
    return;
  }
  if (state.editing && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
    event.preventDefault();
    if (!event.repeat) handlePrimaryAction(event.shiftKey);
    return;
  }
  if (!state.editing && !isSettingsOpen() && !event.altKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    if (!event.repeat && !state.renamingEntryId && !state.renamingFolderId) {
      if (event.shiftKey) startNewFolder();
      else handlePrimaryAction();
    }
    return;
  }
  if (state.editing && event.key === "Escape" && !desktopUI.menuOpen &&
      (content.contains(event.target) || event.target === newEntryBtn || event.target === document.body)) {
    event.preventDefault();
    cancelEdit();
    return;
  }
  const find = (event.ctrlKey || event.metaKey) && !event.altKey && ["f","k"].includes(event.key.toLowerCase());
  if (isSettingsOpen()) {
    const inBin = state.settingsSection === "recycle-bin";
    if (find && inBin) {
      event.preventDefault();
      recycleSearch.focus();
      recycleSearch.select();
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (inBin && recycleSearch.value) clearRecycleQuery();
      else if (inBin) {
        setSettingsSection("backup");
        openRecycleBinBtn.focus();
      } else {
        closeSettingsView();
        settingsBtn.focus();
      }
    }
    return;
  }
  if (find) {
    event.preventDefault();
    if (desktopUI.singlePane) {
      if (state.editing) return showToast("请先保存或退出编辑");
      if (state.detailMode === "read") clearForm();
      if (vaultScreen.classList.contains("first-entry")) return;
    }
    searchInput.focus();
    searchInput.select();
  } else if (event.key === "Escape" && !desktopUI.menuOpen && !state.renamingEntryId && !state.renamingFolderId) {
    event.preventDefault();
    if (state.readPasswordVisible) leaveRecord();
    else if (recordList.model?.filtered && sidebar.contains(event.target)) clearSidebarSearch();
    else if (state.detailMode === "read") showRecordList();
  }
});

// Store only a numeric width. Folder contents and keywords stay in this session.
(function installDivider() {
  const divider = document.getElementById("sidebarDivider");
  const key = "next-sidebar-width";
  let width = 0;
  try { width = Number(localStorage.getItem(key)) || 0; } catch {}
  const min = 220;
  const max = () => Math.max(min, Math.min(420, Math.floor(window.innerWidth * .46)));
  const constrained = value => Math.min(max(), Math.max(min, Math.round(value)));
  function render() {
    const value = constrained(width || min);
    sidebar.parentElement.style.setProperty("--sidebar-width", value + "px");
    divider.setAttribute("aria-valuemin", String(min));
    divider.setAttribute("aria-valuemax", String(max()));
    divider.setAttribute("aria-valuenow", String(value));
  }
  function save() {
    try {
      if (width) localStorage.setItem(key, String(width));
      else localStorage.removeItem(key);
    } catch {}
  }
  divider.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
  });
  divider.addEventListener("pointermove", e => {
    if (!divider.hasPointerCapture(e.pointerId)) return;
    width = constrained(e.clientX - sidebar.getBoundingClientRect().left);
    render();
  });
  divider.addEventListener("lostpointercapture", save);
  divider.addEventListener("dblclick", () => { width = 0; render(); save(); });
  divider.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowRight","Home","End","Enter"].includes(e.key)) return;
    e.preventDefault();
    const curr = Number(divider.getAttribute("aria-valuenow"));
    width = { ArrowLeft:constrained(curr - 12), ArrowRight:constrained(curr + 12), Home:min, End:max(), Enter:0 }[e.key];
    render(); save();
  });
  window.addEventListener("resize", render);
  render();
})();

function hideEditorPassword() {
  setPasswordVisibility(entryPasswordInput,toggleEntryPassword,"密码");
}

function fillForm(entry) {
  if (!entry) return;
  composingTags = false;
  setDraftFolder(entry.folderId || "");
  siteInput.value = entry.site;
  aliasInput.value = entry.alias || "";
  hideEditorPassword();
  accountInput.value = entry.account;
  entryPasswordInput.value = entry.password;
  syncPasswordStrength();
  urlInput.value = entry.url;
  state.activePriority = normalizePriority(entry.priority);
  state.editTags = parseTags(entry.tags);
  tagsInput.value = "";
  notesInput.value = entry.notes;
  refreshStatusText();
  syncPriorityPicker();
  syncPinnedToggle();
  renderTagPreview();
  renderReadView(entry);
}

function clearForm(previousId = "") {
  leaveRecord();
  desktopUI.collapseFields();
  returnId = previousId;
  composingTags = false;
  setDraftFolder("");
  state.activeId = "";
  state.readPasswordVisible = false;
  state.activePriority = "green";
  state.tagInputFocused = false;
  siteInput.value = "";
  aliasInput.value = "";
  hideEditorPassword();
  accountInput.value = "";
  entryPasswordInput.value = "";
  syncPasswordStrength();
  urlInput.value = "";
  state.editTags = [];
  tagsInput.value = "";
  notesInput.value = "";
  refreshStatusText();
  renderTagPreview();
  renderReadView(null);
  recordList.select("");
  syncPriorityPicker();
  syncPinnedToggle();
  renderTagSuggestions();
  setDetailMode("welcome");
}

function parseTags(value) {
  return String(value ?? "")
    .split(/[、/|;；,，\s]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function renderTagPreview() {
  tagPreview.innerHTML = "";
  state.editTags.forEach((tag) => {
    const token = document.createElement("span");
    token.className = "tag-token";
    token.title = "双击标签或点击 × 删除";

    const label = document.createElement("span");
    label.textContent = tag;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "tag-remove";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `删除标签 ${tag}`);
    removeButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeEditTag(tag);
    });

    token.addEventListener("dblclick", (event) => {
      event.preventDefault();
      removeEditTag(tag);
    });
    token.append(label, removeButton);
    tagPreview.appendChild(token);
  });
  renderTagSuggestions();
}

function addEditTag(tag) {
  const nextTag = tag.trim();
  if (!nextTag) return;
  if (state.editTags.includes(nextTag)) {
    showToast("标签已存在");
    return;
  }
  state.editTags.push(nextTag);
  renderTagPreview();
  showToast("标签已添加");
}

function removeEditTag(tag) {
  state.editTags = state.editTags.filter((value) => value !== tag);
  renderTagPreview();
  showToast("标签已删除");
}

function renderReadView(entry) {
  copyFeedback.identify(entry);
  for (const button of fillButtons) {
    button.classList.toggle("hidden", !entry || Boolean(entry[button.dataset.fill]));
  }
  toggleReadPassword.disabled = !entry?.password;
  largePassword.classList.toggle("hidden",!entry?.password);
  openUrlBtn.disabled = !entry?.url;
  if (!entry) {
    siteValue.textContent = "-";
    urlValue.textContent = "-";
    accountValue.textContent = "-";
    passwordValue.textContent = "-";
    syncReadPasswordToggle();
    notesValue.textContent = "-";
    readTags.innerHTML = "";
    syncEmptyDetailState();
    return;
  }

  siteValue.textContent = [entry.site, entry.alias].filter(Boolean).join(" · ") || "-";
  urlValue.textContent = entry.url || "未填写";
  accountValue.textContent = entry.account || "未填写";
  passwordValue.textContent = !entry.password ? "未填写" : state.readPasswordVisible ? entry.password : "••••••••";
  syncReadPasswordToggle();
  notesValue.textContent = entry.notes || "";
  readTags.innerHTML = "";
  parseTags(entry.tags).forEach((tag) => {
    const token = document.createElement("button");
    token.type = "button";
    token.className = "tag-token read-tag";
    const label = document.createElement("span");
    label.textContent = tag;
    token.appendChild(label);
    token.addEventListener("click", () => {
      const copy = () => { copyFeedback.reset(); copyToClipboard(tag, "已复制标签"); };
      if (state.settings.copyConfirm) confirmWithin(`copy-tag-${tag}`, "再次点击复制标签", copy);
      else copy();
    });
    token.addEventListener("dblclick", () => {
      if (!state.editing) {
        showToast("先进入编辑才能删除标签");
      }
    });
    readTags.appendChild(token);
  });
  syncEmptyDetailState();
}

function refreshStatusText() {
  const deletedCount = state.entries.reduce((sum, item) => sum + Number(Boolean(item.deletedAt)), 0);
  const count = state.entries.length - deletedCount;
  syncTopSyncStatus();
  if (!state.unlocked) {
    syncText.textContent = "等待解锁保险箱";
    return;
  }
  if (state.conflict) {
    syncText.textContent = "有不同版本，点击顶部同步状态查看";
    return;
  }
  if (state.pendingCloudUpdate) {
    syncText.textContent = state.editing ? "云端有更新，保存或退出编辑后会处理" : "云端有更新，点击顶部同步状态查看";
    return;
  }
  if (state.detailMode === "settings" && state.settingsSection === "recycle-bin") {
    syncText.textContent = deletedCount ? `回收站中有 ${deletedCount} 条已删除记录` : "回收站为空";
    return;
  }
  syncText.textContent = count
    ? `保险箱已解锁 · 共 ${count} 条记录`
    : "当前没有密码记录，可直接新增";
}

function formatRecycleDate(value) {
  const time = Date.parse(value || "");
  if (!Number.isFinite(time)) return "时间未知";
  return new Date(time).toLocaleString("zh-CN", { hour12: false });
}

let recycleIndex = null;
let recycleQuery = "";

function resetRecycleBinView() {
  if (state.confirmScope === "recycle-bin") closeConfirmModal(false);
  recycleIndex = null;
  recycleQuery = recycleSearch.value = "";
  state.recycleBinPage = 1;
  recycleBinList.replaceChildren();
  recycleBinSummary.textContent = "";
  recyclePaginationText.textContent = "";
}

function getRecycleIndex() {
  const folders = getFolders();
  if (recycleIndex?.entries === state.entries && recycleIndex.folders === folders) return recycleIndex;
  if (state.confirmScope === "recycle-bin") closeConfirmModal(false);

  // Use a separate index so deleted accounts never join the live site switcher.
  // A folder can have different names at different deletion dates.
  const search = window.VaultSearch.create({ toPinyinInitials, parseTags });
  const names = new Map(folders.map(folder => [folder.id, folder.name]));
  const originals = new Map();
  const deleted = getDeletedEntries();
  const rows = deleted.map((entry, index) => {
    const folder = entry.deletedFromFolderName || names.get(entry.deletedFromFolderId) || names.get(entry.folderId) || "未分组";
    if (!originals.has(folder)) originals.set(folder, { id: folder, name: folder });
    const { id, site, alias, account, tags } = entry;
    return { index, id, site, alias, account, tags, folderId: folder };
  });
  const groups = [...originals.values()];
  search.prepareHints(rows, groups);
  recycleIndex = { entries: state.entries, folders, deleted, rows, groups, search };
  return recycleIndex;
}

function syncRecycleActions() {
  // A provisional IME value must never make a bulk deletion available.
  const filtering = Boolean(recycleQuery || recycleSearch.value.trim());
  clearRecycleSearch.classList.toggle("hidden", !filtering);
  emptyRecycleBinBtn.classList.toggle("hidden", filtering);
  emptyRecycleBinBtn.disabled = filtering || !recycleIndex?.rows.length;
}

function searchRecycleBin(event) {
  if (!state.unlocked || !isSettingsOpen() || state.settingsSection !== "recycle-bin") return;
  const query = recycleSearch.value.trim();
  if (event?.isComposing || query === recycleQuery) {
    syncRecycleActions();
    return;
  }
  recycleQuery = query;
  state.recycleBinPage = 1;
  renderRecycleBinView();
  touchActivity();
}

function clearRecycleQuery() {
  recycleSearch.value = "";
  searchRecycleBin();
  recycleSearch.focus();
}

function renderRecycleBinView() {
  const { deleted, rows, groups, search } = getRecycleIndex();
  const matches = recycleQuery
    ? search.filter(rows, { query: recycleQuery, folders: groups, includeNotes: false })
    : rows;
  const totalPages = Math.max(1, Math.ceil(matches.length / RECYCLE_BIN_PAGE_SIZE));
  state.recycleBinPage = Math.min(Math.max(1, state.recycleBinPage), totalPages);
  const startIndex = (state.recycleBinPage - 1) * RECYCLE_BIN_PAGE_SIZE;
  const visibleEntries = matches.slice(startIndex, startIndex + RECYCLE_BIN_PAGE_SIZE);
  recycleBinList.replaceChildren();
  recycleBinSummary.textContent = !rows.length ? "回收站为空" : recycleQuery
    ? `找到 ${matches.length} 条，共 ${rows.length} 条` : `共 ${rows.length} 条已删除记录`;
  recycleBinEmptyState.classList.toggle("hidden", rows.length > 0);
  recycleNoMatches.classList.toggle("hidden", !rows.length || matches.length > 0);
  syncRecycleActions();
  if (recyclePagination) recyclePagination.classList.toggle("hidden", matches.length <= RECYCLE_BIN_PAGE_SIZE);
  if (recyclePaginationText) recyclePaginationText.textContent = `第 ${state.recycleBinPage} / ${totalPages} 页`;
  if (recyclePrevPageBtn) recyclePrevPageBtn.disabled = state.recycleBinPage <= 1;
  if (recycleNextPageBtn) recycleNextPageBtn.disabled = state.recycleBinPage >= totalPages;

  visibleEntries.forEach(row => {
    const entry = deleted[row.index];
    const { label, account, badge } = search.hint(row);
    const card = document.createElement("article");
    card.className = "recycle-card";

    const meta = document.createElement("div");
    meta.className = "recycle-card-main";
    const title = document.createElement("strong");
    title.textContent = [row.site || "未命名记录", label, badge].filter(Boolean).join(" · ");
    const identity = document.createElement("p");
    identity.textContent = account || parseTags(row.tags).join(" · ") || "无账号";
    const info = document.createElement("p");
    const originalId = restoreFolderId(entry);
    const destination = getFolderName(originalId);
    const moved = destination !== row.folderId || (!originalId && (entry.deletedFromFolderId || entry.folderId));
    const history = `原分组：${row.folderId} · 删除于 ${formatRecycleDate(entry.deletedAt)}`;
    const defaultInfo = history + (moved ? ` · 将恢复到${destination}` : "");
    info.textContent = defaultInfo;
    meta.append(title, identity, info);

    const actions = document.createElement("div");
    actions.className = "recycle-card-actions";

    const restoreBtn = document.createElement("button");
    restoreBtn.type = "button";
    restoreBtn.className = "secondary-btn";
    restoreBtn.textContent = "恢复";
    let alternative;
    restoreBtn.setAttribute("aria-label", "恢复「" + title.textContent + "」到" + destination);
    restoreBtn.addEventListener("click", () => {
      if (card.isConnected) restoreDeletedEntry(entry, alternative?.value ?? originalId);
    });
    actions.append(restoreBtn);
    if (getFolders().length) {
      const choose = document.createElement("button");
      choose.type = "button";
      choose.className = "text-btn restore-target";
      choose.textContent = "改分组";
      choose.setAttribute("aria-expanded","false");
      choose.setAttribute("aria-label","选择「" + title.textContent + "」的恢复分组");
      choose.addEventListener("click", () => {
        if (!card.isConnected) return;
        if (alternative) {
          alternative.closest("label").remove();
          alternative = null;
          info.textContent = defaultInfo;
          restoreBtn.setAttribute("aria-label","恢复「" + title.textContent + "」到" + destination);
          choose.textContent = "改分组";
          choose.setAttribute("aria-expanded","false");
          return;
        }
        const label = document.createElement("label");
        label.textContent = "恢复到";
        info.textContent = history;
        alternative = document.createElement("select");
        alternative.add(new Option("未分组",""));
        for (const folder of sortFolders()) alternative.add(new Option(folder.name, folder.id));
        alternative.value = originalId;
        alternative.onchange = () => restoreBtn.setAttribute("aria-label",
          "恢复「" + title.textContent + "」到" + getFolderName(alternative.value));
        choose.textContent = "取消改选";
        choose.setAttribute("aria-expanded","true");
        label.append(alternative);
        meta.append(label);
        alternative.focus();
      });
      actions.append(choose);
    }

    const purgeBtn = document.createElement("button");
    purgeBtn.type = "button";
    purgeBtn.className = "danger-outline-btn";
    purgeBtn.textContent = "彻底删除";
    purgeBtn.setAttribute("aria-label","彻底删除「" + title.textContent + "」");
    purgeBtn.addEventListener("click", () => {
      if (card.isConnected) permanentlyDeleteEntry(entry, title.textContent, identity.textContent + "\n" + info.textContent);
    });

    actions.append(purgeBtn);
    card.append(meta, actions);
    recycleBinList.appendChild(card);
  });
}

function restoreFolderId(entry) {
  return isValidFolderId(entry.deletedFromFolderId) ? entry.deletedFromFolderId : getEntryFolderId(entry);
}

async function restoreDeletedEntry(target, folderId) {
  if (!target.deletedAt || !state.entries.includes(target) || (folderId && !isValidFolderId(folderId))) return;
  const next = updateRecord(target, {
    deletedAt:"", folderId,
    deletedFromFolderId:"", deletedFromFolderName:"",
  });
  if (!await commitMutation(state.entries.map(e => e === target ? next : e))) return;
  showToast("已恢复到「" + getFolderName(folderId) + "」");
  return next;
}

async function undoDeletion(target) {
  if (!canOrganizeList() || !state.entries.includes(target)) return;
  const restored = await restoreDeletedEntry(target,restoreFolderId(target));
  if (!restored || !state.entries.includes(restored) || state.detailMode !== "welcome") return;
  // Keep the user's filters and any more recent selection.
  const index = recordList.model.byId.get(restored.id);
  if (index !== undefined && await setActiveEntry(restored.id)) {
    recordList.show(index)?.focus({preventScroll:true});
  }
}

async function permanentlyDeleteEntry(target, name, details) {
  if (!target.deletedAt || !state.entries.includes(target)) return;
  if (!await confirmAction(`确定彻底删除「${name}」吗？\n${details}\n此操作无法恢复。`, "recycle-bin")) return;
  if (!state.entries.includes(target)) return;
  if (await commitMutation(state.entries.filter(entry => entry !== target))) showToast("已彻底删除");
}

async function emptyRecycleBin() {
  if (recycleQuery || recycleSearch.value.trim()) return;
  const entries = state.entries;
  const deleted = getDeletedEntries();
  if (!deleted.length) return showToast("回收站已经是空的");
  if (!await confirmAction(`确定清空回收站吗？共 ${deleted.length} 条记录将被彻底删除。`, "recycle-bin")) return;
  if (state.entries !== entries || recycleQuery || recycleSearch.value.trim()) return;
  if (await commitMutation(entries.filter(e => !e.deletedAt))) showToast("回收站已清空");
}

function syncReadPasswordToggle() {
  toggleReadPassword.setAttribute("aria-label", state.readPasswordVisible ? "隐藏密码" : "显示密码");
  toggleReadPassword.title = toggleReadPassword.getAttribute("aria-label");
  toggleReadPassword.setAttribute("aria-pressed", String(state.readPasswordVisible));
  toggleReadPassword.querySelector(".eye-open")?.classList.toggle("hidden", state.readPasswordVisible);
  toggleReadPassword.querySelector(".eye-close")?.classList.toggle("hidden", !state.readPasswordVisible);
}

function syncEditorMode() {
  syncDetailSurface();
}

function syncEmptyDetailState() {
  syncDetailSurface();
}

function setEditing(nextEditing) {
  if (nextEditing) {
    setDetailMode("edit");
    return;
  }
  setDetailMode(hasActiveSelection() ? "read" : "welcome");
  if (state.pendingCloudUpdate) {
    runCloudSyncCheck().finally(scheduleCloudSyncCheck);
    return;
  }
  scheduleCloudSyncCheck();
}

async function openSettingsView() {
  const token = session;
  if (!(await confirmDiscardUnsavedEntryChanges("当前编辑内容尚未保存，进入设置页会丢失修改，确定继续吗？"))) {
    return false;
  }
  if (token !== session || !state.unlocked) return false;
  if (state.editing) {
    const entry = getActiveEntry();
    if (entry) fillForm(entry);
    else clearForm();
  }
  leaveRecord();
  setDetailMode("settings");
  setSettingsSection(state.settingsSection || "security");
  syncSettingsForm();
  refreshAppInfo();
  refreshDataKeyStatus();
  refreshWebdavConfig();
  return true;
}

function closeSettingsView() {
  setDetailMode(hasActiveSelection() ? "read" : "welcome");
  if (state.activeId) {
    renderEntries();
    fillForm(getActiveEntry());
  } else {
    renderEntries();
    clearForm(returnId);
  }
  scheduleCloudSyncCheck();
}

async function saveSettings(control,key) {
  if (!state.unlocked || state.confirmResolver) return;
  if (control.type === "number" && (!control.value || !control.validity.valid)) {
    control.value = String(state.settings[key]);
    showToast("请输入 " + control.min + " 至 " + control.max + " 之间的整数");
    return;
  }
  const previous = state.entries;
  const value = control.type === "checkbox" ? control.checked : control.value;
  const settings = normalizeSettings({...state.settings,[key]:value});
  const entries = retainEntries(state.entries, settings);
  const purgedCount = state.entries.length - entries.length;
  if (purgedCount && settings.recycleRetention !== state.settings.recycleRetention) {
    const approved = await confirmAction(`启用这项规则会立即彻底删除回收站里的 ${purgedCount} 条过期记录。\n此操作无法恢复。`, "retention");
    if (!state.unlocked || previous !== state.entries) return;
    if (!approved) {
      recycleRetentionSetting.value = state.settings.recycleRetention || "off";
      return;
    }
  }
  if (await commitMutation(entries, settings)) {
    showToast(purgedCount ? `设置已保存，已清理 ${purgedCount} 条过期记录` : "设置已保存");
    scheduleCloudSyncCheck();
    touchActivity();
  }
}

async function upsertEntry(advance) {
  showSaveError("");
  const site = siteInput.value.trim();
  if (!site) {
    return showSaveError("请填写名称", siteInput);
  }
  if (advance && !aliasInput.value.trim()) return showSaveError("请填写这条记录的用途，再继续整理。",aliasInput);
  if (entryFolder.value && !isValidFolderId(entryFolder.value)) {
    return showSaveError("请重新选择所属分组",entryFolder);
  }
  const nextId = advance ? nextMissingAlias() : "";
  const existing = staleDraft ? null : getActiveEntry();
  const now = new Date().toISOString();
  const entry = normalizeEntry({
    ...existing,
    ...buildEntryDraftFromForm(),
    id: existing?.id || makeId(),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  });
  window.VaultHealth.stamp(entry, existing, now);
  const token = session;
  const previous = state.entries;
  state.entries = existing
    ? previous.map(item => item === existing ? entry : item)
    : [entry, ...previous];
  const pending = state.entries;
  const body = sidebar.parentElement;
  body.inert = true;
  try {
    const saved = await persistVault();
    if (token !== session || !state.unlocked) return;
    if (!saved) {
      if (state.entries !== pending) return;
      state.entries = previous;
      showSaveError("保存失败，已保留当前草稿，请重试");
      return;
    }
    if (state.entries !== pending) return;
    state.activeId = entry.id;
    state.readPasswordVisible = false;
    if (entry.folderId) setFolderCollapsed(entry.folderId, false);
    renderEntries({ revealId: nextId || entry.id });
    if (advance && recordList.model.count) {
      body.inert = false;
      if (editMissingAlias(nextId) || editMissingAlias(nextMissingAlias(null))) return;
    }
    fillForm(getActiveEntry());
    setDetailMode("read");
    showToast(advance ? "当前范围的用途已完成" : "记录已保存");
  } finally {
    if (token === session) {
      body.inert = false;
      touchActivity();
    }
  }
}

// 头像事件
uploadAvatarBtn?.addEventListener("click", async () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => openAvatarCropModal(ev.target.result);
    reader.readAsDataURL(file);
  };
  input.click();
  touchActivity();
});

deleteAvatarBtn?.addEventListener("click", async () => {
  const result = await window.vault?.deleteAvatar?.();
  if (result?.ok) {
    state.avatarData = null;
    applyAvatar(null);
    showToast("头像已删除");
  } else {
    showToast(result?.error || "删除头像失败");
  }
  touchActivity();
});

closeAvatarCropBtn?.addEventListener("click", closeAvatarCropModal);
cancelAvatarCropBtn?.addEventListener("click", closeAvatarCropModal);
confirmAvatarCropBtn?.addEventListener("click", confirmAvatarCrop);
avatarCropModal?.addEventListener("click", (event) => {
  if (event.target === avatarCropModal) closeAvatarCropModal();
});

function authError(message, field) {
  authHelper.textContent = message;
  authHelper.classList.add("is-error");
  field?.focus();
}
function resetAuthMessage() {
  authHelper.classList.remove("is-error");
  syncAuthDataKeyField();
}
manualAuthKey.onclick = () => {
  manualKeyRequired = !manualKeyRequired;
  resetAuthMessage();
  (manualKeyRequired ? authDataKeyInput : masterPassword).focus();
};
unlockForm.addEventListener("input", () => {
  if (authHelper.classList.contains("is-error")) resetAuthMessage();
});

unlockForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (unlocking || state.lockedUntil > Date.now()) return;
  if (state.vaultCorrupted) return authError("本地保险箱损坏，请先导入备份");
  // Treat spaces as part of an imported credential. Only reject blank input.
  const password = masterPassword.value;
  const dataKey = authDataKeyInput.value.trim();
  if (!password.trim()) return authError("请输入主密码", masterPassword);
  if (!authDataKeyField.classList.contains("hidden") && !dataKey) {
    return authError("请输入数据钥匙", authDataKeyInput);
  }
  const token = session;
  unlocking = true;
  resetAuthMessage();
  setPasswordVisibility(masterPassword,togglePassword,"主密码");
  setPasswordVisibility(authDataKeyInput,toggleAuthDataKey,"数据钥匙");
  updateUnlockCooldown(state.lockedUntil);
  try {
    const result = await window.vault?.unlock?.(password, dataKey);
    if (token !== session) return;
    if (!result?.ok) {
      if (result?.retryAfter) return updateUnlockCooldown(Date.now() + result.retryAfter * 1000);
      if (result?.needsDataKey) {
        state.dataKeyStatus.required = true;
        manualKeyRequired = true;
        syncAuthDataKeyField();
        return authError(dataKey ? "数据钥匙不匹配，请重新输入。" : "请手动输入这份保险箱的数据钥匙。",authDataKeyInput);
      }
      return authError(result?.error || "解锁失败", masterPassword);
    }
    await window.vault?.showVault?.();
  } catch {
    if (token === session) authError("暂时无法打开保险箱，请重试。");
  } finally {
    if (token === session) {
      unlocking = false;
      updateUnlockCooldown(state.lockedUntil);
    }
  }
});

for (const [input, button, label] of [
  [masterPassword,togglePassword,"主密码"],
  [authDataKeyInput,toggleAuthDataKey,"数据钥匙"],
  [entryPasswordInput,toggleEntryPassword,"密码"],
]) {
  button.addEventListener("click", () => setPasswordVisibility(input,button,label,input.type === "password"));
}

bioBtn.addEventListener("click", () => {
  if (state.vaultCorrupted || !state.hasVaultFile) {
    importVaultFromFile();
    return;
  }
  openForgotPasswordModal();
});

biometricUnlockBtn?.addEventListener("click", unlockWithBiometric);

newEntryBtn.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  handlePrimaryAction();
});
saveContinueBtn.addEventListener("click", () => {
  if (canContinueAliases()) handlePrimaryAction(true);
});

sidebar?.addEventListener("click", async (event) => {
  if (event.target.closest("button, input, textarea, select, label, .vault-item")) return;
  if (isSettingsOpen()) return;
  if (!state.activeId && state.detailMode === "welcome") return;
  if (event.target.closest(".sidebar-tools, .sidebar-divider, .list-foot, .floating-panel") || !await confirmDiscardUnsavedEntryChanges()) return;
  clearForm();
  setEditing(false);
  touchActivity();
});

settingsNav?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-settings-section]");
  if (!button) return;
  setSettingsSection(button.dataset.settingsSection);
  touchActivity();
});

editEntryBtn.title = window.vault?.platform === "darwin" ? "编辑 (⌘E)" : "编辑 (Ctrl+E)";
for (const button of fillButtons) {
  button.onclick = () => {
    const field = button.dataset.fill;
    const entry = getActiveEntry();
    if (state.detailMode !== "read" || !canOrganizeList() || !entry || entry[field]) return;
    setEditing(true);
    const input = editableFields[field];
    input.focus({preventScroll:true});
    input.parentElement.scrollIntoView?.({block:"center"});
    touchActivity();
  };
}

editEntryBtn.addEventListener("click", async () => {
  if (state.editing) return cancelEdit();
  if (isSettingsOpen()) {
    closeSettingsView();
    return;
  }
  const entry = getActiveEntry();
  if (!entry && !state.activeId) {
    setEditing(true);
    return;
  }
  setEditing(!state.editing);
  touchActivity();
});

settingsBtn?.addEventListener("click", async () => {
  let changedView = false;
  if (isSettingsOpen()) {
    closeSettingsView();
    changedView = true;
  } else {
    changedView = await openSettingsView();
  }
  if (!changedView) {
    return;
  }
  refreshRecoveryStatus();
  touchActivity();
});

async function cancelEdit() {
  const token = session;
  if (!state.editing || newEntryBtn.disabled || !await confirmDiscardUnsavedEntryChanges()) return;
  if (token !== session || !state.unlocked || !state.editing) return;
  const entry = getActiveEntry() || state.entries.find(e => e.id === initialDraft?.previousId && !e.deletedAt);
  if (entry) {
    state.activeId = entry.id;
    recordList.select(entry.id);
    fillForm(entry);
  } else { clearForm(); }
  setEditing(false);
  (entry ? editEntryBtn : searchInput).focus({preventScroll:true});
  touchActivity();
}
cancelEditBtn.addEventListener("click", cancelEdit);
document.getElementById("viewEntryBtn").addEventListener("click", cancelEdit);

generatePasswordBtn.addEventListener("click", () => {
  if (!state.editing || !state.unlocked) return;
  cancelConfirmations();
  copyFeedback.reset();
  hideEditorPassword();
  generator.open();
  touchActivity();
});

lockBtn?.addEventListener("click", () => {
  lockVaultManually();
});
lockBtn.title = window.vault?.platform === "darwin" ? "锁定 (⌘L)" : "锁定 (Ctrl+L)";

changePasswordBtn?.addEventListener("click", openChangePasswordModal);
for (const [sheet, close] of [
  [changePasswordModal, closeChangePasswordModal], [forgotPasswordModal, closeForgotPasswordModal],
  [recoverySettingsModal, closeRecoverySettingsModal], [avatarCropModal, closeAvatarCropModal],
  [updateReminderModal, closeUpdateReminder],
]) {
  sheet.addEventListener("cancel", event => { event.preventDefault(); close(); });
}
changePasswordForm?.addEventListener("submit", changeMasterPassword);
closePasswordModalBtn?.addEventListener("click", closeChangePasswordModal);
cancelPasswordChangeBtn?.addEventListener("click", closeChangePasswordModal);
changePasswordModal?.addEventListener("click", (event) => {
  if (event.target === changePasswordModal) closeChangePasswordModal();
});

generateDataKeyBtn?.addEventListener("click", generateDataKeySettings);
saveDataKeyBtn?.addEventListener("click", saveDataKeySettings);
rememberDataKeySetting?.addEventListener("change", toggleRememberDataKeySetting);
clearDataKeyBtn?.addEventListener("click", clearDataKeySettings);
dataKeyInput?.addEventListener("focus", () => {
  clearSecretMask(dataKeyInput);
});
dataKeyInput.addEventListener("input", () => {
  clearPendingAction("copy-draft-key");
  maskDraftKey(dataKeyInput.type === "text");
  if (!getSecretInputValue(dataKeyInput)) rememberDataKeySetting.checked = Boolean(state.dataKeyStatus?.remembered);
});
showDraftKey.onclick = () => maskDraftKey(dataKeyInput.type === "password");
copyDraftKey.onclick = () => {
  const value = getSecretInputValue(dataKeyInput);
  if (!value || !state.unlocked || !isSettingsOpen() || state.settingsSection !== "data-key") return;
  const copy = () => copyToClipboard(value,"已复制新钥匙");
  if (!state.settings.copyConfirm) return copy();
  confirmWithin("copy-draft-key","",copy,() => {
    copyDraftKey.classList.add("armed");
    copyDraftKey.textContent = "确认复制";
    return () => {
      copyDraftKey.classList.remove("armed");
      copyDraftKey.textContent = "复制";
    };
  });
};
dataKeyInput?.addEventListener("blur", () => {
  const hasDataKey = Boolean(state.dataKeyStatus?.remembered || state.dataKeyStatus?.sessionActive);
  if (hasDataKey && !dataKeyInput.value.trim()) {
    setSecretMask(dataKeyInput);
  }
});

openRecoverySettingsBtn?.addEventListener("click", openRecoverySettingsModal);
clearRecoveryAnswersBtn?.addEventListener("click", () => {
  recoveryAnswer1.value = "";
  showToast("已清空");
});
recoverySettingsForm?.addEventListener("submit", saveRecoverySettings);
closeRecoverySettingsBtn?.addEventListener("click", closeRecoverySettingsModal);
cancelRecoverySettingsBtn?.addEventListener("click", closeRecoverySettingsModal);
recoverySettingsModal?.addEventListener("click", (event) => {
  if (event.target === recoverySettingsModal) closeRecoverySettingsModal();
});
forgotPasswordForm?.addEventListener("submit", recoverAndUnlock);
closeForgotPasswordBtn?.addEventListener("click", closeForgotPasswordModal);
cancelForgotPasswordBtn?.addEventListener("click", closeForgotPasswordModal);
forgotPasswordModal?.addEventListener("click", (event) => {
  if (event.target === forgotPasswordModal) closeForgotPasswordModal();
});

openUrlBtn?.addEventListener("click", async () => {
  const entry = getActiveEntry();
  const targetUrl = normalizeUrl(entry?.url);
  if (!targetUrl) {
    showToast("当前记录没有网址");
    return;
  }
  const result = await window.vault?.openExternal?.(targetUrl);
  if (result?.ok && entry) {
    await markEntryLastUsed(entry);
  }
  showToast(result?.ok ? "已打开网址" : result?.error || "无法打开网址");
  touchActivity();
});

importVaultBtn?.addEventListener("click", importVaultFromFile);
document.getElementById("quickImport").addEventListener("click", importVaultFromFile);
document.getElementById("detailImport").addEventListener("click", importVaultFromFile);

syncBtn?.addEventListener("click", async () => {
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  let createdBackup = false;
  if (state.settings.backupBeforeExport) {
    const backup = await window.vault?.createBackup?.("before-export");
    if (!backup?.ok) {
      showToast(backup?.error || "自动备份失败");
      return;
    }
    createdBackup = true;
  }
  const result = await window.vault?.exportVaultFile?.(getVaultPayload());
  if (result?.ok) {
    showToast(createdBackup ? "已备份并导出加密文件" : "已导出加密文件");
    touchActivity();
  } else if (!result?.canceled) {
    showToast(result?.error || "导出失败");
  }
});

clearAllEntriesBtn?.addEventListener("click", async () => {
  if (!state.unlocked || state.confirmResolver) return;
  const previous = state.entries;
  const count = getVisibleEntries().length;
  if (!count) return showToast("没有可移除的记录");
  const approved = await confirmAction(`将全部 ${count} 条记录移至回收站？\n可在回收站中恢复，已启用的定时删除规则仍会生效。`, "clear-records");
  if (!approved || !state.unlocked || previous !== state.entries) return;
  const now = new Date().toISOString();
  const entries = previous.map(entry => entry.deletedAt ? entry : updateRecord(entry, {
    deletedAt:now,
    deletedFromFolderId:getEntryFolderId(entry),
    deletedFromFolderName:getFolderName(getEntryFolderId(entry)),
    folderId:"",
  }, now));
  if (!await commitMutation(entries)) return;
  state.renamingEntryId = "";
  hideEntryContextMenu();
  clearForm();
  renderEntries();
  showToast(`已将 ${count} 条记录移至回收站`);
  touchActivity();
});

biometricToggleBtn?.addEventListener("click", () => {
  toggleBiometricUnlock();
});

openRecycleBinBtn?.addEventListener("click", () => {
  state.recycleBinPage = 1;
  setSettingsSection("recycle-bin");
  touchActivity();
});

recycleSearch.addEventListener("input", searchRecycleBin);
recycleSearch.addEventListener("compositionend", searchRecycleBin);
clearRecycleSearch.addEventListener("click", clearRecycleQuery);

closeRecycleBinBtn?.addEventListener("click", () => {
  setSettingsSection("backup");
  touchActivity();
});

emptyRecycleBinBtn?.addEventListener("click", () => {
  emptyRecycleBin();
});

recyclePrevPageBtn?.addEventListener("click", () => {
  state.recycleBinPage = Math.max(1, state.recycleBinPage - 1);
  renderRecycleBinView();
  touchActivity();
});

recycleNextPageBtn?.addEventListener("click", () => {
  state.recycleBinPage += 1;
  renderRecycleBinView();
  touchActivity();
});

for (const field of [webdavServerUrl, webdavUsername, webdavAppPassword, webdavRemotePath]) {
  field.addEventListener("input", () => {
    connectionRevision++;
    connectionTest = "";
    connectionEdited = true;
    discardSyncDraft.classList.remove("hidden");
    connectionFeedback("连接信息尚未保存，后台同步仍使用已保存的配置。",true);
  });
}
discardSyncDraft.onclick = () => {
  resetConnectionDraft();
  syncWebdavSettingsForm();
};
saveWebdavBtn?.addEventListener("click", () => {
  configureWebdav(true);
});

testWebdavBtn?.addEventListener("click", () => {
  configureWebdav(false);
});
webdavAppPassword?.addEventListener("focus", () => {
  clearSecretMask(webdavAppPassword);
});
webdavAppPassword?.addEventListener("blur", () => {
  if ((state.syncConfig?.configured || state.syncConfig?.pausedAfterImport) && !webdavAppPassword.value) {
    setSecretMask(webdavAppPassword);
  }
});

uploadWebdavBtn?.addEventListener("click", () => {
  manualSync("upload");
});

downloadWebdavBtn?.addEventListener("click", () => {
  manualSync("download");
});

mergeWebdavBtn?.addEventListener("click", () => {
  manualSync("sync");
});

checkUpdateBtn?.addEventListener("click", () => {
  checkForAppUpdates();
});

downloadUpdateBtn?.addEventListener("click", async () => {
  if (downloadUpdateBtn?.dataset?.installMode === "true" && state.downloadedFilePath) {
    await installDownloadedUpdate(state.downloadedFilePath);
    return;
  }
  downloadAppUpdate();
});

cancelUpdateBtn?.addEventListener("click", async () => {
  if (!state.updateDownloading) return;
  cancelUpdateBtn.disabled = true;
  cancelUpdateBtn.textContent = "取消中...";
  if (updateProgressBar) updateProgressBar.style.width = "0%";
  if (updateProgressPercent) updateProgressPercent.textContent = "0%";
  if (updateProgressMeta) updateProgressMeta.textContent = "已取消";
  await window.vault?.cancelUpdateDownload?.();
  await new Promise((r) => setTimeout(r, 3000));
  state.updateDownloading = false;
  state.updateDownloadProgress = null;
  if (downloadUpdateBtn) {
    downloadUpdateBtn.disabled = false;
    downloadUpdateBtn.textContent = "下载并打开";
  }
  if (cancelUpdateBtn) {
    cancelUpdateBtn.classList.add("hidden");
    cancelUpdateBtn.textContent = "取消下载";
    cancelUpdateBtn.disabled = false;
  }
  if (updateProgressPanel) updateProgressPanel.classList.add("hidden");
  if (updateStatusText) updateStatusText.textContent = "下载已取消";
  syncUpdateSettings();
});

openReleaseBtn?.addEventListener("click", () => {
  openReleasePage();
});

dismissUpdateTodayBtn?.addEventListener("click", () => {
  dismissUpdateReminderToday();
});

closeUpdateReminderBtn?.addEventListener("click", () => {
  closeUpdateReminder();
});

updateReminderModal?.addEventListener("click", (event) => {
  if (event.target === updateReminderModal) {
    closeUpdateReminder();
  }
});

confirmModalCancelBtn?.addEventListener("click", () => {
  closeConfirmModal(false);
});
confirmModal.addEventListener("cancel", event => {
  event.preventDefault();
  closeConfirmModal(false);
});

confirmModalConfirmBtn?.addEventListener("click", () => {
  closeConfirmModal(true);
});

confirmModal?.addEventListener("click", (event) => {
  if (event.target === confirmModal) {
    closeConfirmModal(false);
  }
});

deleteEntryBtn.addEventListener("click", () => {
  if (!state.activeId || state.detailMode !== "read" || !state.unlocked) return;
  const entry = getActiveEntry();
  if (!entry) return;
  const deleteMessage = "再次点击删除「" + [entry?.site, entry?.alias || window.VaultSearch.maskAccount(entry?.account)].filter(Boolean).join(" · ") + "」";
  confirmWithin("delete-" + state.activeId, deleteMessage, async () => {
    desktopUI.close(true);
    const token = session;
    const previous = state.entries;
    const now = new Date().toISOString();
    if (!previous.includes(entry)) return;
    const deleted = updateRecord(entry, {
      deletedAt:now,
      deletedFromFolderId:getEntryFolderId(entry),
      deletedFromFolderName:getFolderName(getEntryFolderId(entry)),
      folderId:"",
    }, now);
    const pending = previous.map(item => item === entry ? deleted : item);
    state.entries = pending;
    sidebar.parentElement.inert = true;
    try {
      const saved = await persistVault();
      if (token !== session || !state.unlocked || state.entries !== pending) return;
      if (!saved) {
        if (state.entries === pending) state.entries = previous;
        showToast("删除失败，已保留原记录");
        return;
      }
      // Do not open a different account just because its neighbour was removed.
      clearForm();
      renderEntries();
      listInteractions.notify("已移至回收站", () => undoDeletion(deleted));
    } finally {
      if (token === session) {
        sidebar.parentElement.inert = false;
        touchActivity();
      }
    }
  }, () => {
    const label = deleteEntryBtn.querySelector("span");
    label.textContent = "确认移至回收站";
    deleteEntryBtn.classList.add("armed");
    return () => {
      label.textContent = "删除";
      deleteEntryBtn.classList.remove("armed");
    };
  });
});

function searchRecords(event) {
  if (!state.unlocked || event.isComposing || searchInput.value.trim() === renderedQuery) return;
  renderEntries({ searchChanged: true });
  touchActivity();
}
searchInput.addEventListener("input", searchRecords);
searchInput.addEventListener("compositionend", searchRecords);
function onTagInput(event) {
  if (event.isComposing || composingTags) return;
  const value = tagsInput.value;
  if (/[、/|;；,，\s]/.test(value)) {
    parseTags(value).forEach(addEditTag);
    tagsInput.value = "";
  }
  renderTagSuggestions();
  touchActivity();
}
tagsInput.addEventListener("input", onTagInput);
tagsInput.addEventListener("compositionstart", () => { composingTags = true; });
tagsInput.addEventListener("compositionend", event => {
  composingTags = false;
  onTagInput(event);
});
tagsInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || composingTags || event.keyCode === 229) return;
  event.preventDefault();
  parseTags(tagsInput.value).forEach(addEditTag);
  tagsInput.value = "";
  renderTagSuggestions();
  touchActivity();
});

tagsInput.addEventListener("focus", () => {
  state.tagInputFocused = true;
  renderTagSuggestions();
});

// A click on a suggestion must not first commit the incomplete search text.
tagSuggestions?.addEventListener("mousedown", event => event.preventDefault());
tagsInput.addEventListener("blur", event => {
  state.tagInputFocused = false;
  if (composingTags || tagSuggestions?.contains(event.relatedTarget)) return;
  const value = tagsInput.value.trim();
  if (value && state.editing) {
    state.editTags = [...new Set([...state.editTags, ...parseTags(value)])];
    tagsInput.value = "";
    renderTagPreview();
  }
  renderTagSuggestions();
});

tagSuggestions?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-tag-suggestion]");
  if (!button) return;
  addEditTag(button.dataset.tagSuggestion || "");
  tagsInput.value = "";
  renderTagSuggestions();
  tagsInput.focus();
  touchActivity();
});

priorityPicker?.addEventListener("click", (event) => {
  const button = event.target.closest(".priority-choice");
  if (!button) return;
  applyPriority(button.dataset.priority);
  touchActivity();
});

pinnedToggle?.addEventListener("click", async () => {
  const nextPinned = pinnedToggle.getAttribute("aria-pressed") !== "true";
  pinnedToggle.setAttribute("aria-pressed", String(nextPinned));
  pinnedToggle.querySelector("span:last-child").textContent = nextPinned ? "已置顶" : "不置顶";
  const entry = getActiveEntry();
  if (entry && !state.editing) {
    await persistContextEntry(entry, {pinned:nextPinned});
  }
  touchActivity();
});

entryPasswordInput.addEventListener("input", () => {
  syncPasswordStrength();
  touchActivity();
});

tagPreview.addEventListener("dblclick", (event) => {
  const button = event.target.closest(".tag-token");
  if (!button) return;
  const label = button.querySelector("span")?.textContent || "";
  if (label) removeEditTag(label);
});

tagPreview.addEventListener("click", (event) => {
  const removeButton = event.target.closest(".tag-remove");
  if (!removeButton) return;
  event.preventDefault();
  event.stopPropagation();
  const token = removeButton.closest(".tag-token");
  const label = token?.querySelector("span")?.textContent || "";
  if (label) removeEditTag(label);
});

function syncDraftCopies() {
  for (const button of copyFeedback.drafts) {
    button.disabled = !state.editing || !editableFields[button.dataset.draftCopy].value;
  }
}

for (const button of copyFeedback.drafts) {
  const field = button.dataset.draftCopy;
  const input = editableFields[field];
  input.addEventListener("input", () => {
    cancelConfirmations();
    copyFeedback.reset();
    syncDraftCopies();
  });
  button.onclick = () => {
    const valid = () => state.unlocked && state.editing && input.value && !document.querySelector("dialog[open]");
    if (!valid()) return;
    const perform = async () => {
      if (!valid()) return;
      cancelConfirmations();
      const id = copyFeedback.begin();
      if (await copyToClipboard(input.value,"",id) && valid()) copyFeedback.finish(id,button);
    };
    if (state.settings.copyConfirm) confirmWithin("draft-" + field, "", perform, () => copyFeedback.arm(button));
    else perform();
    touchActivity();
  };
}

function copyEntryField(tile, entry, field) {
  const quick = Boolean(tile.dataset.quickCopy);
  const valid = () => state.unlocked && !state.editing && !isSettingsOpen() &&
    tile.isConnected && !state.renamingFolderId && !state.renamingEntryId && !document.querySelector("dialog[open]") &&
    (quick ? state.entries.includes(entry) && !entry.deletedAt : state.detailMode === "read" && entry === getActiveEntry());
  if (!entry || !entry[field] || !valid()) return;
  const perform = async () => {
    if (!valid()) return;
    cancelConfirmations();
    const id = copyFeedback.begin();
    if (!await copyToClipboard(entry[field], "", id) || !valid()) return;
    copyFeedback.finish(id, tile, state.settings.clipboardClearSeconds);
    await markEntryLastUsed(entry);
  };
  const source = !quick ? "detail" : tile.closest(".row-copies") ? "list" : "search";
  if (state.settings.copyConfirm) {
    confirmWithin(JSON.stringify(["copy",source,entry.id,field]), "", perform, () => copyFeedback.arm(tile));
  } else perform();
  touchActivity();
}
copyFeedback.buttons.forEach(tile => {
  const field = tile.dataset.copyField;
  if (field === "account" || field === "password") {
    const modifier = window.vault?.platform === "darwin" ? "⌘⇧" : "Ctrl+Shift+";
    tile.title = tile.textContent.trim() + " (" + modifier + (field === "account" ? "U" : "P") + ")";
  }
  tile.onclick = () => copyEntryField(tile,getActiveEntry(),field);
});

largePassword.onclick = () => {
  const entry = getActiveEntry();
  if (!entry?.password || !state.unlocked || state.detailMode !== "read" || document.querySelector("dialog[open]")) return;
  leaveRecord();
  largeType.open(entry.password);
  touchActivity();
};

toggleReadPassword?.addEventListener("click", (event) => {
  event.stopPropagation();
  state.readPasswordVisible = !state.readPasswordVisible;
  renderReadView(getActiveEntry());
  touchActivity();
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((node) => node.classList.remove("chip-active"));
    chip.classList.add("chip-active");
    state.activeFilter = chip.textContent.trim();
    renderEntries();
    touchActivity();
  });
});

tagFilterSelect?.addEventListener("change", () => {
  state.activeTagFilter = tagFilterSelect.value;
  renderEntries();
  vaultList.scrollTop = 0;
  touchActivity();
});

priorityFilterSelect?.addEventListener("change", () => {
  state.activePriorityFilter = priorityFilterSelect.value;
  renderEntries();
  vaultList.scrollTop = 0;
  touchActivity();
});

const quickFolder = document.getElementById("quickFolder");
quickFolder.title = "新建分组 (" + (window.vault?.platform === "darwin" ? "⇧⌘N" : "Ctrl+Shift+N") + ")";
quickFolder.onclick = document.getElementById("newFolderBtn").onclick = () => startNewFolder();
document.getElementById("moveEntryBtn").onclick = () => {
  const active = getActiveEntry();
  if (!active || state.detailMode !== "read") return;
  const list = document.getElementById("moveOptions");
  if (!list.classList.contains("hidden")) {
    list.classList.add("hidden");
    return;
  }
  syncEntryFolderMenu(active, list);
  list.classList.remove("hidden");
  list.querySelector("button:enabled")?.focus();
};
document.getElementById("moveOptions").onclick = async event => {
  const button = event.target.closest("button");
  const entry = getActiveEntry();
  if (!button || !entry || state.detailMode !== "read") return;
  desktopUI.close(true);
  if (button.dataset.menuAction === "create-folder") return startNewFolder(entry);
  await moveEntryToFolder(entry, button.dataset.folderId);
};
document.getElementById("pinEntryBtn").onclick = () => {
  const entry = getActiveEntry();
  if (!entry || state.detailMode !== "read") return;
  desktopUI.close(true);
  persistContextEntry(entry, {pinned:!entry.pinned}, entry.pinned ? "已取消置顶" : "已置顶");
};

const review = window.ReviewPanels.create({
  hint: entry => vaultSearch.hint(entry),
  search: vaultSearch.filter,
  switchTo: setActiveEntry,
  cancel: deferConflict,
  resolve: manualSync,
  async select(id) {
    if (!await setActiveEntry(id)) return;
    document.getElementById("locateActive").click();
  }
});
function closeSyncPanel(focus = false) {
  syncPanel.classList.add("hidden");
  topSyncStatus.setAttribute("aria-expanded", "false");
  if (focus) topSyncStatus.focus();
}
topSyncStatus.addEventListener("click", () => {
  if (!state.unlocked) return;
  if (!syncPanel.classList.contains("hidden")) return closeSyncPanel(true);
  syncTopSyncStatus();
  syncPanel.classList.remove("hidden");
  topSyncStatus.setAttribute("aria-expanded", "true");
  document.getElementById("syncClose").focus();
});
document.getElementById("syncClose").onclick = () => closeSyncPanel(true);
document.getElementById("syncSettings").onclick = async () => {
  closeSyncPanel(true);
  if (await openSettingsView() && state.unlocked) setSettingsSection("sync");
};
document.getElementById("syncAction").onclick = () => {
  closeSyncPanel(true);
  manualSync("sync");
};
for (const name of ["pointerdown","focusin"]) document.addEventListener(name, event => {
  if (!syncPanel.contains(event.target) && !topSyncStatus.contains(event.target)) closeSyncPanel();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !syncPanel.classList.contains("hidden")) {
    e.preventDefault();
    closeSyncPanel(true);
  }
});
switchAccountBtn.onclick = () => {
  const active = getActiveEntry();
  const members = active && vaultSearch.siteMembers(active);
  if (!state.unlocked || state.detailMode !== "read" || !members) return;
  leaveRecord();
  review.accounts.open(active, sortEntries(members), sortFolders());
  touchActivity();
};
document.getElementById("addSiteAccount").onclick = () => beginNewEntry(true);
document.getElementById("addPeer").onclick = () => {
  if (!document.getElementById("accountDialog").open) return;
  review.accounts.close();
  beginNewEntry(true);
};
document.getElementById("healthBtn").onclick = () => {
  if (!state.unlocked) return;
  if (state.editing) { showToast("请先保存或退出编辑"); return; }
  leaveRecord();
  review.openHealth(state.entries);
};
document.getElementById("quickFind").onclick = () => searchInput.focus();
document.getElementById("quickAdd").onclick = () => newEntryBtn.click();

for (const [control,key] of [
  [autoLockMinutes,"autoLockMinutes"], [clipboardClearSeconds,"clipboardClearSeconds"],
  [cloudCheckMinutes,"cloudCheckMinutes"], [passwordLengthSetting,"passwordLength"],
  [copyConfirmSetting,"copyConfirm"], [backupExportSetting,"backupBeforeExport"],
  [recycleRetentionSetting,"recycleRetention"],
]) control.addEventListener("change", () => saveSettings(control,key));

document.querySelectorAll(".nav-item").forEach((nav) => {
  nav.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((node) => node.classList.remove("nav-active"));
    nav.classList.add("nav-active");
  });
});

document.querySelectorAll("[data-window-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.windowAction;
    if (action === "close") window.vault?.closeWindow?.();
    if (action === "minimize") window.vault?.minimizeWindow?.();
    if (action === "maximize") window.vault?.toggleMaximizeWindow?.();
  });
});

entryContextMenu?.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-menu-action]");
  if (!button) return;
  const entry = state.entries.find((item) => item.id === state.contextEntryId);
  if (!entry) return hideEntryContextMenu();

  const action = button.dataset.menuAction;
  if (action === "edit" || action === "alias") {
    hideEntryContextMenu();
    const switched = await setActiveEntry(entry.id);
    if (!switched) return;
    setEditing(true);
    if (action === "alias") {
      aliasInput.focus();
      aliasInput.select();
    }
    return;
  }
  if (action === "rename") {
    hideEntryContextMenu();
    renameContextEntry(entry);
    return;
  }
  if (action === "create-folder") return startNewFolder(entry);
  if (action === "move-folder") {
    await moveEntryToFolder(entry, button.dataset.folderId || "");
    touchActivity();
    return;
  }
  if (action === "toggle-favorite") {
    hideEntryContextMenu();
    await persistContextEntry(entry, {favorite:!entry.favorite}, entry.favorite ? "已取消收藏" : "已收藏");
    return;
  }
  if (action === "toggle-pin") {
    hideEntryContextMenu();
    await persistContextEntry(entry, {pinned:!entry.pinned}, entry.pinned ? "已取消置顶" : "已置顶");
    return;
  }
  if (button.dataset.priority) {
    hideEntryContextMenu();
    await persistContextEntry(entry, {priority:normalizePriority(button.dataset.priority)}, "优先级已更新");
  }
});

folderContextMenu?.addEventListener("click", async (event) => {
  const priorityButton = event.target.closest("[data-folder-priority]");
  if (priorityButton) {
    const folderId = state.contextFolderId;
    const nextPriority = priorityButton.dataset.folderPriority;
    hideFolderContextMenu();
    if (!getFolder(folderId) || !nextPriority) return;
    await setFolderPriority(folderId, nextPriority);
    touchActivity();
    return;
  }
  const button = event.target.closest("[data-folder-action]");
  if (!button) return;
  const folderId = state.contextFolderId;
  if (!getFolder(folderId)) return hideFolderContextMenu();

  const action = button.dataset.folderAction;
  hideFolderContextMenu();
  if (action === "rename") {
    renameContextFolder(folderId);
    touchActivity();
    return;
  }
  if (action === "delete") {
    await deleteContextFolder(folderId);
    touchActivity();
  }
});

sidebarContextMenu?.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-sidebar-action]");
  if (!button) return;
  const action = button.dataset.sidebarAction;
  hideSidebarContextMenu();
  if (action !== "new-folder") return;
  if (!state.unlocked) {
    showToast("请先解锁保险箱");
    return;
  }
  if (isSettingsOpen()) {
    showToast("请先退出设置页");
    return;
  }
  startNewFolder();
  touchActivity();
});

sidebar?.addEventListener("contextmenu", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest("[data-entry]") || target.closest("[data-folder]")) return;
  if (target.closest("input, select, button, .settings-nav")) return;
  showSidebarContextMenu(event);
});

window.addEventListener("mousemove", touchActivity, { passive: true });
window.addEventListener("pointerdown", touchActivity, { passive: true });
window.addEventListener("scroll", touchActivity, { passive: true });
window.addEventListener("keydown", (event) => {
  touchActivity();
  if (event.key === "Escape" && !event.isComposing && event.keyCode !== 229 && !event.defaultPrevented) {
    if (document.querySelector("dialog[open]")) return;
    closeAllFilterMenus();
    hideListMenus();
  }
});
window.addEventListener("click", (event) => {
  if (entryContextMenu?.contains(event.target)) return;
  if (folderContextMenu?.contains(event.target)) return;
  if (sidebarContextMenu?.contains(event.target)) return;
  if (state.contextEntryId || state.contextFolderId || sidebarContextMenu.onkeydown) hideListMenus();
});

function showMainVault(payload) {
  if (!payload?.vault) return;
  const token = ++session;
  state.unlocked = true;
  state.justCreatedVault = Boolean(payload.needsSetup);
  state.unlockSyncJob = null;
  document.body.classList.remove("auth-mode");
  authScreen.classList.add("hidden");
  vaultScreen.classList.remove("hidden");
  requestAnimationFrame(() => {
    if (!state.unlocked || token !== session) return;
    loadVaultPayload(payload.vault, { revision:payload.revision });
    if (payload.restored) backupRestore.complete(payload.restored);
    syncPrimaryActionButton();
    syncDetailSurface();
    // The login window has no records. Only sync after the vault window has
    // loaded its real payload. A late callback must not reopen a locked vault.
    syncCloudAfterUnlock().catch(() => {
      if (token === session) setSyncError("同步失败，本地数据仍可使用");
    });
    autoCheckForAppUpdatesAfterUnlock();
  });
}

window.vault?.onShowVault?.(showMainVault);
window.vault?.onRequestClose?.(async id => {
  if (!state.unlocked || !state.editing || state.confirmResolver) return;
  if (newEntryBtn.disabled || state.persistJob) return showToast("正在保存，请稍后再退出");
  const token = session;
  generator.close();
  hideEditorPassword();
  if (!await confirmDiscardUnsavedEntryChanges("退出会丢失尚未保存的修改，确定放弃吗？")) return;
  if (state.unlocked && state.editing && token === session) window.vault.confirmExit(id);
});
window.vault?.onVaultUpdated?.((payload) => {
  if (state.unlocked && payload?.vault) loadVaultPayload(payload.vault, { preserveView: true, revision:payload.revision });
});

window.vault?.onClearAuth?.(() => {
  resetVaultState();
  document.body.classList.add("auth-mode");
  authScreen.classList.remove("hidden");
  vaultScreen.classList.add("hidden");
  refreshRecoveryStatus();
  refreshDataKeyStatus();
  state.updateAutoChecked = false;
});

window.vault?.onUpdateDownloadProgress?.((progress) => {
  state.updateDownloadProgress = {
    ...state.updateDownloadProgress,
    ...progress,
  };
  syncUpdateSettings();
});

function applyAuthStatus(status) {
  state.hasVaultFile = Boolean(status?.hasVault);
  state.vaultCorrupted = Boolean(status?.corrupted);
  if (status?.biometric) {
    state.biometricStatus = {
      supported: Boolean(status.biometric.supported),
      configured: Boolean(status.biometric.configured),
      corrupted: Boolean(status.biometric.corrupted),
      updatedAt: status.biometric.updatedAt || "",
      unavailableReason: status.biometric.unavailableReason || "",
    };
  }
  if (status?.dataKey) {
    state.dataKeyStatus = {
      supported: Boolean(status.dataKey.supported),
      remembered: Boolean(status.dataKey.remembered),
      sessionActive: Boolean(status.dataKey.sessionActive),
      required: Boolean(status.dataKey.required),
      corrupted: Boolean(status.dataKey.corrupted),
      updatedAt: status.dataKey.updatedAt || "",
      unavailableReason: status.dataKey.unavailableReason || "",
    };
  }
  if (state.vaultCorrupted || !state.hasVaultFile) authHelper.classList.remove("is-error");
  updateUnlockCooldown(status?.lockedUntil);
  syncAuthSecondaryAction();
  syncBiometricSettings();
  syncDataKeySettings();
  refreshStatusText();
  syncDetailSurface();
}
window.vault?.onStatus?.(applyAuthStatus);

queueMicrotask(() => {
  refreshAppInfo();
  initAuthState();
  syncDetailSurface();
});
