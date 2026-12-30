"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { makeModel, visibleRange, sortEntries, attach } = require("../shared/renderer/vault-list");

test("sort is stable, accepts legacy dates, and reads each ordering key once per row", () => {
  const scores = { red: 4, yellow: 3, blue: 2, green: 1 };
  const fixtures = [
    ["a", false, "blue", "2027-12-07"], ["b", true, "blue", "2026-01-01"],
    ["c", false, "red", 1700000000000], ["d", false, "red", "2026-01-02"],
    ["e", true, "red", null], ["f", false, "red", "2026-01-02"],
    ["g", false, "blue", "invalid"], ["h", false, "blue", ""],
    ["i", false, "unknown", ""], ["j", false, "blue", "2026-01-02T09:30:00+08:00"],
  ];
  let reads = 0, scored = 0;
  const input = Object.freeze(fixtures.map(([id, pinned, priority, time]) => Object.freeze({
    id, pinned, priority,
    get lastUsedAt() { reads++; return time; },
    get password() { throw Error("password accessed"); },
    get notes() { throw Error("notes accessed"); },
  })));
  const score = value => { scored++; return scores[value] || 0; };
  const sorted = sortEntries(input, score);
  assert.equal(scored, fixtures.length);
  assert.equal(reads, fixtures.length);
  assert.deepEqual(sorted.map(e => e.id), ["e", "b", "d", "f", "c", "a", "j", "g", "h", "i"]);
  assert.deepEqual(sortEntries(sorted, score), sorted);
  assert.equal(sorted[0], input[4]);
});

test("inset cards have their own row height, with no gaps or overlaps on collapse or filtering", () => {
  const options = {
    entries: [{id:"work",folderId:"group"},{id:"home"},{id:"work2",folderId:"group"}],
    folders: [{id:"group"}], scope:null, isCollapsed:()=>false,
    headingSize:36, nestedSize:48, rowSize:56
  };
  const positions = model => model.rows.map(row=>[row.entry?.id ?? "group",row.offset,row.size]);
  const all = makeModel(options);
  assert.deepEqual(positions(all),[["group",0,36],["work",36,48],["work2",84,48],["home",132,56]]);
  assert.equal(all.height,188);
  assert.deepEqual(visibleRange(all.rows,132,56,0),[3,4]);
  assert.deepEqual(positions(makeModel({...options,isCollapsed:()=>true})),[["group",0,36],["home",36,56]]);
  assert.deepEqual(positions(makeModel({...options,flat:true})),[["work",0,56],["home",56,56],["work2",112,56]]);
});

test("independent subgroup folds preserve mixed ordering, exact offsets and single-result labels", () => {
  const folders=[{id:"a"},{id:"b"}];
  const entries=["u","site","extra","site","last","site","site","other","site"]
    .map((site,i)=>({id:"item"+i,site,folderId:i<5?"a":i<8?"b":"",key:"legacy",items:[]}));
  const siteMembers=entries.filter(e=>e.site==="site");
  const keyFor=e=>e.site==="site"?siteMembers:null;
  const folded=new WeakSet([entries[1]]);
  const opts={entries,folders,scope:null,flat:false,isCollapsed:()=>false,folded,
    rowSize:48,headingSize:28,subgroupFor:keyFor};
  const model=makeModel(opts);
  assert.deepEqual(model.rows.map(row=>row.entry?.id??row.folder?.id??"heading"),
    ["a","item0","heading","item2","item4","b","heading","item5","item6","item7","item8"]);
  assert.equal(model.rows[2].firstHidden,entries[1]);
  assert.equal(model.rows[6].collapsed,false);
  assert.equal(model.rows[7].grouped,true);
  assert.equal(model.rows.at(-1).grouped,false);
  assert.equal(model.count,9);
  let offset=0;
  model.rows.forEach(row=>{
    assert.equal(row.offset,offset);
    offset+=row.entry?48:28;
  });
  assert.equal(model.height,offset);
  const bySite=makeModel({...opts,groupFor:keyFor});
  assert.equal(bySite.siteCount,5);
  assert.equal(bySite.rows[1].count,5);
  assert.equal(bySite.rows[1].members,siteMembers);
  assert.equal(bySite.byId.size,9);
  const single=makeModel({...opts,flat:true,scope:"",groupFor:keyFor});
  assert.equal(single.rows.length,1);
  assert.equal(single.rows[0].entry,entries.at(-1));
});

