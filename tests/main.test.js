"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { atomicWrite, createClipboardOwner } = require("../shared/main-storage");
const { mergeVaultPayloads } = require("../shared/main-sync");

const { desktop, temp } = require("./desktop-harness");

const time = "2026-01-01T10:20:00.000Z";
const sample = () => ({
  version: 1, createdAt: time, updatedAt: time,
  entries: [
    { id: "team", site: "GitHub", alias: "团队开发", password: "only-for-tests", updatedAt: time },
    { id: "prod", site: "GitHub", alias: "正式发布", password: "different", updatedAt: time },
  ],
  settings: { clipboardClearSeconds: 30, folders: [{ id: "projects", name: "工作", updatedAt: time }] },
});

test("a failed sync or rename never truncates the original or leaves a temp file", (t) => {
  const dir = temp(t);
  const file = path.join(dir, "vault.json");
  atomicWrite(file, "original");
  if (process.platform !== "win32") assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  for (const method of ["fsyncSync", "renameSync"]) {
    const stub = t.mock.method(fs, method, () => { throw new Error("disk failure"); });
    assert.throws(() => atomicWrite(file, "incomplete"), /disk failure/);
    stub.mock.restore();
    assert.equal(fs.readFileSync(file, "utf8"), "original");
    assert.deepEqual(fs.readdirSync(dir), ["vault.json"]);
  }
});

