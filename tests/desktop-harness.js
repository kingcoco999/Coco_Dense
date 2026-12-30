"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const { EventEmitter } = require("node:events");
// Exercise the real main-process IPC handlers. Electron and WebDAV are test
// doubles only; filesystem, serialization and crypto are the production paths.
function temp(t) {
  const dir = fs.mkdtempSync(path.join(fs.existsSync(os.tmpdir()) ? os.tmpdir() : __dirname, ".dense-desktop-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function desktop(t) {
  const dir = temp(t);
  const paths = { appData: dir, downloads: dir };
  const ipc = new Map();
  const windows = [];
  const app = Object.assign(new EventEmitter(), {
    commandLine: { hasSwitch: () => false },
    setPath(name, value) { paths[name] = value; },
    getPath(name) { return paths[name]; },
    requestSingleInstanceLock: () => true,
    setAppUserModelId() {},
    getVersion: () => "0.3.0",
    whenReady: () => ({ then: (fn) => fn() }),
  });
  class BrowserWindow extends EventEmitter {
    constructor(config) {
      super();
      this.config = config;
      this.events = [];
      this.webContents = Object.assign(new EventEmitter(), {
        mainFrame: {},
        send: (name, args) => this.events.push([name, structuredClone(args)]),
        setWindowOpenHandler: (fn) => { this.onOpen = fn; },
      });
      windows.push(this);
    }
    loadFile() {}
    show() { this.visible = true; }
    hide() { this.visible = false; }
    isVisible() { return Boolean(this.visible); }
    focus() {}
    isDestroyed() { return false; }
    isMinimized() { return false; }
  }
  const clipboard = {
    value: "",
    readText() { return this.value; },
    writeText(v) { this.value = v; },
    clear() { this.value = ""; },
  };
  const powerMonitor = new EventEmitter();
  const dialog = {};
  const electron = {
    app, BrowserWindow, clipboard, powerMonitor, dialog,
    ipcMain: { handle: (name, fn) => ipc.set(name, fn) },
    safeStorage: {
      isEncryptionAvailable: () => true,
      encryptString: (s) => Buffer.from(s),
      decryptString: (s) => s.toString(),
    },
    Menu: { setApplicationMenu() {}, buildFromTemplate() {} },
  };
  const filename = require.resolve("../shared/main.js");
  const fromMain = createRequire(filename);
  const start = vm.compileFunction(fs.readFileSync(filename, "utf8"), ["require", "__dirname"], { filename });
  start((id) => id === "electron" ? electron : fromMain(id), path.dirname(filename));
  const file = path.join(paths.userData, "vault.json");
  let revision;
  const invoke = async (name, ...args) => {
    const sender = windows[0].webContents;
    const result = await ipc.get(name)({ sender, senderFrame: sender.mainFrame }, ...structuredClone(args));
    if (result?.revision) revision = result.revision;
    return structuredClone(result);
  };
  return {
    app, paths, powerMonitor, windows, invoke, file, clipboard, dialog, ipc,
    raw: () => JSON.parse(fs.readFileSync(file, "utf8")),
    unlock: (password = "test-only", key = "") => invoke("vault:unlock", password, key),
    async restoreFile(password, key = "") {
      const choice = await invoke("vault:chooseImport");
      if (!choice.ok) return choice;
      const review = await invoke("vault:previewImport", choice.id, password, key);
      if (!review.ok) return review;
      return invoke("vault:commitImport", choice.id, password, key);
    },
    save: (payload, expectedRevision = revision) => invoke("vault:save", "", payload, expectedRevision),
    lock: () => invoke("window:lockVault", { silent: true }),
  };
}

module.exports = { desktop, temp };
