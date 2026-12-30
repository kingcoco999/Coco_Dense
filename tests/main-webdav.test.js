"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { desktop } = require("./desktop-harness");
const { makeSyncIndex, planVaultSync, encodeRemoteVault, readVaultResponse, remotePrecondition } = require("../shared/main-sync");

const { account, time, data, dav, sync, download, upload, pair, diverge, configPath } = require("./webdav-harness");
const backupDir = (d) => path.join(d.paths.userData, "backups");
const bytes = (d) => [d.file, configPath(d)].map((file) => fs.readFileSync(file));
const decide = (result, ...sides) => ({
  conflictToken: result.conflictToken,
  choices: result.conflicts.map(({ id }, i) => ({ id, side: sides[i] || "local" })),
});

test("offline edits on both devices require private, individually confirmed choices before any write", async (t) => {
  const { local, peer, server, l, r } = await diverge(t);
  const before = bytes(local), cloud = server.body, start = server.methods.length;
  assert.equal((await upload(local)).needsMerge, true);
  const review = await sync(local);
  assert.equal(review.needsChoice, true);
  assert.deepEqual(review.conflicts.map((c) => c.fields), [["密码"], ["备注", "回收站状态"], ["名称"]]);
  assert.equal(review.conflicts[1].local.deleted, true);
  assert.equal(review.conflicts[2].kind, "folder");
  assert.equal(review.conflicts[2].remote.site, "Remote folder");
  assert.doesNotMatch(JSON.stringify(review), /private-|secret-remote|demo-account|demo-password|demo-private-notes/);
  await local.invoke("sync:cancelChoice", review.conflictToken);
  let next = await sync(local, decide(review));
  assert.equal(next.stale, true);
  for (const mutate of [
    (res) => res.choices.pop(),
    (res) => { res.choices[1] = res.choices[0]; },
    (res) => { res.choices[0].side = "force"; },
    (res) => { res.choices[0].id = "unknown"; },
  ]) {
    const bad = decide(next);
    mutate(bad);
    next = await sync(local, bad);
    assert.equal(next.stale, true);
    assert.equal(next.conflicts.length, 3);
  }
  assert.deepEqual(bytes(local), before);
  assert.equal(server.body, cloud);
  assert.equal(fs.existsSync(backupDir(local)), false);
  assert.ok(server.methods.slice(start).every((method) => method === "GET"));
  const choices = decide(next, "local", "remote", "remote");
  const result = await sync(local, choices);
  assert.equal(result.ok, true);
  assert.equal(result.localPending, false);
  assert.deepEqual(result.vault.entries, [l.entries[0], r.entries[1]]);
  assert.deepEqual(result.vault.settings, r.settings);
  assert.equal((await sync(local, choices)).stale, true);
  assert.deepEqual(JSON.parse(server.body), local.raw());
  const backups = fs.readdirSync(backupDir(local)).map((f) => JSON.parse(fs.readFileSync(path.join(backupDir(local), f))));
  assert.equal(backups.length, 2);
  assert.ok(backups.some((file) => JSON.stringify(file) === JSON.stringify(JSON.parse(before[0]))));
  assert.ok(backups.some((file) => JSON.stringify(file) === cloud));
  const puts = server.puts;
  assert.deepEqual((await download(peer)).vault, result.vault);
  assert.equal(server.puts, puts);
  await local.lock();
  assert.deepEqual((await local.unlock()).vault, result.vault);
});

