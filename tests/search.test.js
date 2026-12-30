const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const search = require("../shared/renderer/vault-search.js");

function sample() {
  return [
    { id: "a", site: "GitHub", alias: "团队开发", account: "cocoteam28@example.com",
      tags: "开发、代码仓库", folderId: "work", priority: "blue", lastUsedAt: "2026-01-01" },
    { id: "b", site: "GitHub", alias: "正式发布", account: "cocorelease63@example.com",
      tags: "开发,代码仓库", folderId: "work", priority: "red", favorite: true },
    { id: "c", site: "GitHub", alias: "个人开源", account: "cocopersonal07@example.com",
      url: "https://github.com/example", tags: "开发 | 个人", folderId: "home" },
    { id: "d", site: "GitHub", account: "old", deletedAt: "2026-01-02" },
    { id: "e", site: "坚果云", account: "demo", folderId: "missing", tags: "云盘" },
  ];
}

const folders = [{ id: "work", name: "工作项目" }, { id: "home", name: "个人常用" }];
const ids = (entries) => entries.map((entry) => entry.id);

test("works as a standalone renderer script without CommonJS", () => {
  const window = {};
  const source = readFileSync(require.resolve("../shared/renderer/vault-search.js"), "utf8");
  runInNewContext(source, { window });
  assert.equal(window.VaultSearch.maskAccount("abc"), "•••c");
  assert.deepEqual(ids(window.VaultSearch.create().filter(sample(), { query: "GitHub 发布" })), ["b"]);
});

test("AND terms span fields and folders, treat punctuation literally and preserve source order", () => {
  const entries = sample().map(Object.freeze);
  const engine = search.create();
  const find = (query) => ids(engine.filter(entries, { query, folders }));
  assert.deepEqual(find("  "), ["a", "b", "c", "e"]);
  assert.deepEqual(find("ＧｉｔＨｕｂ\t工作　代码仓库"), ["a", "b"]);
  assert.deepEqual(find("６３＠EXAMPLE.com  发布   github"), ["b"]);
  assert.deepEqual(find("个人常用 /example 开源"), ["c"]);
  assert.deepEqual(find("工作 个人开源"), []);
  assert.deepEqual(find(".*"), []);
  assert.deepEqual(find("未分组"), ["e"]);
  assert.equal(engine.filter(entries, { query: "正式发布" })[0], entries[1]);
});

test("combines exact tag, normalized priority, favorite and recency filters", () => {
  const entries = sample();
  const engine = search.create({ normalizePriority: (p) => p === "high" ? "red" : p });
  entries[1].priority = "high";
  assert.deepEqual(ids(engine.filter(entries, { filter: "收藏", tag: "开发", priority: "red", query: "GitHub" })), ["b"]);
  assert.deepEqual(ids(engine.filter(entries, { filter: "最近" })), ["a"]);
  assert.deepEqual(ids(engine.filter(entries, { tag: "代码" })), []);
  assert.deepEqual(ids(engine.filter(entries, { tag: "代码仓库" })), ["a", "b"]);
  assert.deepEqual(ids(engine.filter(entries, { tag: "个人", priority: "red" })), []);
});

test("pinyin initials in aliases, folders, names and tags; Han terms avoid accidental Latin matches", () => {
  const entries = sample();
  const dictionary = { 工作项目: "GZXM", 代码仓库: "dmck", 正式发布: "ZSFB", 坚果云: "jgy", 工: "g" };
  const engine = search.create({ toPinyinInitials: (text) => dictionary[text] });
  assert.deepEqual(ids(engine.filter(entries, { query: "github zsfb gzxm DMCK", folders })), ["b"]);
  assert.deepEqual(ids(engine.filter(entries, { query: "JGY", folders })), ["e"]);
  assert.deepEqual(ids(engine.filter(entries, { query: "工", folders })), ["a", "b"]);
  const unavailable = search.create({ toPinyinInitials() { throw Error("unavailable"); } });
  assert.deepEqual(ids(unavailable.filter(entries, { query: "发布" })), ["b"]);
});

test("only converts repeated Han runs once and invalidates indexes on edit, folder changes, sync and lock", () => {
  const entries = sample();
  const group = [{ id: "work", name: "工作项目" }];
  const calls = [];
  const engine = search.create({ toPinyinInitials(word) { calls.push(word); return word; } });
  const find = (query) => ids(engine.filter(entries, { query, folders: group }));
  assert.deepEqual(find("工作项目"), ["a", "b"]);
  assert.equal(calls.filter((word) => word === "工作项目").length, 1);
  assert.equal(calls.filter((word) => word === "代码仓库").length, 1);
  calls.length = 0;
  assert.deepEqual(find("团队"), ["a"]);
  assert.deepEqual(calls, []);
  entries[0].alias = "新团队";
  assert.deepEqual(find("新团队"), ["a"]);
  assert.deepEqual(find("团队开发"), []);
  entries[0].site = "GitLab";
  assert.deepEqual(find("gitlab"), ["a"]);
  entries[1].account = "other";
  assert.deepEqual(find("cocorelease"), []);
  entries[2].url = "https://url.invalid/path";
  assert.deepEqual(find("url.invalid"), ["c"]);
  entries[0].tags = "文档";
  assert.deepEqual(find("文档"), ["a"]);
  assert.deepEqual(ids(engine.filter(entries, { tag: "代码仓库" })), ["b"]);
  group[0].name = "公司";
  assert.deepEqual(find("公司"), ["a", "b"]);
  entries[0].folderId = "";
  assert.deepEqual(find("公司"), ["b"]);
  entries[1] = { id: "b", site: "另一个设备" };
  assert.deepEqual(find("另一个设备"), ["b"]);
  assert.deepEqual(find("正式发布"), []);
  entries[0].deletedAt = "2026-01-03";
  assert.deepEqual(find("新团队"), []);
  calls.length = 0;
  engine.clear();
  assert.deepEqual(find("另一个设备"), ["b"]);
  assert.ok(calls.includes("另一个设备"));
});

