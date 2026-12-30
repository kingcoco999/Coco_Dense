// Run with Node alone, or add --pinyin-pro after npm ci for the app dictionary.
// --compare-legacy uses that dictionary and compares only equivalent queries.
// Run node scripts/benchmark-list.js for 50k/100k, sorting, scrolling and memory.
// Only the local filter is timed, excluding renderer, sorting, IPC and disk I/O.
const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const { create } = require("../shared/renderer/vault-search.js");

const compareLegacy = process.argv.includes("--compare-legacy");
const usePinyin = compareLegacy || process.argv.includes("--pinyin-pro");
const pinyin = usePinyin ? require("pinyin-pro").pinyin : null;
const readings = new Map([
  ["工作项目", "gzxm"], ["个人常用", "grcy"], ["邮件", "yj"], ["协作", "xz"],
  ["代码仓库", "dmck"], ["开发", "kf"], ["设计", "sj"], ["云盘", "yp"],
  ["正式发布", "zsfb"], ["团队开发", "tdkf"], ["测试环境", "cshj"], ["备用", "by"],
  ["坚果云", "jgy"], ["常用", "cy"],
]);
const folders = [{ id: "work", name: "工作项目" }, { id: "home", name: "个人常用" }];
const queries = compareLegacy
  ? ["github", "dmck", "63@example.com", "云盘", "no-result"]
  : ["github", "github 发布", "gzxm dmck", "63@example.com", "云盘 备用", "no-result"];
const services = [
  ["GitHub", "github.com", "开发,代码仓库"],
  ["坚果云", "jianguoyun.com", "云盘,常用"],
  ["Outlook", "outlook.com", "邮件,常用"],
  ["Figma", "figma.com", "设计,协作"],
];
const aliases = ["正式发布", "团队开发", "测试环境", "备用"];

function makeEntry(_, id) {
  const [site, host, tags] = services[id % 4];
  return {
    id, site, tags, alias: aliases[(id >> 2) % 4],
    folderId: id % 32 < 16 ? "work" : "home",
    account: "user" + id + "@example.com",
    url: "https://" + host + "/u/" + id,
    notes: "演示记录 " + id + "。本地测试数据。",
  };
}

function percentile(sorted, p) {
  return Number(sorted[Math.ceil(sorted.length * p) - 1].toFixed(3));
}

// Reproduce the unfiltered keyword path from Coco_Dense d0c0b56
// (buildSearchIndex + renderEntries). Both versions call pinyin-pro in-process.
function legacyFilter(entries, query, initials) {
  return entries.filter((entry) => {
    const parts = [entry.site, entry.account, entry.url, entry.tags, entry.notes].filter(Boolean);
    const baseText = parts.join(" ").toLowerCase();
    const haystack = (baseText + " " + initials(parts.join(" "))).trim();
    const queryInitials = initials(query.trim());
    return haystack.includes(query) || (queryInitials && haystack.includes(queryInitials));
  });
}

function measure(size) {
  const entries = Array.from({ length: size }, makeEntry);
  let conversions = 0;
  function toPinyinInitials(word) {
    conversions++;
    return pinyin
      ? pinyin(word, { pattern: "first", toneType: "none", separator: "" }).toLowerCase()
      : readings.get(word);
  }
  const engine = create({ toPinyinInitials });
  const lookup = (query) => engine.filter(entries, { query, folders });
  const expected = queries.map((query) => lookup(query).map((entry) => entry.id));
  assert.equal(expected[0].length, size / 4);
  assert.ok(expected.slice(1, -1).every((ids) => ids.length > 0));
  assert.equal(expected.at(-1).length, 0);

  function run(index, rounds) {
    const search = index === "legacy" ? (query) => legacyFilter(entries, query, toPinyinInitials) : lookup;
    const times = [];
    conversions = 0;
    for (let pass = 0; pass < rounds; pass++) {
      for (const [i, query] of queries.entries()) {
        if (index === "rebuilt per query") engine.clear();
        const start = performance.now();
        const found = search(query);
        times.push(performance.now() - start);
        assert.deepEqual(found.map((entry) => entry.id), expected[i]);
      }
    }
    times.sort((a, b) => a - b);
    if (index === "reused") assert.equal(conversions, 0);
    return {
      entries: size, index,
      samples: times.length, medianMs: percentile(times, 0.5), p95Ms: percentile(times, 0.95),
      pinyinCallsPerQuery: conversions / times.length,
    };
  }

  const results = compareLegacy ? [run("legacy", 5)] : [];
  results.push(run("rebuilt per query", 6), run("reused", 20));
  return results;
}

console.log("Node", process.version, process.platform, process.arch,
  "| initials:", usePinyin ? "pinyin-pro" : "fixed fixture dictionary",
  "| synthetic local filter only, including literal note matches");
console.log("Queries:", queries.join(" / "));
console.table([1000, 10000].flatMap(measure));