test("dedicated data directory, sandboxed navigation and no blank credentials", async (t) => {
  const d = desktop(t);
  assert.equal(path.basename(d.paths.userData), "coco-dense");
  for (const win of d.windows) {
    const prefs = win.config.webPreferences;
    assert.equal(prefs.sandbox, true);
    assert.equal(prefs.contextIsolation, true);
    assert.equal(prefs.nodeIntegration, false);
    assert.equal(win.onOpen().action, "deny");
    let prevented = false;
    win.webContents.emit("will-navigate", { preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
  }
  assert.equal((await d.unlock("  ")).ok, false);
  assert.equal(fs.existsSync(d.file), false);
});

for (const [version, key] of [[2, ""], [3, "test-data-key"]]) {
  test("v" + version + " incremental save, reorder, isolated export, lock and reopen", async (t) => {
    const d = desktop(t);
    assert.equal((await d.unlock("test-only", key)).ok, true);
    const payload = sample();
    assert.equal((await d.save(payload)).ok, true);
    const first = d.raw();
    payload.entries[0].alias = "临时测试";
    payload.entries.reverse();
    assert.equal((await d.save(payload)).ok, true);
    const next = d.raw();
    assert.equal(next.version, version);
    assert.deepEqual(next.entries[0], first.entries[1]);
    assert.notEqual(next.entries[1].sealed.iv, first.entries[0].sealed.iv);
    assert.notEqual(next.settings.iv, first.settings.iv);
    assert.doesNotMatch(JSON.stringify(next), /临时测试|正式发布|only-for-tests/);
    const filePath = path.join(d.paths.downloads, "backup.json");
    d.dialog.showSaveDialog = async () => ({ filePath });
    assert.equal((await d.invoke("vault:exportFile", "", payload)).ok, true);
    const backup = JSON.parse(fs.readFileSync(filePath, "utf8"));
    assert.notDeepEqual(backup.key, next.key);
    assert.notEqual(backup.entries[0].sealed.iv, next.entries[0].sealed.iv);
    d.dialog.showSaveDialog = async () => ({ filePath: d.file });
    assert.equal((await d.invoke("vault:exportFile", "", payload)).ok, false);
    await d.lock();
    assert.equal((await d.save(payload)).ok, false);
    if (key) assert.equal((await d.unlock()).needsDataKey, true);
    assert.deepEqual((await d.unlock("test-only", key)).vault, payload);
    assert.equal((await d.invoke("vault:changePassword", "test-only", "new-test-pass")).ok, true);
    await d.lock();
    assert.equal((await d.unlock("test-only", key)).ok, false);
    assert.deepEqual((await d.unlock("new-test-pass", key)).vault.entries, payload.entries);
    d.dialog.showOpenDialog = async () => ({ filePaths: [filePath] });
    const restored = await d.restoreFile("test-only", key);
    assert.equal(restored.ok, true);
    assert.deepEqual(restored.vault, payload);
    await d.lock();
    assert.deepEqual((await d.unlock("test-only", key)).vault, payload);
  });

  test("v" + version + " external changes and malformed snapshots stop saves", async (t) => {
    const d = desktop(t);
    await d.unlock("test-only", key);
    const before = fs.readFileSync(d.file);
    assert.equal((await d.save({ entries: null })).ok, false);
    assert.deepEqual(fs.readFileSync(d.file), before);
    for (const external of ["{}", "not valid json", JSON.stringify(d.raw()) + "\n"]) {
      fs.writeFileSync(d.file, external);
      assert.equal((await d.save(sample())).ok, false);
      assert.equal(fs.readFileSync(d.file, "utf8"), external);
    }
    fs.unlinkSync(d.file);
    assert.equal((await d.save(sample())).ok, false);
    assert.equal(fs.existsSync(d.file), false);
  });

  test("existing Android interoperability v" + version + " fixture and map entries are all-or-nothing", async (t) => {
    const d = desktop(t);
    const fixture = require("../android/fixtures/generate-desktop").createSample("v" + version);
    const fixtureKey = key && "sample-data-key";
    const map = { ...fixture, entries: { item: fixture.entries[0] } };
    fs.writeFileSync(d.file, JSON.stringify(map));
    const opened = await d.unlock("sample-master-password", fixtureKey);
    assert.equal(opened.ok, true);
    assert.equal(opened.vault.entries[0].site, "示例网站");
    await d.lock();
    map.entries.unreadable = null;
    fs.writeFileSync(d.file, JSON.stringify(map));
    const failed = await d.unlock("sample-master-password", fixtureKey);
    assert.equal(failed.ok, false);
    assert.match(failed.error, /记录/);
    assert.deepEqual(d.raw(), map);
  });
}

test("recovery is read-only through review and rejects changes, cancellation and lock",async t=>{
  const d=desktop(t), peer=desktop(t);
  await d.unlock();
  await peer.unlock();
  const data=sample();
  data.entries[1].deletedAt=time;
  await peer.save(data);
  const before=fs.readFileSync(d.file);
  d.dialog.showOpenDialog=async()=>({filePaths:[peer.file]});
  const pick=()=>d.invoke("vault:chooseImport");
  const preview=choice=>d.invoke("vault:previewImport",choice.id,"test-only","");
  const commit=choice=>d.invoke("vault:commitImport",choice.id,"test-only","");
  const first=await pick();
  assert.equal(first.fileName,"vault.json");
  assert.equal((await commit(first)).ok,false);
  const second=await pick();
  const review=await preview(second);
  assert.equal(review.ok,true);
  assert.deepEqual([review.backup.active,review.backup.deleted,review.backup.folders],[1,1,1]);
  assert.equal(review.local.active,0);
  assert.doesNotMatch(JSON.stringify([review,second]),/GitHub|only-for-tests|正式发布|团队开发|工作|test-only|dense-next-test/);
  assert.deepEqual(fs.readFileSync(d.file),before);
  await d.invoke("vault:cancelImport",second.id);
  assert.equal((await commit(second)).ok,false);
  const third=await pick();await preview(third);
  fs.appendFileSync(peer.file," ");
  assert.equal((await commit(third)).ok,false);
  assert.deepEqual(fs.readFileSync(d.file),before);
  const fourth=await pick();await preview(fourth);
  await d.lock();await d.unlock();
  assert.equal((await commit(fourth)).ok,false);
  assert.deepEqual(fs.readFileSync(d.file),before);
  const last=await pick();await preview(last);
  const result=await commit(last);
  assert(result.ok);
  assert.deepEqual(fs.readFileSync(result.backupPath),before);
  assert.equal((await commit(last)).ok,false);
  await d.invoke("window:showVault");
  assert.equal(d.windows[0].events.find(([name])=>name==="app:showVault")[1].restored.backupPath,result.backupPath);
});

test("data key preferences and vault replacement fail together, including removal and rotation",async t=>{
  const d=desktop(t);
  await d.unlock();
  await d.save(sample());
  const original=fs.readFileSync(d.file);
  const preference=path.join(d.paths.userData,"data-key.json");
  const failOn=async(method,file,channel,...args)=>{
    const originalMethod=fs[method];
    const stub=t.mock.method(fs,method,(...files)=>{
      if (files.at(-1)===file) throw Error("test disk busy");
      return originalMethod(...files);
    });
    try { assert.equal((await d.invoke(channel,...args)).ok,false); }
    finally { stub.mock.restore(); }
  };
  await failOn("renameSync",preference,"vault:saveDataKey","qa-first",true);
  assert.ok(fs.readFileSync(d.file).equals(original),"a failed preference write must leave the source vault in place");
  assert(!fs.existsSync(preference));
  await d.lock();
  assert.equal((await d.unlock()).ok,true);
  assert.equal((await d.invoke("vault:saveDataKey","qa-first",true)).ok,true);
  const before=fs.readFileSync(d.file);
  const saved=fs.readFileSync(preference);
  await failOn("renameSync",d.file,"vault:saveDataKey","qa-second",true);
  assert.ok(saved.equals(fs.readFileSync(preference)));
  await failOn("renameSync",d.file,"vault:clearDataKey");
  assert.ok(saved.equals(fs.readFileSync(preference)));
  await failOn("unlinkSync",preference,"vault:clearDataKey");
  assert.ok(before.equals(fs.readFileSync(d.file)));
  assert.ok(saved.equals(fs.readFileSync(preference)));
  await d.lock();
  assert.equal((await d.unlock()).vault.entries[0].alias,"团队开发");
  assert.equal((await d.invoke("vault:clearDataKey")).ok,true);
  assert(!fs.existsSync(preference));
  await d.lock();
  assert.equal((await d.unlock()).vault.entries[0].alias,"团队开发");
});

test("a failed import does not replace the session data key or decrypted cache", async (t) => {
  const d = desktop(t);
  await d.unlock("test-only", "key-one");
  d.dialog.showOpenDialog = async () => ({ filePaths: [d.file] });
  assert.equal((await d.restoreFile("test-only", "wrong-key")).ok, false);
  assert.equal((await d.save(sample())).ok, true);
  await d.lock();
  assert.deepEqual((await d.unlock("test-only", "key-one")).vault, sample());
});

test("cancel stale file dialogs, clear owned clipboard and revoke read access on OS lock", async (t) => {
  const d = desktop(t);
  await d.unlock("test-only", "key-one");
  await d.invoke("vault:setDataKeyRemembered", true);
  await d.invoke("clipboard:copy", "demo-secret");
  const dialog = Promise.withResolvers();
  d.dialog.showOpenDialog = () => dialog.promise;
  const pending = d.restoreFile("test-only", "key-one");
  d.powerMonitor.emit("lock-screen");
  assert.equal(d.clipboard.value, "");
  assert.equal((await d.invoke("vault:readDataKey")).ok, false);
  assert.equal((await d.invoke("window:showVault")).ok, false);
  dialog.resolve({ filePaths: [d.file] });
  assert.equal((await pending).canceled, true);
  assert.equal((await d.unlock()).ok, true);
  d.powerMonitor.emit("suspend");
  assert.equal((await d.save(sample())).ok, false);
});

test("clear now is scoped to the latest copy, ignores other applications and expires on lock",async t=>{
  const d=desktop(t);
  await d.unlock();
  const copy=id=>d.invoke("clipboard:copy","same text",id);
  const clear=id=>d.invoke("clipboard:clear",id);
  await copy("first");
  await copy("second");
  assert.equal(await clear("first"),false);
  assert.equal(await clear(undefined),false);
  assert.equal(d.clipboard.value,"same text");
  assert.equal(await clear("second"),true);
  assert.equal(d.clipboard.value,"");
  assert.equal(await clear("second"),false);
  await copy("third");
  d.clipboard.value="elsewhere";
  assert.equal(await clear("third"),false);
  assert.equal(d.clipboard.value,"elsewhere");
  await copy("fourth");
  await d.lock();
  d.clipboard.value="same text";
  assert.equal(await clear("fourth"),false);
  assert.equal(d.clipboard.value,"same text");
});

test("a busy OS clipboard can be retried without scheduling a second clear",t=>{
  const timers=[];
  t.mock.method(globalThis,"setTimeout",callback=>{timers.push(callback);return 0;});
  let busy=true, value;
  const owner=createClipboardOwner({
    writeText(v){value=v;},readText(){if(busy) throw Error("busy");return value;},clear(){value="";}
  });
  owner.copy("manual",0,null,"one");
  assert.equal(owner.clearCopy("one"),null);
  busy=false;
  assert.equal(owner.clearCopy("one"),true);
  busy=true;
  owner.copy("scheduled",5,null,"two");
  assert.equal(owner.clearCopy("two"),null);
  busy=false;
  assert.equal(timers.length,1);
  timers[0]();
  assert.equal(value,"");
});

test("clipboard ownership protects newer copies, including identical text copied twice", (t) => {
  const timers = [];
  t.mock.method(globalThis, "setTimeout", (callback) => { timers.push(callback); return 0; });
  let value = "other";
  const owner = createClipboardOwner({
    writeText(v) { value = v; }, readText() { return value; }, clear() { value = ""; },
  });
  owner.clear();
  assert.equal(value, "other");
  owner.copy("demo");
  owner.copy("demo");
  timers[0]();
  assert.equal(value, "demo");
  timers[1]();
  assert.equal(value, "");
  owner.copy("secret");
  value = "new text from another app";
  timers[2]();
  assert.equal(value, "new text from another app");
  owner.copy("without timeout", 0);
  assert.equal(timers.length, 3);
  assert.equal(owner.clear(), true);
  assert.equal(value, "");
  const reports = [];
  owner.copy("owned",1,cleared => reports.push(cleared));
  timers[3]();
  assert.deepEqual(reports,[true]);
  owner.copy("old",1,cleared => reports.push(cleared));
  value = "external";
  timers[4]();
  assert.deepEqual(reports,[true,false]);
  assert.equal(value,"external");
});

test("merge retains aliases, deletion precedence, latest folders and unknown attributes", () => {
  const local = sample();
  const remote = sample();
  remote.entries[0].alias = "旧版的用途";
  delete local.entries[0].alias;
  local.entries[0].updatedAt = "2026-02-01T00:00:00Z";
  remote.entries[1].deletedAt = time;
  remote.settings.folders[0] = { id: "projects", name: "新文件夹", updatedAt: "2026-02-01T00:00:00Z", custom: true };
  const merged = mergeVaultPayloads(local, remote);
  assert.equal(merged.entries[0].alias, "旧版的用途");
  assert.equal(merged.entries[1].deletedAt, time);
  assert.deepEqual(merged.settings.folders[0], { ...remote.settings.folders[0], priority: "green" });
  local.entries[0].alias = "";
  assert.equal(mergeVaultPayloads(local, remote).entries[0].alias, "");
  local.entries.push(local.entries[0]);
  assert.throws(() => mergeVaultPayloads(local, remote), /重复/);
});

const webdav = { serverUrl: "https://webdav.example.test/", remotePath: "/folder/items.json", username: "tester", appPassword: "test-key" };

function dav(t) {
  const server = { calls: [], body: "", etag: '"a"', status: 201 };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.ok(url.startsWith(webdav.serverUrl));
    server.calls.push(init);
    if (init.method === "MKCOL") return new Response("", { status: 405 });
    if (init.method === "PUT") {
      if (server.status === 201) server.body = init.body;
      return new Response("", { status: server.status });
    }
    if (init.method === "GET") {
      if (server.pending) await server.pending;
      if (!server.body) return new Response("", { status: 404 });
      return new Response(server.body, { headers: server.etag ? { ETag: server.etag } : {} });
    }
    throw new Error("Unexpected request: " + init.method);
  });
  server.puts = () => server.calls.filter((init) => init.method === "PUT");
  return server;
}

