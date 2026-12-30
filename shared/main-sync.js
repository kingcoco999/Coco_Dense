"use strict";

const { isDeepStrictEqual } = require("node:util");

function comparableEntryTime(entry) {
  return Date.parse(entry?.updatedAt || entry?.deletedAt || entry?.lastUsedAt || entry?.createdAt || "") || 0;
}

// Do not discard malformed or duplicate entries during an id-based merge.
function indexEntries(payload) {
  const entries = new Map();
  if (!Array.isArray(payload?.entries)) throw new Error("保险箱记录格式不正确，已停止同步");
  for (const entry of payload.entries) {
    const id = String(entry?.id || entry?.entryId || "").trim();
    if (!id || entries.has(id)) throw new Error("记录标识缺失或重复，已停止同步");
    entries.set(id, entry);
  }
  return entries;
}

function indexFolders(payload) {
  const folders = new Map();
  const raw = payload.settings?.folders ?? [];
  if (!Array.isArray(raw)) throw new Error("文件夹格式不正确，已停止同步");
  for (const folder of raw) {
    const id = String(folder?.id ?? folder?.folderId ?? folder?.key ?? "").trim();
    const name = String(folder?.name ?? folder?.title ?? folder?.label ?? "").trim();
    if (!id || !name) throw new Error("文件夹缺少名称或标识，已停止同步");
    if (folders.has(id)) throw new Error("文件夹标识重复，已停止同步");
    folders.set(id, folder);
  }
  return folders;
}

// Compare content, not device clocks. Keep unknown fields in the comparison
// so a newer client adding a field can't be silently overwritten by an old one.
function content(item, folder) {
  if (!item) return null;
  const value = { ...item };
  for (const key of ["id", "updatedAt", "createdAt"]) delete value[key];
  if (folder) {
    value.name = String(item.name ?? item.title ?? item.label).trim();
    value.priority ??= item.color ?? item.priorityColor ?? item.colorLevel ?? "green";
    return value;
  }
  for (const key of ["lastUsedAt", "passwordChangedAt", "passwordChangedAtEstimated", "status"]) delete value[key];
  value.site ??= item.name ?? "";
  value.folderId ??= item.groupId ?? item.categoryId ?? "";
  value.priority ??= item.priorityColor ?? item.priorityLevel ?? item.colorLevel ?? "green";
  for (const key of ["alias", "account", "password", "url", "tags", "notes", "deletedFromFolderId", "deletedFromFolderName"]) {
    value[key] ??= "";
  }
  for (const key of ["deletedAt", "favorite", "pinned"]) value[key] = Boolean(value[key]);
  return value;
}

// The renderer fills these defaults on first edit of an older vault. Treat
// them as unchanged when another device changed just one of those options.
const settingDefaults = {
  autoLockMinutes: 5, clipboardClearSeconds: 30, cloudCheckMinutes: 5, passwordLength: 18,
  copyConfirm: true, backupBeforeExport: true, recycleRetention: "off",
};

// The caller seals this index before persistence. It must never cross IPC or
// appear unencrypted on disk, even though the values are digests.
function makeSyncIndex(payload, hash) {
  const index = (items, folder) => Array.from(items, ([id, item]) => [id, hash(content(item, folder))]);
  const { folders, ...settings } = payload.settings || {};
  return {
    entries: index(indexEntries(payload), false),
    folders: index(indexFolders(payload), true),
    settings: hash(settings),
    settingFields: Object.entries({ ...settingDefaults, ...settings })
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, hash(value)]),
  };
}

const fieldNames = new Map(Object.entries({
  site: "网站", name: "名称", alias: "别名", account: "账号", password: "密码", url: "网址",
  tags: "标签", notes: "备注", folderId: "所属分组", priority: "优先级", favorite: "收藏",
  pinned: "置顶", deletedAt: "回收站状态", deletedFromFolderId: "来源分组", deletedFromFolderName: "来源分组",
}));

function preview(item, folder) {
  const account = Array.from(String(item?.account || ""));
  const site = folder ? item?.name ?? item?.title ?? item?.label : item?.site ?? item?.name;
  return {
    site: String(site || "").slice(0, 160),
    alias: folder ? "" : String(item?.alias || "").slice(0, 120),
    accountHint: !account.length || folder ? "" : account.length < 4 ? "•••" : account[0] + "•••" + account.at(-1),
    updatedAt: String(item?.updatedAt || item?.deletedAt || "").slice(0, 48),
    deleted: !item || Boolean(item.deletedAt),
    missing: !item,
  };
}

function changedFields(a, b) {
  if (!a || !b) return ["永久删除"];
  const changed = new Set();
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!isDeepStrictEqual(a[key], b[key])) changed.add(fieldNames.get(key) || "其他字段");
  }
  return [...changed];
}

