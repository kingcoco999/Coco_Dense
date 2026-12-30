const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vault", {
  platform: process.platform,
  copyText: (text, id) => ipcRenderer.invoke("clipboard:copy", String(text ?? ""), id),
  clearCopiedText: id => ipcRenderer.invoke("clipboard:clear", id),
  onClipboardStatus: (callback) => {
    const handler = (_event, status) => callback(status);
    ipcRenderer.on("clipboard:status", handler);
    return () => ipcRenderer.removeListener("clipboard:status", handler);
  },
  minimizeWindow: () => ipcRenderer.invoke("window:minimize"),
  toggleMaximizeWindow: () => ipcRenderer.invoke("window:toggleMaximize"),
  closeWindow: () => ipcRenderer.invoke("window:close"),
  setEditorOpen: open => ipcRenderer.invoke("window:setEditorOpen", open),
  confirmExit: id => ipcRenderer.invoke("window:confirmExit", id),
  onRequestClose: callback => {
    const handler = (_event, id) => callback(id);
    ipcRenderer.on("app:requestClose", handler);
    return () => ipcRenderer.removeListener("app:requestClose", handler);
  },
  openExternal: (targetUrl) => ipcRenderer.invoke("shell:openExternal", targetUrl),
  showVault: () => ipcRenderer.invoke("window:showVault"),
  lockVault: (options) => ipcRenderer.invoke("window:lockVault", options),
  getStatus: () => ipcRenderer.invoke("vault:getStatus"),
  getAppInfo: () => ipcRenderer.invoke("app:getInfo"),
  checkForUpdates: () => ipcRenderer.invoke("update:check"),
  downloadUpdate: () => ipcRenderer.invoke("update:download"),
  cancelUpdateDownload: () => ipcRenderer.invoke("update:cancelDownload"),
  installDownloaded: (filePath) => ipcRenderer.invoke("update:installDownloaded", filePath),
  getRecoveryStatus: () => ipcRenderer.invoke("vault:getRecoveryStatus"),
  getBiometricStatus: () => ipcRenderer.invoke("vault:getBiometricStatus"),
  getDataKeyStatus: () => ipcRenderer.invoke("vault:getDataKeyStatus"),
  generateDataKey: () => ipcRenderer.invoke("vault:generateDataKey"),
  saveDataKey: (dataKey, remember) => ipcRenderer.invoke("vault:saveDataKey", dataKey, remember),
  setDataKeyRemembered: (remember) => ipcRenderer.invoke("vault:setDataKeyRemembered", remember),
  clearDataKey: () => ipcRenderer.invoke("vault:clearDataKey"),
  readDataKey: () => ipcRenderer.invoke("vault:readDataKey"),
  getSyncConfig: () => ipcRenderer.invoke("sync:getConfig"),
  saveSyncConfig: (config) => ipcRenderer.invoke("sync:saveConfig", config),
  testSyncConfig: (config) => ipcRenderer.invoke("sync:testConfig", config),
  peekSync: (config) => ipcRenderer.invoke("sync:peek", "", config),
  uploadSync: (payload, config, options) =>
    ipcRenderer.invoke("sync:upload", "", payload, config, options),
  downloadSync: (config, resolution) => ipcRenderer.invoke("sync:download", "", config, resolution),
  syncNow: (payload, config, resolution) => ipcRenderer.invoke("sync:syncNow", "", payload, config, resolution),
  cancelSyncChoice: (conflictToken) => ipcRenderer.invoke("sync:cancelChoice", conflictToken),
  unlock: (masterPassword, dataKey) => ipcRenderer.invoke("vault:unlock", masterPassword, dataKey),
  unlockWithBiometric: () => ipcRenderer.invoke("vault:unlockWithBiometric"),
  saveVault: (payload, expectedRevision) => ipcRenderer.invoke("vault:save", "", payload, expectedRevision),
  createBackup: (reason) => ipcRenderer.invoke("vault:createBackup", reason),
  changePassword: (currentPassword, nextPassword) =>
    ipcRenderer.invoke("vault:changePassword", currentPassword, nextPassword),
  enableBiometric: () => ipcRenderer.invoke("vault:enableBiometric", ""),
  disableBiometric: () => ipcRenderer.invoke("vault:disableBiometric"),
  setupRecovery: (questions, answers) =>
    ipcRenderer.invoke("vault:setupRecovery", "", questions, answers),
  recoverWithAnswers: (answers, dataKey) => ipcRenderer.invoke("vault:recoverWithAnswers", answers, dataKey),
  exportVaultFile: (payload) => ipcRenderer.invoke("vault:exportFile", "", payload),
  chooseImport: () => ipcRenderer.invoke("vault:chooseImport"),
  previewImport: (id, password, key) => ipcRenderer.invoke("vault:previewImport", id, password, key),
  commitImport: (id, password, key) => ipcRenderer.invoke("vault:commitImport", id, password, key),
  cancelImport: id => ipcRenderer.invoke("vault:cancelImport", id),
  getAvatar: () => ipcRenderer.invoke("avatar:get"),
  saveAvatar: (base64Data) => ipcRenderer.invoke("avatar:save", base64Data),
  deleteAvatar: () => ipcRenderer.invoke("avatar:delete"),
  onShowVault: (callback) => {
    const handler = (_event, payload) => callback?.(payload);
    ipcRenderer.on("app:showVault", handler);
    return () => ipcRenderer.removeListener("app:showVault", handler);
  },
  onVaultUpdated: (callback) => {
    const handler = (_event, payload) => callback?.(payload);
    ipcRenderer.on("app:vaultUpdated", handler);
    return () => ipcRenderer.removeListener("app:vaultUpdated", handler);
  },
  onStatus: (callback) => {
    const handler = (_event, status) => callback?.(status);
    ipcRenderer.on("app:status", handler);
    return () => ipcRenderer.removeListener("app:status", handler);
  },
  onClearAuth: (callback) => {
    const handler = () => callback?.();
    ipcRenderer.on("app:clearAuth", handler);
    return () => ipcRenderer.removeListener("app:clearAuth", handler);
  },
  onUpdateDownloadProgress: (callback) => {
    const handler = (_event, progress) => callback?.(progress);
    ipcRenderer.on("update:downloadProgress", handler);
    return () => ipcRenderer.removeListener("update:downloadProgress", handler);
  },
});