test("WebDAV first write, verified no-op, key rotation and remote precondition failures", async (t) => {
  const d = desktop(t);
  const server = dav(t);
  await d.unlock();
  await d.save(sample());
  assert.equal((await d.invoke("sync:saveConfig", webdav)).ok, true);
  const sync = () => d.invoke("sync:syncNow", "", { entries: [] });
  const upload = () => d.invoke("sync:upload", "", { entries: [] });
  assert.equal((await upload()).ok, true);
  assert.equal(server.puts()[0].headers["If-None-Match"], "*");
  assert.deepEqual(JSON.parse(server.body), d.raw());
  assert.equal(JSON.parse(server.body).entries.length, 2);
  assert.equal((await sync()).ok, true);
  assert.equal(server.puts().length, 1);
  assert.equal((await d.invoke("vault:changePassword", "test-only", "second-test-pass")).ok, true);
  assert.equal((await upload()).ok, true);
  assert.equal(server.puts()[1].headers["If-Match"], '"a"');
  assert.equal((await d.invoke("vault:saveDataKey", "rotated-key", false)).ok, true);
  const before = fs.readFileSync(d.file);
  server.status = 412;
  const race = await upload();
  assert.equal(race.needsMerge, true);
  assert.deepEqual(fs.readFileSync(d.file), before);
  server.status = 201;
  for (const weakETag of ['W/"a"', ""]) {
    server.etag = weakETag;
    assert.match((await upload()).error, /ETag/);
  }
  assert.equal(server.puts().length, 3);
  server.etag = '"b"';
  assert.equal((await upload()).ok, true);
  assert.equal(JSON.parse(server.body).version, 3);
  assert.equal(server.puts().at(-1).headers["If-Match"], '"b"');
});

