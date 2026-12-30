"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

// Keep the old file in place until the complete replacement is on disk.
// Never fall back to truncating the destination when Windows denies a rename.
function atomicWrite(filePath, data, beforeRename) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = path.join(dir, "." + path.basename(filePath) + "." + crypto.randomUUID() + ".tmp");
  const fd = fs.openSync(tmp, "wx", 0o600);
  try {
    try {
      fs.writeFileSync(fd, data);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    beforeRename?.();
    fs.renameSync(tmp, filePath);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch { /* Never delete the old vault. */ }
    throw error;
  }
}

function atomicWriteJson(filePath, value) {
  atomicWrite(filePath, JSON.stringify(value, null, 2));
}

// A timer must never erase text copied later in this app or another program.
// Store only a per-process keyed fingerprint, never the clipboard plaintext.
function createClipboardOwner(clipboard) {
  const secret = crypto.randomBytes(32);
  const fingerprint = (value) => crypto.createHmac("sha256", secret).update(value).digest("hex");
  let owner = null;

  function clear(expected = owner, allowRetry = false) {
    if (!expected || owner !== expected) return false;
    try {
      const matches = fingerprint(clipboard.readText()) === expected.fingerprint;
      if (matches) clipboard.clear();
      clearTimeout(expected.timer);
      owner = null;
      return matches;
    } catch {
      // The OS can lock the clipboard while an application is writing it.
      // A manual retry must leave any scheduled cleanup in place.
      if (allowRetry) return null;
      clearTimeout(expected.timer);
      owner = null;
      return false;
    }
  }

  function clearCopy(id) {
    if (!id || typeof id !== "string" || id !== owner?.id) return false;
    return clear(owner, true);
  }

  function copy(value, seconds = 30, onTimeout, id) {
    if (!value) return false;
    clipboard.writeText(value);
    clearTimeout(owner?.timer);
    const next = { fingerprint: fingerprint(value), id };
    owner = next;
    const delay = Number(seconds);
    if (delay !== 0) {
      const ms = Number.isFinite(delay) && delay > 0 && delay <= 86400 ? delay * 1000 : 30000;
      next.timer = setTimeout(() => {
        if (owner !== next) return;
        const cleared = clear(next);
        onTimeout?.(cleared);
      }, ms);
      next.timer.unref?.();
    }
    return true;
  }

  return { copy, clear, clearCopy };
}

module.exports = { atomicWrite, atomicWriteJson, createClipboardOwner };