function withMetadata(chosen, other) {
  if (!other) return chosen;
  const value = { ...chosen };
  // Older clients omitted alias. Only an explicit empty string clears it.
  if (value.alias == null && typeof other.alias === "string") value.alias = other.alias;
  if ((Date.parse(other.lastUsedAt) || 0) > (Date.parse(value.lastUsedAt) || 0)) value.lastUsedAt = other.lastUsedAt;
  // An estimated date from an older client must not supersede a known date.
  const oldTime = Date.parse(value.passwordChangedAt) || 0;
  const otherTime = Date.parse(other.passwordChangedAt) || 0;
  const equallyPrecise = Boolean(other.passwordChangedAtEstimated) === Boolean(value.passwordChangedAtEstimated);
  if (chosen.password === other.password && otherTime &&
      (!oldTime || (equallyPrecise ? otherTime > oldTime : value.passwordChangedAtEstimated))) {
    value.passwordChangedAt = other.passwordChangedAt;
    if (other.passwordChangedAtEstimated) value.passwordChangedAtEstimated = true;
    else delete value.passwordChangedAtEstimated;
  }
  return value;
}

function mergeCollections(local, remote, choose) {
  const result = [];
  // Preserve the remote ordering when a local client joins an existing vault.
  for (const id of new Set([...remote.keys(), ...local.keys()])) {
    const left = local.get(id), right = remote.get(id);
    const chosen = choose(id, left, right);
    if (chosen) result.push(chosen);
  }
  return result;
}

function mergedPayload(local, remote, entries, folders, preferLocal) {
  const settings = preferLocal ? { ...remote.settings, ...local.settings } : { ...local.settings, ...remote.settings };
  settings.folders = folders;
  const now = new Date().toISOString();
  return { version: 1, createdAt: local.createdAt || remote.createdAt || now, updatedAt: now, entries, settings };
}

// A plan with unresolved decisions never includes an applicable payload.
function planVaultSync(local, remote, base, hash, choices = new Map()) {
  const conflicts = [];
  const leftEntries = indexEntries(local), rightEntries = indexEntries(remote);
  const referenced = new Set(), removed = new Set();
  const groupRemovals = new Map();
  const membership = (item) => String(item?.folderId ?? item?.groupId ?? item?.categoryId ?? "").trim();
  function resolver(folder) {
    const prior = new Map((folder ? base?.folders : base?.entries) || []);
    return (id, left, right) => {
      if ((!left || !right) && !prior.has(id)) return left || right;
      const a = content(left, folder), b = content(right, folder);
      // A peer can add an entry to a folder that was removed offline. The
      // folder itself is unchanged, but deleting it now needs confirmation.
      const inUse = folder && (!left || !right) && referenced.has(id);
      let chosen;
      if (isDeepStrictEqual(a, b)) {
        chosen = right;
      } else if (!inUse && prior.has(id) && (folder || (left && right)) && hash(a) === prior.get(id)) {
        chosen = right;
      } else if (!inUse && prior.has(id) && (folder || (left && right)) && hash(b) === prior.get(id)) {
        chosen = left;
      } else {
        // Keep entry IDs stable, even for imported IDs starting with "folder:".
        let key = id;
        if (folder) {
          key = "folder:" + id;
          while (leftEntries.has(key) || rightEntries.has(key)) key = ":" + key;
        } else {
          // Include both possible outcomes to keep the same review set when
          // the user submits their choices.
          referenced.add(membership(left));
          referenced.add(membership(right));
        }
        const side = choices.get(key);
        if (side !== "local" && side !== "remote") {
          const conflict = {
            id: key, kind: folder ? "folder" : "entry",
            local: preview(left, folder), remote: preview(right, folder),
            fields: inUse ? ["分组已被一端删除，选择删除会把关联记录移到未分组"] : changedFields(a, b),
          };
          if (inUse) {
            const effect = { count:0, conditional:[] };
            conflict[left ? "remote" : "local"].unfiled = effect;
            groupRemovals.set(id, effect);
          }
          conflicts.push(conflict);
          return;
        }
        chosen = side === "local" ? left : right;
        if (inUse && !chosen) removed.add(id);
      }
      return folder || !chosen ? chosen : withMetadata(chosen, chosen === left ? right : left);
    };
  }
  const entries = mergeCollections(leftEntries, rightEntries, resolver(false));
  for (const item of entries) referenced.add(membership(item));
  const folders = mergeCollections(indexFolders(local), indexFolders(remote), resolver(true));
  if (groupRemovals.size) {
    // Don't send additional record data to the preview. Fixed members only
    // need a count. Disputed members use the id and side already under review.
    for (const item of entries) {
      const effect = groupRemovals.get(membership(item));
      if (effect && !item.deletedAt) effect.count++;
    }
    for (const {id, kind} of conflicts) {
      if (kind !== "entry") continue;
      for (const side of ["local","remote"]) {
        const item = (side === "local" ? leftEntries : rightEntries).get(id);
        const effect = groupRemovals.get(membership(item));
        if (effect && item && !item.deletedAt) effect.conditional.push({id,side});
      }
    }
  }
  if (conflicts.length) return { conflicts };
  if (removed.size) {
    for (const [i, item] of entries.entries()) {
      if (!removed.has(membership(item))) continue;
      const { groupId, categoryId, ...rest } = item;
      entries[i] = { ...rest, folderId: "" };
    }
  }
  const { folders: lf, ...ls } = local.settings || {};
  const { folders: rf, ...rs } = remote.settings || {};
  const leftUnchanged = base && base.settings === hash(ls);
  const rightUnchanged = base && base.settings === hash(rs);
  const preferLocal = leftUnchanged !== rightUnchanged ? rightUnchanged :
    (Date.parse(local.updatedAt) || 0) >= (Date.parse(remote.updatedAt) || 0);
  const payload = mergedPayload(local, remote, entries, folders, preferLocal);
  // Older baselines only had a whole-settings hash. For them, and for
  // simultaneous edits to the very same setting, retain the previous rule.
  // A missing key can be an older client, so preserve the other side's value.
  for (const [key, original] of base?.settingFields || []) {
    if (!Object.hasOwn(ls, key) || !Object.hasOwn(rs, key) || isDeepStrictEqual(ls[key], rs[key])) continue;
    if (ls[key] === undefined || hash(ls[key]) === original) payload.settings[key] = rs[key];
    else if (rs[key] === undefined || hash(rs[key]) === original) payload.settings[key] = ls[key];
  }
  const localPending = !isDeepStrictEqual(entries, remote.entries) ||
    !isDeepStrictEqual(payload.settings, { ...remote.settings, folders: rf || [] });
  return { payload: localPending ? payload : remote, localPending, conflicts };
}