test("WebDAV checks report a missing file and preserve a provider's exact password on save",async t=>{
  const d=desktop(t);
  await d.unlock();
  const config={...webdav,appPassword:"  example with spaces  "};
  let status=404;
  t.mock.method(globalThis,"fetch",async (_url, init)=>{
    assert.equal(init.method,"PROPFIND");
    assert.equal(init.headers.Authorization,"Basic "+Buffer.from(config.username+":"+config.appPassword).toString("base64"));
    return new Response("",{status});
  });
  assert.deepEqual(await d.invoke("sync:testConfig",config),{ok:true,remoteExists:false});
  assert.equal((await d.invoke("sync:getConfig")).config.configured,false);
  assert.equal((await d.invoke("sync:saveConfig",config)).ok,true);
  status=207;
  assert.deepEqual(await d.invoke("sync:testConfig",{...config,appPassword:""}),{ok:true,remoteExists:true});
});

test("WebDAV never sends stored credentials to another endpoint", async (t) => {
  const d = desktop(t);
  const server = dav(t);
  await d.unlock();
  await d.invoke("sync:saveConfig", webdav);
  for (const change of [{ serverUrl: "https://other.example.test/" }, { username: "other" }]) {
    const config = { ...webdav, ...change, appPassword: "" };
    assert.equal((await d.invoke("sync:saveConfig", config)).ok, false);
    assert.equal((await d.invoke("sync:testConfig", config)).ok, false);
    assert.equal((await d.invoke("sync:peek", "", config)).ok, false);
  }
  assert.equal(server.calls.length, 0);
});

