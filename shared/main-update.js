"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const REPOSITORY = "kingcoco999/Coco_Dense";
const RELEASES = "https://github.com/" + REPOSITORY + "/releases";

function selectReleaseAsset(release, platform = process.platform, arch = process.arch) {
  const assets = Array.isArray(release?.assets) ? release.assets : [];
  const candidates = assets.filter(({ name }) => {
    const target = String(name || "").match(/[-_.](arm64|x64|ia32)(?:[-_.]|$)/i)?.[1];
    return !target || target.toLowerCase() === arch;
  });
  const pick = (ext) => candidates.find(({ name }) => ext.test(name));
  if (platform === "darwin") return pick(/\.dmg$/i) || pick(/\.zip$/i);
  if (platform === "win32") return pick(/[-_.](?:setup|installer)\.exe$/i) || pick(/\.exe$/i);
  return null;
}

async function fetchLatestRelease(signal = AbortSignal.timeout(15000)) {
  const response = await fetch("https://api.github.com/repos/" + REPOSITORY + "/releases?per_page=50", {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Coco_Dense" },
    signal,
  }).catch(() => {
    signal.throwIfAborted();
    throw new Error("无法连接 GitHub，请稍后再试");
  });
  if (response.status === 404 || response.status === 401) {
    return { ok: false, error: "无法公开读取此版本仓库。私有仓库请登录 GitHub 后查看 Releases。" };
  }
  if (!response.ok) return { ok: false, error: "检查更新失败：" + response.status };
  const releases = await response.json().catch(() => { throw new Error("更新信息无效，请稍后再试"); });
  const release = Array.isArray(releases) && releases.find((item) =>
    !item.draft && !item.prerelease && /^v?\d+\.\d+\.\d+$/.test(item.tag_name) && selectReleaseAsset(item));
  return release ? { ok: true, release } : { ok: false, error: "暂无此平台的正式安装包" };
}

function validAsset(info) {
  const url = new URL(info.assetUrl);
  const name = info.assetName;
  return url.origin === "https://github.com" && !url.username && !url.password &&
    url.pathname.startsWith("/" + REPOSITORY + "/releases/download/") &&
    typeof name === "string" && !/[\\/:*?"<>|\x00-\x1f]/.test(name) &&
    /\.(?:dmg|zip|exe)$/i.test(name) && decodeURIComponent(url.pathname.split("/").pop()) === name &&
    Number.isSafeInteger(info.assetSize) && info.assetSize > 0 &&
    /^sha256:[a-f0-9]{64}$/.test(info.digest || "");
}

async function verifyFile({ filePath, digest, assetSize }) {
  const stat = await fs.promises.lstat(filePath);
  if (!stat.isFile() || stat.size !== assetSize) return false;
  const hash = crypto.createHash("sha256");
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return "sha256:" + hash.digest("hex") === digest;
}

async function downloadReleaseAsset(info, dir, signal, report) {
  if (!validAsset(info)) throw new Error("安装包缺少可信的下载地址、大小或 SHA-256 摘要");
  const totalBytes = info.assetSize;
  const source = "GitHub 直连";
  report({ stage: "connecting", downloadedBytes: 0, totalBytes, source });
  const response = await fetch(info.assetUrl, { signal, redirect: "follow" }).catch(() => {
    signal.throwIfAborted();
    throw new Error("无法连接 GitHub 下载服务");
  });
  if (!response.ok || !response.body) throw new Error("下载失败：" + response.status);
  const target = await fs.promises.mkdtemp(path.join(dir, "Coco_Dense-"));
  const filePath = path.join(target, info.assetName);
  const hash = crypto.createHash("sha256");
  let downloadedBytes = 0;
  let lastProgressAt = 0;
  const startedAt = Date.now();
  const progress = new Transform({
    transform(chunk, _encoding, done) {
      downloadedBytes += chunk.length;
      if (downloadedBytes > totalBytes) return done(new Error("安装包大小异常，已取消下载"));
      hash.update(chunk);
      const now = Date.now();
      if (now - lastProgressAt > 120 || downloadedBytes === totalBytes) {
        lastProgressAt = now;
        report({ stage: "downloading", downloadedBytes, totalBytes, elapsedMs: now - startedAt, source });
      }
      done(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(response.body), progress,
      fs.createWriteStream(filePath, { flags: "wx", mode: 0o600 }), { signal });
    signal.throwIfAborted();
    if (downloadedBytes !== totalBytes || "sha256:" + hash.digest("hex") !== info.digest) {
      throw new Error("安装包校验失败，请重新下载");
    }
    report({ stage: "downloaded", downloadedBytes, totalBytes, filePath, source });
    return { filePath, assetSize: totalBytes, digest: info.digest };
  } catch (error) {
    await fs.promises.unlink(filePath).catch(() => {});
    await fs.promises.rmdir(target).catch(() => {});
    throw error;
  }
}

module.exports = { RELEASES, selectReleaseAsset, fetchLatestRelease, downloadReleaseAsset, verifyFile };
