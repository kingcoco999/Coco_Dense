"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { version, productName } = require("../package.json");
const log = fs.readFileSync(path.join(__dirname, "..", "CHANGELOG.md"), "utf8");
const latest = log.replace(/\r\n/g, "\n").split(/^## /m)[1] || "";
const [heading, ...rest] = latest.split("\n");
const body = rest.join("\n").trim();
if (!heading.startsWith("[" + version + "] - ") || !body) {
  throw new Error("更新日志首条记录必须对应 " + version);
}
for (const name of [productName+"-"+version+"-x64-Setup.exe", productName+"-"+version+"-arm64.dmg",
  productName+"-android-v"+version+".apk"]) {
  if (!body.includes(name)) throw new Error("请核对更新日志中的安装包名称 " + name);
}
process.stdout.write(body + "\n");
