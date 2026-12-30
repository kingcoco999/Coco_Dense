"use strict";

// Run after electron-builder, or against an app.asar extracted from an artifact.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const asar = require("@electron/asar");
const manifest = require("../package.json");

function runtimeSources(dir) {
  const paths = [];
  for (const item of fs.readdirSync(dir, {withFileTypes:true})) {
    const name = path.join(dir,item.name);
    if (item.isDirectory()) paths.push(...runtimeSources(name));
    else if (/\.(js|css|html)$/.test(name)) paths.push(name);
  }
  return paths;
}

const sources = ["main.js","preload.js",...runtimeSources("shared"),...runtimeSources("platforms"),
  ...["png","ico","icns"].map(ext=>path.join("assets","app-icon."+ext)),
  path.join("node_modules","pinyin-pro","dist","index.js")];

function checkWindowsIcon(archive) {
  const exe = path.resolve(path.dirname(archive),"..",manifest.productName+".exe");
  if (!fs.existsSync(exe)) return; // Also support a standalone asar, e.g. extracted in CI.
  const ico = fs.readFileSync(path.join("assets","app-icon.ico"));
  const binary = fs.readFileSync(exe);
  const count = ico.readUInt16LE(4);
  assert(count > 0, "Expected an application icon");
  for (let i = 0; i < count; i++) {
    const offset = 6 + i*16;
    const size = ico[offset] || 256;
    const length = ico.readUInt32LE(offset + 8), start = ico.readUInt32LE(offset + 12);
    assert(length > 0 && start+length <= ico.length, "Invalid icon frame");
    assert(binary.includes(ico.subarray(start,start+length)), "Missing original Windows icon size " + size);
  }
  console.log("Verified", count, "original Windows icon images in", path.basename(exe));
}
const fromCli = process.argv.slice(2);
if (!fromCli.length) {
  if (process.platform === "darwin") fromCli.push(path.join("dist","mac-arm64",manifest.productName+".app","Contents","Resources","app.asar"));
  else fromCli.push("dist/win-unpacked/resources/app.asar");
}
for (const archive of fromCli) {
  const packaged = JSON.parse(asar.extractFile(archive, "package.json"));
  assert.equal(manifest.productName,"Coco_Dense");
  assert.equal(packaged.productName,manifest.productName);
  for (const key of ["name","version","main"]) assert.equal(packaged[key], manifest[key], key);
  for (const file of sources) {
    assert(asar.extractFile(archive, file).equals(fs.readFileSync(file)), "Different source: " + file);
  }
  checkWindowsIcon(archive);
  for (const item of asar.listPackage(archive)) {
    const posix = item.replaceAll("\\","/");
    assert(!/\/(?:tests|android|\.git|jsdom|backups)(?:\/|$)/.test(posix), "Unexpected development data: " + item);
    assert(!/\/(?:vault|biometric|data-key|recovery|sync)\.json$/i.test(posix), "Unexpected vault data");
  }
  console.log("Verified", packaged.name, packaged.version, sources.length, "runtime inputs in", archive);
}