test("authenticated baseline survives restart, clock skew and metadata-only edits without exposing data", async (t) => {
  const { local, peer } = await pair(t);
  const raw = fs.readFileSync(configPath(local), "utf8");
  const parsed = JSON.parse(raw);
  assert.equal(parsed.baseline.alg, "aes-256-gcm");
  const secret = data().entries[0].password;
  for (const value of ["demo-id-", "demo-password-", "demo-account-", "Demo folder", "demo-private-notes",
    createHash("sha256").update(secret).digest("hex")]) assert.ok(!raw.includes(value));
  assert.equal((await local.invoke("sync:getConfig")).config.baseline, undefined);
  const restarted = desktop(t);
  fs.copyFileSync(local.file, restarted.file);
  fs.copyFileSync(configPath(local), configPath(restarted));
  assert.equal((await restarted.unlock()).ok, true);
  const l = data(), r = data();
  l.updatedAt = l.entries[0].updatedAt = l.entries[0].lastUsedAt = "2039-08-12T00:00:00Z";
  l.entries[0].passwordChangedAt = "2039-08-12T00:00:00Z";
  l.entries[1].alias = "Offline alias";
  r.updatedAt = r.entries[0].updatedAt = "2001-01-01T00:00:00Z";
  r.entries[0].password = "changed-from-phone";
  r.settings.folders[0].name = "Remote name";
  await restarted.save(l);
  await peer.save(r);
  assert.equal((await upload(peer)).ok, true);
  const peek = await restarted.invoke("sync:peek", "");
  assert.equal(peek.remoteChanged, true);
  assert.equal(peek.localPending, true);
  assert.equal(peek.payload, undefined);
  assert.doesNotMatch(JSON.stringify(peek), /demo-id-|demo-account-|changed-from-phone|demo-private-notes/);
  const result = await sync(restarted);
  assert.equal(result.ok, true);
  assert.equal(result.vault.entries[0].password, r.entries[0].password);
  assert.equal(result.vault.entries[0].lastUsedAt, l.entries[0].lastUsedAt);
  assert.equal(result.vault.entries[0].passwordChangedAt, undefined);
  assert.equal(result.vault.entries[1].alias, l.entries[1].alias);
  assert.equal(result.vault.settings.folders[0].name, r.settings.folders[0].name);
  const checked = await restarted.invoke("sync:peek", "");
  assert.equal(checked.remoteChanged, false);
  assert.equal(checked.localPending, false);
});

test("download never PUTs, keeps pending edits through restart, and remembers the remote side as its base", async (t) => {
  const { local, peer, server } = await pair(t);
  const l = data(), r = data();
  r.entries[1].alias = "peer title";
  l.entries[0].password = "offline local";
  await local.save(l);
  await peer.save(r);
  await upload(peer);
  server.etag = 'W/"weak"';
  const before = server.puts;
  const previous = (await local.invoke("sync:getConfig")).config.lastSyncedAt;
  const result = await download(local);
  assert.equal(result.localPending, true);
  assert.equal(result.lastSyncedAt, previous);
  assert.deepEqual(result.vault.entries, [l.entries[0], r.entries[1]]);
  await local.lock();
  await local.unlock();
  assert.equal((await local.invoke("sync:getConfig")).config.localPending, true);
  assert.equal((await download(local)).localPending, true);
  assert.match((await upload(local)).error, /ETag/);
  assert.equal(server.puts, before);
  delete server.etag;
  r.entries[0].password = "peer also changed";
  await peer.save(r);
  await upload(peer);
  const review = await download(local);
  assert.equal(review.conflicts.length, 1);
  const decision = await download(local, decide(review, "local"));
  assert.equal(decision.localPending, true);
  assert.equal(decision.vault.entries[0].password, "offline local");
  assert.equal(server.puts, before + 1);
  assert.equal((await upload(local)).localPending, false);
  assert.equal(server.puts, before + 2);
});

test("changed revision, changed body, changed mode, lock, expiry and PUT races invalidate prior choices", async (t) => {
  const { local, peer, server, r } = await diverge(t);
  let review = await sync(local);
  const before = bytes(local), puts = server.puts;
  const check = async (call = sync) => {
    review = await call(local, decide(review));
    assert.equal(review.stale, true);
    assert.equal(review.needsChoice, true);
    assert.deepEqual(bytes(local), before);
    assert.equal(server.puts, puts);
  };
  server.revision++;
  await check();
  r.entries[0].alias = "changed under same ETag";
  await peer.save(r);
  server.body = JSON.stringify(peer.raw());
  await check();
  assert.equal(review.conflicts[0].remote.alias, r.entries[0].alias);
  await check(download);
  await check();
  await local.lock();
  await local.unlock();
  await check();
  const later = Date.now() + 11 * 60 * 1000;
  const clock = t.mock.method(Date, "now", () => later);
  await check();
  clock.mock.restore();
  server.race = true;
  const race = await sync(local, decide(review));
  assert.equal(race.needsMerge, true);
  assert.equal(race.stale, true);
  assert.deepEqual(bytes(local), before);
  server.race = false;
  await check();
  server.body = "";
  const missing = await sync(local, decide(review));
  assert.equal(missing.stale, true);
  assert.equal(missing.needsChoice, undefined);
  assert.equal(server.puts, puts);
  assert.deepEqual(bytes(local), before);
});