test("WebDAV merging distinct records, alias retention, and a backup before replacing local data", async (t) => {
  const local = desktop(t);
  const peer = desktop(t);
  const server = dav(t);
  await local.unlock();
  await peer.unlock();
  await local.save(sample());
  const other = sample();
  other.entries = [{ id: "unique", alias: "远程", site: "GitLab" }];
  await peer.save(other);
  server.body = JSON.stringify(peer.raw());
  assert.equal((await local.invoke("sync:upload", "", null, webdav, { force: true })).needsMerge, true);
  assert.equal(server.puts().length, 0);
  const result = await local.invoke("sync:syncNow", "", null, webdav);
  assert.equal(result.merged, true);
  assert.equal(fs.readdirSync(path.join(local.paths.userData, "backups")).length, 1);
  assert.deepEqual(JSON.parse(server.body), local.raw());
  await local.lock();
  assert.deepEqual((await local.unlock()).vault.entries.map((e) => e.alias), ["远程", "团队开发", "正式发布"]);
});

test("a late network response cannot restore a locked session or overwrite a newer local save", async (t) => {
  const d = desktop(t);
  const server = dav(t);
  await d.unlock();
  server.body = JSON.stringify(d.raw());
  await d.save(sample());
  for (const action of ["lock", "save", "peek"]) {
    const delayed = Promise.withResolvers();
    server.pending = delayed.promise;
    const name = action === "peek" ? "sync:peek" : "sync:download";
    const pending = d.invoke(name, "", webdav);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(server.calls.at(-1).method, "GET");
    if (action === "save") await d.save(sample());
    else await d.lock();
    const expected = fs.readFileSync(d.file);
    delayed.resolve();
    const response = await pending;
    assert.equal(response.ok, false);
    assert.equal(response.payload, undefined);
    assert.deepEqual(fs.readFileSync(d.file), expected);
    if (action !== "save") {
      assert.equal((await d.invoke("window:showVault")).ok, false);
      assert.deepEqual((await d.unlock()).vault, sample());
    }
  }
});

