const { app, BrowserWindow, Menu, dialog, ipcMain, safeStorage, shell, systemPreferences, powerMonitor, clipboard } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const { atomicWrite, atomicWriteJson, createClipboardOwner } = require("./main-storage");
const { registerImport } = require("./main-import");
const {
  indexEntries, makeSyncIndex, planVaultSync, remotePrecondition, encodeRemoteVault, readVaultResponse,
} = require("./main-sync");
const { RELEASES, selectReleaseAsset, fetchLatestRelease, downloadReleaseAsset, verifyFile } = require("./main-update");
const { getPlatformConfig } = require("../platforms");

let loginWindow = null;
let vaultWindow = null;
let vaultCache = null;
let activeMasterPassword = "";
let activeDataKey = "";
let vaultFingerprint = "";
let vaultTasks = new AbortController();
let cancelImport;
let restoreReceipt = null;
let pendingSyncChoice = null;
let pendingSyncReceipt = null;
let syncingSession = null;
const clipboardOwner = createClipboardOwner(clipboard);
let justCreatedVault = false;
let unlockFailures = 0;
let unlockLockedUntil = 0;
let isQuitting = false;
let editorOpen = false;
let exitRequest = "";

const IV_LENGTH = 12;
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;
const PBKDF2_ROUNDS = 250000;
const FAILED_ATTEMPTS_LIMIT = 5;
const FAILED_ATTEMPT_LOCK_MS = 30000;
const BACKUP_LIMIT = 10;
const ALLOWED_EXTERNAL_PROTOCOLS = new Set(["http:", "https:"]);
const platformConfig = getPlatformConfig(process.platform);
const isMac = platformConfig.isMac;
const isWindows = platformConfig.isWindows;
const VAULT_FORMAT_V2 = "coco-dense-envelope-v2";
const VAULT_FORMAT_V3 = "coco-dense-envelope-v3";
const REMOTE_WRITE_VERIFY_ATTEMPTS = 6;
const REMOTE_WRITE_VERIFY_DELAY_MS = 700;
const APP_NAME = "Coco_Dense";
// 0.2.x used the package name for Electron userData. Keep the vault and single-instance lock in that directory.
if (!app.commandLine.hasSwitch("user-data-dir")) {
  const dataDir = path.join(app.getPath("appData"), "coco-dense");
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  app.setPath("userData", dataDir);
}
const gotSingleInstanceLock = app.requestSingleInstanceLock();
let currentDownloadController = null;
let lastDownload = null;

if (!gotSingleInstanceLock) {
  app.quit();
}