test("unknown history and damaged or retargeted baselines fail closed", async (t) => {
  const { local, peer, server } = await pair(t);
  const parsed = JSON.parse(fs.readFileSync(configPath(local)));
  parsed.baseline.tag = Buffer.alloc(16).toString("base64");
  fs.writeFileSync(configPath(local), JSON.stringify(parsed));
  const r = data();
  r.entries[0].account = "different";
  await peer.save(r);
  await upload(peer);
  const puts = server.puts;
  assert.equal((await sync(local)).needsChoice, true);
  assert.equal((await sync(local, undefined, { remotePath: "/other.json" })).needsChoice, true);
  assert.equal(server.puts, puts);
});

test("backup failure and lost PUT acknowledgement leave local state intact and allow a fresh retry", async (t) => {
  const { local, server } = await diverge(t);
  const before = bytes(local);
  const puts = server.puts;
  const first = await sync(local);
  const original = fs.renameSync;
  const fail = t.mock.method(fs, "renameSync", (src, dest) => {
    if (path.dirname(dest) === backupDir(local)) throw new Error("disk full");
    return original(src, dest);
  });
  assert.match((await sync(local, decide(first))).error, /备份/);
  fail.mock.restore();
  assert.equal(server.puts, puts);
  assert.deepEqual(bytes(local), before);
  server.disconnectAfterPut = true;
  const second = await sync(local);
  const lost = await sync(local, decide(second, "local", "remote", "local"));
  assert.equal(lost.ok, false);
  assert.equal(lost.unverified, true);
  assert.deepEqual(bytes(local), before);
  assert.equal(server.puts, puts + 1);
  server.offline = server.disconnectAfterPut = false;
  const retry = await sync(local);
  assert.equal(retry.needsChoice, true);
  assert.equal(retry.conflicts.length, 1);
  assert.equal((await sync(local, decide(retry, "remote"))).ok, true);
  assert.equal(server.puts, puts + 1);
});

test("simultaneous operations cannot commit a late response into an edited vault", async (t) => {
  const { local, server } = await pair(t);
  const gate = Promise.withResolvers();
  server.wait = gate.promise;
  const pending = sync(local);
  const other = await download(local);
  assert.match(other.error, /正在进行/);
  const l = data();
  l.entries[0].password = "changed while waiting";
  await local.save(l);
  const before = bytes(local);
  gate.resolve();
  assert.equal((await pending).ok, false);
  assert.deepEqual(bytes(local), before);
  assert.equal((await sync(local)).ok, true);
});

test("three-way planner preserves metadata, requires purge review and distinguishes a folder from a colliding entry ID", () => {
  const hash = JSON.stringify;
  const base = data();
  base.entries[0].id = "folder:f1";
  const local = structuredClone(base), remote = structuredClone(base);
  local.entries[0].alias = "local";
  remote.entries[0].alias = "remote";
  local.entries[1].passwordChangedAt = time;
  remote.entries[1].status = "已同步";
  local.settings.folders[0].name = "local";
  remote.settings.folders[0].name = "remote";
  const index = makeSyncIndex(base, hash);
  const review = planVaultSync(local, remote, index, hash);
  assert.equal(review.payload, undefined);
  assert.equal(review.conflicts.length, 2);
  const [entry, folder] = review.conflicts;
  assert.notEqual(entry.id, folder.id);
  const choices = new Map([[entry.id, "local"], [folder.id, "remote"]]);
  const chosen = planVaultSync(local, remote, index, hash, choices);
  assert.equal(chosen.payload.entries[1].passwordChangedAt, time);
  assert.equal(chosen.payload.entries[0].alias, "local");
  assert.equal(chosen.payload.settings.folders[0].name, "remote");
  remote.entries.pop();
  const purge = planVaultSync(local, remote, index, hash, choices);
  assert.equal(purge.conflicts[0].remote.missing, true);
  assert.equal(purge.conflicts[0].remote.deleted, true);
  choices.set(purge.conflicts[0].id, "remote");
  assert.equal(planVaultSync(local, remote, index, hash, choices).payload.entries.length, 1);
});