test("failed commit leaves prior vault and cached records consistent", async (t) => {
  const d = desktop(t);
  await d.unlock();
  await d.save(sample());
  const original = d.raw();
  const changed = sample();
  changed.entries[0].alias = "保存失败";
  const stub = t.mock.method(fs, "renameSync", () => { throw new Error("simulated storage failure"); });
  assert.equal((await d.save(changed)).ok, false);
  stub.mock.restore();
  assert.deepEqual(d.raw(), original);
  assert.deepEqual(await d.invoke("vault:getCached"), sample());
  assert.equal((await d.save(changed)).ok, true);
  await d.lock();
  assert.deepEqual((await d.unlock()).vault, changed);
});

test("a verified recovery uses the remembered key, and does not bypass a manual lock", async (t) => {
  const d = desktop(t);
  await d.unlock("example-password", "example-key");
  await d.save(sample());
  await d.invoke("vault:setDataKeyRemembered", true);
  assert.equal((await d.invoke("vault:setupRecovery", "", ["example question"], ["example answer"])).ok, true);
  await d.lock();
  assert.equal((await d.invoke("vault:recoverWithAnswers", ["wrong answer"])).ok, false);
  const recovered = await d.invoke("vault:recoverWithAnswers", ["example answer"]);
  assert.deepEqual(recovered.vault, sample());
  assert.match(recovered.revision, /^[a-f0-9]{64}$/);
  assert.equal((await d.save(sample())).ok, true);
});

test("backup import forgets an unrelated key and suspends every prior sync until explicit confirmation", async (t) => {
  const d = desktop(t);
  const peer = desktop(t);
  const server = dav(t);
  await d.unlock("test-only", "first-key");
  await d.save(sample());
  await d.invoke("vault:setDataKeyRemembered", true);
  await d.invoke("sync:saveConfig", webdav);
  assert.equal((await d.invoke("sync:upload", "", sample())).ok, true);
  const prior = server.body;
  const count = server.calls.length;
  await peer.unlock("test-only", "other-key");
  d.dialog.showOpenDialog = async () => ({ filePaths: [peer.file] });
  const imported = await d.restoreFile("test-only", "other-key");
  assert.equal(imported.syncPaused, true);
  assert.match(imported.revision, /^[a-f0-9]{64}$/);
  assert.equal(fs.existsSync(imported.backupPath), true);
  assert.equal((await d.invoke("vault:getDataKeyStatus")).remembered, false);
  await d.lock();
  assert.equal((await d.unlock()).needsDataKey, true);
  assert.equal((await d.unlock("test-only", "other-key")).ok, true);
  const { config } = await d.invoke("sync:getConfig");
  assert.equal(config.configured, false);
  assert.equal(config.pausedAfterImport, true);
  assert.equal(config.serverUrl, webdav.serverUrl);
  assert.equal(config.appPassword, "");
  assert.equal(config.lastSyncedAt, "");
  assert.equal((await d.invoke("sync:saveConfig", webdav)).ok, false);
  for (const channel of ["sync:upload", "sync:syncNow", "sync:download", "sync:peek"]) {
    const result = await d.invoke(channel, "", webdav, webdav, { force: true });
    assert.equal(result.ok, false);
    assert.match(result.error, /暂停/);
  }
  assert.equal(server.calls.length, count);
  assert.equal((await d.invoke("sync:saveConfig", { ...config, confirmAfterImport: true })).ok, true);
  assert.equal((await d.invoke("sync:getConfig")).config.configured, true);
  assert.equal((await d.invoke("sync:upload", "", null, webdav, { force: true })).ok, false);
  assert.equal(server.body, prior);
  assert.equal(server.puts().length, 1);
});

test("backup retention never deletes unrelated files and preserves a newest backup", async (t) => {
  const d = desktop(t);
  await d.unlock();
  const dir = path.join(d.paths.userData, "backups");
  fs.mkdirSync(dir);
  const external = path.join(dir, "personal.json");
  fs.writeFileSync(external, "keep");
  let last;
  for (let i = 0; i < 14; i++) {
    last = await d.invoke("vault:createBackup", "test");
    assert.equal(last.ok, true);
  }
  assert.equal(fs.existsSync(last.filePath), true);
  assert.equal(fs.readFileSync(external, "utf8"), "keep");
  assert.equal(fs.readdirSync(dir).length, 11);
});