function getAppIconPath() {
  return platformConfig.iconPath;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function stableJsonHash(value) {
  return crypto.createHash("sha256").update(stableStringify(value)).digest("hex");
}

function deriveKey(masterPassword, saltBase64, rounds = PBKDF2_ROUNDS) {
  if (!Number.isSafeInteger(rounds) || rounds < 1 || rounds > 5000000) {
    throw new Error("无效的密钥派生轮数");
  }
  return crypto.pbkdf2Sync(
    String(masterPassword ?? ""),
    Buffer.from(saltBase64, "base64"),
    rounds,
    KEY_LENGTH,
    "sha256",
  );
}

function encryptLegacyJson(masterPassword, payload) {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = crypto.pbkdf2Sync(String(masterPassword ?? ""), salt, PBKDF2_ROUNDS, KEY_LENGTH, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: 1,
    kdf: "pbkdf2",
    rounds: PBKDF2_ROUNDS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

function decryptLegacyJson(masterPassword, vault) {
  const key = deriveKey(masterPassword, vault.salt, vault.rounds || PBKDF2_ROUNDS);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(vault.iv, "base64"));
  decipher.setAuthTag(Buffer.from(vault.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(vault.data, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8"));
}

function encryptBufferWithPassword(masterPassword, buffer) {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = crypto.pbkdf2Sync(String(masterPassword ?? ""), salt, PBKDF2_ROUNDS, KEY_LENGTH, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: 1,
    kdf: "pbkdf2",
    rounds: PBKDF2_ROUNDS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

function decryptBufferWithPassword(masterPassword, wrapped) {
  const key = deriveKey(masterPassword, wrapped.salt, wrapped.rounds || PBKDF2_ROUNDS);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(wrapped.iv, "base64"));
  decipher.setAuthTag(Buffer.from(wrapped.tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(wrapped.data, "base64")),
    decipher.final(),
  ]);
}

function encryptWithVaultKey(vaultKey, payload) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", vaultKey, iv);
  const plaintext = Buffer.from(JSON.stringify(payload ?? null), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: 1,
    alg: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

function decryptWithVaultKey(vaultKey, wrapped) {
  const decipher = crypto.createDecipheriv("aes-256-gcm", vaultKey, Buffer.from(wrapped.iv, "base64"));
  decipher.setAuthTag(Buffer.from(wrapped.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(wrapped.data, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8"));
}

function decodeVaultEntries(vaultKey, encryptedEntries) {
  try {
    if (!encryptedEntries || typeof encryptedEntries !== "object") throw new Error();
    const items = Array.isArray(encryptedEntries) ? encryptedEntries : Object.values(encryptedEntries);
    return items.map((item) => {
      const entry = decryptWithVaultKey(vaultKey, item?.sealed || item);
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error();
      return entry;
    });
  } catch {
    throw makeUnlockError("保险箱中有无法读取的记录，请恢复完整备份", "CORRUPT_ENTRIES");
  }
}

function isEnvelopeVault(vault) {
  return vault?.version === 2 && vault?.format === VAULT_FORMAT_V2 && vault?.key;
}

function isDataKeyVault(vault) {
  return vault?.version === 3 && vault?.format === VAULT_FORMAT_V3 && vault?.auth && vault?.key;
}

function makeUnlockError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function encryptJson(masterPassword, payload, options = {}) {
  const vaultKey = options.vaultKey || crypto.randomBytes(KEY_LENGTH);
  const dataKey = String(options.dataKey ?? "").trim();
  const useDataKeyVault = Boolean(options.format === "v3" || dataKey);
  const now = new Date().toISOString();
  const meta = {
    version: payload?.version || 1,
    createdAt: payload?.createdAt || now,
    updatedAt: payload?.updatedAt || now,
  };
  const entries = Array.isArray(payload?.entries) ? payload.entries : [];

  if (useDataKeyVault) {
    if (!dataKey) {
      throw new Error("请先设置数据钥匙");
    }
    return {
      version: 3,
      format: VAULT_FORMAT_V3,
      auth: {
        version: 1,
        wrapped: encryptBufferWithPassword(masterPassword, crypto.randomBytes(KEY_LENGTH)),
      },
      key: encryptBufferWithPassword(dataKey, vaultKey),
      meta: encryptWithVaultKey(vaultKey, meta),
      settings: encryptWithVaultKey(vaultKey, payload?.settings || {}),
      entries: entries.map((entry) => ({
        id: String(entry?.id ?? ""),
        updatedAt: String(entry?.updatedAt || entry?.lastUsedAt || entry?.createdAt || ""),
        deletedAt: String(entry?.deletedAt || ""),
        sealed: encryptWithVaultKey(vaultKey, entry),
      })),
    };
  }

  return {
    version: 2,
    format: VAULT_FORMAT_V2,
    key: encryptBufferWithPassword(masterPassword, vaultKey),
    meta: encryptWithVaultKey(vaultKey, meta),
    settings: encryptWithVaultKey(vaultKey, payload?.settings || {}),
    entries: entries.map((entry) => ({
      id: String(entry?.id ?? ""),
      updatedAt: String(entry?.updatedAt || entry?.lastUsedAt || entry?.createdAt || ""),
      deletedAt: String(entry?.deletedAt || ""),
      sealed: encryptWithVaultKey(vaultKey, entry),
    })),
  };
}

function verifyDataKeyVaultMaster(masterPassword, vault) {
  try {
    decryptBufferWithPassword(masterPassword, vault.auth.wrapped);
    return true;
  } catch {
    return false;
  }
}

function decryptVault(masterPassword, vault, options = {}) {
  if (isDataKeyVault(vault)) {
    if (!verifyDataKeyVaultMaster(masterPassword, vault)) {
      throw makeUnlockError("密码错误", "MASTER_PASSWORD_INVALID");
    }
    const dataKey = String(options.dataKey ?? activeDataKey ?? "").trim();
    if (!dataKey) {
      throw makeUnlockError("请输入数据钥匙", "DATA_KEY_REQUIRED");
    }
    let vaultKey = null;
    try {
      vaultKey = decryptBufferWithPassword(dataKey, vault.key);
    } catch {
      throw makeUnlockError("数据钥匙不正确", "DATA_KEY_INVALID");
    }
    const meta = decryptWithVaultKey(vaultKey, vault.meta);
    const settings = vault.settings ? decryptWithVaultKey(vaultKey, vault.settings) : {};
    const entries = decodeVaultEntries(vaultKey, vault.entries);
    return {
      legacy: false,
      dataKeyVault: true,
      vaultKey,
      payload: {
        version: meta?.version || 1,
        createdAt: meta?.createdAt || new Date().toISOString(),
        updatedAt: meta?.updatedAt || new Date().toISOString(),
        entries,
        settings,
      },
    };
  }

  if (isEnvelopeVault(vault)) {
    const vaultKey = decryptBufferWithPassword(masterPassword, vault.key);
    const meta = decryptWithVaultKey(vaultKey, vault.meta);
    const settings = vault.settings ? decryptWithVaultKey(vaultKey, vault.settings) : {};
    const entries = decodeVaultEntries(vaultKey, vault.entries);
    return {
      legacy: false,
      vaultKey,
      payload: {
        version: meta?.version || 1,
        createdAt: meta?.createdAt || new Date().toISOString(),
        updatedAt: meta?.updatedAt || new Date().toISOString(),
        entries,
        settings,
      },
    };
  }

  const payload = decryptLegacyJson(masterPassword, vault);
  if (!Array.isArray(payload?.entries) || payload.entries.some((entry) => !entry || typeof entry !== "object")) {
    throw makeUnlockError("旧版保险箱记录格式不完整，请从备份恢复", "CORRUPT_ENTRIES");
  }
  return { legacy: true, vaultKey: null, payload };
}

function decryptJson(masterPassword, vault, options = {}) {
  return decryptVault(masterPassword, vault, options).payload;
}

function encryptText(secret, text) {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = crypto.pbkdf2Sync(String(secret ?? ""), salt, PBKDF2_ROUNDS, KEY_LENGTH, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(String(text ?? ""), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: 1,
    kdf: "pbkdf2",
    rounds: PBKDF2_ROUNDS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

function decryptText(secret, wrapped) {
  const key = deriveKey(secret, wrapped.salt);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(wrapped.iv, "base64"));
  decipher.setAuthTag(Buffer.from(wrapped.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(wrapped.data, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function defaultVault() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    entries: [],
  };
}

function loadVaultFile() {
  const filePath = getVaultFilePath();
  try {
    const source = fs.readFileSync(filePath, "utf8");
    const raw = JSON.parse(source);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { exists: true, corrupted: true, data: null };
    }
    return { exists: true, corrupted: false, data: raw, fingerprint: fileFingerprint(source) };
  } catch (error) {
    if (error.code === "ENOENT") return { exists: false, corrupted: false, data: null };
    return { exists: true, corrupted: true, data: null };
  }
}

function fileFingerprint(source) {
  return crypto.createHash("sha256").update(source).digest("hex");
}

// An absent file is a real precondition during first creation. Hash the raw
// bytes even for a damaged file so a deliberate restore remains possible.
function currentVaultFingerprint() {
  try {
    return fileFingerprint(fs.readFileSync(getVaultFilePath()));
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}

// Bind every renderer-editable snapshot to the encrypted bytes it came from.
// Keep the revision outside the vault so it cannot enter exports or WebDAV.
function vaultSnapshot(vault = vaultCache) {
  return { vault, revision: vaultFingerprint };
}

function invalidateVaultTasks() {
  cancelImport?.();
  restoreReceipt = null;
  pendingSyncChoice = null;
  pendingSyncReceipt = null;
  vaultTasks.abort(new Error("保险箱已锁定或内容已变更，请重新操作"));
  vaultTasks = new AbortController();
}

function assertUnchanged(state = loadVaultFile()) {
  if (!vaultFingerprint || state.fingerprint !== vaultFingerprint) {
    throw makeUnlockError("本地保险箱已被修改或损坏，请重新解锁后再试", "VAULT_CHANGED");
  }
}

function saveVaultFile(content, expected = vaultFingerprint, prepare) {
  const source = JSON.stringify(content, null, 2);
  const filePath = getVaultFilePath();
  let undo;
  const check = () => {
    if (expected !== currentVaultFingerprint()) {
      throw makeUnlockError("保存前本地文件发生变更，请重新解锁", "VAULT_CHANGED");
    }
  };
  try {
    atomicWrite(filePath, source, () => {
      check();
      if (prepare) {
        undo = prepare();
        check();
      }
    });
  } catch (error) {
    undo?.();
    throw error;
  }
  vaultFingerprint = fileFingerprint(source);
  invalidateVaultTasks();
}

function getVaultFilePath() {
  return path.join(app.getPath("userData"), "vault.json");
}

function getRecoveryFilePath() {
  return path.join(app.getPath("userData"), "recovery.json");
}

function getSyncConfigFilePath() {
  return path.join(app.getPath("userData"), "sync.json");
}

function getBiometricFilePath() {
  return path.join(app.getPath("userData"), "biometric.json");
}

function getDataKeyFilePath() {
  return path.join(app.getPath("userData"), "data-key.json");
}

function normalizeRemotePath(remotePath) {
  const trimmed = String(remotePath ?? "").trim() || "/CocoDense/vault.json";
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return normalized.replace(/\/{2,}/g, "/");
}

function normalizeAppPassword(appPassword) {
  // Spaces may be part of the provider's password. Only an empty field means
  // "keep using the saved one" for the same account.
  return String(appPassword ?? "");
}

function normalizeServerUrl(serverUrl) {
  const value = String(serverUrl ?? "").trim();
  if (!value) return "";
  const parsed = new URL(value);
  if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
    throw new Error("WebDAV 地址只允许 http 或 https");
  }
  if (parsed.username || parsed.password) throw new Error("WebDAV 地址不能包含账号或密码");
  if (!parsed.pathname.endsWith("/")) {
    parsed.pathname = `${parsed.pathname}/`;
  }
  return parsed.href;
}

function encryptLocalSecret(secret) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("系统加密存储不可用");
  }
  return safeStorage.encryptString(String(secret ?? "")).toString("base64");
}

function decryptLocalSecret(secret) {
  if (!secret) return "";
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("系统加密存储不可用");
  }
  return safeStorage.decryptString(Buffer.from(secret, "base64"));
}

function loadSyncConfig({ includePassword = false, allowPaused = false } = {}) {
  const filePath = getSyncConfigFilePath();
  if (!fs.existsSync(filePath)) {
    return {
      configured: false,
      serverUrl: "",
      username: "",
      remotePath: "/CocoDense/vault.json",
      updatedAt: "",
      lastSyncedAt: "",
      lastCheckedAt: "",
      localPending: false,
      appPassword: "",
    };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const config = {
      configured: Boolean(!raw?.pausedAfterImport && raw?.serverUrl && raw?.username && raw?.password),
      pausedAfterImport: Boolean(raw?.pausedAfterImport),
      serverUrl: String(raw?.serverUrl ?? ""),
      username: String(raw?.username ?? ""),
      remotePath: normalizeRemotePath(raw?.remotePath),
      updatedAt: String(raw?.updatedAt ?? ""),
      lastSyncedAt: String(raw?.lastSyncedAt ?? ""),
      lastCheckedAt: String(raw?.lastCheckedAt ?? ""),
      localPending: Boolean(raw.localPending || (raw.localFingerprint && vaultFingerprint && raw.localFingerprint !== vaultFingerprint)),
      appPassword: "",
    };
    if (includePassword && (config.configured || (allowPaused && config.pausedAfterImport))) {
      config.appPassword = decryptLocalSecret(raw.password);
      config.remoteFingerprint = raw.remoteFingerprint || "";
      config.baseline = raw.baseline;
    }
    return config;
  } catch {
    return {
      configured: false,
      corrupted: true,
      serverUrl: "",
      username: "",
      remotePath: "/CocoDense/vault.json",
      updatedAt: "",
      lastSyncedAt: "",
      lastCheckedAt: "",
      localPending: false,
      appPassword: "",
    };
  }
}

function saveSyncConfig(config) {
  let previous = {};
  if (fs.existsSync(getSyncConfigFilePath())) {
    try {
      previous = JSON.parse(fs.readFileSync(getSyncConfigFilePath(), "utf8"));
    } catch {
      previous = {};
    }
  }
  if (previous.pausedAfterImport && config.confirmAfterImport !== true) {
    return { ok: false, error: "同步已暂停，请先确认关联当前保险箱与远端文件" };
  }
  const serverUrl = normalizeServerUrl(config.serverUrl);
  const username = String(config.username ?? "").trim();
  const remotePath = normalizeRemotePath(config.remotePath);
  const appPassword = normalizeAppPassword(config.appPassword);
  if (!serverUrl) return { ok: false, error: "请填写 WebDAV 地址" };
  if (!username) return { ok: false, error: "请填写 WebDAV 用户名" };
  if (!appPassword && (!previous.password || previous.serverUrl !== serverUrl || previous.username !== username)) {
    return { ok: false, error: "修改地址或账号后，请重新填写 WebDAV 应用密码" };
  }

  const sameTarget =
    String(previous.serverUrl ?? "") === serverUrl &&
    String(previous.username ?? "").trim() === username &&
    normalizeRemotePath(previous.remotePath ?? "/CocoDense/vault.json") === remotePath;
  const content = {
    version: 1,
    serverUrl,
    username,
    remotePath,
    password: appPassword ? encryptLocalSecret(appPassword) : previous.password,
    updatedAt: new Date().toISOString(),
    remoteFingerprint: sameTarget ? previous.remoteFingerprint || "" : "",
    localFingerprint: sameTarget ? previous.localFingerprint || "" : "",
    localPending: sameTarget && Boolean(previous.localPending),
    baseline: sameTarget ? previous.baseline : undefined,
    lastSyncedAt: sameTarget ? String(previous.lastSyncedAt ?? "") : "",
    lastCheckedAt: sameTarget ? String(previous.lastCheckedAt ?? "") : "",
  };
  // Manual sync may be run with a new form before "Save configuration".
  // Only attach the sealed receipt to that exact destination and vault.
  if (pendingSyncReceipt?.target === syncTarget(content)) {
    Object.assign(content, pendingSyncReceipt.status);
  }
  fs.mkdirSync(path.dirname(getSyncConfigFilePath()), { recursive: true });
  atomicWriteJson(getSyncConfigFilePath(), content);
  if (pendingSyncReceipt?.target === syncTarget(content)) pendingSyncReceipt = null;
  if (!sameTarget || appPassword || previous.pausedAfterImport) invalidateVaultTasks();
  return { ok: true, config: loadSyncConfig() };
}

function syncTarget(config) {
  return stableJsonHash([config.serverUrl, config.username, config.remotePath]);
}

// Use a separate, purpose-bound subkey of this vault's random key. No record
// values, unkeyed password digests or extra key material go into sync.json.
function withBaselineKey(wrapped, fn) {
  const password = isDataKeyVault(wrapped) ? activeDataKey : activeMasterPassword;
  const key = decryptBufferWithPassword(password, wrapped.key);
  let subkey;
  try {
    subkey = crypto.createHmac("sha256", key).update("coco-dense-sync-index-v1").digest();
    return fn(subkey);
  } finally {
    key.fill(0);
    subkey?.fill(0);
  }
}

function openSyncIndex(config, wrapped) {
  if (!config.baseline || !config.remoteFingerprint) return null;
  try {
    const base = withBaselineKey(wrapped, (key) => decryptWithVaultKey(key, config.baseline));
    if (base.target === syncTarget(config) && base.remote === config.remoteFingerprint) return base.index;
  } catch {
    // Missing or invalid history means every differing pair needs review.
  }
  return null;
}

function sealSyncIndex(config, wrapped, remote, index) {
  return withBaselineKey(wrapped, (key) => encryptWithVaultKey(key, {
    target: syncTarget(config), remote, index,
  }));
}

function touchSyncStatus(config, receipt) {
  const timestamp = new Date().toISOString();
  const target = syncTarget(config);
  const filePath = getSyncConfigFilePath();
  const status = { lastCheckedAt: timestamp };
  if (receipt) {
    Object.assign(status, receipt, {
      localFingerprint: vaultFingerprint,
      lastSyncedAt: receipt.localPending ? config.lastSyncedAt : timestamp,
    });
    pendingSyncReceipt = { target, status };
  }
  try {
    if (!fs.existsSync(filePath)) return status;
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (raw.pausedAfterImport || syncTarget(raw) !== target) return status;
    atomicWriteJson(filePath, { ...raw, ...status });
    if (receipt) pendingSyncReceipt = null;
  } catch {
    // The vault may already have committed. Report the missing receipt and
    // allow the next explicit save or sync to repair the status.
    return { ...status, statusWarning: "保险箱已保存，但同步状态写入失败，请重新同步" };
  }
  return status;
}

// Pause before replacing the vault so a crash cannot link an imported backup
// to a previous account. Never forward stored credentials during auto-sync.
function replaceVaultAndPauseSync(next, expected = "") {
  const filePath = getSyncConfigFilePath();
  const source = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  let saved;
  try { saved = source ? JSON.parse(source) : null; }
  catch { /* Corrupt configurations are already disabled. */ }
  const pause = Boolean(saved?.serverUrl && saved?.username && saved?.password);
  if (pause) {
    atomicWriteJson(filePath, {
      ...saved, pausedAfterImport: true, remoteFingerprint: "", lastCheckedAt: "", lastSyncedAt: "",
      baseline: undefined, localFingerprint: "", localPending: false,
    });
  }
  try {
    saveVaultFile(next, expected);
  } catch (error) {
    if (pause) atomicWrite(filePath, source);
    throw error;
  }
  return pause;
}

function buildWebdavUrl(config, remotePath = config.remotePath) {
  const base = new URL(config.serverUrl);
  const basePath = base.pathname.endsWith("/") ? base.pathname : `${base.pathname}/`;
  const normalizedPath = normalizeRemotePath(remotePath);
  const encodedPath = normalizedPath
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  base.pathname = `${basePath}${encodedPath}`;
  if (String(remotePath ?? "").endsWith("/") && !base.pathname.endsWith("/")) {
    base.pathname = `${base.pathname}/`;
  }
  return base.href;
}

function webdavAuthHeader(config) {
  return `Basic ${Buffer.from(`${config.username}:${config.appPassword}`, "utf8").toString("base64")}`;
}

async function webdavRequest(config, method, remotePath, options = {}) {
  config.signal.throwIfAborted();
  const response = await fetch(buildWebdavUrl(config, remotePath), {
    signal: AbortSignal.any([config.signal, AbortSignal.timeout(30000)]),
    redirect: "error",
    cache: "no-store",
    method,
    headers: {
      Authorization: webdavAuthHeader(config),
      ...options.headers,
    },
    body: options.body,
  }).catch((error) => {
    config.signal.throwIfAborted();
    throw new Error(error?.name === "TimeoutError" ? "WebDAV 请求超时，请稍后重试" : "无法连接 WebDAV，请检查网络、地址和证书");
  });
  if (method !== "GET" || !response.ok) await response.body?.cancel().catch(() => {});
  config.signal.throwIfAborted();
  return response;
}

function webdavStatusError(status, fallback) {
  if (status === 401) return "认证失败：请检查坚果云邮箱和 WebDAV 应用密码";
  if (status === 403) return "没有权限：请检查 WebDAV 应用密码或远端路径权限";
  if (status === 404) return "远端路径不存在";
  if (status === 409) return "远端上级目录不存在";
  return `${fallback}：${status}`;
}

function getRemoteDirPath(remotePath) {
  const parts = normalizeRemotePath(remotePath).split("/").filter(Boolean);
  parts.pop();
  return parts.length ? `/${parts.join("/")}` : "/";
}

async function ensureWebdavDirectory(config) {
  const parts = getRemoteDirPath(config.remotePath).split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current += `/${part}`;
    const response = await webdavRequest(config, "MKCOL", `${current}/`);
    if (![200, 201, 301, 302, 405].includes(response.status)) {
      return { ok: false, error: webdavStatusError(response.status, `创建远端目录 ${current} 失败`) };
    }
  }
  return { ok: true };
}

function resolveSyncConfig(candidate = {}, { testOnly = false } = {}) {
  const stored = loadSyncConfig({ includePassword: true, allowPaused: testOnly });
  if (stored.pausedAfterImport && !testOnly) throw new Error("同步已暂停，请重新确认关联远端文件");
  const serverUrl = normalizeServerUrl(candidate.serverUrl ?? stored.serverUrl);
  const username = String(candidate.username ?? stored.username).trim();
  const sameAccount = serverUrl === stored.serverUrl && username === stored.username;
  const remotePath = normalizeRemotePath(candidate.remotePath ?? stored.remotePath);
  const sameTarget = sameAccount && remotePath === stored.remotePath;
  return {
    serverUrl,
    username,
    remotePath,
    remoteFingerprint: sameTarget ? stored.remoteFingerprint : "",
    lastSyncedAt: sameTarget ? stored.lastSyncedAt : "",
    localPending: sameTarget && Boolean(stored.localPending),
    baseline: sameTarget ? stored.baseline : undefined,
    appPassword: normalizeAppPassword(candidate.appPassword) || (sameAccount ? stored.appPassword : ""),
    signal: vaultTasks.signal,
  };
}

function validateSyncConfig(config) {
  if (!config.serverUrl) return { ok: false, error: "请填写 WebDAV 地址" };
  if (!config.username) return { ok: false, error: "请填写 WebDAV 用户名" };
  if (!config.appPassword) return { ok: false, error: "请填写 WebDAV 应用密码" };
  return { ok: true };
}

async function readRemoteVault(config, masterPassword) {
  const response = await webdavRequest(config, "GET");
  config.signal.throwIfAborted();
  if (response.status === 404) {
    return { ok: true, exists: false, payload: null };
  }
  if (!response.ok) {
    return { ok: false, error: webdavStatusError(response.status, "读取远端文件失败") };
  }
  const etag = response.headers.get("etag");
  const wrapped = await readVaultResponse(response, config.signal);
  config.signal.throwIfAborted();
  const fingerprint = stableJsonHash(wrapped);
  // A known last-sync version can be safely replaced after a password or key
  // rotation. A different version must first be decrypted and merged.
  if (config.base && fingerprint === config.remoteFingerprint) {
    return { ok: true, exists: true, knownVersion: true, etag, wrapped, fingerprint };
  }
  let decrypted;
  try {
    decrypted = decryptVault(masterPassword, wrapped, { dataKey: activeDataKey });
  } catch (error) {
    if (error?.code === "DATA_KEY_REQUIRED") {
      return {
        ok: false,
        needsDataKey: true,
        error: "云端保险箱需要数据钥匙，请到设置的数据钥匙页面输入后再同步",
      };
    }
    if (error?.code === "DATA_KEY_INVALID") {
      return {
        ok: false,
        needsDataKey: true,
        error: "云端保险箱的数据钥匙与本机不同，请到设置的数据钥匙页面输入正确钥匙",
      };
    }
    if (error?.code === "CORRUPT_ENTRIES") {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "远端文件无法解密，请确认主密码是否一致" };
  }
  decrypted.vaultKey?.fill(0);
  indexEntries(decrypted.payload);
  return { ok: true, exists: true, etag, fingerprint, payload: decrypted.payload, wrapped };
}

function remoteMissing(config, remote) {
  if (remote.exists || !(config.remoteFingerprint || config.lastSyncedAt)) return null;
  return {
    ok: false, remoteMissing: true,
    error: "云端文件已不存在，已暂停同步。请确认路径后手动上传。",
  };
}

async function writeRemoteVault(config, body, expectedHash, previous) {
  config.signal.throwIfAborted();
  const condition = remotePrecondition(previous);
  if (!condition) throw new Error("服务器未提供强 ETag，无法安全覆盖云端文件");
  // An interrupted PUT may already be committed. Never resend it. The same
  // read-back check as a successful response can establish the final state.
  let response;
  try {
    response = await webdavRequest(config, "PUT", undefined, {
      headers: { "Content-Type": "application/json", ...condition },
      body,
    });
  } catch {
    config.signal.throwIfAborted();
  }
  if (response?.status === 412) {
    return { ok: false, needsMerge: true, stale: true, error: "云端在同步期间已发生变化，请重新合并" };
  }
  if (response && !response.ok) {
    return { ok: false, error: webdavStatusError(response.status, "上传失败") };
  }

  let readFailures = 0;
  for (let attempt = 0; attempt < REMOTE_WRITE_VERIFY_ATTEMPTS; attempt += 1) {
    config.signal.throwIfAborted();
    if (attempt > 0) await sleep(REMOTE_WRITE_VERIFY_DELAY_MS);
    let verifyResponse;
    try {
      verifyResponse = await webdavRequest(config, "GET");
    } catch (error) {
      config.signal.throwIfAborted();
      // Tolerate a transient disconnect but bound delays on a lost network.
      if (++readFailures >= 2) throw error;
      continue;
    }
    if (!verifyResponse.ok) continue;
    try {
      const remoteWrapped = await readVaultResponse(verifyResponse, config.signal);
      if (stableJsonHash(remoteWrapped) === expectedHash) {
        return { ok: true, fingerprint: expectedHash };
      }
    } catch {
      config.signal.throwIfAborted();
      // Keep retrying until WebDAV returns the JSON we just wrote.
    }
  }

  return {
    ok: false,
    unverified: true,
    error: "上传后未能确认云端文件已更新，本机仍保留原版，请重新同步",
  };
}

function encryptVaultForSave(masterPassword, payload, { exportCopy = false } = {}) {
  if (!isVaultUnlocked() || masterPassword !== activeMasterPassword) {
    throw makeUnlockError("请先解锁保险箱", "VAULT_LOCKED");
  }
  if (!Array.isArray(payload?.entries)) throw new Error("记录格式不正确，已取消保存");
  const state = loadVaultFile();
  assertUnchanged(state);
  const wrapped = state.data;
  const dataKey = getSessionDataKey();
  if (exportCopy || (!isEnvelopeVault(wrapped) && !isDataKeyVault(wrapped)) ||
      Boolean(isDataKeyVault(wrapped)) !== Boolean(dataKey)) {
    return encryptJson(masterPassword, payload, { dataKey });
  }

  // Only reuse authenticated envelopes from the *same* unlocked file. Neither
  // password changes nor imports pass through this path. Newly sealed records
  // always get a fresh IV, and we do not keep a decrypted key between writes.
  const key = decryptBufferWithPassword(dataKey || masterPassword, wrapped.key);
  try {
    const previous = new Map();
    if (Array.isArray(wrapped.entries) && wrapped.entries.length === vaultCache.entries.length) {
      vaultCache.entries.forEach((entry, i) => {
        const item = wrapped.entries[i];
        if (entry.id && item?.sealed && item.id === entry.id) previous.set(entry.id, { entry, item });
      });
    }
    const now = new Date().toISOString();
    const meta = {
      version: payload.version || 1,
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now,
    };
    return {
      ...wrapped,
      meta: encryptWithVaultKey(key, meta),
      settings: encryptWithVaultKey(key, payload.settings || {}),
      entries: payload.entries.map((entry) => {
        const old = previous.get(entry.id);
        if (old && isDeepStrictEqual(old.entry, entry)) return old.item;
        return {
          id: String(entry.id ?? ""),
          updatedAt: String(entry.updatedAt || entry.lastUsedAt || entry.createdAt || ""),
          deletedAt: String(entry.deletedAt || ""),
          sealed: encryptWithVaultKey(key, entry),
        };
      }),
    };
  } finally {
    key.fill(0);
  }
}

function readSyncChoices(resolution, context) {
  const pending = pendingSyncChoice;
  pendingSyncChoice = null;
  if (!pending || pending.token !== resolution?.conflictToken ||
      pending.context !== context || pending.expiresAt <= Date.now() ||
      !Array.isArray(resolution.choices) || resolution.choices.length !== pending.ids.size) return null;
  const choices = new Map();
  for (const entry of resolution.choices) {
    if (!pending.ids.has(entry?.id) || !["local", "remote"].includes(entry?.side)) return null;
    choices.set(entry.id, entry.side);
  }
  return choices.size === pending.ids.size ? choices : null;
}

function requestSyncChoices(conflicts, context, stale) {
  const token = crypto.randomUUID();
  pendingSyncChoice = {
    token, context, ids: new Set(conflicts.map((item) => item.id)),
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  return {
    ok: false, needsChoice: true, conflictToken: token, conflicts, stale,
    error: stale ? "同步内容已变更或选择已失效，请重新确认" : "本机和云端有不同版本，请逐条选择",
  };
}

async function syncVault(candidateConfig, mode, resolution, uploadOptions) {
  const password = getActiveMasterPasswordOrThrow();
  const config = resolveSyncConfig(candidateConfig || {});
  const validation = validateSyncConfig(config);
  if (!validation.ok) return validation;
  if (syncingSession === config.signal) return { ok: false, error: "同步正在进行，请稍后重试" };
  syncingSession = config.signal;
  try {
    const state = loadVaultFile();
    assertUnchanged(state);
    config.base = openSyncIndex(config, state.data);
    const remote = await readRemoteVault(config, password);
    config.signal.throwIfAborted();
    if (!remote.ok) return remote;
    assertUnchanged();
    const missing = remoteMissing(config, remote);
    if (missing && !(mode === "upload" && uploadOptions?.confirmRecreate === true)) {
      pendingSyncChoice = null;
      return { ...missing, stale: resolution != null };
    }
    return await reconcileVault(config, mode, state.data, remote, resolution);
  } finally {
    if (syncingSession === config.signal) syncingSession = null;
  }
}

async function reconcileVault(config, mode, original, remote, resolution) {
  const download = mode === "download";
  const same = remote.exists && (remote.knownVersion
    ? !config.localPending
    : stableJsonHash(original) === remote.fingerprint);
  const needsMerge = remote.exists && !same && !remote.knownVersion;
  const context = stableJsonHash([mode, syncTarget(config), vaultFingerprint, config.remoteFingerprint,
    remote.fingerprint || "", remote.etag || "", Boolean(config.base)]);
  const choices = readSyncChoices(resolution, context);
  const stale = resolution != null && !choices;
  const expired = { ok: false, stale: true, error: "同步版本已变化或选择已失效，请重新同步" };
  if (stale && !needsMerge) return expired;
  if (download && !remote.exists) return { ok: false, error: "云端还没有保险箱文件，请先上传" };
  if (needsMerge && mode === "upload") {
    return {
      ok: false, needsMerge: true, remoteUpdatedAt: String(remote.payload.updatedAt || "").slice(0, 48),
      error: "云端有尚未合并的内容，请先双向合并",
    };
  }

  // Only use committed local data. A renderer snapshot can be out of date.
  let payload = vaultCache;
  let wrapped = original;
  let localPending = !same;
  if (needsMerge) {
    const plan = planVaultSync(payload, remote.payload, config.base, stableJsonHash, choices || undefined);
    if (plan.conflicts.length) return requestSyncChoices(plan.conflicts, context, stale);
    if (stale) return expired;
    payload = plan.payload;
    localPending = plan.localPending || remote.wrapped.version !== original.version;
    wrapped = encryptVaultForSave(getActiveMasterPasswordOrThrow(), payload);
  }
  const upload = !download && localPending;
  if (upload && !remotePrecondition(remote)) {
    return { ok: false, error: "服务器未提供强 ETag，无法安全覆盖云端文件。仍可下载或改用新路径。" };
  }
  // A download may retain unpublished local changes. Remember exactly what
  // was read, not the merged result, or future unilateral edits look shared.
  const body = upload ? encodeRemoteVault(wrapped) : null;
  // Upgrade old whole-settings indexes on a verified no-op. A pending
  // download must retain the actual remote index until its changes upload.
  const keepBaseline = !upload && remote.knownVersion && (localPending || Array.isArray(config.base.settingFields));
  const remoteFingerprint = upload ? stableJsonHash(wrapped) : remote.fingerprint;
  const index = keepBaseline ? config.base : makeSyncIndex(upload || same ? payload : remote.payload, stableJsonHash);
  const baseline = keepBaseline ? config.baseline : sealSyncIndex(config, wrapped, remoteFingerprint, index);
  if (needsMerge) {
    try {
      if (!createVaultBackup(download ? "before-webdav-download" : "before-webdav-sync").ok) throw new Error();
      if (choices && [...choices.values()].includes("local")) {
        saveBackupBytes("before-webdav-remote", JSON.stringify(remote.wrapped, null, 2));
      }
    } catch {
      return { ok: false, error: "自动备份失败，已取消同步" };
    }
  }
  if (upload) {
    if (!remote.exists) {
      const ensured = await ensureWebdavDirectory(config);
      if (!ensured.ok) return ensured;
    }
    config.signal.throwIfAborted();
    assertUnchanged();
    try {
      const result = await writeRemoteVault(config, body, remoteFingerprint, remote);
      if (!result.ok) return result;
    } catch (error) {
      config.signal.throwIfAborted();
      return { ok: false, unverified: true, error: "未能确认上传结果，本机仍保留原版，请重新同步。" + error.message };
    }
    localPending = false;
  }
  config.signal.throwIfAborted();
  try {
    assertUnchanged();
    if (needsMerge) saveVaultFile(wrapped);
  } catch (error) {
    if (!upload) throw error;
    return { ok: false, remoteCommitted: true, error: "云端已更新，本机未能写入。请重新解锁并同步。" };
  }
  if (needsMerge) {
    vaultCache = payload;
    broadcastStatus({ exists: true, corrupted: false, data: wrapped });
  }
  const { lastSyncedAt, lastCheckedAt, statusWarning } = touchSyncStatus(config, {
    remoteFingerprint, baseline, localPending,
  });
  return { ok: true, ...vaultSnapshot(), merged: needsMerge, lastSyncedAt, lastCheckedAt, localPending, statusWarning };
}

function canUseBiometricUnlock() {
  return isMac && safeStorage.isEncryptionAvailable();
}

function loadBiometricFile() {
  const filePath = getBiometricFilePath();
  if (!fs.existsSync(filePath)) {
    return { exists: false, corrupted: false, data: null };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!raw || typeof raw.secret !== "string") {
      return { exists: true, corrupted: true, data: null };
    }
    return { exists: true, corrupted: false, data: raw };
  } catch {
    return { exists: true, corrupted: true, data: null };
  }
}

function biometricStatus() {
  const state = loadBiometricFile();
  const supported = canUseBiometricUnlock();
  return {
    supported,
    configured: supported && state.exists && !state.corrupted,
    corrupted: state.corrupted,
    updatedAt: state.exists && !state.corrupted ? state.data.updatedAt : "",
    unavailableReason: supported ? "" : isMac ? "当前设备或系统不支持 Touch ID 解锁" : "当前系统不支持 Touch ID识别解锁",
  };
}

function saveBiometricSecret(masterPassword) {
  if (!canUseBiometricUnlock()) {
    return { ok: false, error: "当前设备或系统不支持 Touch ID 解锁" };
  }
  if (!String(masterPassword ?? "").trim()) {
    return { ok: false, error: "请先输入主密码" };
  }

  const encrypted = safeStorage.encryptString(String(masterPassword ?? ""));
  const filePath = getBiometricFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  atomicWriteJson(filePath, {
      version: 1,
      platform: process.platform,
      secret: encrypted.toString("base64"),
      updatedAt: new Date().toISOString(),
  });
  return { ok: true, status: biometricStatus() };
}

function deleteBiometricFile() {
  const filePath = getBiometricFilePath();
  if (!fs.existsSync(filePath)) return;
  fs.unlinkSync(filePath);
}

function generateDataKeySecret() {
  return crypto.randomBytes(32).toString("base64url");
}

function writeRememberedDataKeyFile(dataKey) {
  const value = String(dataKey ?? "").trim();
  if (!value) {
    return { ok: false, error: "当前没有可记住的数据钥匙" };
  }
  if (!safeStorage.isEncryptionAvailable()) {
    return { ok: false, error: "系统加密存储不可用，无法在本机记住数据钥匙" };
  }

  const encrypted = safeStorage.encryptString(value);
  const filePath = getDataKeyFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  atomicWriteJson(filePath, {
      version: 1,
      platform: process.platform,
      secret: encrypted.toString("base64"),
      updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

function loadDataKeyFile() {
  const filePath = getDataKeyFilePath();
  if (!fs.existsSync(filePath)) {
    return { exists: false, corrupted: false, data: null };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!raw || typeof raw.secret !== "string") {
      return { exists: true, corrupted: true, data: null };
    }
    return { exists: true, corrupted: false, data: raw };
  } catch {
    return { exists: true, corrupted: true, data: null };
  }
}

function dataKeyStatus(vaultState = loadVaultFile()) {
  const state = loadDataKeyFile();
  const supported = safeStorage.isEncryptionAvailable();
  return {
    supported,
    remembered: supported && state.exists && !state.corrupted,
    sessionActive: Boolean(activeDataKey),
    required: Boolean(vaultState.exists && !vaultState.corrupted && isDataKeyVault(vaultState.data)),
    corrupted: state.corrupted,
    updatedAt: state.exists && !state.corrupted ? state.data.updatedAt : "",
    unavailableReason: supported ? "" : "系统加密存储不可用，无法在本机记住数据钥匙",
  };
}

function getSessionDataKey(fallback = "") {
  return String(activeDataKey || fallback || "").trim();
}

// Update the OS-protected preference only after the new vault is flushed to
// its temporary file. A failed preference write must never advance the vault.
// If the final rename fails, restore the exact prior ciphertext.
function prepareKeyPreference(value) {
  const file = getDataKeyFilePath();
  const before = fs.existsSync(file) ? fs.readFileSync(file) : null;
  if (value) {
    const saved = writeRememberedDataKeyFile(value);
    if (!saved.ok) throw new Error(saved.error);
  } else if (before) {
    deleteDataKeyFile();
  } else return;
  return () => {
    try {
      if (before) atomicWrite(file,before);
      else deleteDataKeyFile();
    } catch {
      throw new Error("保险箱未替换，本机记住状态未能还原。请保留原数据钥匙并检查磁盘。");
    }
  };
}

function migrateVaultToDataKey(nextDataKey, previousDataKey, remember) {
  const dataKey = String(nextDataKey ?? "").trim();
  if (!dataKey) return { ok: false, error: "请输入数据钥匙" };
  if (!activeMasterPassword || !vaultCache) {
    return { ok: true, migrated: false };
  }

  const vaultState = loadVaultFile();
  assertUnchanged(vaultState);

  try {
    const decryptOptions = {
      dataKey: isDataKeyVault(vaultState.data) ? getSessionDataKey(previousDataKey || dataKey) : "",
    };
    const decrypted = decryptVault(activeMasterPassword, vaultState.data, decryptOptions);
    const payload = {
      ...decrypted.payload,
      updatedAt: new Date().toISOString(),
    };
    const backupResult = createVaultBackup("before-data-key-migration");
    if (!backupResult.ok) return { ok: false, error: backupResult.error || "自动备份失败，已取消迁移" };
    const wrapped = encryptJson(activeMasterPassword, payload, {
      format: "v3",
      dataKey,
      vaultKey: decrypted.vaultKey || undefined,
    });
    saveVaultFile(wrapped, vaultFingerprint, () => prepareKeyPreference(remember ? dataKey : ""));
    vaultCache = payload;
    return { ok: true, migrated: true, ...vaultSnapshot() };
  } catch (error) {
    if (error?.code === "DATA_KEY_INVALID" || error?.code === "DATA_KEY_REQUIRED") {
      return { ok: false, error: "当前数据钥匙不正确，无法迁移保险箱" };
    }
    return { ok: false, error: error?.message || "迁移数据钥匙失败" };
  }
}

function migrateVaultOffDataKey(previousDataKey, forgetRemembered) {
  const vaultState = loadVaultFile();
  assertUnchanged(vaultState);
  if (!isDataKeyVault(vaultState.data)) {
    return { ok: true, migrated: false };
  }
  if (!activeMasterPassword || !vaultCache) {
    return { ok: false, error: "请先解锁保险箱后再清除数据钥匙" };
  }

  const dataKey = String(previousDataKey ?? "").trim() || getSessionDataKey();
  if (!dataKey) {
    return { ok: false, error: "当前保险箱仍在使用数据钥匙，请先解锁后再清除" };
  }

  try {
    const decrypted = decryptVault(activeMasterPassword, vaultState.data, { dataKey });
    const payload = {
      ...decrypted.payload,
      updatedAt: new Date().toISOString(),
    };
    const backupResult = createVaultBackup("before-data-key-removal");
    if (!backupResult.ok) return { ok: false, error: backupResult.error || "自动备份失败，已取消清除" };
    const wrapped = encryptJson(activeMasterPassword, payload, {
      format: "v2",
      vaultKey: decrypted.vaultKey || undefined,
    });
    saveVaultFile(wrapped, vaultFingerprint, forgetRemembered ? () => prepareKeyPreference("") : undefined);
    vaultCache = payload;
    return { ok: true, migrated: true, ...vaultSnapshot() };
  } catch (error) {
    if (error?.code === "DATA_KEY_INVALID" || error?.code === "DATA_KEY_REQUIRED") {
      return { ok: false, error: "当前数据钥匙不可用，无法清除" };
    }
    return { ok: false, error: error?.message || "清除数据钥匙失败" };
  }
}

function saveDataKeySecret(dataKey, options = {}) {
  const value = String(dataKey ?? "").trim();
  if (!value) {
    return { ok: false, error: "请输入数据钥匙" };
  }
  const shouldRemember = Boolean(options.remember);
  if (shouldRemember && !safeStorage.isEncryptionAvailable()) {
    return { ok: false, error: "系统加密存储不可用，未更改数据钥匙" };
  }
  const previousDataKey = activeDataKey;
  const migration = migrateVaultToDataKey(value, previousDataKey, shouldRemember);
  if (!migration.ok) return migration;
  activeDataKey = value;
  broadcastStatus();
  return { ok: true, status: dataKeyStatus(), ...vaultSnapshot(migration.vault || null) };
}

function readRememberedDataKey() {
  const state = loadDataKeyFile();
  if (!state.exists) return { ok: false, error: "本机还没有记住数据钥匙" };
  if (state.corrupted) return { ok: false, error: "本机数据钥匙配置已损坏" };
  if (!safeStorage.isEncryptionAvailable()) {
    return { ok: false, error: "系统加密存储不可用，无法读取数据钥匙" };
  }
  try {
    const dataKey = safeStorage.decryptString(Buffer.from(state.data.secret, "base64"));
    return { ok: true, dataKey };
  } catch {
    return { ok: false, error: "无法读取本机数据钥匙，请重新输入" };
  }
}

function deleteDataKeyFile() {
  const filePath = getDataKeyFilePath();
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

function setRememberedDataKey(remember) {
  const shouldRemember = Boolean(remember);
  if (!shouldRemember) {
    deleteDataKeyFile();
    broadcastStatus();
    return { ok: true, status: dataKeyStatus() };
  }

  const currentDataKey = getSessionDataKey();
  if (!currentDataKey) {
    return { ok: false, error: "当前没有可记住的数据钥匙，请先保存数据钥匙" };
  }

  const persisted = writeRememberedDataKeyFile(currentDataKey);
  if (!persisted.ok) return persisted;
  activeDataKey = currentDataKey;
  broadcastStatus();
  return { ok: true, status: dataKeyStatus() };
}

function clearDataKeySecret({ forgetRemembered = true } = {}) {
  const previousDataKey = activeDataKey;
  const migration = migrateVaultOffDataKey(previousDataKey, forgetRemembered);
  if (!migration.ok) return migration;
  activeDataKey = "";
  if (forgetRemembered && !migration.migrated) deleteDataKeyFile();
  broadcastStatus();
  return { ok: true, status: dataKeyStatus(), ...vaultSnapshot(migration.vault || null), migrated: Boolean(migration.migrated) };
}

function readBiometricSecret() {
  const state = loadBiometricFile();
  if (!state.exists) {
    return { ok: false, error: "还没有启用 Touch ID 解锁" };
  }
  if (state.corrupted) {
    return { ok: false, error: "Touch ID 解锁配置已损坏，请重新启用" };
  }
  if (!canUseBiometricUnlock()) {
    return { ok: false, error: "当前设备或系统不支持 Touch ID 解锁" };
  }

  try {
    return {
      ok: true,
      masterPassword: safeStorage.decryptString(Buffer.from(state.data.secret, "base64")),
    };
  } catch {
    return { ok: false, error: "无法读取 Touch ID 解锁密钥，请重新启用" };
  }
}

function hasActiveMasterPassword() {
  return Boolean(String(activeMasterPassword ?? "").trim());
}

function getActiveMasterPasswordOrThrow() {
  if (!hasActiveMasterPassword()) {
    throw makeUnlockError("请先解锁保险箱", "VAULT_LOCKED");
  }
  return activeMasterPassword;
}

function normalizeRecoveryAnswer(answer) {
  return String(answer ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function buildRecoverySecret(answers = []) {
  return answers.map(normalizeRecoveryAnswer).join("|");
}

function loadRecoveryFile() {
  const filePath = getRecoveryFilePath();
  if (!fs.existsSync(filePath)) {
    return { exists: false, corrupted: false, data: null };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const questions = Array.isArray(raw?.questions) ? raw.questions : [];
    if (questions.length !== 1 || !raw?.wrapped) {
      return { exists: true, corrupted: true, data: null };
    }
    return { exists: true, corrupted: false, data: raw };
  } catch {
    return { exists: true, corrupted: true, data: null };
  }
}

function recoveryStatus() {
  const recovery = loadRecoveryFile();
  return {
    configured: recovery.exists && !recovery.corrupted,
    corrupted: recovery.corrupted,
    questions: recovery.exists && !recovery.corrupted ? recovery.data.questions : [],
    updatedAt: recovery.exists && !recovery.corrupted ? recovery.data.updatedAt : "",
  };
}

function saveRecoveryFile(content) {
  const filePath = getRecoveryFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  atomicWriteJson(filePath, content);
}

function deleteRecoveryFile() {
  const filePath = getRecoveryFilePath();
  if (!fs.existsSync(filePath)) return;
  fs.unlinkSync(filePath);
}

function getBackupDirPath() {
  return path.join(app.getPath("userData"), "backups");
}

function trimBackups(latest) {
  const backupDir = getBackupDirPath();
  if (!fs.existsSync(backupDir)) return;
  const files = fs
    .readdirSync(backupDir)
    .filter((name) => /^vault-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[\da-z-]+\.json$/i.test(name))
    .map((name) => {
      const fullPath = path.join(backupDir, name);
      const stat = fs.lstatSync(fullPath);
      return stat.isFile() ? { fullPath, mtimeMs: fullPath === latest ? Infinity : stat.mtimeMs } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  files.slice(BACKUP_LIMIT).forEach((file) => {
    try {
      fs.unlinkSync(file.fullPath);
    } catch {
      // ignore cleanup errors
    }
  });
}

function createVaultBackup(reason = "manual") {
  const filePath = getVaultFilePath();
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: "当前没有可备份的保险箱" };
  }

  return saveBackupBytes(reason, fs.readFileSync(filePath));
}

function saveBackupBytes(reason, contents) {
  const backupDir = getBackupDirPath();
  fs.mkdirSync(backupDir, { recursive: true });
  const safeReason = String(reason ?? "backup").replace(/[^a-zA-Z0-9-]+/g, "-").slice(0, 24) || "backup";
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(backupDir, `vault-${stamp}-${safeReason}-${crypto.randomUUID().slice(0, 8)}.json`);
  atomicWrite(backupPath, contents);
  trimBackups(backupPath);
  return { ok: true, filePath: backupPath };
}

function validateExternalUrl(targetUrl) {
  try {
    const parsed = new URL(String(targetUrl ?? "").trim());
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return { ok: false, error: "只允许打开 http 或 https 链接" };
    }
    return { ok: true, href: parsed.href };
  } catch {
    return { ok: false, error: "网址格式无效" };
  }
}

function normalizeVersion(version) {
  return String(version ?? "").trim().replace(/^v/i, "").split("-")[0];
}

function compareVersions(currentVersion, nextVersion) {
  const currentParts = normalizeVersion(currentVersion).split(".").map((part) => Number(part) || 0);
  const nextParts = normalizeVersion(nextVersion).split(".").map((part) => Number(part) || 0);
  const length = Math.max(currentParts.length, nextParts.length);
  for (let index = 0; index < length; index += 1) {
    const current = currentParts[index] || 0;
    const next = nextParts[index] || 0;
    if (next > current) return 1;
    if (next < current) return -1;
  }
  return 0;
}

function normalizeReleaseInfo(release) {
  const currentVersion = app.getVersion();
  const latestVersion = String(release?.tag_name || release?.name || "").replace(/^v/i, "");
  const asset = selectReleaseAsset(release);
  return {
    currentVersion,
    latestVersion,
    updateAvailable: compareVersions(currentVersion, latestVersion) > 0,
    releaseName: release?.name || release?.tag_name || "",
    releaseUrl: RELEASES + "/tag/" + encodeURIComponent(release.tag_name),
    notes: release?.body || "",
    assetName: asset?.name || "",
    assetUrl: asset?.browser_download_url || "",
    assetSize: Number(asset?.size) || 0,
    digest: asset?.digest || "",
    platform: process.platform,
    arch: process.arch,
  };
}

function resetUnlockFailures() {
  unlockFailures = 0;
  unlockLockedUntil = 0;
}

function consumeUnlockFailure() {
  unlockFailures += 1;
  if (unlockFailures >= FAILED_ATTEMPTS_LIMIT) {
    unlockLockedUntil = Date.now() + FAILED_ATTEMPT_LOCK_MS;
    unlockFailures = 0;
  }
}

function unlockVaultWithPassword(masterPassword, options = {}) {
  const { createIfMissing = false, fromBiometric = false, dataKey = "" } = options;
  if (!String(masterPassword ?? "").trim()) return { ok: false, error: "主密码不能为空" };
  const suppliedDataKey = String(dataKey ?? "").trim();
  const vaultState = loadVaultFile();
  if (vaultState.corrupted) {
    return { ok: false, error: "保险箱文件已损坏，请先导入备份或修复文件" };
  }
  if (unlockLockedUntil && Date.now() < unlockLockedUntil) {
    const remaining = Math.max(1, Math.ceil((unlockLockedUntil - Date.now()) / 1000));
    return { ok: false, error: `错误次数过多，请 ${remaining} 秒后再试`, retryAfter: remaining };
  }
  if (!vaultState.exists) {
    if (!createIfMissing) {
      return { ok: false, error: "本地还没有可解锁的保险箱" };
    }
    const payload = defaultVault();
    const wrapped = encryptJson(masterPassword, payload, {
      dataKey: suppliedDataKey,
    });
    replaceVaultAndPauseSync(wrapped);
    activeDataKey = suppliedDataKey;
    justCreatedVault = true;
    deleteRecoveryFile();
    deleteBiometricFile();
    vaultCache = payload;
    activeMasterPassword = String(masterPassword ?? "");
    resetUnlockFailures();
    broadcastStatus();
    return { ok: true, needsSetup: true, ...vaultSnapshot() };
  }

  try {
    const requestedKey = suppliedDataKey ||
      (isDataKeyVault(vaultState.data) ? readRememberedDataKey().dataKey || "" : "");
    const decrypted = decryptVault(masterPassword, vaultState.data, { dataKey: requestedKey });
    const payload = decrypted.payload;
    if (decrypted.legacy || (requestedKey && !decrypted.dataKeyVault)) {
      const backup = createVaultBackup(decrypted.legacy ? "before-v2-migration" : "before-data-key-migration");
      if (!backup.ok) return { ok: false, error: "备份失败，已取消迁移" };
      saveVaultFile(encryptJson(masterPassword, payload, {
        dataKey: requestedKey,
        vaultKey: decrypted.vaultKey || undefined,
      }), vaultState.fingerprint);
    } else {
      vaultFingerprint = vaultState.fingerprint;
      invalidateVaultTasks();
    }
    justCreatedVault = false;
    activeDataKey = requestedKey;
    vaultCache = payload;
    activeMasterPassword = String(masterPassword ?? "");
    resetUnlockFailures();
    if (!fromBiometric && biometricStatus().configured) {
      saveBiometricSecret(masterPassword);
    }
    broadcastStatus();
    return { ok: true, needsSetup: false, ...vaultSnapshot() };
  } catch (error) {
    if (error?.code === "DATA_KEY_REQUIRED") {
      if (fromBiometric) {
        return {
          ok: false,
          needsDataKey: true,
          error: "Touch ID 已验证主密码，但还需要数据钥匙才能打开保险箱",
        };
      }
      return { ok: false, needsDataKey: true, error: "当前保险箱需要数据钥匙，但本机还没有记住" };
    }
    if (error?.code === "DATA_KEY_INVALID") {
      consumeUnlockFailure();
      if (fromBiometric) {
        return {
          ok: false,
          needsDataKey: true,
          error: "Touch ID 已验证主密码，但本机数据钥匙不正确",
        };
      }
      return { ok: false, needsDataKey: true, error: "本机记住的数据钥匙不正确，无法打开当前保险箱" };
    }
    if (error?.code === "CORRUPT_ENTRIES") return { ok: false, error: error.message };
    if (error?.syscall) return { ok: false, error: "无法备份或写入保险箱，请检查磁盘空间和权限" };
    consumeUnlockFailure();
    if (unlockLockedUntil && Date.now() < unlockLockedUntil) {
      const remaining = Math.max(1, Math.ceil((unlockLockedUntil - Date.now()) / 1000));
      return { ok: false, error: `错误次数过多，请 ${remaining} 秒后再试`, retryAfter: remaining };
    }
    return { ok: false, error: "密码错误" };
  }
}

function broadcastStatus(vaultState = loadVaultFile()) {
  const status = {
    hasVault: vaultState.exists,
    corrupted: vaultState.corrupted,
    lockedUntil: unlockLockedUntil,
    biometric: biometricStatus(),
    dataKey: dataKeyStatus(vaultState),
  };

  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.webContents.send("app:status", status);
  }
  if (vaultWindow && !vaultWindow.isDestroyed()) {
    vaultWindow.webContents.send("app:status", status);
  }
  return status;
}

function createBaseWindow(options) {
  const win = new BrowserWindow({
    title: APP_NAME,
    icon: getAppIconPath(),
    ...platformConfig.browserWindow,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    ...options,
  });
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  return win;
}

function revealWindow(targetWindow) {
  if (!targetWindow || targetWindow.isDestroyed()) return false;
  if (targetWindow.isMinimized()) {
    targetWindow.restore();
  }
  targetWindow.show();
  targetWindow.focus();
  return true;
}

function isVaultUnlocked() {
  return Boolean(vaultCache && activeMasterPassword);
}

function revealPrimaryWindow() {
  if (isVaultUnlocked()) {
    if (revealWindow(vaultWindow)) {
      return true;
    }
    if (revealWindow(loginWindow)) {
      return true;
    }
    return false;
  }

  if (vaultWindow && !vaultWindow.isDestroyed()) {
    vaultWindow.hide();
  }
  if (revealWindow(loginWindow)) {
    return true;
  }
  return false;
}

function bindMacCloseToHide(targetWindow, getPeerWindow) {
  targetWindow.on("close", (event) => {
    if (!isMac || isQuitting) return;

    const peerWindow = typeof getPeerWindow === "function" ? getPeerWindow() : null;
    if (peerWindow && !peerWindow.isDestroyed() && peerWindow.isVisible()) {
      return;
    }

    event.preventDefault();
    targetWindow.hide();
  });
}

function deferExitForEditor(event) {
  if (!editorOpen || !isVaultUnlocked() || !vaultWindow || vaultWindow.isDestroyed() ||
      vaultWindow.webContents.isCrashed?.() || isQuitting) return false;
  event.preventDefault();
  revealWindow(vaultWindow);
  exitRequest ||= crypto.randomUUID();
  vaultWindow.webContents.send("app:requestClose", exitRequest);
  return true;
}

function bindDesktopCloseToQuit(targetWindow, getPeerWindow) {
  targetWindow.on("close", event => {
    if (isMac || isQuitting) return;
    if (deferExitForEditor(event)) return;

    isQuitting = true;
    const peerWindow = typeof getPeerWindow === "function" ? getPeerWindow() : null;
    if (peerWindow && !peerWindow.isDestroyed()) {
      peerWindow.destroy();
    }
  });
}

function configureApplicationMenu() {
  if (!isMac) {
    Menu.setApplicationMenu(null);
    return;
  }

  const appName = APP_NAME;
  const template = [
    {
      label: appName,
      submenu: [
        { role: "about", label: `关于 ${appName}` },
        { type: "separator" },
        { role: "services", label: "服务" },
        { type: "separator" },
        { role: "hide", label: `隐藏 ${appName}` },
        { role: "hideOthers", label: "隐藏其他" },
        { role: "unhide", label: "全部显示" },
        { type: "separator" },
        { role: "quit", label: `退出 ${appName}` },
      ],
    },
    {
      label: "编辑",
      submenu: [
        { role: "undo", label: "撤销" },
        { role: "redo", label: "重做" },
        { type: "separator" },
        { role: "cut", label: "剪切" },
        { role: "copy", label: "复制" },
        { role: "paste", label: "粘贴" },
        { role: "selectAll", label: "全选" },
      ],
    },
    {
      label: "显示",
      submenu: [
        { role: "reload", label: "重新载入" },
        { role: "forceReload", label: "强制重新载入" },
        { role: "toggleDevTools", label: "开发者工具" },
        { type: "separator" },
        { role: "resetZoom", label: "实际大小" },
        { role: "zoomIn", label: "放大" },
        { role: "zoomOut", label: "缩小" },
        { type: "separator" },
        { role: "togglefullscreen", label: "进入全屏" },
      ],
    },
    {
      label: "窗口",
      submenu: [
        { role: "minimize", label: "最小化" },
        { role: "zoom", label: "缩放" },
        { type: "separator" },
        { role: "front", label: "前置全部窗口" },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function clearSession() {
  editorOpen = false;
  exitRequest = "";
  invalidateVaultTasks();
  vaultCache = null;
  activeMasterPassword = "";
  activeDataKey = "";
  vaultFingerprint = "";
  justCreatedVault = false;
  clipboardOwner.clear();
}

function lockVault({ silent = false } = {}) {
  clearSession();
  for (const win of [vaultWindow, loginWindow]) {
    if (win && !win.isDestroyed()) win.webContents.send("app:clearAuth");
  }
  if (vaultWindow && !vaultWindow.isDestroyed()) vaultWindow.hide();
  if (!silent) revealWindow(loginWindow);
  broadcastStatus();
}

function readImport(masterPassword, wrapped, dataKey) {
  const nextKey = String(dataKey ?? "").trim() ||
    (isDataKeyVault(wrapped) ? readRememberedDataKey().dataKey || "" : "");
  const decrypted = decryptVault(masterPassword, wrapped, { dataKey: nextKey });
  return { nextKey, decrypted };
}

function importVault(masterPassword, wrapped, dataKey = "", expected = vaultFingerprint || currentVaultFingerprint()) {
  if (!String(masterPassword ?? "").trim()) return { ok: false, error: "请先输入主密码" };
  const { nextKey, decrypted } = readImport(masterPassword, wrapped, dataKey);
  const payload = decrypted.payload;
  if (currentVaultFingerprint() !== expected) {
    throw makeUnlockError("导入前本地文件发生变更，请重新核对后再试", "VAULT_CHANGED");
  }
  let backupPath = "";
  if (fs.existsSync(getVaultFilePath())) {
    const backup = createVaultBackup("before-import");
    if (!backup.ok) return { ok: false, error: "自动备份失败，已取消导入" };
    backupPath = backup.filePath;
  }
  const converted = decrypted.legacy || (nextKey && !decrypted.dataKeyVault);
  const next = converted ? encryptJson(masterPassword, payload, { dataKey: nextKey }) : wrapped;
  const syncPaused = replaceVaultAndPauseSync(next, expected);
  activeDataKey = nextKey;
  justCreatedVault = false;
  vaultCache = payload;
  activeMasterPassword = String(masterPassword);
  resetUnlockFailures();
  deleteRecoveryFile();
  if (loadDataKeyFile().exists && nextKey !== readRememberedDataKey().dataKey) deleteDataKeyFile();
  if (biometricStatus().configured) saveBiometricSecret(masterPassword);
  broadcastStatus();
  return { ok: true, ...vaultSnapshot(), backupPath, syncPaused };
}

function wireWindowControls() {
  const isVaultSender = (event) => vaultWindow && !vaultWindow.isDestroyed() &&
    event.sender === vaultWindow.webContents && event.senderFrame === event.sender.mainFrame;
  const requireSession = (name, handler) => {
    ipcMain.handle(name, (event, ...args) => {
      if (!isVaultUnlocked() || !isVaultSender(event)) return { ok: false, error: "请先解锁保险箱" };
      return handler(event, ...args);
    });
  };
  ipcMain.handle("window:minimize", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });

  ipcMain.handle("window:toggleMaximize", (event) => {
    const target = BrowserWindow.fromWebContents(event.sender);
    if (!target) return;
    if (target.isMaximized()) {
      target.unmaximize();
    } else {
      target.maximize();
    }
  });

  ipcMain.handle("window:close", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });
  requireSession("window:setEditorOpen", (_event, open) => {
    editorOpen = open === true;
    exitRequest = "";
  });
  requireSession("window:confirmExit", (_event, id) => {
    if (!exitRequest || exitRequest !== id || !editorOpen) return;
    editorOpen = false;
    exitRequest = "";
    app.quit();
  });

  ipcMain.handle("window:showVault", () => {
    if (!isVaultUnlocked()) {
      if (vaultWindow && !vaultWindow.isDestroyed()) {
        vaultWindow.webContents.send("app:clearAuth");
        vaultWindow.hide();
      }
      if (loginWindow && !loginWindow.isDestroyed()) {
        revealWindow(loginWindow);
      }
      broadcastStatus();
      return { ok: false, error: "请先解锁保险箱" };
    }

    if (vaultWindow && !vaultWindow.isDestroyed()) {
      vaultWindow.webContents.send("app:showVault", {
        ...vaultSnapshot(), needsSetup: justCreatedVault,
        ...(restoreReceipt ? { restored:restoreReceipt } : {}),
      });
      restoreReceipt = null;
      broadcastStatus();
    }

    if (loginWindow && !loginWindow.isDestroyed()) {
      loginWindow.webContents.send("app:clearAuth");
      loginWindow.hide();
    }

    revealWindow(vaultWindow);
    return { ok: true };
  });

  ipcMain.handle("window:lockVault", (_event, options = {}) => lockVault(options));
  ipcMain.handle("clipboard:copy", (event, text, id) => {
    if (!isVaultUnlocked() || !isVaultSender(event)) return false;
    const sender = event.sender;
    return clipboardOwner.copy(String(text ?? ""), vaultCache.settings?.clipboardClearSeconds, cleared => {
      if (id && isVaultUnlocked() && vaultWindow && !vaultWindow.isDestroyed() && vaultWindow.webContents === sender) {
        sender.send("clipboard:status", {id,cleared});
      }
    }, id);
  });
  ipcMain.handle("clipboard:clear", (event, id) => {
    if (!isVaultUnlocked() || !isVaultSender(event)) return false;
    return clipboardOwner.clearCopy(id);
  });

  ipcMain.handle("vault:getStatus", () => {
    const vault = loadVaultFile();
    return {
      hasVault: vault.exists,
      corrupted: vault.corrupted,
      lockedUntil: unlockLockedUntil,
      biometric: biometricStatus(),
      dataKey: dataKeyStatus(vault),
    };
  });

  ipcMain.handle("vault:getRecoveryStatus", () => recoveryStatus());
  ipcMain.handle("vault:getBiometricStatus", () => biometricStatus());
  ipcMain.handle("vault:getDataKeyStatus", () => dataKeyStatus());
  ipcMain.handle("app:getInfo", () => ({
    ok: true,
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
  }));
  ipcMain.handle("update:check", async () => {
    try {
      const latest = await fetchLatestRelease();
      if (!latest.ok) return latest;
      return { ok: true, ...normalizeReleaseInfo(latest.release) };
    } catch (error) {
      return { ok: false, error: error?.message || "检查更新失败" };
    }
  });
  ipcMain.handle("update:installDownloaded", async (_event, requestedPath) => {
    try {
      const download = lastDownload;
      if (!download || !requestedPath || path.resolve(String(requestedPath)) !== path.resolve(download.filePath)) {
        return { ok: false, error: "只能安装当前应用刚下载的更新文件" };
      }
      const { filePath } = download;
      if (!await verifyFile(download)) {
        return { ok: false, error: "安装包已被修改，请重新下载" };
      }
      if (/[-_.]Setup\.exe$/i.test(filePath)) {
        const child = require("node:child_process").spawn(filePath, ["/SILENT"], { detached: true, stdio: "ignore" });
        await new Promise((resolve, reject) => {
          child.once("error", reject);
          child.once("spawn", resolve);
        });
        child.unref();
        clearSession();
        isQuitting = true;
        setTimeout(() => app.exit(0), 800);
        return { ok: true };
      }
      const openError = await shell.openPath(filePath);
      if (openError) {
        shell.showItemInFolder(filePath);
        return { ok: false, error: openError };
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || "open failed" };
    }
  });

  ipcMain.handle("update:cancelDownload", () => {
    currentDownloadController?.abort();
    return { ok: true };
  });

  ipcMain.handle("update:download", async (event) => {
    if (currentDownloadController) return { ok: false, error: "已有下载正在进行" };
    const controller = new AbortController();
    currentDownloadController = controller;
    const report = (progress) => {
      if (!event.sender.isDestroyed()) event.sender.send("update:downloadProgress", progress);
    };
    try {
      report({ stage: "checking", downloadedBytes: 0, totalBytes: 0 });
      const latest = await fetchLatestRelease(AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]));
      if (!latest.ok) return latest;
      const info = normalizeReleaseInfo(latest.release);
      if (!info.updateAvailable) return { ok: false, ...info, error: "当前已经是最新版本" };
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(300000)]);
      lastDownload = await downloadReleaseAsset(info, app.getPath("downloads"), signal, report);
      report({ stage: "done", downloadedBytes: info.assetSize, totalBytes: info.assetSize, filePath: lastDownload.filePath });
      return { ok: true, ...info, filePath: lastDownload.filePath, opened: false };
    } catch (error) {
      if (controller.signal.aborted) return { ok: false, cancelled: true, error: "下载已取消" };
      report({ stage: "error", error: error.message });
      return { ok: false, error: error.message || "下载更新失败" };
    } finally {
      currentDownloadController = null;
    }
  });
  ipcMain.handle("vault:generateDataKey", () => {
    const dataKey = generateDataKeySecret();
    return { ok: true, dataKey, status: dataKeyStatus() };
  });
  requireSession("vault:saveDataKey", (_event, dataKey, remember) => {
    try {
      getActiveMasterPasswordOrThrow();
      return saveDataKeySecret(dataKey, { remember: Boolean(remember) });
    } catch (error) {
      return { ok: false, error: error?.message || "保存数据钥匙失败" };
    }
  });
  requireSession("vault:setDataKeyRemembered", (_event, remember) => {
    try {
      return setRememberedDataKey(remember);
    } catch (error) {
      return { ok: false, error: error?.message || "更新本机记住状态失败" };
    }
  });
  requireSession("vault:clearDataKey", () => {
    try {
      return clearDataKeySecret();
    } catch {
      return { ok: false, error: "清除数据钥匙失败" };
    }
  });
  requireSession("vault:readDataKey", () => {
    try {
      getActiveMasterPasswordOrThrow();
      return readRememberedDataKey();
    } catch (error) {
      return { ok: false, error: error?.message || "读取数据钥匙失败" };
    }
  });
  ipcMain.handle("sync:getConfig", () => {
    const config = loadSyncConfig();
    return { ok: true, config };
  });
  requireSession("sync:saveConfig", (_event, config) => {
    try {
      return saveSyncConfig(config || {});
    } catch (error) {
      return { ok: false, error: error?.message || "保存同步配置失败" };
    }
  });
  requireSession("sync:testConfig", async (_event, candidateConfig) => {
    try {
      const config = resolveSyncConfig(candidateConfig || {}, { testOnly: true });
      const validation = validateSyncConfig(config);
      if (!validation.ok) return validation;
      const response = await webdavRequest(config, "PROPFIND", config.remotePath, {
        headers: { Depth: "0", "Content-Type": "application/xml; charset=utf-8" },
        body: `<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:"><prop><displayname/></prop></propfind>`,
      });
      if (![200, 207, 404].includes(response.status)) {
        return { ok: false, error: webdavStatusError(response.status, "连接失败") };
      }
      return { ok: true, remoteExists: response.status !== 404 };
    } catch (error) {
      return { ok: false, error: error?.message || "测试连接失败" };
    }
  });
  requireSession("sync:peek", async (_event, masterPassword, candidateConfig) => {
    try {
      const resolvedMasterPassword = getActiveMasterPasswordOrThrow();
      const config = resolveSyncConfig(candidateConfig || {});
      const validation = validateSyncConfig(config);
      if (!validation.ok) return validation;
      const state = loadVaultFile();
      assertUnchanged(state);
      config.base = openSyncIndex(config, state.data);
      const remoteResult = await readRemoteVault(config, resolvedMasterPassword);
      if (!remoteResult.ok) return remoteResult;
      config.signal.throwIfAborted();
      assertUnchanged();
      const missing = remoteMissing(config, remoteResult);
      if (missing) return missing;
      const { lastCheckedAt } = touchSyncStatus(config);
      return {
        ok: true,
        exists: remoteResult.exists,
        remoteChanged: remoteResult.exists && !remoteResult.knownVersion && stableJsonHash(state.data) !== remoteResult.fingerprint,
        localPending: config.localPending,
        lastCheckedAt,
        updatedAt: String(remoteResult.payload?.updatedAt || "").slice(0, 48),
      };
    } catch (error) {
      if (error?.code === "VAULT_LOCKED") {
        return { ok: false, error: error.message || "请先解锁保险箱" };
      }
      return { ok: false, error: error?.message || "检查云端更新失败" };
    }
  });
  requireSession("sync:upload", async (_event, _masterPassword, _payload, candidateConfig, options) => {
    try {
      return await syncVault(candidateConfig, "upload", undefined, options);
    } catch (error) {
      return { ok: false, error: error.message || "上传失败" };
    }
  });
  requireSession("sync:cancelChoice", (_event, token) => {
    if (pendingSyncChoice?.token === token) pendingSyncChoice = null;
    return { ok: true };
  });
  requireSession("sync:download", async (_event, _masterPassword, candidateConfig, resolution) => {
    try {
      return await syncVault(candidateConfig, "download", resolution);
    } catch (error) {
      return { ok: false, error: error?.message || "下载失败" };
    }
  });
  requireSession("sync:syncNow", async (_event, _masterPassword, _payload, candidateConfig, resolution) => {
    try {
      return await syncVault(candidateConfig, "sync", resolution);
    } catch (error) {
      return { ok: false, error: error?.message || "同步失败" };
    }
  });
  requireSession("vault:getCurrent", () => vaultCache);

  ipcMain.handle("vault:unlock", (_event, masterPassword, dataKey) => {
    try {
      return unlockVaultWithPassword(masterPassword, { createIfMissing: true, dataKey });
    } catch {
      return { ok: false, error: "创建保险箱失败，请检查磁盘空间和权限" };
    }
  });

  requireSession("vault:enableBiometric", async (_event, masterPassword) => {
    if (!canUseBiometricUnlock()) {
      return { ok: false, error: "当前设备或系统不支持 Touch ID 解锁" };
    }
    const resolvedMasterPassword = String(masterPassword ?? "") || activeMasterPassword;
    if (!String(resolvedMasterPassword ?? "").trim()) {
      return { ok: false, error: "请先解锁保险箱" };
    }
    const vaultState = loadVaultFile();
    if (!vaultState.exists || vaultState.corrupted) {
      return { ok: false, error: "当前保险箱不可用，无法启用 Touch ID" };
    }
    try {
      decryptJson(resolvedMasterPassword, vaultState.data, { dataKey: activeDataKey });
      const signal = vaultTasks.signal;
      await systemPreferences.promptTouchID(platformConfig.biometricPromptEnable);
      signal.throwIfAborted();
      const result = saveBiometricSecret(resolvedMasterPassword);
      broadcastStatus();
      return result;
    } catch (error) {
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再启用 Touch ID" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法启用 Touch ID" };
      }
      return { ok: false, error: "Touch ID 验证失败或主密码不正确" };
    }
  });

  requireSession("vault:disableBiometric", () => {
    try {
      deleteBiometricFile();
      broadcastStatus();
      return { ok: true, status: biometricStatus() };
    } catch {
      return { ok: false, error: "关闭 Touch ID 解锁失败" };
    }
  });

  ipcMain.handle("vault:unlockWithBiometric", async () => {
    if (!canUseBiometricUnlock()) {
      return { ok: false, error: "当前设备或系统不支持 Touch ID 解锁" };
    }
    try {
      const signal = vaultTasks.signal;
      await systemPreferences.promptTouchID(platformConfig.biometricPromptUnlock);
      signal.throwIfAborted();
    } catch {
      return { ok: false, error: "Touch ID 验证未通过" };
    }

    const secret = readBiometricSecret();
    if (!secret.ok) return secret;
    const result = unlockVaultWithPassword(secret.masterPassword, { fromBiometric: true });
    return result;
  });

  requireSession("vault:save", (_event, masterPassword, payload, expectedRevision) => {
    try {
      // A merged response may still be in transit when a copy, rename or
      // queued save submits a full snapshot from the old renderer state.
      if (expectedRevision !== vaultFingerprint) {
        assertUnchanged();
        return {
          ok: false, stale: true, ...vaultSnapshot(),
          error: "保险箱内容已更新，已保留最新版本。请核对后重新保存。",
        };
      }
      // Deletion always first writes a tombstone. Only records already in
      // the recycle bin may disappear in a subsequent purge or clear.
      const next = indexEntries(payload);
      const live = vaultCache.entries.filter((entry) => !entry.deletedAt);
      if (next.size < live.length || live.some((entry) => {
        const id = String(entry.id || entry.entryId || "").trim();
        return id && !next.has(id);
      })) {
        return { ok: false, error: "保存内容缺少现有记录，已保留原保险箱，请重新解锁" };
      }
      const resolvedMasterPassword = getActiveMasterPasswordOrThrow();
      const wrapped = encryptVaultForSave(resolvedMasterPassword, payload);
      saveVaultFile(wrapped);
      vaultCache = payload;
      broadcastStatus({ exists: true, corrupted: false, data: wrapped });
      return { ok: true, revision: vaultFingerprint };
    } catch (error) {
      if (error?.code === "VAULT_LOCKED") {
        return { ok: false, error: error.message || "请先解锁保险箱" };
      }
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法保存" };
      }
      return { ok: false, error: error?.message || "保存失败" };
    }
  });

  requireSession("vault:createBackup", (_event, reason) => {
    try {
      return createVaultBackup(reason);
    } catch {
      return { ok: false, error: "创建备份失败" };
    }
  });

  requireSession("vault:changePassword", (_event, currentPassword, nextPassword) => {
    const vaultState = loadVaultFile();
    if (vaultState.corrupted) {
      return { ok: false, error: "保险箱文件已损坏，请先导入备份或修复文件" };
    }
    if (!vaultState.exists) {
      return { ok: false, error: "本地还没有可修改的保险箱" };
    }
    if (!String(nextPassword ?? "").trim()) {
      return { ok: false, error: "新主密码不能为空" };
    }

    try {
      assertUnchanged(vaultState);
      const decrypted = decryptVault(currentPassword, vaultState.data, { dataKey: activeDataKey });
      const payload = decrypted.payload;
      const nextPayload = {
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      const wrapped = encryptJson(nextPassword, nextPayload, {
        vaultKey: decrypted.vaultKey || undefined,
        dataKey: activeDataKey,
        format: decrypted.dataKeyVault || activeDataKey ? "v3" : "v2",
      });
      const backup = createVaultBackup("before-password-change");
      if (!backup.ok) return { ok: false, error: "自动备份失败，已取消修改" };
      saveVaultFile(wrapped);
      vaultCache = nextPayload;
      activeMasterPassword = String(nextPassword ?? "");
      deleteRecoveryFile();
      if (biometricStatus().configured) {
        saveBiometricSecret(nextPassword);
      }
      resetUnlockFailures();
      broadcastStatus();
      return { ok: true, ...vaultSnapshot(), recoveryReset: true, backupPath:backup.filePath };
    } catch (error) {
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再修改主密码" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法修改主密码" };
      }
      if (error?.code === "VAULT_CHANGED") return { ok: false, error: error.message };
      if (error?.syscall) return { ok: false, error: "无法写入保险箱或更新本机设置，请检查磁盘空间和权限" };
      consumeUnlockFailure();
      return { ok: false, error: "当前主密码不正确" };
    }
  });

  requireSession("vault:setupRecovery", (_event, masterPassword, questions, answers) => {
    const questionList = Array.isArray(questions) ? questions.map((item) => String(item ?? "").trim()) : [];
    const answerList = Array.isArray(answers) ? answers.map((item) => String(item ?? "")) : [];
    if (questionList.length !== 1 || questionList.some((item) => !item)) {
      return { ok: false, error: "请先选择一个安全问题" };
    }
    if (answerList.length !== 1 || answerList.some((item) => !normalizeRecoveryAnswer(item))) {
      return { ok: false, error: "请填写答案" };
    }
    const vaultState = loadVaultFile();
    if (!vaultState.exists || vaultState.corrupted) {
      return { ok: false, error: "当前保险箱不可用，无法设置找回" };
    }

    try {
      const resolvedMasterPassword = getActiveMasterPasswordOrThrow();
      decryptJson(resolvedMasterPassword, vaultState.data, { dataKey: activeDataKey });
      const now = new Date().toISOString();
      saveRecoveryFile({
        version: 1,
        questions: questionList,
        wrapped: encryptText(buildRecoverySecret(answerList), resolvedMasterPassword),
        updatedAt: now,
      });
      broadcastStatus();
      return { ok: true, status: recoveryStatus() };
    } catch (error) {
      if (error?.code === "VAULT_LOCKED") {
        return { ok: false, error: error.message || "请先解锁保险箱" };
      }
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再保存安全问题" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法保存安全问题" };
      }
      return { ok: false, error: "主密码校验失败，无法保存安全问题" };
    }
  });

  ipcMain.handle("vault:recoverWithAnswers", (_event, answers, dataKey = "") => {
    if (unlockLockedUntil > Date.now()) return { ok: false, error: "尝试次数过多，请稍后再试" };
    const recovery = loadRecoveryFile();
    if (!recovery.exists) {
      return { ok: false, unavailable: true, error: "还没有设置安全问题" };
    }
    if (recovery.corrupted) {
      return { ok: false, error: "安全问题恢复文件已损坏" };
    }

    const answerList = Array.isArray(answers) ? answers.map((item) => String(item ?? "")) : [];
    if (answerList.length !== 1 || answerList.some((item) => !normalizeRecoveryAnswer(item))) {
      return { ok: false, error: "请填写答案" };
    }

    try {
      const recoveredPassword = decryptText(buildRecoverySecret(answerList), recovery.data.wrapped);
      const vaultState = loadVaultFile();
      if (!vaultState.exists || vaultState.corrupted) {
        return { ok: false, error: "当前保险箱不可用，无法解锁" };
      }

      const nextDataKey = String(dataKey ?? "").trim() ||
        (isDataKeyVault(vaultState.data) ? readRememberedDataKey().dataKey || "" : "");
      const decrypted = decryptVault(recoveredPassword, vaultState.data, { dataKey: nextDataKey });
      const payload = decrypted.payload;
      invalidateVaultTasks();
      vaultCache = payload;
      vaultFingerprint = vaultState.fingerprint;
      activeMasterPassword = recoveredPassword;
      activeDataKey = nextDataKey;
      justCreatedVault = false;
      if (biometricStatus().configured) {
        saveBiometricSecret(recoveredPassword);
      }
      resetUnlockFailures();
      broadcastStatus();
      return { ok: true, ...vaultSnapshot() };
    } catch (error) {
      if (error?.code === "DATA_KEY_REQUIRED") {
        return {
          ok: false,
          needsDataKey: true,
          error: "安全问题已验证，请继续输入数据钥匙",
        };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return {
          ok: false,
          needsDataKey: true,
          error: "数据钥匙不正确",
        };
      }
      consumeUnlockFailure();
      return { ok: false, error: "安全问题答案不正确" };
    }
  });

  requireSession("vault:export", (_event, masterPassword, payload) => {
    try {
      return encryptVaultForSave(getActiveMasterPasswordOrThrow(), payload, { exportCopy: true });
    } catch (error) {
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再导出保险箱" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法导出保险箱" };
      }
      return { ok: false, error: error?.message || "导出失败" };
    }
  });

  ipcMain.handle("vault:import", (_event, masterPassword, wrapped) => {
    try {
      return importVault(masterPassword, wrapped, activeDataKey);
    } catch (error) {
      if (error?.code === "CORRUPT_ENTRIES" || error?.code === "VAULT_CHANGED") return { ok: false, error: error.message };
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再导入保险箱" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法导入保险箱" };
      }
      return { ok: false, error: "导入失败" };
    }
  });

  requireSession("vault:getCached", () => vaultCache);

  requireSession("vault:exportFile", async (_event, masterPassword, payload) => {
    const signal = vaultTasks.signal;
    const result = await dialog.showSaveDialog({
      title: "导出 Coco_Dense Vault",
      defaultPath: path.join(app.getPath("downloads"), "Coco_Dense-vault.json"),
      filters: [{ name: "Vault File", extensions: ["json"] }],
    });
    if (signal.aborted || result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }

    try {
      const resolvedMasterPassword = getActiveMasterPasswordOrThrow();
      if ([getVaultFilePath(), getDataKeyFilePath(), getRecoveryFilePath(), getSyncConfigFilePath(), getBiometricFilePath()]
        .some((item) => path.resolve(result.filePath).toLowerCase() === path.resolve(item).toLowerCase())) {
        return { ok: false, error: "请选择保险箱目录以外的备份位置" };
      }
      const wrapped = encryptVaultForSave(resolvedMasterPassword, payload, { exportCopy: true });
      atomicWriteJson(result.filePath, wrapped);
      return { ok: true, filePath: result.filePath };
    } catch (error) {
      if (error?.code === "VAULT_LOCKED") {
        return { ok: false, error: error.message || "请先解锁保险箱" };
      }
      if (error?.code === "DATA_KEY_REQUIRED") {
        return { ok: false, error: "请先输入数据钥匙，再导出保险箱" };
      }
      if (error?.code === "DATA_KEY_INVALID") {
        return { ok: false, error: "数据钥匙不正确，无法导出保险箱" };
      }
      return { ok: false, error: error?.message || "导出失败" };
    }
  });

  cancelImport = registerImport({
    ipcMain, dialog,
    allowed: event => isVaultSender(event) || (loginWindow && !loginWindow.isDestroyed() &&
      event.sender === loginWindow.webContents && event.senderFrame === event.sender.mainFrame && !isVaultUnlocked()),
    snapshot: () => ({ signal:vaultTasks.signal, expected:vaultFingerprint || currentVaultFingerprint() }),
    fingerprint: fileFingerprint,
    current: currentVaultFingerprint,
    inspect(password, wrapped, key) {
      const { nextKey, decrypted } = readImport(password, wrapped, key);
      return { backup:decrypted.payload, local:vaultCache, addsKey:Boolean(nextKey && !decrypted.dataKeyVault) };
    },
    commit(...args) {
      const result = importVault(...args);
      if (result.ok) restoreReceipt = { backupPath:result.backupPath, syncPaused:result.syncPaused };
      return result;
    },
  });
  ipcMain.handle("shell:openExternal", async (_event, targetUrl) => {
    if (!targetUrl) return { ok: false, error: "地址为空" };

    const validated = validateExternalUrl(targetUrl);
    if (!validated.ok) return validated;

    try {
      await shell.openExternal(validated.href);
      return { ok: true };
    } catch {
      return { ok: false, error: "无法打开网址" };
    }
  });

  // 头像相关
  ipcMain.handle("avatar:get", () => {
    const avatarPath = path.join(app.getPath("userData"), "avatar.png");
    if (!fs.existsSync(avatarPath)) return { ok: true, avatar: null };
    try {
      const data = fs.readFileSync(avatarPath);
      return { ok: true, avatar: data.toString("base64") };
    } catch {
      return { ok: true, avatar: null };
    }
  });

  ipcMain.handle("avatar:save", (_event, base64Data) => {
    try {
      const avatarPath = path.join(app.getPath("userData"), "avatar.png");
      const buffer = Buffer.from(base64Data, "base64");
      atomicWrite(avatarPath, buffer);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || "保存头像失败" };
    }
  });

  ipcMain.handle("avatar:delete", () => {
    try {
      const avatarPath = path.join(app.getPath("userData"), "avatar.png");
      if (fs.existsSync(avatarPath)) fs.unlinkSync(avatarPath);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || "删除头像失败" };
    }
  });
}