test("missing cloud files cannot be recreated by a background retry or stale upload", async (t) => {
  const { local, server } = await pair(t);
  server.body = "";
  const before = bytes(local), puts = server.puts, start = server.methods.length;
  for (const call of [
    () => local.invoke("sync:peek", ""),
    () => sync(local),
    () => download(local),
    () => upload(local),
    () => local.invoke("sync:upload", "", {}, account, { force: true }),
  ]) {
    const result = await call();
    assert.equal(result.ok, false);
    assert.equal(result.remoteMissing, true);
  }
  assert.ok(server.methods.slice(start).every((method) => method === "GET"));
  assert.deepEqual(bytes(local), before);
  const confirmed = await local.invoke("sync:upload", "", {}, account, { confirmRecreate: true });
  assert.equal(confirmed.ok, true);
  assert.equal(server.puts, puts + 1);
  assert.deepEqual(JSON.parse(server.body), local.raw());
});

test("failed local commit after verified remote write keeps both backups and allows a fresh review", async (t) => {
  const { local, server } = await diverge(t);
  const review = await sync(local);
  const before = bytes(local), puts = server.puts;
  const original = fs.renameSync;
  const fail = t.mock.method(fs, "renameSync", (src, dest) => {
    if (dest === local.file) throw new Error("simulated disk full");
    return original(src, dest);
  });
  const result = await sync(local, decide(review, "local", "remote", "remote"));
  fail.mock.restore();
  assert.equal(result.ok, false);
  assert.equal(result.remoteCommitted, true);
  assert.equal(server.puts, puts + 1);
  assert.deepEqual(bytes(local), before);
  assert.equal(fs.readdirSync(backupDir(local)).length, 2);
  const retry = await sync(local);
  assert.equal(retry.needsChoice, true);
  const sides = retry.conflicts.map(() => "remote");
  assert.equal((await sync(local, decide(retry, ...sides))).ok, true);
  assert.equal(server.puts, puts + 1);
});

test("a status-only write failure is reported without rolling back a committed vault", async (t) => {
  const { local, peer } = await pair(t);
  const oldConfig = fs.readFileSync(configPath(local));
  const remote = data();
  remote.entries[0].notes = "remote test-only change";
  await peer.save(remote);
  await upload(peer);
  const original = fs.renameSync;
  const fail = t.mock.method(fs, "renameSync", (src, dest) => {
    if (dest === configPath(local)) throw new Error("disk unavailable");
    return original(src, dest);
  });
  const result = await download(local);
  fail.mock.restore();
  assert.equal(result.ok, true);
  assert.match(result.statusWarning, /写入失败/);
  assert.deepEqual(fs.readFileSync(configPath(local)), oldConfig);
  assert.deepEqual(await local.invoke("vault:getCached"), remote);
  await local.invoke("sync:saveConfig", account);
  const checked = await local.invoke("sync:peek", "");
  assert.equal(checked.remoteChanged, false);
  assert.equal(checked.localPending, false);
});

test("metadata estimates do not cause conflicts or replace measured password changes", () => {
  const hash = JSON.stringify;
  const base = data();
  const left = data(), right = data();
  left.entries[0].passwordChangedAt = "2029-01-01T00:00:00Z";
  left.entries[0].passwordChangedAtEstimated = true;
  right.entries[0].passwordChangedAt = "2025-01-01T00:00:00Z";
  left.entries[1].passwordChangedAt = time;
  left.entries[1].passwordChangedAtEstimated = true;
  const result = planVaultSync(left, right, makeSyncIndex(base, hash), hash);
  assert.equal(result.conflicts.length, 0);
  assert.equal(result.payload.entries[0].passwordChangedAt, right.entries[0].passwordChangedAt);
  assert.equal(result.payload.entries[0].passwordChangedAtEstimated, undefined);
  assert.equal(result.payload.entries[1].passwordChangedAtEstimated, true);
});