test("never reads passwords; notes are checked only on demand, never cached or transliterated", () => {
  let reads = 0;
  let note = "私密字样 ABC";
  const calls = [];
  const engine = search.create({ toPinyinInitials(word) { calls.push(word); return word; } });
  const entries = [{
    site: "站点", account: "demo@example.com",
    get password() { throw Error("password accessed"); },
    get notes() { reads++; return note; },
  }];
  assert.equal(engine.filter(entries, { query: "站点 demo" }).length, 1);
  assert.equal(engine.filter(entries, { query: "私密", includeNotes: false }).length, 0);
  assert.equal(reads, 0);
  assert.equal(engine.filter(entries, { query: "站点 私密 abc" }).length, 1);
  assert.equal(reads, 1);
  note = "更改内容";
  assert.equal(engine.filter(entries, { query: "私密" }).length, 0);
  assert.equal(engine.filter(entries, { query: "更改" }).length, 1);
  assert.equal(calls.includes("私密字样"), false);
  assert.ok(calls.every((word) => word === "站点" || word === "未分组"));
});

test("account hints distinguish usernames while protecting short local parts and whole graphemes", () => {
  const examples = [
    [null, ""], ["  ", ""], ["a", "•••"], ["ab", "•••"], ["abc", "•••c"],
    ["abcd", "•••d"], ["abcde", "a•••e"], ["abcdef", "a•••f"], ["abcdefg", "ab•••fg"],
    [" 13812345678 ", "138••••5678"], ["ab@example.com", "•••@example.com"],
    ["cocoteam28@example.com", "co•••28@example.com"],
    ["cocorelease63@example.com", "co•••63@example.com"],
    ["👨‍👩‍👧‍👦e\u0301@example.com", "•••@example.com"], ["小明的账户", "小•••户"],
  ];
  for (const [input, expected] of examples) assert.equal(search.maskAccount(input), expected);
});

test("sidebar hints favor purpose, then a distinguishing tag, folder or safe web host", () => {
  const engine = search.create();
  const entries = [
    { id: "a", site: "GitHub", account: "release63@example.com", tags: ["开发", "发布"] },
    { id: "b", site: "ＧｉｔＨｕｂ", account: "devteam63@example.com", tags: "开发,测试" },
    { id: "c", site: "github", alias: "项目负责人", tags: "发布,开发", account: "admin" },
    { id: "d", site: "Cloud", account: "demo", folderId: "work", tags: "云端" },
    { id: "e", site: "Cloud", account: "demo", folderId: "home", tags: "云端" },
    { id: "f", site: "邮件", account: "demo", url: "https://INBOX.example.com:443/private?key=hide#here" },
    { id: "g", site: "邮件", account: "demo", url: "http://work.example.com:8080/secret" },
    { id: "h", site: "只有一条", account: "demo", tags: "个人,测试" },
    { id: "i", site: "无账号", tags: "不重复显示" },
  ].map(Object.freeze);
  engine.prepareHints(entries, folders);
  assert.deepEqual(entries.map(e => engine.hint(e).label), [
    "#发布", "#测试", "项目负责人", "工作项目", "个人常用",
    "inbox.example.com", "work.example.com", "#个人", "",
  ]);
  assert.equal(engine.hint(entries[0]).account, search.maskAccount(entries[0].account));
  assert.ok(entries.every(e => !engine.hint(e).badge));
});