function createLoginWindow() {
  loginWindow = createBaseWindow({
    width: 420,
    height: 300,
    minWidth: 360,
    minHeight: 280,
    show: false,
    resizable: true,
    maximizable: false,
    minimizable: true,
  });

  loginWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
  loginWindow.once("ready-to-show", () => loginWindow.show());
  loginWindow.webContents.once("did-finish-load", () => {
    broadcastStatus();
  });
  bindMacCloseToHide(loginWindow, () => vaultWindow);
  bindDesktopCloseToQuit(loginWindow, () => vaultWindow);
  loginWindow.on("closed", () => {
    loginWindow = null;
  });
}

function createVaultWindow() {
  vaultWindow = createBaseWindow({
    width: 760,
    height: 540,
    minWidth: 620,
    minHeight: 440,
    show: false,
    resizable: true,
    maximizable: true,
    minimizable: true,
  });

  vaultWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
  vaultWindow.webContents.once("did-finish-load", () => {
    if (isVaultUnlocked()) {
      vaultWindow.webContents.send("app:showVault", {
        ...vaultSnapshot(), needsSetup: justCreatedVault,
      });
    } else {
      vaultWindow.webContents.send("app:clearAuth");
    }
    broadcastStatus();
  });
  bindMacCloseToHide(vaultWindow, () => loginWindow);
  bindDesktopCloseToQuit(vaultWindow, () => loginWindow);
  vaultWindow.on("closed", () => {
    vaultWindow = null;
  });
}

if (gotSingleInstanceLock) {
  app.on("second-instance", () => {
    if (revealPrimaryWindow()) {
      return;
    }
    if (!loginWindow && !vaultWindow) {
      createVaultWindow();
      createLoginWindow();
    }
  });

  app.whenReady().then(() => {
    if (isWindows && platformConfig.appUserModelId) {
      app.setAppUserModelId(platformConfig.appUserModelId);
    }

    configureApplicationMenu();
    wireWindowControls();
    const lockForSystem = () => lockVault({ silent: true });
    powerMonitor.on("lock-screen", lockForSystem);
    powerMonitor.on("suspend", lockForSystem);
    createVaultWindow();
    createLoginWindow();

    app.on("activate", () => {
      if (revealPrimaryWindow()) {
        return;
      }
      if (!loginWindow && !vaultWindow) {
        createVaultWindow();
        createLoginWindow();
      }
    });
  });
}

app.on("before-quit", event => {
  if (deferExitForEditor(event)) return;
  clearSession();
  isQuitting = true;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