test("same-target credential edits keep sealed history, changing path clears it and requires fresh review", async (t) => {
  const { local, peer } = await pair(t);
  const read = () => JSON.parse(fs.readFileSync(configPath(local)));
  const original = read();
  const updated = { ...account, appPassword: "different-demo-key" };
  assert.equal((await local.invoke("sync:saveConfig", updated)).ok, true);
  assert.deepEqual(read().baseline, original.baseline);
  assert.equal(read().remoteFingerprint, original.remoteFingerprint);
  const r = data();
  r.entries[0].password = "a peer change";
  await peer.save(r);
  await upload(peer);
  assert.equal((await download(local)).ok, true);
  r.entries[1].password = "a second peer change";
  await peer.save(r);
  await upload(peer);
  assert.equal((await local.invoke("sync:saveConfig", { ...updated, remotePath: "/new.json" })).ok, true);
  assert.equal(read().baseline, undefined);
  assert.equal(read().remoteFingerprint, "");
  assert.equal((await sync(local)).needsChoice, true);
});

test("only a strong ETag permits replacement and a new file always uses If-None-Match", () => {
  for (const etag of ['W/"weak"', "", "*", "bad", '"one","two"', '"line\nbreak"', '"a b"', '"a\tb"']) {
    assert.equal(remotePrecondition({ exists: true, etag }), null);
  }
  assert.deepEqual(remotePrecondition({ exists: true, etag: '"test123"' }), { "If-Match": '"test123"' });
  assert.deepEqual(remotePrecondition({ exists: false, etag: '"test123"' }), { "If-None-Match": "*" });
});

test("oversized, chunked and malformed WebDAV responses are refused, encrypted uploads are never truncated", async () => {
  const { signal } = new AbortController();
  const limit = 32 * 1024 * 1024;
  await assert.rejects(readVaultResponse(new Response("{}", { headers: { "Content-Length": limit + 1 } }), signal), /32 MiB/);
  let cancelled = false;
  const chunk = Buffer.alloc(1024 * 1024);
  const stream = new ReadableStream({
    pull(controller) { controller.enqueue(chunk); },
    cancel() { cancelled = true; },
  });
  await assert.rejects(readVaultResponse(new Response(stream), signal), /32 MiB/);
  assert.equal(cancelled, true);
  await assert.rejects(readVaultResponse(new Response(Buffer.from([0xff])), signal), /格式/);
  assert.throws(() => encodeRemoteVault({ data: "x".repeat(limit) }), /32 MiB/);
  const sample = { test: "虚构数据" };
  const encoded = encodeRemoteVault(sample);
  assert.deepEqual(await readVaultResponse(new Response(encoded), signal), sample);
});

test("renderer revisions follow the encrypted file through unlock, window presentation, key changes and import", async (t) => {
  const local = desktop(t);
  const current = () => createHash("sha256").update(fs.readFileSync(local.file)).digest("hex");
  const first = await local.unlock();
  assert.equal(first.revision, current());
  const saved = await local.save(data(), first.revision);
  assert.equal(saved.revision, current());
  assert.notEqual(first.revision, saved.revision);
  const win = local.windows[0];
  await local.invoke("window:showVault");
  win.webContents.emit("did-finish-load");
  const events = win.events.filter(([name]) => name === "app:showVault");
  assert.equal(events.length, 2);
  for (const [, payload] of events) {
    assert.equal(payload.revision, current());
    assert.deepEqual(payload.vault, data());
  }
  const original = local.raw();
  for (const args of [
    ["vault:changePassword", "test-only", "next-test-only"],
    ["vault:saveDataKey", "test-data-key", false],
    ["vault:clearDataKey"],
    ["vault:import", "test-only", original],
  ]) {
    const before = current();
    const result = await local.invoke(...args);
    assert.equal(result.ok, true);
    assert.equal(result.revision, current());
    assert.notEqual(result.revision, before);
    assert.deepEqual(result.vault.entries, data().entries);
    assert.equal(result.vault.revision, undefined);
  }
  await local.lock();
  const late = await local.save(data(), saved.revision);
  assert.equal(late.ok, false);
  assert.equal(late.vault, undefined);
  assert.equal(late.revision, undefined);
  assert.equal((await local.unlock()).revision, current());
});