test("sidebar collisions survive filtering and reordering, with no extra account, URL or secret text", () => {
  const engine = search.create();
  const invalid = [
    "https://user:secret@private.example.com/path",
    "https://private.example.com@leak.example.com/path",
    "https://127.0.0.1:6000/private", "https://[::1]/private",
    "file:///private.txt", "data:text/plain,secret", "//private.example.com",
    "https://private%2eexample.com/secret", "https://private.example.com\\@public.example.com",
    "https://private.example.com:99999/private", "https://evil\n.example.com/private",
  ];
  const rows = invalid.map((url, i) => ({
    id: "secret-id-" + String(invalid.length - i).padStart(2, "0"),
    site: "共同站点", account: "coSECRET" + i + "28@example.com", url,
    get password() { throw Error("password accessed"); },
    get notes() { throw Error("notes accessed"); },
  }));
  rows.push({ id: "trusted", site: "共同站点", url: "https://public.example.com/path" });
  const invisible = { id: "0", site: "共同站点", account: rows[0].account, deletedAt: "2025-01-01" };
  engine.prepareHints([invisible, ...rows]);
  const all = rows.map(row => engine.hint(row));
  for (const [i, expected] of all.slice(0, -1).entries()) {
    assert.deepEqual(expected, {
      account: "co•••28@example.com", label: "", badge: String(invalid.length - i).padStart(2, "0"),
    });
  }
  const [match] = engine.filter(rows, { query: "cosecret028", includeNotes: false });
  assert.equal(engine.hint(match).badge, String(invalid.length));
  engine.prepareHints([...rows].reverse());
  assert.deepEqual(rows.map(row => engine.hint(row)), all);
  const replaced = rows.map(row => Object.create(row)).reverse();
  engine.prepareHints(replaced);
  assert.deepEqual(replaced.map(row => engine.hint(row)), all.reverse());
  engine.clear();
  assert.equal(engine.hint(match).badge, "");
  assert.equal(search.maskAccount("a@private.example.com/path?token=hide"), "•••");
  assert.equal(search.maskAccount("https://name:pass@example.com"), "•••");
});

test("hint invalidation tracks in-place edits, folder renames, removals, restore, sync and lock", () => {
  let parsed = 0;
  const engine = search.create({ parseTags: s => { parsed++; return s.split(",").filter(Boolean); } });
  const groups = [{ id: "w", name: "工作" }];
  const first = { id: "aa", site: "Cloud", account: "a", folderId: "w", tags: ["常用"] };
  const second = { id: "bb", site: "Cloud", account: "b", tags: ["常用"] };
  const all = [first, second];
  const refresh = () => { engine.prepareHints(all, groups); return engine.hint(first); };
  assert.equal(refresh().label, "工作");
  const count = parsed;
  first.lastUsedAt = "2025-01-01";
  second.pinned = true;
  refresh();
  assert.equal(parsed, count);
  groups[0].name = "公司";
  assert.equal(refresh().label, "公司");
  second.folderId = "w";
  assert.deepEqual(refresh(), { label: "#常用", account: "•••", badge: "01" });
  first.tags.push("测试");
  assert.equal(refresh().label, "#测试");
  first.alias = "正式";
  assert.equal(refresh().label, "正式");
  first.alias = "";
  first.tags.pop();
  first.id = "cc";
  assert.equal(refresh().badge, "02");
  second.deletedAt = "2025-01-01";
  assert.equal(refresh().badge, "");
  delete second.deletedAt;
  assert.equal(refresh().badge, "02");
  second.account = "other";
  assert.equal(refresh().badge, "");
  second.account = "b";
  first.url = "https://demo.example.org/";
  assert.equal(refresh().label, "demo.example.org");
  second.site = "Different";
  assert.equal(refresh().label, "#常用");
  all[1] = { ...second, site: "Cloud", url: first.url };
  assert.equal(refresh().badge, "02");
  all.pop();
  assert.equal(refresh().badge, "");
  engine.clear();
  assert.equal(engine.hint(first).badge, "");
});

test("search projections are revalidated after splices, reorder, mixed-language URL and note edits", () => {
  const engine = search.create({ toPinyinInitials: word => ({ 发布: "fb", 测试: "cs" })[word] });
  const a = { id: "a", url: "https://example.com/发布/demo", tags: "tag1", notes: "Ｓａｍｐｌｅ № 1" };
  const b = { id: "b", account: "用户测试", tags: "tag2", notes: "纯中文" };
  const entries = [a, b];
  const find = query => ids(engine.filter(entries, { query }));
  assert.deepEqual(find("com/fb/ Sample no"), ["a"]);
  entries.reverse();
  assert.deepEqual(find("tag2 纯中文"), ["b"]);
  entries.splice(0, 1, { id: "c", account: "测试demo", tags: "tag2" });
  assert.deepEqual(find("csdemo tag2"), ["c"]);
  assert.deepEqual(find("纯中文"), []);
  entries.pop();
  assert.deepEqual(find("example"), []);
  assert.deepEqual(ids(engine.filter(entries, { tag: "tag1" })), []);
});

test("nonstandard addresses stay hidden, and the tag index accepts Chinese commas",()=>{
  for (const value of ["account.example/hidden","ab?token=secret","abc#fragment"]) {
    assert.equal(search.maskAccount(value),"•••");
  }
  const a={id:"a",site:"Mail",account:"abc123",tags:"常用，财务"};
  const b={id:"b",site:"ＭＡＩＬ ",account:"def456",tags:"常用，测试"};
  const engine=search.create();
  engine.prepareHints([a,b]);
  assert.equal(engine.hint(a).label,"#财务");
  assert.equal(engine.siteMembers(a),engine.siteMembers(b));
  assert.deepEqual(engine.filter([a,b],{tag:"财务"}),[a]);
  engine.clear();
  assert.equal(engine.siteMembers(a),undefined);
});
