"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const crypto = require("node:crypto");
const os = require("node:os");
const path = require("node:path");
const { RELEASES, selectReleaseAsset, fetchLatestRelease, downloadReleaseAsset, verifyFile } =
  require("../shared/main-update");

const name = "Coco_Dense-0.3.0-x64-Setup.exe";
const content = Buffer.from("synthetic update payload");
const info = {
  assetName: name,
  assetUrl: RELEASES + "/download/v0.3.0/" + name,
  assetSize: content.length,
  digest: "sha256:" + crypto.createHash("sha256").update(content).digest("hex"),
};

function setup(t) {
  const dir = fs.mkdtempSync(path.join(fs.existsSync(os.tmpdir()) ? os.tmpdir() : __dirname, ".dense-update-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const request = t.mock.method(globalThis, "fetch", async () => new Response(content));
  return {
    dir, request,
    download: (opts, signal = new AbortController().signal) =>
      downloadReleaseAsset({ ...info, ...opts }, dir, signal, () => {}),
  };
}

test("select release for the current architecture and reject wrong-platform fallback", () => {
  const assets = [name, "Coco_Dense-0.3.0-arm64.dmg", "Coco_Dense-0.3.0-x64.dmg", "Coco.apk"]
    .map((name) => ({ name }));
  assert.equal(selectReleaseAsset({ assets }, "darwin", "arm64"), assets[1]);
  assert.equal(selectReleaseAsset({ assets }, "darwin", "x64"), assets[2]);
  assert.equal(selectReleaseAsset({ assets }, "win32", "x64"), assets[0]);
  assert.equal(selectReleaseAsset({ assets }, "win32", "arm64"), undefined);
});

test("private release repository gives an actionable result without private credentials", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(url, /api\.github\.com\/repos\/kingcoco999\/Coco_Dense\/releases/);
    assert.equal(init.headers.Authorization, undefined);
    return new Response(null, { status: 404 });
  });
  const result = await fetchLatestRelease();
  assert.equal(result.ok, false);
  assert.match(result.error, /私有仓库/);
});

test("invalid repository, unsafe filename, or missing digest are rejected before download", async (t) => {
  const { download, request } = setup(t);
  for (const bad of [
    { assetUrl: "https://github.com/other/test/releases/download/v0.3.0/" + name },
    { assetName: "../file.exe" },
    { assetSize: 0 },
    { digest: "" },
  ]) {
    await assert.rejects(download(bad), /SHA-256/);
  }
  assert.equal(request.mock.callCount(), 0);
});

test("verify SHA-256 during download and before install without replacing older files", async (t) => {
  const { dir, download } = setup(t);
  const previous = path.join(dir, name);
  fs.writeFileSync(previous, "old");
  const result = await download({});
  assert.equal(fs.readFileSync(previous, "utf8"), "old");
  assert.equal(await verifyFile(result), true);
  fs.writeFileSync(result.filePath, Buffer.alloc(content.length));
  assert.equal(await verifyFile(result), false);
});

test("interrupted, incomplete, oversized or mismatched downloads leave no installable file", async (t) => {
  const { dir, download } = setup(t);
  await assert.rejects(download({}, AbortSignal.abort()));
  for (const bad of [
    { assetSize: content.length + 1 },
    { assetSize: content.length - 1 },
    { digest: "sha256:" + "0".repeat(64) },
  ]) {
    await assert.rejects(download(bad));
  }
  assert.deepEqual(fs.readdirSync(dir), []);
});
