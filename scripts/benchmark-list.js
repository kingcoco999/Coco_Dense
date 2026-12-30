// Usage: node scripts/benchmark-list.js
// Each size uses its own Node process. Numbers exclude UI, IPC, crypto and I/O.
"use strict";
const { performance } = require("node:perf_hooks");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

if (!process.argv[2]) {
  console.log("Node", process.version, process.platform, process.arch, "| synthetic public examples, in-process pinyin-pro");
  console.log("Time in ms. Peak RSS is the process high-water mark. Retained heap measured after explicit GC.");
  console.log("600 px viewport and 224 px overscan per side. Excludes DOM, paint, IPC and persistence.");
  console.log("Four sites, 24 folders. Queries: github / github 正式 / xzpt / 63@example.com / 演示记录 / no-result");
  for (const size of [10000, 50000, 100000]) {
    execFileSync(process.execPath, ["--expose-gc", __filename, String(size)], { stdio: "inherit" });
  }
} else {
  const size = Number(process.argv[2]);
  assert.ok([10000, 50000, 100000].includes(size) && global.gc,
    "For the full benchmark, run: node scripts/benchmark-list.js");
  measure(size);
}

function measure(size) {
  const { create } = require("../shared/renderer/vault-search");
  const list = require("../shared/renderer/vault-list");
  const { pinyin } = require("pinyin-pro");
  const names = ["GitHub", "协作平台", "Outlook", "云盘"];
  const purposes = ["开发", "测试", "正式发布", "归档", "备用"];
  const folders = Array.from({ length: 24 }, (_, i) => ({ id: "f" + i, name: "项目" + i }));
  const scores = { red: 4, yellow: 3, blue: 2, green: 1 };
  const priorityScore = v => scores[v] || 0;
  const sorter = list.createSorter(priorityScore);
  const sort = matches => sorter.sort(entries, matches);
  const build = (entries, flat) => list.makeModel({ entries, flat, scope: null, folders, isCollapsed: () => false,
    subgroupFor: flat ? null : engine.siteMembers });
  const engine = create({
    toPinyinInitials: s => pinyin(s, { pattern: "first", toneType: "none", separator: "" }),
  });
  const round = x => Math.round(x * 1000) / 1000;
  const mb = n => round(n / 1048576);
  const heap = () => { global.gc(); return mb(process.memoryUsage().heapUsed); };
  const initialMiB = heap();
  const entries = Array.from({ length: size }, (_, i) => ({
    id: "row-" + i, site: names[i % names.length], account: "team" + i + "@example.com",
    url: "https://app" + i % 3 + ".example.com/work/" + i,
    alias: i % 7 === 0 ? purposes[i % 5] : "",
    tags: i % 3 ? "工作,服务" + i % 17 : "",
    folderId: folders[i % 24].id, notes: i % 5 ? "演示记录 " + i + "。本地测试数据。" : "Sample №" + i,
    priority: ["blue", "red", "green", "yellow"][i % 4], pinned: i % 31 === 0,
    lastUsedAt: new Date(1700000000000 + ((i * 17303) % 100001) * 1000).toISOString(),
  }));
  const inputMiB = heap();
  const start = performance.now();
  engine.prepareHints(entries, folders);
  const hintsBuilt = performance.now();
  engine.prepareHints(entries, folders);
  const hintsChecked = performance.now();
  const sorted = sort(entries);
  const sortedAt = performance.now();
  const model = build(sorted, false);
  const builtAt = performance.now();
  const visit = (lo, hi) => {
    for (let i = lo; i < hi; i++) {
      const entry = model.rows[i].entry;
      if (entry) assert.ok(engine.hint(entry).account.includes("•••"));
    }
  };
  visit(...list.visibleRange(model.rows, 0, 600));
  const hintedAt = performance.now();
  const lookup = query => engine.filter(entries, { query, folders });
  assert.equal(lookup("github").length, size / 4);
  const indexedAt = performance.now();
  const withModelMiB = heap();
  const queries = ["github", "github 正式", "xzpt", "63@example.com", "演示记录", "no-result"];
  const expected = [
    size / 4,
    entries.filter(e => e.site === "GitHub" && e.alias === "正式发布").length,
    size / 4, size / 100, size * 4 / 5, 0,
  ];
  const times = [], pipeline = [];
  for (let pass = 0; pass < 5; pass++) {
    for (const [index, query] of queries.entries()) {
      const t0 = performance.now();
      const result = lookup(query);
      const t1 = performance.now();
      const filtered = build(sort(result), true);
      const t2 = performance.now();
      assert.equal(filtered.count, result.length);
      assert.equal(result.length, expected[index]);
      times.push(t1 - t0);
      pipeline.push(t2 - t0);
    }
  }
  const percentile = (array, p) => round(array.sort((a, b) => a - b)[Math.ceil(array.length * p) - 1]);
  let maxRows = 0, calls = 0;
  const scan = performance.now();
  for (let top = 0; top < model.height; top += 331) {
    const [lo, hi] = list.visibleRange(model.rows, top, 600);
    assert.ok(hi > lo && model.rows[lo].offset <= top);
    const last = model.rows[hi - 1];
    assert.ok(last.offset + last.size >= Math.min(top + 600, model.height));
    maxRows = Math.max(maxRows, hi - lo);
    calls++;
  }
  const scanned = performance.now();
  const windows = [];
  let shown = 0;
  for (let top = 0; top < model.height; top += 331) {
    const before = performance.now();
    const [lo, hi] = list.visibleRange(model.rows, top, 600);
    visit(Math.max(lo, shown), hi);
    shown = hi;
    windows.push(performance.now() - before);
  }
  assert.equal(shown, model.rows.length);
  const visitedAt = performance.now();
  const afterScrollMiB = heap();
  engine.clear();
  sorter.clear();
  const memory = { initialMiB, inputMiB, withModelMiB, afterScrollMiB, afterClearMiB: heap(),
    peakRssMiB: mb(process.resourceUsage().maxRSS * 1024) };
  // Keep input and list model alive through the last measurement. Clear only
  // the search and sidebar caches, not the records themselves.
  assert.equal(model.count, entries.length);
  assert.equal(model.rows.filter(row => row.members).length, folders.length);
  assert.equal(model.byId.size, sorted.length);
  const windowP95 = percentile(windows, 0.95);
  console.log(JSON.stringify({
    entries: size, hints: round(hintsBuilt - start), hintsRecheck: round(hintsChecked - hintsBuilt),
    sort: round(sortedAt - hintsChecked), groupedModel: round(builtAt - sortedAt),
    firstWindowHints: round(hintedAt - builtAt), firstQuery: round(indexedAt - hintedAt), samples: times.length,
    filterP50: percentile(times, 0.5), filterP95: percentile(times, 0.95),
    filterSortModelP50: percentile(pipeline, 0.5), filterSortModelP95: percentile(pipeline, 0.95),
    scroll: { calls, rangeOnly: round(scanned - scan), maxRows,
      withHints: round(visitedAt - scanned), windowP95, worstWindow: round(windows.at(-1)) },
    memory,
  }));
}