test("late renderer saves must not roll back a committed same-ID cloud edit, even when ID sets match", async (t) => {
  const { local, peer, server } = await pair(t);
  const snapshot = await sync(local);
  assert.equal(snapshot.merged, false);
  assert.equal(snapshot.revision, createHash("sha256").update(fs.readFileSync(local.file)).digest("hex"));
  const r = data();
  r.entries[0].password = "test-new-on-peer";
  await peer.save(r);
  await upload(peer);
  const merged = await download(local);
  assert.equal(merged.merged, true);
  assert.notEqual(merged.revision, snapshot.revision);
  const after = bytes(local), puts = server.puts;
  snapshot.vault.entries[1].lastUsedAt = time;
  for (const revision of [snapshot.revision, "", null, undefined]) {
    const refused = await local.invoke("vault:save", "", snapshot.vault, revision);
    assert.equal(refused.ok, false);
    assert.equal(refused.stale, true);
    assert.equal(refused.revision, merged.revision);
    assert.deepEqual(refused.vault, r);
    assert.deepEqual(bytes(local), after);
  }
  assert.equal((await sync(local)).revision, merged.revision);
  assert.equal(server.puts, puts);
  merged.vault.entries[1].alias = "confirmed new alias";
  const saved = await local.save(merged.vault, merged.revision);
  assert.equal(saved.ok, true);
  assert.notEqual(saved.revision, merged.revision);
  assert.equal((await upload(local)).revision, saved.revision);
  assert.equal(JSON.parse(server.body).revision, undefined);
  assert.equal((await download(peer)).vault.entries[0].password, r.entries[0].password);
});

test("independent device preferences survive a three-way merge, including renderer defaults on old data", async (t) => {
  const { local, peer } = await pair(t);
  const l = data(), r = data();
  const common = { autoLockMinutes: 5, clipboardClearSeconds: 30, passwordLength: 18, backupBeforeExport: true };
  Object.assign(l.settings, common, { autoLockMinutes: 10, passwordLength: 24, desktopFlag: "keep" });
  Object.assign(r.settings, common, { clipboardClearSeconds: 15, passwordLength: 32, backupBeforeExport: false });
  l.updatedAt = "2025-01-01T00:00:00Z";
  r.updatedAt = "2026-01-01T00:00:00Z";
  await local.save(l);
  await peer.save(r);
  await upload(peer);
  const result = await sync(local);
  assert.equal(result.ok, true);
  assert.equal(result.vault.settings.autoLockMinutes, 10);
  assert.equal(result.vault.settings.clipboardClearSeconds, 15);
  assert.equal(result.vault.settings.passwordLength, 32);
  assert.equal(result.vault.settings.backupBeforeExport, false);
  assert.equal(result.vault.settings.desktopFlag, "keep");
  assert.deepEqual((await download(peer)).vault.settings, result.vault.settings);
});

test("whole-settings legacy history still identifies an older unilateral edit and keeps unknown keys", () => {
  const original = data();
  original.settings.custom = { visible: false };
  const base = makeSyncIndex(original, JSON.stringify);
  delete base.settingFields;
  const right = structuredClone(original);
  right.updatedAt = "2001-01-01T00:00:00Z";
  right.settings.custom.visible = true;
  const result = planVaultSync(original, right, base, JSON.stringify);
  assert.equal(result.payload.settings.custom.visible, true);
});

