"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { desktop } = require("./desktop-harness");
const { pair, data, configPath, sync, upload, download } = require("./webdav-harness");

for (const lost of ["PUT response", "first verification GET"]) {
  test("WebDAV confirms a committed write after losing the " + lost + " without a second PUT", async (t) => {
    const { server, local, peer } = await pair(t);
    const l = data(), r = data();
    l.entries[0].notes = "offline A";
    r.entries[1].notes = "offline B";
    assert.equal((await local.save(l)).ok, true);
    assert.equal((await peer.save(r)).ok, true);
    assert.equal((await upload(peer)).ok, true);
    const before = server.puts;
    const original = globalThis.fetch;
    let dropped = false;
    t.mock.method(globalThis, "fetch", async (url, init) => {
      const response = await original(url, init);
      if (!dropped && server.puts > before && init.method === (lost === "PUT response" ? "PUT" : "GET")) {
        dropped = true;
        throw new Error("transient disconnect");
      }
      return response;
    });
    const result = await sync(local);
    assert.ok(dropped);
    assert.equal(result.ok, true, result.error);
    assert.deepEqual(result.vault.entries, [l.entries[0], r.entries[1]]);
    assert.equal(result.localPending, false);
    assert.deepEqual((await download(peer)).vault, result.vault);
    assert.equal(server.puts, before + 1);
  });
}

test("WebDAV never credits an unacknowledged write when the vault locks during verification", async (t) => {
  const { local, server } = await pair(t);
  const change = data();
  change.entries[0].alias = "offline";
  await local.save(change);
  const before = fs.readFileSync(configPath(local));
  const original = globalThis.fetch;
  const gate = Promise.withResolvers();
  const ready = Promise.withResolvers();
  const puts = server.puts;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (server.puts > puts) {
      ready.resolve();
      await gate.promise;
    }
    const response = await original(url, init);
    if (init.method === "PUT") throw new Error("lost acknowledgement");
    return response;
  });
  const pending = sync(local);
  const reachedVerification = await Promise.race([ready.promise.then(() => true), pending.then(() => false)]);
  await local.lock();
  gate.resolve();
  const result = await pending;
  assert.ok(reachedVerification);
  assert.equal(result.ok, false);
  assert.equal(result.vault, undefined);
  assert.deepEqual(fs.readFileSync(configPath(local)), before);
  assert.equal(server.puts, puts + 1);
  assert.deepEqual((await local.unlock()).vault, change);
  assert.equal((await sync(local)).ok, true);
  assert.equal(server.puts, puts + 1);
});

test("a dropped PUT that did not commit leaves local changes pending until an explicit retry", async (t) => {
  const { local, server } = await pair(t);
  const change = data();
  change.entries[0].notes = "still local";
  await local.save(change);
  const original = globalThis.fetch;
  const priorCloud = server.body;
  const priorConfig = fs.readFileSync(configPath(local));
  let attempts = 0, checks = 0;
  const transport = t.mock.method(globalThis, "fetch", async (url, init) => {
    if (init.method === "PUT") {
      attempts++;
      throw new Error("disconnected before commit");
    }
    if (attempts && init.method === "GET") checks++;
    return original(url, init);
  });
  const failed = await sync(local);
  transport.mock.restore();
  assert.equal(failed.ok, false);
  assert.equal(failed.unverified, true);
  assert.equal(attempts, 1);
  assert.ok(checks > 0);
  assert.equal(server.body, priorCloud);
  assert.deepEqual(fs.readFileSync(configPath(local)), priorConfig);
  assert.deepEqual(await local.invoke("vault:getCurrent"), change);
  assert.equal((await local.invoke("sync:getConfig")).config.localPending, true);
  assert.equal((await sync(local)).ok, true);
  assert.deepEqual(JSON.parse(server.body), local.raw());
});

test("import cannot overwrite a replacement made while picking a backup or committing it", async (t) => {
  const { local, peer } = await pair(t);
  const changed = data();
  changed.entries[0].alias = "external edit";
  await peer.save(changed);
  const replacement = fs.readFileSync(peer.file);
  const previous = fs.readFileSync(local.file);
  const config = fs.readFileSync(configPath(local));
  for (const stage of ["picker", "commit"]) {
    fs.writeFileSync(local.file, previous);
    const picker = Promise.withResolvers();
    local.dialog.showOpenDialog = () => picker.promise;
    const request = local.restoreFile("test-only");
    if (stage === "picker") fs.writeFileSync(local.file, replacement);
    const rename = fs.renameSync;
    const stub = t.mock.method(fs, "renameSync", (src, dest) => {
      rename(src, dest);
      if (stage === "commit" && dest === configPath(local)) fs.writeFileSync(local.file, replacement);
    });
    const backup = local.file + ".backup";
    fs.writeFileSync(backup, previous);
    picker.resolve({ filePaths: [backup] });
    const result = await request;
    stub.mock.restore();
    assert.equal(result.ok, false, stage);
    assert.match(result.error, /变更|变化/);
    assert.deepEqual(fs.readFileSync(local.file), replacement);
    assert.deepEqual(fs.readFileSync(configPath(local)), config);
    assert.deepEqual(await local.invoke("vault:getCurrent"), data());
  }
});

test("creating a vault cannot overwrite a file that appears during first save", async (t) => {
  const local = desktop(t);
  const syncDisk = fs.fsyncSync;
  t.mock.method(fs, "fsyncSync", fd => {
    syncDisk(fd);
    fs.writeFileSync(local.file, "external file");
  });
  assert.equal((await local.unlock()).ok, false);
  assert.equal(fs.readFileSync(local.file, "utf8"), "external file");
});

test("a locked, damaged vault can still be replaced after backing up the damaged bytes", async (t) => {
  const local = desktop(t), other = desktop(t);
  await other.unlock();
  await other.save(data());
  fs.writeFileSync(local.file, "damaged");
  local.dialog.showOpenDialog = async () => ({ filePaths: [other.file] });
  const result = await local.restoreFile("test-only");
  assert.equal(result.ok, true);
  assert.deepEqual(result.vault, data());
  assert.equal(fs.readFileSync(result.backupPath, "utf8"), "damaged");
});