test("the OS close request leaves both windows alive for draft confirmation and expires at lock", async t => {
  const d=desktop(t);
  await d.unlock();
  let quit = 0, prevented = 0;
  d.app.quit = () => { quit++; };
  const event = {preventDefault(){prevented++;}};
  await d.invoke("window:setEditorOpen",true);
  d.app.emit("before-quit", event);
  const pending=d.windows[0].events.find(([name])=>name==="app:requestClose");
  assert.equal(prevented,1);
  assert.ok(pending);
  assert.equal(quit,0);
  await d.lock();
  await d.unlock();
  await d.invoke("window:confirmExit",pending[1]);
  assert.equal(quit,0);
  await d.invoke("window:setEditorOpen",true);
  d.app.emit("before-quit",event);
  const latest=d.windows[0].events.at(-1);
  assert.notEqual(latest[1],pending[1]);
  await d.invoke("window:confirmExit",latest[1]);
  assert.equal(quit,1);
});

test("quit clears only the current app's clipboard and blocks further writes", async (t) => {
  const d = desktop(t);
  await d.unlock();
  await d.invoke("clipboard:copy", "sensitive");
  d.app.emit("before-quit");
  assert.equal(d.clipboard.value, "");
  assert.equal((await d.invoke("sync:saveConfig", webdav)).ok, false);
  assert.equal((await d.invoke("vault:saveDataKey", "test-key", true)).ok, false);
  assert.equal((await d.invoke("vault:setDataKeyRemembered", false)).ok, false);
  assert.equal((await d.save(sample())).ok, false);
});

test("reject silent loss of live entries, but allow recycle-bin deletion and purge", async (t) => {
  const d = desktop(t);
  await d.unlock();
  const vault = sample();
  await d.save(vault);
  const before = d.raw();
  for (const entries of [[], [vault.entries[0]], [{ id: "another" }, vault.entries[1]], [vault.entries[0], vault.entries[0]]]) {
    assert.equal((await d.save({ ...vault, entries })).ok, false);
    assert.deepEqual(d.raw(), before);
  }
  for (const entry of vault.entries) entry.deletedAt = time;
  assert.equal((await d.save(vault)).ok, true);
  assert.equal((await d.save({ ...vault, entries: [] })).ok, true);
  await d.lock();
  assert.deepEqual((await d.unlock()).vault.entries, []);
});

test("session writes reject the login window and nested frames", async (t) => {
  const d = desktop(t);
  await d.unlock();
  const login = d.windows[1].webContents;
  for (const event of [
    { sender: login, senderFrame: login.mainFrame },
    { sender: d.windows[0].webContents, senderFrame: {} },
  ]) {
    assert.equal((await d.ipc.get("vault:save")(event, "", sample())).ok, false);
    assert.equal((await d.ipc.get("vault:getCached")(event)).ok, false);
    assert.equal((await d.ipc.get("clipboard:copy")(event, "test")), false);
    assert.equal((await d.ipc.get("clipboard:clear")(event, "test")), false);
  }
  assert.equal(d.raw().entries.length, 0);
});

test("external edits during a staged write abort the final rename", async (t) => {
  const d = desktop(t);
  await d.unlock();
  const original = fs.fsyncSync;
  t.mock.method(fs, "fsyncSync", (fd) => {
    original(fd);
    fs.writeFileSync(d.file, "external change");
  });
  assert.equal((await d.save(sample())).ok, false);
  assert.equal(fs.readFileSync(d.file, "utf8"), "external change");
});

test("unreachable servers and malformed responses keep local data intact", async (t) => {
  const d = desktop(t);
  await d.unlock();
  const before = d.raw();
  const network = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  assert.match((await d.invoke("sync:peek", "", webdav)).error, /无法连接/);
  assert.match((await d.invoke("update:check")).error, /GitHub/);
  network.mock.mockImplementation(async () => new Response("invalid JSON"));
  assert.match((await d.invoke("sync:download", "", webdav)).error, /格式/);
  assert.match((await d.invoke("update:check")).error, /无效/);
  assert.deepEqual(d.raw(), before);
});