// Compatibility helper for offline timestamp-ordered merges. WebDAV uses
// planVaultSync exclusively and does not use timestamps to settle conflicts.
function mergeVaultPayloads(local, remote) {
  const localTime = Date.parse(local.updatedAt || "") || 0;
  const remoteTime = Date.parse(remote.updatedAt || "") || 0;
  const entries = mergeCollections(indexEntries(local), indexEntries(remote), (_id, left, right) => {
    if (!left || !right) return left || right;
    const delta = comparableEntryTime(left) - comparableEntryTime(right);
    return delta > 0 || (delta === 0 && (!right.deletedAt || left.deletedAt))
      ? withMetadata(left, right) : withMetadata(right, left);
  });
  const folders = mergeCollections(indexFolders(local), indexFolders(remote), (id, left, right) => {
    const useLeft = left && (!right || (Date.parse(left.updatedAt) || localTime) >= (Date.parse(right.updatedAt) || remoteTime));
    const folder = useLeft ? { ...right, ...left } : { ...left, ...right };
    const { name, priority } = content(folder, true);
    return { ...folder, id, name, priority: ["red", "yellow", "blue", "green"].includes(priority) ? priority : "green" };
  });
  return mergedPayload(local, remote, entries, folders, localTime >= remoteTime);
}

function remotePrecondition(previous) {
  if (!previous.exists) return { "If-None-Match": "*" };
  if (/^"[!#-~\x80-\xff]*"$/.test(previous.etag || "")) return { "If-Match": previous.etag };
  return null;
}

// Match the Android reader's limit. Count actual decoded response bytes
// even when a server omits Content-Length or uses chunked transfer encoding.
const REMOTE_VAULT_LIMIT = 32 * 1024 * 1024;
const oversized = () => new Error("云端保险箱超过 32 MiB 同步上限。请先备份，再清理不需要的记录或缩短过长的备注。");

function encodeRemoteVault(wrapped) {
  const body = JSON.stringify(wrapped);
  if (Buffer.byteLength(body) > REMOTE_VAULT_LIMIT) throw oversized();
  return body;
}

async function readVaultResponse(response, signal) {
  if (Number(response.headers.get("content-length")) > REMOTE_VAULT_LIMIT) {
    await response.body?.cancel().catch(() => {});
    throw oversized();
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body || []) {
    signal.throwIfAborted();
    size += chunk.byteLength;
    if (size > REMOTE_VAULT_LIMIT) throw oversized();
    chunks.push(chunk);
  }
  signal.throwIfAborted();
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks, size)));
  } catch {
    throw new Error("云端文件不完整或格式不正确，已停止同步");
  }
}

module.exports = {
  indexEntries, mergeVaultPayloads, remotePrecondition, makeSyncIndex, planVaultSync,
  encodeRemoteVault, readVaultResponse,
};
