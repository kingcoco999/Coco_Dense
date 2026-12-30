"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

function counts(vault) {
  if (!vault) return null;
  const entries = vault.entries || [];
  const deleted = entries.filter(entry => entry.deletedAt).length;
  return {
    active: entries.length - deleted,
    deleted,
    folders: vault.settings?.folders?.length || 0,
    updatedAt: Date.parse(vault.updatedAt || "") || null,
  };
}

function failure(error) {
  if (["CORRUPT_ENTRIES", "VAULT_CHANGED"].includes(error?.code)) return {ok:false, error:error.message};
  if (error?.code === "DATA_KEY_REQUIRED") return {ok:false, error:"请填写备份的数据钥匙"};
  if (error?.code === "DATA_KEY_INVALID") return {ok:false, error:"数据钥匙与备份不匹配"};
  return {ok:false, error:"无法打开备份，请检查文件、主密码和数据钥匙"};
}

// Keep only a path, encrypted fingerprints and the lifetime of this selection.
// Never send a decrypted backup or store its credentials for the preview.
function registerImport({ ipcMain, dialog, allowed, snapshot, fingerprint, current, inspect, commit }) {
  let selection;
  const expired = {ok:false, expired:true, error:"文件发生变化或预览已失效，请重新选择备份"};
  function valid(event, id) {
    return selection && allowed(event) && selection.owner === event.sender &&
      selection.id === id && !selection.signal.aborted && Date.now() < selection.expiresAt;
  }
  ipcMain.handle("vault:chooseImport", async event => {
    if (!allowed(event)) return expired;
    let request;
    try {
      request = selection = { ...snapshot(), owner:event.sender, id:crypto.randomUUID() };
      const picked = await dialog.showOpenDialog({
        title:"选择 Coco_Dense 加密备份", properties:["openFile"],
        filters:[{name:"加密保险箱", extensions:["json"]}],
      });
      if (request !== selection || request.signal.aborted || picked.canceled || !picked.filePaths.length) {
        if (request === selection) selection = null;
        return {ok:false,canceled:true};
      }
      if (current() !== request.expected) {
        selection = null;
        return expired;
      }
      const file = picked.filePaths[0];
      const source = fs.readFileSync(file);
      Object.assign(request, {file, hash:fingerprint(source), expiresAt:Date.now() + 5 * 60_000});
      return {ok:true,id:request.id,fileName:path.basename(file),exists:Boolean(request.expected)};
    } catch {
      if (request === selection) selection = null;
      return {ok:false,error:"无法读取文件，请检查备份路径和本机保险箱"};
    }
  });

  ipcMain.handle("vault:cancelImport", (event, id) => {
    if (selection?.id === id && selection?.owner === event.sender) selection = null;
  });

  function processFile(event, id, password, key, approve) {
    if (!valid(event,id) || (approve && !selection.reviewed)) return expired;
    const chosen = selection;
    if (approve) selection = null;
    else chosen.reviewed = false;
    try {
      const source = fs.readFileSync(chosen.file);
      if (fingerprint(source) !== chosen.hash || current() !== chosen.expected) {
        selection = null;
        return expired;
      }
      const wrapped = JSON.parse(source.toString("utf8"));
      if (!password?.trim()) return {ok:false,error:"请填写备份的主密码"};
      if (approve) return commit(password,wrapped,key,chosen.expected);
      const {backup, local, addsKey} = inspect(password,wrapped,key);
      chosen.reviewed = true;
      return {ok:true,backup:counts(backup),local:counts(local),addsKey};
    } catch (error) {
      return failure(error);
    }
  }
  ipcMain.handle("vault:previewImport", (event,id,password,key) => processFile(event,id,password,key,false));
  ipcMain.handle("vault:commitImport", (event,id,password,key) => processFile(event,id,password,key,true));
  return () => { selection = null; };
}

module.exports = { registerImport };