test("100k rows stay windowed with the focused off-screen row in tab order across large jumps", t => {
  const { JSDOM } = require("jsdom");
  const dom = new JSDOM('<section><div></div></section>');
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  const list = doc.querySelector("section");
  Object.defineProperty(list, "clientHeight", { value: 600 });
  const view = attach({ list, empty: list.firstChild, renderRow: () => doc.createElement("button") });
  const entries = Array.from({ length: 100000 }, (_, i) => ({ id: String(i) }));
  const model = makeModel({ entries, folders: [], flat: true, scope: null });
  view.update(model);
  const focused = view.show(99999);
  focused.focus();
  for (const index of [0, 101, 51020, 98000, 33000, 99990, 0]) {
    assert.equal(view.show(index).dataset.row, String(index));
    assert.equal(doc.activeElement, focused);
    const mounted = [...list.querySelectorAll("button")].map(row => Number(row.dataset.row));
    const [lo, hi] = visibleRange(model.rows, list.scrollTop, list.clientHeight);
    assert.ok(mounted.length <= hi - lo + 1);
    assert.deepEqual(mounted, [...mounted].sort((a, b) => a - b));
    assert.equal(mounted.at(-1), 99999);
  }
  focused.blur();
  view.show(100);
  assert.equal(focused.isConnected, false);
  assert.equal(view.show(100000), undefined);
});

test("virtual list agrees with a full scan across mixed folders, scopes, heights and scroll offsets", () => {
  // Fixed seed makes any failure replayable in the same order on every platform.
  let seed = 12336213;
  const pick = max => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) % max;
  for (let n = 0; n < 1500; n++) {
    const length = pick(650);
    const folders = Array.from({ length: pick(26) }, (_, i) => ({ id: "f" + i }));
    const entries = Array.from({ length }, (_, i) => ({ id: "e" + i, folderId: "f" + pick(folders.length + 4) }));
    const closed = new Set(folders.filter(() => pick(7) < 3).map(f => f.id));
    const scope = [null, "", folders[pick(folders.length || 1)]?.id || null][pick(3)];
    const flat = Boolean(scope !== null || pick(3));
    const model = makeModel({ entries, folders, scope, flat, isCollapsed: id => closed.has(id) });

    // Orphaned records are unfiled. Flat results include closed folders.
    const present = new Set(folders.map(f => f.id));
    const expected = entries.filter(e => scope === null || scope === (present.has(e.folderId) ? e.folderId : ""));
    const rows = [];
    if (flat) rows.push(...expected.map(e => e.id));
    else {
      for (const f of folders) {
        rows.push(f.id);
        if (!closed.has(f.id)) rows.push(...expected.filter(e => e.folderId === f.id).map(e => e.id));
      }
      rows.push(...expected.filter(e => !present.has(e.folderId)).map(e => e.id));
    }
    assert.equal(model.count, expected.length, "configuration " + n);
    assert.deepEqual(model.rows.map(r => r.entry?.id || r.folder.id), rows, "configuration " + n);
    let offset = 0;
    model.rows.forEach((row, i) => {
      assert.equal((row.entry ? model.byId : model.byFolder).get(rows[i]), i);
      assert.equal(row.offset, offset);
      offset += row.size;
    });
    assert.equal(offset, model.height);

    for (let k = 0; k < 15; k++) {
      const height = 1 + pick(940), margin = pick(320);
      const top = k === 0 ? 0 : k === 1 ? Math.max(0, model.height - height) : pick(Math.max(1, model.height));
      const [lo, hi] = visibleRange(model.rows, top, height, margin);
      const full = model.rows.filter(r => r.offset + r.size > Math.max(0, top - margin) && r.offset < top + height + margin);
      assert.deepEqual(model.rows.slice(lo, hi), full, "configuration " + n + ", viewport " + k);
    }
  }
});

test("cached position order matches fresh sorting across filters, edits, recency and lock", () => {
  const score = v => v;
  const sorter = require("../shared/renderer/vault-list").createSorter(score);
  let rows = Array.from({length:50000}, (_,i) => ({
    id:i, priority:i%4, pinned:i%67===0, lastUsedAt:i*6857%30001
  }));
  for (const recent of [false,true,false]) {
    assert.deepEqual(sorter.sort(rows,rows,recent),sortEntries(rows,score,recent));
    const subset = rows.filter(e => e.id%3===1);
    assert.deepEqual(sorter.sort(rows,subset,recent),sortEntries(subset,score,recent));
    rows = rows.map(e=>e.id===421 ? {...e,pinned:true,lastUsedAt:90000,priority:5} : e);
  }
  sorter.clear();
  assert.equal(sorter.sort(rows,rows)[0].id,421);
});