test("removing a folder while a peer adds a member requires review and cannot leave dangling memberships", () => {
  const base = data(), removed = data(), added = data();
  removed.settings.folders = [];
  for (const e of removed.entries) e.folderId = "";
  const index = makeSyncIndex(base, JSON.stringify);
  assert.deepEqual(planVaultSync(removed, base, index, JSON.stringify).payload.settings.folders, []);
  const newItem = { ...added.entries[0], id: "new", groupId: "f1", categoryId: "f1" };
  added.entries.push(newItem);
  for (const [left, right, keep] of [[removed, added, "remote"], [added, removed, "local"]]) {
    const plan = side => planVaultSync(left, right, index, JSON.stringify, new Map([["folder:f1", side]]));
    const review = plan();
    assert.equal(review.payload, undefined);
    assert.deepEqual(review.conflicts.map(c => c.id), ["folder:f1"]);
    assert.match(review.conflicts[0].fields.join(""), /未分组/);
    assert.deepEqual(review.conflicts[0][keep === "local" ? "remote" : "local"].unfiled,
      {count:1,conditional:[]});
    const restored = plan(keep).payload;
    assert.deepEqual(restored.settings.folders, base.settings.folders);
    assert.deepEqual(restored.entries.find(e => e.id === "new"), newItem);
    const deleted = plan(keep === "local" ? "remote" : "local").payload;
    assert.deepEqual(deleted.settings.folders, []);
    assert.equal(deleted.entries.length, 3);
    const ungrouped = deleted.entries.find(e => e.id === "new");
    assert.equal(ungrouped.folderId || ungrouped.groupId || ungrouped.categoryId || "", "");
    assert.equal(ungrouped.password, newItem.password);
    assert.equal(newItem.folderId, "f1");
    assert.equal(planVaultSync(deleted, deleted, makeSyncIndex(deleted, JSON.stringify), JSON.stringify).localPending, false);
  }
});

test("entry and folder choices stay independent when a deleted folder also has a disputed member", () => {
  const base = data(), left = data(), right = data();
  left.entries[0].password = "only-on-the-left";
  right.settings.folders = [];
  for (const item of right.entries) item.folderId = "";
  const plan = choices => planVaultSync(left, right, makeSyncIndex(base, JSON.stringify), JSON.stringify, new Map(choices));
  assert.deepEqual(plan().conflicts.map(c => c.id), [left.entries[0].id, "folder:f1"]);
  assert.deepEqual(plan().conflicts[1].remote.unfiled,
    {count:0,conditional:[{id:left.entries[0].id,side:"local"}]});
  for (const side of ["local", "remote"]) {
    const { payload } = plan([[left.entries[0].id, side], ["folder:f1", "local"]]);
    assert.deepEqual(payload.settings.folders, left.settings.folders);
    assert.deepEqual(payload.entries[0], (side === "local" ? left : right).entries[0]);
  }
});

test("deleting a disputed folder securely moves concurrent additions out and converges after reopening", async (t) => {
  const { local, peer, server } = await pair(t);
  const l = data(), r = data();
  l.entries.push({ ...l.entries[0], id: "new-id", account: "new-identity", password: "new-password" });
  r.settings.folders = [];
  for (const entry of r.entries) entry.folderId = "";
  assert.equal((await local.save(l)).ok, true);
  assert.equal((await peer.save(r)).ok, true);
  assert.equal((await upload(peer)).ok, true);
  const puts = server.puts;
  const review = await sync(local);
  assert.equal(review.needsChoice, true);
  assert.deepEqual(review.conflicts.map(c => c.id), ["folder:f1"]);
  assert.doesNotMatch(JSON.stringify(review), /new-identity|new-password/);
  assert.deepEqual(review.conflicts[0].remote.unfiled, {count:1,conditional:[]});
  assert.equal(server.puts, puts);
  const merged = await sync(local, decide(review, "remote"));
  assert.equal(merged.ok, true);
  assert.deepEqual(merged.vault.settings.folders, []);
  assert.equal(merged.vault.entries.length, 3);
  assert.deepEqual(merged.vault.entries[2], { ...l.entries[2], folderId: "" });
  assert.equal(server.puts, puts + 1);
  assert.deepEqual((await download(peer)).vault, merged.vault);
  for (const client of [peer, local]) {
    await client.lock();
    assert.deepEqual((await client.unlock()).vault, merged.vault);
    assert.equal((await sync(client)).ok, true);
  }
  assert.equal(server.puts, puts + 1);
});
