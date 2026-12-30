"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { desktop } = require("./desktop-harness");
const configPath = (d) => require("node:path").join(d.paths.userData, "sync.json");

const account = {
  serverUrl: "https://test.invalid/", remotePath: "/demo/items.json", username: "tester", appPassword: "demo-key",
};
const time = "2026-04-12T00:00:00Z";
const data = () => ({
  version: 1, createdAt: time, updatedAt: time,
  entries: ["1", "2"].map((id) => ({
    id: "demo-id-" + id, site: "Test site " + id, alias: "demo-alias-" + id,
    account: "demo-account-" + id, password: "demo-password-" + id, notes: "demo-private-notes-" + id,
    updatedAt: time, createdAt: time, folderId: "f1",
  })),
  settings: { folders: [{ id: "f1", name: "Demo folder", updatedAt: time }] },
});

function dav(t) {
  const server = { body: "", revision: 0, methods: [], puts: 0 };
  server.replace = (raw) => { server.body = JSON.stringify(raw); server.revision++; };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(url.startsWith(account.serverUrl));
    assert.equal(options.redirect, "error");
    const { method, headers } = options;
    const etag = server.etag ?? '"' + server.revision + '"';
    server.methods.push(method);
    if (method === "MKCOL") return new Response("", { status: 201 });
    if (method === "GET") {
      if (server.wait) await server.wait;
      if (server.offline) throw new Error("offline");
      if (!server.body) return new Response("", { status: 404 });
      return new Response(server.body, { headers: { ETag: etag } });
    }
    assert.equal(method, "PUT");
    if (server.body) assert.equal(headers["If-Match"], etag);
    else assert.equal(headers["If-None-Match"], "*");
    if (server.race) return new Response("", { status: 412 });
    server.replace(JSON.parse(options.body));
    server.puts++;
    if (server.disconnectAfterPut) server.offline = true;
    return new Response("", { status: 201 });
  });
  return server;
}

const sync = (d, resolution, config) => d.invoke("sync:syncNow", "", {}, config, resolution);
const download = (d, resolution, config) => d.invoke("sync:download", "", config, resolution);
const upload = (d) => d.invoke("sync:upload", "", {});
async function pair(t) {
  const server = dav(t);
  const local = desktop(t), peer = desktop(t);
  await local.unlock();
  await peer.unlock();
  assert.equal((await local.save(data())).ok, true);
  // Exercise the renderer's sync-before-saving-credentials path too.
  assert.equal((await sync(local, undefined, account)).ok, true);
  assert.equal(fs.existsSync(configPath(local)), false);
  for (const d of [local, peer]) assert.equal((await d.invoke("sync:saveConfig", account)).ok, true);
  const first = await download(peer);
  assert.equal(first.ok, true);
  assert.equal(first.localPending, false);
  assert.deepEqual(first.vault, data());
  return { local, peer, server };
}

async function diverge(t) {
  const pairState = await pair(t);
  const { local, peer } = pairState;
  const l = data(), r = data();
  l.entries[0].password = "private-local";
  r.entries[0].password = "private-remote";
  l.entries[1].deletedAt = time;
  r.entries[1].notes = "secret-remote-notes";
  l.settings.folders[0].name = "Local folder";
  r.settings.folders[0].name = "Remote folder";
  assert.equal((await local.save(l)).ok, true);
  assert.equal((await peer.save(r)).ok, true);
  assert.equal((await upload(peer)).ok, true);
  return { ...pairState, l, r };
}

module.exports = { account, time, data, dav, sync, download, upload, pair, diverge, configPath };
