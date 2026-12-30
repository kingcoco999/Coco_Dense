const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { makeModel, visibleRange } = require("../shared/renderer/vault-list");

const folder = { id:"work", name:"工作", updatedAt:"2026-01-01T00:00:00Z" };
const sample = {
  entries: [
    { id:"build", site:"GitHub", alias:"正式发布", account:"release63@example.com", password:"  exact example  ", tags:"开发", folderId:"work" },
    { id:"dev", site:"GitHub", alias:"日常开发", account:"normal18@example.com", tags:"开发", folderId:"work" },
    { id:"personal", site:"GitHub", alias:"个人开源", account:"name21@example.com", tags:"个人" },
    { id:"deleted", site:"GitHub", alias:"已删除", deletedAt:"2025-01-01" }
  ],
  settings:{folders:[folder],clipboardClearSeconds:5,customField:"keep-me"}
};
const source = file => readFileSync(join(__dirname,"../shared/renderer",file),"utf8");
const tick = () => new Promise(resolve => setImmediate(resolve));
async function app(t, vault=sample, custom={}, revision, localPreferences={}) {
  const errors = [], calls = [], events = {};
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.cause?.stack || e.message));
  const dom = new JSDOM(source("index.html"), {
    runScripts:"outside-only", pretendToBeVisual:true,
    url:"https://test.invalid/", virtualConsole:vc
  });
  const w=dom.window, doc=w.document;
  t.after(() => { dom.window.close(); assert.deepEqual(errors, []); });
  const q = selector => doc.querySelector(selector);
  const list = () => [...doc.querySelectorAll("#vaultList [data-entry]")];
  const input = (selector, value) => {
    const target=q(selector);
    target.value=value;
    target.dispatchEvent(new w.Event("input", {bubbles:true}));
  };
  const key = (selector, key, options={}) => q(selector).dispatchEvent(
    new w.KeyboardEvent("keydown", {bubbles:true,cancelable:true,key,...options})
  );
  w.CSS ??= {};
  w.CSS.escape ??= value => String(value);
  w.vault={
    platform:"win32",
    onShowVault: fn => {events.show=fn;},
    onVaultUpdated: fn => {events.update=fn;},
    onClearAuth: fn => {events.clear=fn;},
    onStatus: fn => {events.status=fn;},
    getStatus: async()=>({hasVault:true}),
    saveVault: async obj=>{ calls.push(structuredClone(obj)); return {ok:true}; },
    getSyncConfig: async()=>({config:{configured:false}}),
    getAppInfo: async()=>({version:"0.3.0"}),
    lockVault: async()=>({ok:true}),
    checkForUpdates:async()=>({ok:true,hasUpdate:false}),
    ...custom,
  };
  for (const [name,value] of Object.entries(localPreferences)) w.localStorage.setItem(name,value);
  for (const script of doc.scripts) w.eval(source(script.getAttribute("src")));
  const frame = () => new Promise(resolve=>w.requestAnimationFrame(resolve));
  await tick();
  events.clear();
  events.show({vault: structuredClone(vault), revision});
  await frame();
  await tick();
  return {w,doc,q,list,input,key,events,calls,frame};
}

for (const platform of ["win32","darwin"]) test(platform + " keeps the original icon, Mac window controls and logical tab order",async t=>{
  const {doc,q}=await app(t,sample,{platform});
  assert.equal(q("#welcomeAppIcon").getAttribute("src"),"../../assets/app-icon.png");
  assert.equal(q("body").classList.contains("native-window-controls"),platform==="darwin");
  for (const screen of ["#authScreen","#vaultScreen"]) {
    assert.deepEqual([...doc.querySelectorAll(screen+" .traffic-lights button")].map(b=>b.dataset.windowAction),
      ["close","minimize","maximize"]);
  }
  assert.deepEqual([...doc.querySelectorAll("#settingsNav [data-settings-section]")].map(b=>b.dataset.settingsSection),
    ["general","data-key","security","backup","sync","update"]);
  assert.deepEqual([...doc.querySelectorAll(".form-grid input,.form-grid select,.form-grid textarea")].map(b=>b.id),
    ["siteInput","urlInput","accountInput","entryPasswordInput","aliasInput","entryFolder","tagsInput","notesInput"]);
  assert.equal(q("#entryPasswordInput").labels[0].textContent,"密码");
});

test("a clipped account can be expanded even for a subpixel overflow and collapses on selection",async t=>{
  const {q,w,list,frame}=await app(t);
  const field=q("#accountValue");
  const expand=q('[aria-controls="accountValue"]');
  let contentWidth=120.4;
  Object.defineProperties(field,{
    clientWidth:{value:120},
    scrollWidth:{get:()=>Math.round(contentWidth)},
  });
  field.getBoundingClientRect=()=>({width:120});
  w.Range.prototype.getBoundingClientRect=function(){
    return {width:this.commonAncestorContainer===field ? contentWidth : 0};
  };
  list()[0].click();
  await frame();
  assert(!expand.classList.contains("hidden"));
  expand.click();
  assert.equal(expand.getAttribute("aria-expanded"),"true");
  assert(field.classList.contains("expanded"));
  contentWidth=120;
  list()[1].click();
  await frame();
  assert.equal(expand.getAttribute("aria-expanded"),"false");
  assert(!field.classList.contains("expanded"));
  assert(expand.classList.contains("hidden"));
  contentWidth=121;
  list()[0].click();
  await frame();
  assert(!expand.classList.contains("hidden"));
});

for (const platform of ["win32","darwin"]) test(platform + " shortcuts show the correct keys, mask passwords and leave drafts intact",async t=>{
  const {q,w,list,doc,input,key,events}=await app(t,sample,{platform});
  const modifier=platform==="win32" ? {ctrlKey:true} : {metaKey:true};
  list()[0].click();await tick();
  q("#toggleReadPassword").click();
  key("body","/",modifier);
  assert(q("#shortcutsDialog").open);
  assert.equal(doc.activeElement.id,"closeShortcuts");
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert.equal(q('#shortcutsDialog [data-key="Shift P"]').textContent,platform==="win32"?"Ctrl+Shift+P":"⌘⇧P");
  assert.match(q("#shortcutNote").textContent,/按两次/);
  q("#shortcutsDialog").dispatchEvent(new w.Event("cancel",{cancelable:true}));
  q("#editEntryBtn").click();
  input("#entryPasswordInput","changed");
  q("#toggleEntryPassword").click();
  key("#entryPasswordInput","/",modifier);
  assert.equal(q("#entryPasswordInput").type,"password");
  key("#closeShortcuts","/",modifier);
  assert(!q("#shortcutsDialog").open);
  assert.equal(q("#entryPasswordInput").value,"changed");
  q("#generatePasswordBtn").click();
  key("#passwordCandidate","/",modifier);
  assert(!q("#shortcutsDialog").open);
  q("#cancelCandidate").click();
  key("#entryPasswordInput","/",modifier);
  events.clear();
  assert(!q("#shortcutsDialog").open);
});

test("large type numbers graphemes, marks spaces and clears on blur, Escape, remote change and lock",async t=>{
  const data=structuredClone(sample);
  data.entries[0].password="O0Il1! A\u0301🙂<b>";
  const {q,doc,w,list,events}=await app(t,data);
  list()[0].click();await tick();
  const grid=q("#largeTypeGrid");
  const dialog=q("#largeTypeDialog");
  const show=()=>q("#largePassword").click();
  q("#toggleReadPassword").click();
  show();
  assert(dialog.open);
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert.equal(grid.querySelectorAll("b").length,12);
  assert.equal(grid.childElementCount,3);
  assert.equal(grid.querySelector("div:last-child small:last-of-type").textContent,"9");
  assert.equal(grid.querySelectorAll(".type-digit").length,2);
  assert.equal(grid.querySelector(".type-space").textContent,"空格");
  assert.equal(grid.querySelectorAll("b")[7].textContent,"A\u0301");
  assert.equal(doc.activeElement.id,"closeLargeType");
  w.dispatchEvent(new w.Event("blur"));
  assert(!dialog.open && !grid.textContent);
  show();
  dialog.dispatchEvent(new w.Event("cancel",{cancelable:true}));
  assert(!dialog.open && !grid.textContent);
  show();
  events.update({vault:structuredClone(data)});
  assert(!dialog.open && !grid.textContent);
  show();
  events.clear();
  assert(!dialog.open && !grid.textContent);
  assert.equal(q("#largeTypeCount").textContent,"");
  assert(q("#largePassword").classList.contains("hidden"));
});

test("broaden a search without losing its words and highlight only already visible text",async t=>{
  const data=structuredClone(sample);
  data.entries[0].notes="internalmemo";
  data.entries[0].alias="正式[发布] + 上线";
  const {q,doc,input,list,events}=await app(t,data);
  q('[data-view="收藏"]').click();
  input("#searchInput","github [发布] +");
  assert(!q("#broadenSearch").classList.contains("hidden"));
  q("#broadenSearch").click();
  assert.equal(doc.activeElement.id,"searchInput");
  assert.equal(q("#searchInput").value,"github [发布] +");
  assert.equal(list().length,1);
  assert(q("#broadenSearch").classList.contains("hidden"));
  assert.deepEqual([...doc.querySelectorAll("#vaultList mark")].map(m=>m.textContent),["GitHub","[发布]","+"]);
  input("#searchInput","internalmemo release63");
  assert.equal(list().length,1);
  assert.doesNotMatch(q("#vaultList").innerHTML,/internalmemo|release63/);
  assert.equal(q("#vaultList mark"),null);
  input("#searchInput","unknown");
  assert(q("#broadenSearch").classList.contains("hidden"));
  events.clear();
  assert.equal(q("#vaultList mark"),null);
  assert.equal(q("#searchInput").value,"");
});

test("classic list keeps tag captions for single sites and masked distinctions for siblings",async t=>{
  const data=structuredClone(sample);
  data.entries.push({id:"plain",site:"示例站点",tags:"服务,自用",priority:"yellow",account:"sample42@example.com"});
  const {q,input,events}=await app(t,data);
  const row=()=>q('[data-entry="plain"]');
  assert(row().querySelector(".vault-item-row > :first-child").matches(".priority-dot.yellow"));
  assert.equal(row().querySelector(".item-title").textContent,"示例站点");
  assert.equal(row().querySelector(".item-hint").textContent,"服务 · 自用");
  assert.match(q('[data-entry="dev"] .item-hint').textContent,/no•••18/);
  input("#searchInput","sample42");
  assert.match(row().querySelector(".item-hint").textContent,/sa•••42/);
  assert(!row().outerHTML.includes("sample42"));
  events.clear();
  assert.doesNotMatch(q("#vaultScreen").outerHTML,/示例站点|sample42/);
});

test("view menu opens on the current scope, supports keys and returns focus after selection",async t=>{
  const {q,key,doc,list}=await app(t);
  const trigger=q("#viewButton");
  trigger.click();
  assert.equal(doc.activeElement.dataset.view,"全部");
  key("#viewOptions [data-view=全部]","ArrowUp");
  assert.equal(doc.activeElement.dataset.view,"待补用途");
  key("#viewOptions [data-view=待补用途]","Home");
  key("#viewOptions [data-view=全部]","ArrowDown");
  assert.equal(doc.activeElement.dataset.view,"收藏");
  doc.activeElement.click();
  assert.equal(doc.activeElement,trigger);
  assert.equal(trigger.getAttribute("aria-expanded"),"false");
  assert.equal(q("#activeView").textContent,"收藏");
  assert.equal(list().length,0);
  trigger.click();
  assert.equal(doc.activeElement.dataset.view,"收藏");
  key("[data-view=收藏]","Escape");
  assert.equal(doc.activeElement,trigger);
  assert.equal(q("#activeView").textContent,"收藏");
  q("#clearSearch").click();
  assert.equal(q("#activeView").textContent,"全部");
  assert.equal(list().length,3);
});

test("each card copies only its own saved value, keeping alias and password controls separate",async t=>{
  const data=structuredClone(sample), copies=[];
  const first=data.entries[0];
  first.url="https://example.com/login";
  const {q,doc,events}=await app(t,data,{copyText:async text=>{copies.push(text);return true;}});
  q('[data-entry="build"]').click();await tick();
  const tiles=[...doc.querySelectorAll(".detail-grid [data-copy-field]")];
  assert.deepEqual(tiles.map(b=>b.dataset.copyField),["site","url","account","password"]);
  assert.equal(q("#siteValue").textContent,"GitHub · 正式发布");
  assert(!q("#toggleReadPassword").closest("[data-copy-field]"));
  assert(!q("#switchAccountBtn").closest("[data-copy-field]"));
  q("#toggleReadPassword").click();
  q("#toggleReadPassword").click();
  for (const [i,button] of tiles.entries()) {
    button.click();
    assert.equal(copies.length,i);
    assert(button.classList.contains("armed"));
    button.click();await tick();
    assert.equal(copies.length,i+1);
    assert.equal(copies[i],first[button.dataset.copyField]);
    assert.match(q(".footer-row #copyFeedback").textContent,/5 秒/);
  }
  events.clear();
  assert.equal(q("#copyFeedback").textContent,"");
});

test("the primary action stays in the title bar and 查看 protects unsaved edits",async t=>{
  const {q,key,input,calls}=await app(t);
  const primary=q("#newEntryBtn");
  q('[data-entry="build"]').click();await tick();
  q("#editEntryBtn").click();
  assert.equal(q(".app-header #newEntryBtn"),primary);
  assert.equal(primary.textContent,"保存");
  assert.equal(q("#viewEntryBtn").textContent,"查看");
  input("#aliasInput","修改尚未保存");
  q("#viewEntryBtn").click();await tick();
  assert(q("#confirmModal").open);
  q("#confirmModalCancelBtn").click();await tick();
  assert.equal(q("#aliasInput").value,"修改尚未保存");
  key("#newEntryBtn","Escape");await tick();
  assert(q("#confirmModal").open);
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(q("#siteValue").textContent,"GitHub · 正式发布");
  assert.equal(calls.length,0);
  q("#settingsBtn").click();await tick();
  assert.equal(q(".app-header #newEntryBtn"),primary);
  assert.equal(primary.textContent,"返回");
  primary.click();await tick();
  assert.equal(primary.textContent,"新增");
});

test("filter chips, search, view and device preferences stay independent",async t=>{
  const {doc,w,q,list,events,input,key}=await app(t);
  const change=(id,v)=>{q(id).value=v;q(id).dispatchEvent(new w.Event("change",{bubbles:true}));};
  q('[data-view="同站"]').click();
  input("#searchInput","正式");
  q("#filterButton").click();
  assert.equal(doc.activeElement,q("#folderScope"));
  change("#folderScope","f:work");
  change("#tagFilterSelect","开发");
  change("#priorityFilterSelect","green");
  assert.equal(q("#filterCount").textContent,"3");
  key("#folderScope","Escape");
  assert.equal(doc.activeElement,q("#filterButton"));
  assert.equal(q("#searchInput").value,"正式");
  assert.equal(list().length,1);
  q('[data-clear-filter="tagFilterSelect"]').click();
  assert.equal(doc.activeElement,q("#tagFilterSelect"));
  assert.equal(q("#filterCount").textContent,"2");
  assert.equal(q("#folderScope").value,"f:work");
  assert.equal(q("#tagFilterSelect").value,"");
  assert.equal(q('[data-view="同站"]').getAttribute("aria-pressed"),"true");
  q("#clearQuery").click();
  assert.equal(q("#filterCount").textContent,"2");
  assert.equal(list().length,2);
  q("#resetFiltersBtn").click();
  assert.equal(doc.querySelectorAll("[data-clear-filter]:not(.hidden)").length,0);
  assert.equal(list().length,3);
  change("#listGrouping","flat");
  change("#listDensity","compact");
  change("#appearanceChoice","dark");
  assert.equal(doc.documentElement.dataset.theme,"dark");
  assert.equal(doc.documentElement.dataset.density,"compact");
  assert.equal(w.localStorage.getItem("next-ui-listGrouping"),"flat");
  q("#clearSearch").click();
  assert(q("#clearSearch").classList.contains("hidden"));
  assert(!q(".site-heading"));
  events.clear();
  assert.doesNotMatch(JSON.stringify(w.localStorage),/正式|开发|release63/);
  assert.equal(doc.documentElement.dataset.theme,"dark");
});

test("navigation masks first, dismisses one layer at a time, and lock clears even an open dialog",async t=>{
  let locks=0;
  const {q,doc,list,key,input}=await app(t,sample,{lockVault:()=>{locks++;}});
  list()[0].click();await tick();
  q(".content").scrollTop=250;
  list()[1].click();await tick();
  assert.equal(q(".content").scrollTop,0);
  list()[0].click();await tick();
  q("#moreEntryBtn").click();
  q("#deleteEntryBtn").click();
  assert.match(q("#deleteEntryBtn").textContent,/确认移至回收站/);
  key("#deleteEntryBtn","Escape");
  assert.equal(q("#moreEntryBtn").getAttribute("aria-expanded"),"false");
  assert.doesNotMatch(q("#deleteEntryBtn").textContent,/确认/);
  q("#toggleReadPassword").click();
  key("#toggleReadPassword","Escape");
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert(!q("#readView").classList.contains("hidden"));
  key("#toggleReadPassword","Escape");
  assert(q("#readView").classList.contains("hidden"));
  assert.equal(doc.activeElement,q("#searchInput"));
  q("#settingsBtn").click();await tick();
  q("#openRecycleBinBtn").click();
  key("#recycleSearch","Escape");
  assert.equal(q("#settingsNav [aria-current=page]").dataset.settingsSection,"backup");
  key("#openRecycleBinBtn","Escape");
  assert(q("#settingsView").classList.contains("hidden"));
  key("body","n",{metaKey:true});await tick();
  input("#siteInput","unsaved-site");
  input("#entryPasswordInput","unsaved-test");
  q("#generatePasswordBtn").click();
  assert(q("#generatorDialog").open);
  key("#generatorDialog","l",{metaKey:true,isComposing:true});
  assert.equal(locks,0);
  key("#generatorDialog","l",{metaKey:true});
  assert.equal(locks,1);
  assert.equal(q("#entryPasswordInput").value,"");
  assert(!q("#generatorDialog").open);
});

test("a remote edit that removes the current search result never leaves stale credentials behind",async t=>{
  const {q,events,list,input}=await app(t);
  input("#searchInput","正式");
  list()[0].click();await tick();
  const remote=structuredClone(sample);
  remote.entries[0].alias="不匹配";
  events.update({vault:remote});
  assert.equal(list().length,0);
  assert(q("#readView").classList.contains("hidden"));
  assert.equal(q("#entryPasswordInput").value,"");
  assert.equal(q("#searchInput").value,"正式");
  q("#returnToEntry").click();await tick();
  assert.match(q("#siteValue").textContent,/不匹配/);
});

test("virtual rows cover a large list including the last record, without gaps or duplicates", () => {
  const entries = Array.from({length:10000},(_,i)=>({id:i,folderId:i%2?"work":""}));
  const model = makeModel({entries, folders:[folder], isCollapsed:()=>false, flat:false, scope:null});
  assert.equal(model.height,560036);
  assert.equal(model.byId.size,entries.length);
  for (let top=0;top<model.height;top+=331) {
    const [start,end]=visibleRange(model.rows,top,600);
    assert.ok(end-start<=22);
    assert.ok(model.rows[start].offset<=top);
    const final=model.rows[end-1];
    assert.ok(final.offset+final.size>=Math.min(top+600,model.height));
  }
});

test("keyboard navigation reaches offscreen rows, opens menus at the row and restores focus", async t=>{
  const many = structuredClone(sample);
  for (let i = 0; i < 200; i++) many.entries.push({id:"extra"+i,site:"extra"+i});
  const {q,key,w,doc,events,frame,input,calls} = await app(t,many);
  Object.defineProperty(q("#vaultList"),"clientHeight",{value:320});
  key(".folder-toggle","ArrowLeft");
  assert(!q('[data-entry="build"]'));
  key(".folder-toggle","ArrowRight");
  assert(q('[data-entry="build"]'));
  key(".site-heading","ArrowLeft");
  assert(!q('[data-entry="build"]'));
  key(".site-heading","ArrowRight");
  assert(q('[data-entry="build"]'));
  key(".folder-toggle","PageDown");
  const page = Number(doc.activeElement.dataset.row);
  assert(page >= 5 && page < 12);
  key(":focus","End");
  const end = Number(doc.activeElement.dataset.row);
  assert(end >= 200);
  key(":focus","PageUp");
  assert(+doc.activeElement.dataset.row <= end - 5);
  key(":focus","Home");
  assert.equal(doc.activeElement,q(".folder-toggle"));
  key(":focus","ContextMenu");
  assert.equal(doc.activeElement,q('[data-folder-action="rename"]'));
  key(":focus","Escape");
  assert.equal(doc.activeElement,q(".folder-toggle"));
  const original = q('[data-entry="build"]');
  original.getBoundingClientRect=()=>({left:18,bottom:224});
  key('[data-entry="build"]',"F10",{shiftKey:true});
  await tick();
  assert.equal(q("#entryContextMenu").style.top,"224px");
  assert.equal(doc.activeElement,q('[data-menu-action="edit"]'));
  key(":focus","ArrowDown");
  assert.equal(doc.activeElement,q('[data-menu-action="alias"]'));
  key(":focus","End");
  assert(doc.activeElement.dataset.priority);
  key(":focus","Escape");
  assert.equal(doc.activeElement,original);
  key(":focus","F2");
  await frame();
  assert.equal(doc.activeElement,q(".rename-input"));
  input(".rename-input","开发平台");
  key(".rename-input","Enter");
  await tick();
  assert.equal(calls[0].entries[0].site,"开发平台");
  key('[data-entry="build"]',"ContextMenu");
  await tick();
  const old=q('#entryFolderMoveList button');
  events.update({vault:structuredClone(many)});
  assert(q("#entryContextMenu").classList.contains("hidden"));
  old.click();
  assert.equal(calls.length,1);
  w.dispatchEvent(new w.Event("blur"));
});

test("quick new folder can be named immediately and never interrupts an edit", async t=>{
  const {q,doc,key,frame,input,calls}=await app(t);
  q("#quickFolder").click();
  q("#cancelNewFolder").click();
  assert.equal(calls.length,0);
  key("#searchInput","n",{ctrlKey:true,shiftKey:true});
  await tick();await frame();
  assert.equal(doc.activeElement,q("#newFolderName"));
  input("#newFolderName"," 工作 ");
  q("#confirmNewFolder").click();
  assert.match(q("#folderError").textContent,/同名/);
  assert.equal(calls.length,0);
  input("#newFolderName","生活");
  q("#confirmNewFolder").click();
  await tick();
  assert.equal(calls.at(-1).settings.folders.at(-1).name,"生活");
  assert.equal(calls.length,1);
  assert.equal(doc.activeElement.closest("[data-folder]")?.dataset.folder,calls[0].settings.folders.at(-1).id);
  key(":focus","F2");
  await frame();
  assert.equal(doc.activeElement,q(".folder-rename-input"));
  input(".folder-rename-input","个人");
  key(".folder-rename-input","Enter");
  await tick();
  assert.equal(calls[1].settings.folders.at(-1).name,"个人");
  q("#newEntryBtn").click();
  await tick();
  input("#siteInput","草稿");
  q("#quickFolder").click();
  key("#siteInput","n",{metaKey:true,shiftKey:true});
  await tick();
  assert.equal(q("#siteInput").value,"草稿");
  assert.equal(calls.length,2);
});

test("create and move is a single save, keeps the filter and aborts on external update",async t=>{
  const {q,w,input,events,calls}=await app(t);
  input("#searchInput","正式发布");
  await tick();
  async function open() {
    q('[data-entry="build"]').dispatchEvent(new w.MouseEvent("contextmenu",{bubbles:true,cancelable:true}));
    await tick();
    q('#entryContextMenu [data-menu-action="create-folder"]').click();
    assert(q("#folderDialog").open);
    assert.match(q("#folderAssignment").textContent,/正式发布/);
    input("#newFolderName","对外");
  }
  await open();
  events.update({vault:structuredClone(sample)});
  assert(!q("#folderDialog").open);
  assert.equal(q("#folderAssignment").textContent,"");
  await open();
  q("#confirmNewFolder").click();
  await tick();
  assert.equal(calls.length,1);
  const added=calls[0].settings.folders.at(-1);
  assert.equal(added.name,"对外");
  assert.equal(calls[0].entries[0].folderId,added.id);
  assert.equal(q("#searchInput").value,"正式发布");
  q("#undoMove").click();
  await tick();
  assert.equal(calls[1].entries[0].folderId,folder.id);
  assert.equal(calls[1].settings.folders.length,2);
});

function dragHelper({doc,w,q}) {
  let destination;
  q("#vaultList").setPointerCapture=()=>{};
  doc.elementFromPoint = () => destination;
  return (type,selector,x=40,buttons=1) => {
    destination=q(selector);
    const event = new w.MouseEvent("pointer"+type,{bubbles:true,clientX:x,clientY:60,buttons});
    destination.dispatchEvent(event);
  };
}

test("local drags move only the chosen record and allow a guarded undo", async t=>{
  const ctx = await app(t);
  const {q,calls,events} = ctx;
  const send = dragHelper(ctx);
  const row = '[data-entry="personal"]';
  send("down",row);
  send("move",row,43);
  assert(!q("body").classList.contains("moving-record"));
  send("move",".folder-toggle",55);
  assert(q(".folder-item.drop-target"));
  send("up",".folder-toggle",55,0);
  await tick();
  assert.equal(calls.length,1);
  assert.equal(calls[0].entries[2].folderId,"work");
  assert.equal(calls[0].entries[0].password,sample.entries[0].password);
  assert.match(q("#moveStatus").textContent,/工作/);
  q("#undoMove").click();
  await tick();
  assert.equal(calls[1].entries[2].folderId,"");
  send("down",'[data-entry="build"]');
  send("move","#dropOutside",80);
  send("up","#dropOutside",80,0);
  await tick();
  assert.equal(calls[2].entries[0].folderId,"");
  assert(!q("#moveNotice").classList.contains("hidden"));
  events.update({vault:structuredClone(sample)});
  assert.equal(q("#moveStatus").textContent,"");
  q("#undoMove").click();
  await tick();
  assert.equal(calls.length,3);
});

test("escape, blur, lock and replacement abort drags and failed moves keep original groups",async t=>{
  const ctx=await app(t,sample,{saveVault:async()=>({ok:false,error:"测试写入失败"})});
  const {q,w,key,events}=ctx;
  const send=dragHelper(ctx);
  const start=()=>{
    send("down",'[data-entry="personal"]');
    send("move",".folder-toggle",65);
    assert(q(".folder-item.drop-target"));
  };
  start();
  send("up",".folder-toggle",65,0);
  await tick();
  assert(q("#moveNotice").classList.contains("hidden"));
  assert(!q('[data-entry="personal"]').classList.contains("vault-item-nested"));
  for (const stop of [()=>key("#vaultList","Escape"),()=>w.dispatchEvent(new w.Event("blur")),
    ()=>events.update({vault:structuredClone(sample)}),()=>events.clear()]) {
    start();
    stop();
    assert(!q("body").classList.contains("moving-record"));
    assert(!q(".drop-target"));
    assert(q("#dropOutside").classList.contains("hidden"));
  }
});

test("closed folders are searchable and clearing restores the previous view", async t=>{
  const {q,list,input,key,doc}=await app(t);
  assert.equal(list().length,3);
  assert.equal(q(".item-alias").textContent,"正式发布");
  assert.match(q(".item-hint").textContent,/re•••63/);
  assert(!q("#vaultList").innerHTML.includes("release63"));
  q(".folder-toggle").click();
  assert.equal(list().length,1);
  key("body","f",{ctrlKey:true});
  assert.equal(doc.activeElement, q("#searchInput"));
  input("#searchInput","github 发布");
  assert.equal(list().length,1);
  assert.equal(list()[0].dataset.entry,"build");
  assert.match(list()[0].textContent,/工作/);
  key("#searchInput","Enter");
  await tick();
  assert.match(q("#siteValue").textContent,/正式发布/);
  key('[data-entry="build"]',"Escape");
  assert.equal(list().length,1);
  assert.equal(list()[0].dataset.entry,"personal");
  assert.equal(q("#searchInput").value,"");
  input("#searchInput","github");
  assert.equal(list().length,3);
  input("#searchInput","exact example");
  assert.equal(list().length,0);
  assert.equal(q("#matchCount").textContent,"0 条");
});

test("real editor saves aliases and password whitespace, cancelling pin changes is non-mutating", async t=>{
  const {q, input, calls, list}=await app(t);
  list()[0].click(); await tick();
  q("#editEntryBtn").click(); await tick();
  q("#pinnedToggle")?.click();
  q("#cancelEditBtn").click(); await tick();
  assert(!q("#confirmModal").classList.contains("hidden"));
  q("#confirmModalConfirmBtn").click(); await tick();
  assert.equal(calls.length,0);
  q("#editEntryBtn").click(); await tick();
  input("#aliasInput","工作发布");
  q("#newEntryBtn").click(); await tick();
  assert.equal(calls.length,1);
  const saved=calls[0].entries.find(x=>x.id==="build");
  assert.equal(saved.alias,"工作发布");
  assert.equal(saved.password,"  exact example  ");
  assert.equal(saved.pinned,false);
  assert.equal(calls[0].settings.customField,"keep-me");
  assert.equal(calls[0].settings.folders[0].updatedAt,folder.updatedAt);
  assert.match(q("#siteValue").textContent,/工作发布/);
});

test("save failure keeps the edit draft and restores the prior record", async t=>{
  const {q,input,list}=await app(t,sample,{saveVault:async()=>({ok:false})});
  list()[0].click(); await tick();
  q("#editEntryBtn").click(); await tick();
  input("#aliasInput","未保存草稿");
  q("#newEntryBtn").click(); await tick();
  assert.equal(q("#aliasInput").value,"未保存草稿");
  assert.match(q("#saveError").textContent,/保存失败/);
  assert.equal(q("#editView").classList.contains("hidden"),false);
  q("#cancelEditBtn").click(); await tick();
  q("#confirmModalConfirmBtn").click(); await tick();
  assert.equal(q("#aliasInput").value,"正式发布");
});

test("10k actual renderer, End key, entry selection and resizable sidebar", async t=>{
  const entries=Array.from({length:10000},(_,i)=>({id:String(i),site:"Example "+i,account:"user"+i}));
  const {q,list,key,doc}=await app(t,{entries});
  assert.equal(q("#matchCount").textContent,"10000 条");
  assert.ok(list().length<22);
  key('[data-entry="0"]',"End");
  assert.equal(doc.activeElement.dataset.entry,"9999");
  const last=q('[data-entry="9999"]');
  last.click(); await tick();
  assert.equal(last,q('[data-entry="9999"]'));
  assert.equal(q("#siteValue").textContent,"Example 9999");
  key("#sidebarDivider","Home");
  assert.equal(q("#sidebarDivider").getAttribute("aria-valuenow"),"220");
  key("#sidebarDivider","ArrowRight");
  assert.equal(q("#sidebarDivider").getAttribute("aria-valuenow"),"232");
  assert.ok(list().length<22);
});

test("lock ignores late network and vault events and clears the renderer", async t=>{
  let resolveSync;
  const {events,list,input,q,frame}=await app(t,sample,{
    getSyncConfig:async()=>({config:{configured:true}}),
    syncNow:()=>new Promise(resolve=>{resolveSync=resolve;})
  });
  assert.equal(typeof resolveSync,"function");
  list()[0].click(); await tick();
  input("#searchInput","工作");
  events.clear();
  events.update({vault: sample});
  resolveSync({ok:true,vault:sample});
  await frame(); await tick();
  assert.equal(q("#searchInput").value,"");
  assert.equal(q("#entryPasswordInput").value,"");
  assert.equal(q("#aliasInput").value,"");
  assert.equal(q("#vaultList").textContent.includes("工作"),false);
  assert.equal(list().length,0);
  assert.equal(q("#vaultScreen").classList.contains("hidden"),true);
});

test("a new entry stays in its scoped folder, uses an opaque id, and remains locatable", async t=>{
  const {w,q,input,calls,list}=await app(t);
  q("#folderScope").value="f:work";
  q("#folderScope").dispatchEvent(new w.Event("change"));
  assert.equal(list().length,2);
  q("#newEntryBtn").click(); await tick();
  input("#siteInput","Confidential Example");
  input("#aliasInput","备用");
  input("#accountInput","test@example.com");
  q("#newEntryBtn").click(); await tick();
  assert.equal(calls[0].entries[0].folderId,"work");
  assert.match(calls[0].entries[0].id,/^[a-f0-9-]{36}$/);
  input("#searchInput","GitHub");
  assert.equal(q("#returnToEntry").classList.contains("hidden"),false);
  q("#returnToEntry").click(); await tick();
  assert.equal(q("#searchInput").value,"");
  assert.match(q(".vault-item.active").textContent,/备用/);
  assert.equal(q("#locateActive").classList.contains("hidden"),true);
});

test("import compares the chosen backup before approval and clears both fields",async t=>{
  const imports=[];
  const {q,w,events}=await app(t,sample,{
    chooseImport:async ()=>({ok:true,id:"test",fileName:"example.json",exists:true}),
    previewImport:async (...args)=>{imports.push(args);return {ok:true,local:{active:3,deleted:1,folders:1},
      backup:{active:12,deleted:2,folders:3}};},
    commitImport:async (...args)=>{imports.push(args);return {ok:true,syncPaused:true};},
    showVault:async()=>({ok:true})
  });
  const dialog=q("#importDialog");
  // jsdom does not implement modal presentation.
  dialog.showModal=()=>dialog.open=true;
  dialog.close=()=>dialog.open=false;
  q("#importVaultBtn").click();
  await tick();
  assert.equal(dialog.open,true);
  assert.match(dialog.textContent,/example.json/);
  q("#importPassword").value="example-password";
  q("#importKey").value="sample-data-key";
  q("#importForm").dispatchEvent(new w.Event("submit",{cancelable:true}));
  await tick();
  assert.deepEqual(imports,[["test","example-password","sample-data-key"]]);
  assert(dialog.open);
  assert.match(q("#importComparison").textContent,/12/);
  assert.match(q("#selectImport").textContent,/备份并替换本机/);
  q("#importForm").dispatchEvent(new w.Event("submit",{cancelable:true}));
  await tick();
  assert.equal(imports.length,2);
  assert.equal(dialog.open,false);
  assert.equal(q("#importKey").value,"");
  q("#importVaultBtn").click();
  await tick();
  q("#importPassword").value="never-keep";
  events.clear();
  assert.equal(q("#importPassword").value,"");
  assert.equal(dialog.open,false);
});

test("paused sync never uploads or silently saves credentials on a connection test", async t=>{
  const calls=[];
  const {q,w}=await app(t,sample,{
    getSyncConfig:async()=>({config:{serverUrl:"https://dav.example.com",username:"example",configured:false,pausedAfterImport:true}}),
    testSyncConfig:async()=>({ok:true}),
    syncNow:async()=>{calls.push("sync");return {ok:true};},
    saveSyncConfig:async config=>{calls.push(config.confirmAfterImport);return {ok:true};}
  });
  assert.match(q("#webdavStatusText").textContent,/暂停/);
  assert.equal(q("#uploadWebdavBtn").disabled,true);
  q("#webdavAppPassword").dispatchEvent(new w.Event("focus"));
  q("#webdavAppPassword").value="example-only";
  q("#testWebdavBtn").click();await tick();
  assert.deepEqual(calls,[]);
  q("#saveWebdavBtn").click();await tick();
  q("#confirmModalCancelBtn").click();await tick();
  assert.deepEqual(calls,[]);
  q("#saveWebdavBtn").click();await tick();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.deepEqual(calls,[true]);
});

test("new sync destinations show a sanitized review, keep exact credentials, and never silently save a changed draft",async t=>{
  let config={configured:false};
  const tests=[],saves=[];
  const {q,input,events}=await app(t,sample,{
    getSyncConfig:async()=>({config}),
    testSyncConfig:async value=>{ tests.push(value);return {ok:true,remoteExists:false}; },
    saveSyncConfig:async value=>{
      saves.push(value);
      config={configured:true,username:value.username,serverUrl:value.serverUrl,remotePath:value.remotePath};
      return {ok:true};
    }
  });
  input("#webdavServerUrl","https://example.invalid/dav/?label=sensitive-query");
  input("#webdavUsername","测试账号");
  input("#webdavRemotePath","items//example.json");
  input("#webdavAppPassword","  exact example  ");
  q("#testWebdavBtn").click(); await tick();
  assert.equal(tests[0].appPassword,"  exact example  ");
  assert.match(q("#connectionNotice").textContent,/未找到/);
  q("#saveWebdavBtn").click();
  const text=q("#confirmModalMessage").textContent;
  assert.match(text,/example.invalid\/dav\//);
  assert.match(text,/测试账号/);
  assert.match(text,/\/items\/example.json/);
  assert.match(text,/未找到/);
  assert(!/sensitive-query|exact example/.test(text));
  input("#webdavRemotePath","/other.json");
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(saves.length,0);
  q("#saveWebdavBtn").click();
  assert.match(q("#confirmModalMessage").textContent,/尚未测试/);
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(saves.length,1);
  assert.equal(saves[0].appPassword,"  exact example  ");
  assert(!q("#webdavAppPassword").value.includes("example"));
  q("#saveWebdavBtn").click();await tick();
  assert(!q("#confirmModal").open);
  assert.equal(saves[1].appPassword,"");
  input("#webdavUsername","不同账号");
  q("#testWebdavBtn").click();await tick();
  assert.match(q("#connectionNotice").textContent,/重新填写/);
  assert.equal(tests.length,1);
  input("#webdavAppPassword","next-only");
  q("#saveWebdavBtn").click();
  assert(q("#confirmModal").open);
  events.clear();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(saves.length,2);
  assert.equal(q("#confirmModalMessage").textContent,"");
  assert.equal(q("#webdavAppPassword").value,"");
});

function desktopApi(d) {
  const host={};
  const ipcRenderer={
    invoke:d.invoke,
    on(){},
    removeListener(){}
  };
  const preload=require("node:vm").compileFunction(source("../preload.js"),["require"]);
  preload(name=>{
    assert.equal(name,"electron");
    return {ipcRenderer,contextBridge:{exposeInMainWorld(key,bridge){host[key]=bridge;}}};
  });
  const {onShowVault,onVaultUpdated,onClearAuth,onStatus,checkForUpdates,...api}=host.vault;
  return api;
}

test("desktop integration: renderer → sandbox preload → IPC → encrypted file → lock → reopen", async t=>{
  const {desktop}=require("./desktop-harness");
  const d=desktop(t);
  const start=await d.unlock();
  assert.equal(start.ok,true);
  const api=desktopApi(d);
  const {input,q,w}=await app(t,start.vault,api,start.revision);
  q("#newEntryBtn").click();await tick();
  input("#siteInput","UniqueSampleSite");
  input("#aliasInput","集成测试");
  input("#accountInput","isolated@example.com");
  input("#entryPasswordInput","   test only!   ");
  q("#newEntryBtn").click();
  await tick();
  const file=readFileSync(d.file,"utf8");
  for(const value of ["UniqueSampleSite","集成测试","isolated@example.com","test only!"]) assert(!file.includes(value));
  assert.equal(q("#siteValue").textContent,"UniqueSampleSite · 集成测试");
  input("#searchInput","jccs");
  assert.equal(q("#matchCount").textContent,"1 条");
  q("#lockBtn").click();await tick();
  assert.equal(q("#entryPasswordInput").value,"");
  const unlocked=await d.unlock();
  assert.equal(unlocked.ok,true);
  assert.equal(unlocked.vault.entries[0].alias,"集成测试");
  assert.equal(unlocked.vault.entries[0].password,"   test only!   ");
  assert.ok(w.vault.copyText);
});

for (const ok of [true,false]) test("delete in search "+(ok?"does not open an unrelated login":"restores the record on write failure"),async t=>{
  const {q,input,list}=await app(t,sample,{saveVault:async()=>({ok})});
  input("#searchInput","github 正式发布");
  list()[0].click(); await tick();
  q("#deleteEntryBtn").click();
  assert.match(q("#toast").textContent,/正式发布/);
  q("#deleteEntryBtn").click();
  await tick();
  assert.equal(list().length,ok?0:1);
  assert.equal(q("#siteValue").textContent,ok?"-":"GitHub · 正式发布");
  input("#searchInput","");
  assert.equal(list().length,ok?2:3);
});

test("undo a deletion restores the same account in its folder and search, still masked",async t=>{
  const {q,list,input,key,calls,doc}=await app(t);
  input("#searchInput","正式发布");
  list()[0].click(); await tick();
  q("#toggleReadPassword").click();
  q("#deleteEntryBtn").click();q("#deleteEntryBtn").click(); await tick();
  assert.equal(q("#moveStatus").textContent,"已移至回收站");
  assert.equal(list().length,0);
  key("#searchInput","z",{ctrlKey:true});
  assert.equal(calls.length,1);
  key("body","z",{ctrlKey:true});await tick();
  assert.equal(calls.length,2);
  const restored=calls[1].entries.find(entry=>entry.id==="build");
  assert.equal(restored.folderId,"work");
  assert(!restored.deletedAt && !restored.deletedFromFolderId);
  assert.equal(restored.password,sample.entries[0].password);
  assert.equal(q("#searchInput").value,"正式发布");
  assert.equal(doc.activeElement.dataset.entry,"build");
  assert.equal(q("#siteValue").textContent,"GitHub · 正式发布");
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert(q("#moveNotice").classList.contains("hidden"));
});

test("undo deletion respects a later selection and expires on incoming changes or lock",async t=>{
  const {q,list,calls,events}=await app(t);
  async function remove() {
    q("#deleteEntryBtn").click();q("#deleteEntryBtn").click();await tick();
  }
  list()[0].click();await tick();
  await remove();
  list()[0].click();await tick();
  const selected=q("#siteValue").textContent;
  q("#undoMove").click();await tick();
  assert.equal(list().length,3);
  assert.equal(q("#siteValue").textContent,selected);
  await remove();
  events.update({vault:structuredClone(sample)});
  assert(q("#moveNotice").classList.contains("hidden"));
  q("#undoMove").click();await tick();
  assert.equal(calls.length,3);
  list()[0].click();await tick();
  await remove();
  events.clear();
  assert.equal(q("#moveStatus").textContent,"");
  q("#undoMove").click();await tick();
  assert.equal(calls.length,4);
});

test("a late lock while typing, or clicking the current entry, cannot leak a draft", async t=>{
  const {q,list,input,events}=await app(t);
  list()[0].click(); await tick();
  q("#editEntryBtn").click(); await tick();
  input("#aliasInput","本地草稿");
  q('[data-entry="build"]').click(); await tick();
  assert.equal(q("#aliasInput").value,"本地草稿");
  events.update({vault:sample});
  assert.equal(q("#aliasInput").value,"本地草稿");
  events.clear();
  assert.equal(q("#aliasInput").value,"");
  assert.equal(q("#entryPasswordInput").value,"");
});

test("copying an old login offline does not outrank a real password edit on another device", async t=>{
  const data=structuredClone(sample);
  data.settings.copyConfirm=false;
  data.entries[0].updatedAt="2026-01-01T00:00:00Z";
  const {q,list,calls}=await app(t,data,{copyText:async()=>true});
  list()[0].click();await tick();
  q('[data-copy-field="password"]').click();
  await tick();
  const local=calls[0];
  assert.equal(local.entries[0].updatedAt,data.entries[0].updatedAt);
  const remote=structuredClone(data);
  remote.entries[0].password="example-new-value";
  remote.entries[0].updatedAt="2026-01-02T00:00:00Z";
  const {mergeVaultPayloads}=require("../shared/main-sync");
  const result=mergeVaultPayloads(local,remote);
  const updated=result.entries.find(entry=>entry.id==="build");
  assert.equal(updated.password,"example-new-value");
  assert.equal(updated.lastUsedAt,local.entries[0].lastUsedAt);
});

test("unlock offers manual key recovery after a stale remembered key and ignores a duplicate submit",async t=>{
  const credentials=[];
  const keyStatus={required:true,remembered:true,supported:true};
  const {q,events,w,input,doc}=await app(t,sample,{
    getDataKeyStatus:async()=>keyStatus,
    unlock:async(pass,key)=>{
      credentials.push([pass,key]);
      return {ok:false,needsDataKey:true,error:"stored credential changed"};
    }
  });
  events.clear();await tick();
  events.status({hasVault:true,dataKey:keyStatus});
  assert(!q("#manualAuthKey").classList.contains("hidden"));
  assert(q("#authDataKeyField").classList.contains("hidden"));
  const submit=()=>q("#unlockForm").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
  input("#masterPassword"," test-only ");
  q("#togglePassword").click();
  submit();submit();await tick();
  assert.deepEqual(credentials,[[" test-only ",""]]);
  assert.equal(q("#masterPassword").type,"password");
  assert.equal(q("#togglePassword").getAttribute("aria-label"),"显示主密码");
  assert.equal(doc.activeElement,q("#authDataKeyInput"));
  assert(!q("#authDataKeyField").classList.contains("hidden"));
  assert.match(q("#unlockForm .helper").textContent,/手动输入/);
  submit(); await tick();
  assert.equal(credentials.length,1);
  input("#authDataKeyInput","new-test");
  submit();await tick();
  assert.deepEqual(credentials[1],[" test-only ","new-test"]);
  assert.match(q("#unlockForm .helper").textContent,/不匹配/);
  q("#toggleAuthDataKey").click();
  events.clear();await tick();
  assert.equal(q("#authDataKeyInput").type,"password");
  assert.equal(q("#authDataKeyInput").value,"");
  assert.equal(q("#toggleAuthDataKey").getAttribute("aria-label"),"显示数据钥匙");
  assert(q("#authDataKeyField").classList.contains("hidden"));
  events.status({hasVault:true,dataKey:keyStatus,lockedUntil:Date.now()+55_000});
  assert.match(q("#unlockForm [type=submit]").textContent,/秒后重试/);
  assert(q("#unlockForm [type=submit]").disabled);
  events.status({hasVault:true,dataKey:keyStatus,lockedUntil:0});
  assert(!q("#unlockForm [type=submit]").disabled);
});

test("credential sheets isolate shortcuts, clear fields on cancel and are dismissed by lock",async t=>{
  const {q,events,w,input,key}=await app(t);
  q("#settingsBtn").click();await tick();
  q("#changePasswordBtn").click();
  input("#currentMasterPassword","sensitive-test");
  assert(q("#changePasswordModal").open);
  q("#changePasswordModal").dispatchEvent(new w.Event("cancel",{cancelable:true}));
  assert(!q("#changePasswordModal").open);
  assert.equal(q("#currentMasterPassword").value,"");
  q("#openRecoverySettingsBtn").click();
  input("#recoveryAnswer1","sensitive-test");
  assert.equal(q("#recoveryAnswer1").type,"password");
  key("#recoveryAnswer1","f",{ctrlKey:true});
  assert(q("#recoverySettingsModal").open);
  events.clear();
  assert(!q("dialog[open]"));
  assert.equal(q("#recoveryAnswer1").value,"");
  assert.equal(q("#forgotAnswer1").type,"password");
});

test("a master password from another client keeps its boundary spaces through unlock and change", async t=>{
  const d = require("./desktop-harness").desktop(t);
  const original="  demo from another client  ", next=" next demo  ";
  const created=await d.unlock(original);
  assert.equal(created.ok,true);
  await d.lock();
  const attempts=[], changes=[];
  const {q,input,w,events}=await app(t, created.vault, {
    unlock:async(value, key)=>{attempts.push(await d.unlock(value,key));return attempts.at(-1);},
    showVault:async()=>({ok:true}),
    changePassword:async(current,value)=>{
      const result=await d.invoke("vault:changePassword", current, value);
      changes.push(result.ok); return result;
    },
  });
  events.clear();
  function submit(form) {
    q(form).dispatchEvent(new w.Event("submit", {bubbles:true,cancelable:true}));
  }
  input("#masterPassword", "   ");
  submit("#unlockForm");await tick();
  assert.equal(attempts.length,0);
  input("#masterPassword", original);
  submit("#unlockForm");await tick();
  assert.equal(attempts[0]?.ok,true);
  events.show({vault:attempts[0].vault});
  await new Promise(resolve=>w.requestAnimationFrame(resolve));
  input("#currentMasterPassword", original);
  input("#nextMasterPassword", next);
  input("#confirmMasterPassword", next.trim());
  submit("#changePasswordForm");await tick();
  assert.deepEqual(changes,[]);
  input("#confirmMasterPassword", next);
  submit("#changePasswordForm");await tick();
  assert.deepEqual(changes,[true]);
  await d.lock();
  assert.equal((await d.unlock(next.trim())).ok,false);
  assert.equal((await d.unlock(next)).ok,true);
});

test("legacy rows use a tag until purpose is assigned from the context menu", async t=>{
  const vault=structuredClone(sample);
  const entry=vault.entries[0];
  delete entry.alias;
  entry.tags=["生产环境","开发"];
  const {q,w,doc,input,calls}=await app(t,vault);
  const row=()=>q('[data-entry="build"]');
  assert.equal(row().querySelector(".item-alias").textContent,"#生产环境");
  assert(!row().outerHTML.includes("release63"));
  row().dispatchEvent(new w.MouseEvent("contextmenu",{bubbles:true,cancelable:true}));
  await tick();
  q('[data-menu-action="alias"]').click();
  await tick();
  assert.equal(doc.activeElement,q("#aliasInput"));
  assert.equal(q("#aliasInput").value,"");
  input("#aliasInput","线上发布");
  q("#newEntryBtn").click();await tick();
  const item=calls.at(-1).entries.find(e=>e.id==="build");
  assert.equal(item.alias,"线上发布");
  assert.equal(item.site,"GitHub");
  assert.equal(row().querySelector(".item-alias").textContent,"线上发布");
});

const linked = {configured:true, serverUrl:"https://cloud.example.com/",username:"fixture",remotePath:"/next.json"};
const linkedConfig = async () => ({config:{...linked}});
function conflictResult(token="choice-1") {
  return {ok:false,needsChoice:true,conflictToken:token,conflicts:[
    {id:"entry:build",fields:["密码","备注"],local:{site:"GitHub",accountHint:"r•••3",alias:"发布"},remote:{site:"GitHub",deleted:true}},
    {id:"folder:work",kind:"folder",fields:["名称"],local:{site:"工作"},remote:{site:"团队"}}
  ]};
}

test("health groups reused passwords, rechecks after a change and locates the same peers", async t=>{
  const entries=Array.from({length:7},(_,index)=>({
    id:"entry-"+index, site:"站点"+index, password:index%2===0?"fixture-first":"fixture-second",
    updatedAt:"2021-01-01",account:"member"+index+"@example.com"
  }));
  const {q,events}=await app(t,{entries});
  q("#healthBtn").click();
  assert.equal(q("#reuseGroup").textContent,"第 1 / 2 组 · 4 条");
  assert(!q("#healthList").textContent.includes("站点1"));
  q("#nextReuseGroup").click();
  assert.equal(q("#healthList").children.length,3);
  assert(!/fixture|member1@/.test(q("#healthDialog").innerHTML));
  q("#healthList button").click(); await tick();
  const adopted=structuredClone(entries);
  adopted[1].password="changed-one-only";
  events.update({vault:{entries:adopted}});
  q("#healthBtn").click();
  assert.equal(q("#reuseGroup").textContent,"第 2 / 2 组 · 2 条");
  assert.match(q("#healthList").textContent,/站点3/);
  assert(!q("#healthList").textContent.includes("站点1"));
  q("#prevReuseGroup").click();
  assert.equal(q("#healthList").children.length,4);
  q('[data-risk="old"]').click();
  assert(q("#reuseNav").classList.contains("hidden"));
  assert.match(q("#healthList em").textContent,/估算/);
  events.clear();
  assert.equal(q("#reuseGroup").textContent,"");
});

test("health: capped DOM, masked hints, keyboard confinement, locating and clearing on lock", async t=>{
  const entries=Array.from({length:38},(_,i)=>({id:"id"+i,site:"服务",account:"private"+i+"@example.com",password:"duplicate-example"}));
  const {q,doc,events,input,key}=await app(t,{entries});
  input("#searchInput","none");
  q("#healthBtn").click();
  assert.equal(q("#healthDialog").open,true);
  assert.equal(q('[data-risk="reused"] strong').textContent,"38");
  assert.equal(doc.querySelectorAll("#healthList button").length,32);
  assert(!/private|duplicate-example/.test(q("#healthDialog").innerHTML));
  key("#healthClose","f",{ctrlKey:true});
  assert.notEqual(doc.activeElement,q("#searchInput"));
  q("#healthNext").click();
  assert.equal(doc.querySelectorAll("#healthList button").length,6);
  q("#healthList button").click();await tick();
  assert.equal(q("#healthDialog").open,false);
  assert.equal(q("#searchInput").value,"");
  assert.equal(q("#accountValue").textContent,"private32@example.com");
  assert.equal(q("#healthBtn span").textContent,"继续检查");
  q("#healthBtn").click();
  assert.equal(q("#healthPage").textContent,"33–38 / 38");
  assert.equal(q("#healthList [aria-current]"),q("#healthList button"));
  events.clear();
  assert.equal(q("#healthBtn span").textContent,"密码健康");
  assert.equal(q("#healthList").childElementCount,0);
  assert(!q("#healthDialog").open);
  assert(!q("#detailTitle").textContent.includes("服务"));
});

test("background conflict is quiet, asks for every version and sends only explicit choices", async t=>{
  const decisions=[];
  const {q,events}=await app(t,sample,{getSyncConfig:linkedConfig, syncNow:async(payload,config,choice)=>{
    assert.equal(payload,null);
    if (!choice) return conflictResult();
    decisions.push(structuredClone(choice));
    return {ok:true,merged:true,vault:sample};
  }});
  assert.equal(q("#conflictDialog").open,false);
  assert.match(q("#topSyncText").textContent,/2 条待处理/);
  assert(q("#toast").classList.contains("hidden"));
  q("#topSyncStatus").click(); q("#syncAction").click();
  assert(q("#conflictDialog").open);
  assert(q("#conflictNext").disabled);
  assert.match(q("#conflictFields").textContent,/密码、备注/);
  assert.doesNotMatch(q("#conflictDialog").innerHTML,/release63|exact example/);
  q('[data-side="remote"]').click();
  q("#conflictNext").click();
  assert.match(q("#conflictProgress").textContent,/分组/);
  assert.equal(q("#choiceSummary").textContent,"本机 0 · 云端 1");
  assert(q("#conflictNext").disabled);
  q("#conflictPrev").click();
  assert.equal(q('[data-side="remote"]').getAttribute("aria-pressed"),"true");
  q("#conflictNext").click();
  q('[data-side="local"]').click();
  assert.equal(q("#choiceSummary").textContent,"本机 1 · 云端 1");
  q('[data-side="remote"]').click();
  assert.equal(q("#choiceSummary").textContent,"本机 0 · 云端 2");
  q('[data-side="local"]').click();
  assert.equal(q("#choiceFill").style.transform,"scaleX(1)");
  assert.equal(decisions.length,0);
  q("#conflictNext").click();await tick();
  assert.equal(decisions.length,0);
  assert.equal(q("#choiceList").childElementCount,2);
  assert.match(q("#removalSummary").textContent,/1 项保留在回收站/);
  assert.match(q("#choiceList button").textContent,/GitHub.*保留云端/);
  q("#choiceList button").click();
  assert.equal(q('[data-side="remote"]').getAttribute("aria-pressed"),"true");
  q('[data-side="local"]').click();
  assert.equal(q("#conflictNext").textContent,"复核选择");
  q("#conflictNext").click();
  assert.equal(q("#removalSummary").textContent,"");
  q("#conflictPrev").click();
  q('[data-side="remote"]').click();
  q("#conflictNext").click();
  q("#conflictApply").click();await tick();
  assert.deepEqual(decisions,[{conflictToken:"choice-1",choices:[{id:"entry:build",side:"remote"},{id:"folder:work",side:"local"}]}]);
  assert.equal(q("#topSyncText").textContent,"已同步");
  events.clear();
  assert.doesNotMatch(q("#conflictDialog").textContent,/GitHub|团队/);
});

test("conflict directory supports out of order decisions and counts live records losing their group",async t=>{
  const data=conflictResult();
  const group=data.conflicts.pop();
  group.remote={missing:true,deleted:true,unfiled:{count:1,conditional:[{id:"entry:build",side:"local"}]}};
  for (let n=2;n<=17;n++) data.conflicts.push({
    id:"record"+n,kind:"entry",local:{site:"本机 "+n},remote:{site:"云 "+n},fields:["备注"]
  });
  data.conflicts.push(group);
  let committed;
  const {q,events}=await app(t,sample,{getSyncConfig:linkedConfig,syncNow:async (_p,_c,resolution)=>{
    if (!resolution) return data;
    committed=resolution;
    return {ok:true};
  }});
  q("#topSyncStatus").click();q("#syncAction").click();
  q("#browseConflicts").click();
  assert.equal(q("#choiceList").childElementCount,16);
  assert(q("#conflictApply").disabled);
  q("#choiceNext").click();
  assert.equal(q("#choiceList").childElementCount,2);
  q("#choiceList button:last-child").click();
  assert.match(q("#conflictProgress").textContent,/18 \/ 18/);
  q('[data-side="remote"]').click();
  q("#browseConflicts").click();
  assert.match(q("#conflictProgress").textContent,/17 项待选择/);
  q("#jumpPending").click();
  assert.match(q("#conflictProgress").textContent,/ 1 \/ 18/);
  for (let i=1;i<=17;i++) {
    assert(q("#conflictNext").disabled);
    q('[data-side="local"]').click();
    q("#conflictNext").click();
  }
  assert.equal(committed,undefined);
  assert.match(q("#removalSummary").textContent,/2 条记录移到未分组/);
  q("#choicePrev").click();
  q("#choiceList button").click();
  q('[data-side="remote"]').click();
  q("#conflictNext").click();
  assert.match(q("#removalSummary").textContent,/1 条记录移到未分组/);
  assert.match(q("#removalSummary").textContent,/1 项保留在回收站/);
  assert.equal(committed,undefined);
  q("#conflictApply").click(); await tick();
  assert.equal(committed.choices.length,18);
  assert.equal(committed.choices.find(e=>e.id===group.id).side,"remote");
  events.clear();
  assert.equal(q("#choiceList").children.length,0);
});

test("cancel and lock release pending choices without repeating uploads",async t=>{
  let count=0;
  const cancelled=[];
  const {q,events}=await app(t,sample,{getSyncConfig:linkedConfig,
    syncNow:async()=>conflictResult("t"+(++count)),cancelSyncChoice:async token=>cancelled.push(token)});
  q("#topSyncStatus").click();q("#syncAction").click();q('[data-side="local"]').click();
  q("#conflictCancel").click();await tick();
  assert.equal(count,1);
  assert.deepEqual(cancelled,["t1"]);
  q("#topSyncStatus").click();q("#syncAction").click();await tick();
  assert(q("#conflictDialog").open);
  events.clear();await tick();
  assert.deepEqual(cancelled,["t1","t2"]);
  assert(!q("#conflictDialog").open);
  assert.equal(q(".preview").textContent,"");
  assert.equal(count,2);
});

test("manual download retains its mode across stale previews and shows unpublished local changes",async t=>{
  let n=0, merges=0;
  const {q}=await app(t,sample,{getSyncConfig:linkedConfig, syncNow:async()=>{merges++;return {ok:true};},
    downloadSync:async(config,decision)=>{
      n++;
      if(n===3) return {ok:true,merged:true,vault:sample,localPending:true};
      const result=conflictResult("v"+n);result.conflicts.pop();result.stale=Boolean(decision);
      return result;
    }});
  q("#downloadWebdavBtn").click();await tick();
  for(let i=0;i<2;i++) {
    assert(q("#conflictNext").disabled);
    assert.equal(q("#conflictNext").textContent,"复核选择");
    q('[data-side="local"]').click();
    q("#conflictNext").click();
    assert.equal(q("#conflictApply").textContent,"仅合并到本机");
    q("#conflictApply").click();await tick();
  }
  assert.equal(n,3);
  assert.equal(merges,1);
  assert.equal(q("#topSyncText").textContent,"待同步");
});

test("missing remote needs a separate confirmation and a failed connection recovers",async t=>{
  const uploads=[];
  const {q}=await app(t,sample,{getSyncConfig:linkedConfig, syncNow:async()=>{throw Error("offline");},
    uploadSync:async(_data,_config,opt)=>{uploads.push(opt?.confirmRecreate); return opt ? {ok:true} : {ok:false,remoteMissing:true,error:"缺失"};}});
  assert.equal(q("#topSyncText").textContent,"同步未完成");
  q("#uploadWebdavBtn").click();await tick();
  q("#confirmModalCancelBtn").click();await tick();
  assert.deepEqual(uploads,[undefined]);
  q("#uploadWebdavBtn").click();await tick();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.deepEqual(uploads,[undefined,undefined,true]);
  assert.equal(q("#topSyncText").textContent,"已同步");
});

test("star, recent, same site and missing aliases combine with search and clear",async t=>{
  const data=structuredClone(sample);
  const [a,b,c]=data.entries;
  a.pinned=true;a.lastUsedAt="2024-02-02";a.updatedAt="2021-02-01";
  b.lastUsedAt="2026-02-01";b.alias="";
  c.site="Only";c.lastUsedAt="";
  const {q,list,calls,input}=await app(t,data);
  const view=v=>q('[data-view="'+v+'"]').click();
  view("最近");
  assert.deepEqual(list().map(x=>x.dataset.entry),["dev","build"]);
  view("同站");
  assert.deepEqual(list().map(x=>x.dataset.entry),["build","dev"]);
  view("待补用途");
  assert.equal(list()[0].dataset.entry,"dev");
  view("全部");q('[data-entry="build"]').click();await tick();
  q("#favoriteEntryBtn").click();await tick();
  assert.equal(calls.at(-1).entries[0].favorite,true);
  assert.equal(calls.at(-1).entries[0].passwordChangedAt,"2021-02-01");
  assert.equal(calls.at(-1).entries[0].passwordChangedAtEstimated,true);
  view("收藏");
  assert.equal(list().length,1);
  input("#searchInput","Only");
  assert.equal(list().length,0);
  q("#clearSearch").click();
  assert.equal(list().length,3);
  assert.equal(q('[data-view="全部"]').getAttribute("aria-pressed"),"true");
});

test("sync while editing permits a separate copy, never a silent replacement",async t=>{
  const {q,input,list,calls,events}=await app(t);
  list()[0].click();await tick();q("#editEntryBtn").click();
  input("#aliasInput","待核对的草稿");
  const next=structuredClone(sample);
  next.entries[0].password="changed-cloud-example";
  events.update({vault:next,revision:"v2"});
  assert.equal(q("#newEntryBtn").textContent,"另存副本");
  assert.equal(q("#aliasInput").value,"待核对的草稿");
  q("#newEntryBtn").click();await tick();
  assert.equal(calls[0].entries.find(x=>x.id==="build").password,"changed-cloud-example");
  assert.notEqual(calls[0].entries[0].id,"build");
  assert.equal(calls[0].entries[0].alias,"待核对的草稿");
});

test("an in-flight merge wins over an old save, the rejected draft stays separate",async t=>{
  const next=structuredClone(sample);
  next.entries[0].password="newer-example";
  const attempts=[];
  const {q,input,list}=await app(t,sample,{saveVault:async(vault,revision)=>{
    attempts.push({vault,revision});
    if (revision==="v1") return {ok:false,stale:true,vault:next,revision:"v2"};
    return {ok:true,revision:"v3"};
  }},"v1");
  list()[0].click();await tick();q("#editEntryBtn").click();
  input("#aliasInput","旧版本编辑");q("#newEntryBtn").click();await tick();
  assert.equal(attempts.length,1);
  assert.equal(q("#newEntryBtn").textContent,"另存副本");
  assert.equal(q("#aliasInput").value,"旧版本编辑");
  q("#cancelEditBtn").click();await tick();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(q("#entryPasswordInput").value,"newer-example");
  q("#favoriteEntryBtn").click();await tick();
  assert.equal(attempts[1].revision,"v2");
  assert.equal(attempts[1].vault.entries[0].password,"newer-example");
});

async function recycleApp(t, deleted) {
  const view = await app(t, { ...sample, entries: [...sample.entries.slice(0, 3), ...deleted] });
  view.q("#settingsBtn").click();
  await tick();
  view.q("#openRecycleBinBtn").click();
  return view;
}

const archived = {
  id:"archive-1", site:"GitHub", alias:"旧项目", account:"private26@example.com",
  deletedFromFolderId:"work", deletedFromFolderName:"项目组", deletedAt:"2026-01-01",
  tags:"代码仓库", password:"password-only", notes:"notes-only", url:"https://url-only.example"
};

test("recycle search uses original folders, aliases and masked hints without indexing private fields", async t=>{
  const other = {...archived, id:"archive-2", account:"primary26@example.com", deletedFromFolderName:""};
  const {w,q,input,key,doc,calls}=await recycleApp(t,[archived,other]);
  const cards=()=>[...doc.querySelectorAll(".recycle-card")];
  const text=()=>q("#recycleBinList").textContent;
  assert.match(text(),/GitHub · 旧项目 · 01/);
  assert.match(text(),/GitHub · 旧项目 · 02/);
  assert.match(text(),/pr•••26@example.com/);
  assert.doesNotMatch(q("#recycleBinList").outerHTML,/private26|primary26|password-only|notes-only|url-only|archive-1/);
  key("body","f",{ctrlKey:true});
  assert.equal(doc.activeElement,q("#recycleSearch"));
  w.pinyinPro={pinyin:word=>word==="旧项目"?"jxm":word};
  input("#recycleSearch","ＧＩＴ jxm 工作 primary 仓库");
  assert.equal(cards().length,1);
  assert.match(text(),/旧项目 · 02/);
  assert.match(q("#recycleBinSummary").textContent,/找到 1 条，共 2 条/);
  assert.equal(q("#searchInput").value,"");
  assert(q("#emptyRecycleBinBtn").disabled);
  q("#emptyRecycleBinBtn").click();
  assert(q("#confirmModal").classList.contains("hidden"));
  input("#recycleSearch","项目组");
  assert.match(text(),/旧项目 · 01/);
  for (const query of ["password-only","notes-only","url-only","正式发布"]) {
    input("#recycleSearch",query);
    assert.equal(cards().length,0);
    assert(!q("#recycleNoMatches").classList.contains("hidden"));
    assert(q("#recycleBinEmptyState").classList.contains("hidden"));
  }
  key("#recycleSearch","Escape");
  assert.equal(cards().length,2);
  assert.equal(q("#emptyRecycleBinBtn").disabled,false);
  assert.equal(calls.length,0);
});

test("recycle search commits IME once, pages over matches and keeps the right record on restore", async t=>{
  const deleted=Array.from({length:8},(_,i)=>({
    ...archived,id:"row"+i,deletedFromFolderName:"工作",alias:(i<6?"项目":"其他")+i,deletedAt:"2026-01-0"+(i+1)
  }));
  const {w,q,input,calls}=await recycleApp(t,deleted);
  const search=q("#recycleSearch");
  q("#recycleNextPageBtn").click();
  assert.equal(q("#recycleBinList").children.length,3);
  search.value="xiang";
  search.dispatchEvent(new w.InputEvent("input",{isComposing:true}));
  assert.equal(q("#recycleBinList").children.length,3);
  assert(q("#emptyRecycleBinBtn").disabled);
  search.value="项目";
  search.dispatchEvent(new w.CompositionEvent("compositionend"));
  assert.equal(q("#recycleBinList").children.length,5);
  assert.match(q("#recyclePaginationText").textContent,/1 \/ 2/);
  q("#recycleNextPageBtn").click();
  input("#recycleSearch","项目");
  assert.equal(q("#recycleBinList").children.length,1);
  assert.match(q(".recycle-card").textContent,/项目0/);
  q(".recycle-card .secondary-btn").click();
  await tick();
  assert.equal(search.value,"项目");
  assert(q("#recyclePagination").classList.contains("hidden"));
  assert.equal(q("#recycleBinList").children.length,5);
  const saved=calls.at(-1).entries.filter(e=>e.id.startsWith("row") && !e.deletedAt);
  assert.equal(saved.length,1);
  assert.equal(saved[0].id,"row0");
  assert.equal(saved[0].folderId,"work");
  assert.equal(saved[0].password,archived.password);
  q("#clearRecycleSearch").click();
  assert.equal(search.value,"");
  assert(!q("#recyclePagination").classList.contains("hidden"));
});

test("recycle deletion identifies the masked record and stale actions cannot touch a replacement", async t=>{
  const {q,input,events,calls}=await recycleApp(t,[archived]);
  const staleRestore=q(".recycle-card .secondary-btn");
  input("#recycleSearch","private");
  q(".recycle-card .danger-outline-btn").click();
  const message=q("#confirmModalMessage").textContent;
  assert.match(message,/GitHub · 旧项目/);
  assert.match(message,/pr•••26@example.com/);
  assert.match(message,/项目组/);
  assert.doesNotMatch(message,/private26|password-only|notes-only|url-only/);
  const replacement={...archived, alias:"同步后", account:"different@example.com"};
  events.update({vault:{entries:[replacement],settings:sample.settings}});
  assert(q("#confirmModal").classList.contains("hidden"));
  assert.equal(q("#confirmModalMessage").textContent,"");
  q("#confirmModalConfirmBtn").click();
  staleRestore.click();
  await tick();
  assert.equal(calls.length,0);
  assert(!q("#recycleNoMatches").classList.contains("hidden"));
  input("#recycleSearch","同步后");
  q(".recycle-card .danger-outline-btn").click();
  q("#confirmModalConfirmBtn").click();
  await tick();
  assert.equal(calls.length,1);
  assert.equal(calls[0].entries.length,0);
  assert(!q("#recycleBinEmptyState").classList.contains("hidden"));
  assert(q("#recycleNoMatches").classList.contains("hidden"));
});

test("a recycle bin refresh cancels pending bulk deletion, even when the visible count is unchanged", async t=>{
  const {q,events,calls}=await recycleApp(t,[archived]);
  q("#emptyRecycleBinBtn").click();
  assert(!q("#confirmModal").classList.contains("hidden"));
  events.update({vault:sample});
  assert(q("#confirmModal").classList.contains("hidden"));
  q("#confirmModalConfirmBtn").click();
  await tick();
  assert.equal(calls.length,0);
  assert.match(q(".recycle-card").textContent,/已删除/);
  q("#emptyRecycleBinBtn").click();
  q("#confirmModalConfirmBtn").click();
  await tick();
  assert.equal(calls.length,1);
  assert.deepEqual([...calls[0].entries.map(e=>e.id)],["build","dev","personal"]);
});

test("recycle search and deleted records are cleared when leaving settings or locking", async t=>{
  const {q,input,events}=await recycleApp(t,[archived]);
  for (const leave of [()=>q("#closeRecycleBinBtn").click(),()=>q("#settingsBtn").click(),()=>events.clear()]) {
    input("#recycleSearch","private26");
    assert(q(".recycle-card"));
    leave();
    await tick();
    assert.equal(q("#recycleSearch").value,"");
    assert.equal(q("#recycleBinList").children.length,0);
    if (q("#vaultScreen").classList.contains("hidden")) break;
    if (q("#settingsView").classList.contains("hidden")) {
      q("#settingsBtn").click();
      await tick();
    }
    q("#openRecycleBinBtn").click();
  }
});

test("failed changes to favorites and recycle bin cannot leak into a future save",async t=>{
  let ok=false;
  const writes=[];
  const {q,list,w}=await app(t,sample,{saveVault:async data=>{writes.push(data);return {ok};}});
  list()[0].click();await tick();
  q("#favoriteEntryBtn").click();await tick();
  assert.equal(q("#favoriteEntryBtn").getAttribute("aria-pressed"),"false");
  q("#settingsBtn").click();await tick();
  q("#openRecycleBinBtn").click();await tick();
  q("#recycleBinList button").click();await tick();
  assert.equal(list().length,3);
  assert(q("#recycleBinList button"));
  q("#emptyRecycleBinBtn").click();q("#confirmModalConfirmBtn").click();await tick();
  assert(q("#recycleBinList button"));
  q("#clearAllEntriesBtn").click();q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(list().length,3);
  ok=true;
  q("#copyConfirmSetting").dispatchEvent(new w.Event("change"));await tick();
  const last=writes.at(-1);
  assert.equal(last.settings.customField,"keep-me");
  assert.equal(last.entries.length,4);
  assert.equal(last.entries.filter(e=>e.deletedAt).length,1);
  assert.equal(last.entries[0].favorite,false);
});

test("two desktop sessions resolve through the UI, converge, and can edit after reboot",async t=>{
  const {diverge,sync}=require("./webdav-harness");
  const {local,peer,server,l,r}=await diverge(t);
  const before=server.puts;
  await local.lock();
  const start=await local.unlock();
  const {q,input}=await app(t,start.vault,desktopApi(local),start.revision);
  assert.equal(q("#topSyncText").textContent,"3 条待处理");
  assert.equal(server.puts,before);
  q("#topSyncStatus").click();q("#syncAction").click();
  for (const side of ["local","remote","remote"]) {
    assert(q("#conflictDialog").open);
    assert.doesNotMatch(q("#conflictDialog").innerHTML,/private-local|private-remote|secret-remote-notes/);
    q('[data-side="'+side+'"]').click();
    q("#conflictNext").click();
  }
  assert.equal(server.puts,before);
  assert.doesNotMatch(q("#choiceList").innerHTML,/private-local|private-remote|secret-remote-notes/);
  q("#conflictApply").click();
  await tick();await tick();
  assert.equal(q("#topSyncText").textContent,"已同步");
  assert.equal(server.puts,before+1);
  assert.doesNotMatch(server.body,/private-local|private-remote|secret-remote-notes/);
  q('[data-entry="demo-id-1"]').click();await tick();
  assert.equal(q("#entryPasswordInput").value,l.entries[0].password);
  assert.equal(q("#detailModeLabel").textContent,r.settings.folders[0].name);
  q("#editEntryBtn").click();
  input("#aliasInput","reviewed");
  q("#newEntryBtn").click();await tick();await tick();
  assert.equal(q("#topSyncText").textContent,"已同步");
  const result=await sync(peer);
  assert.equal(result.ok,true);
  assert.equal(result.vault.entries[0].alias,"reviewed");
  assert.equal(result.vault.entries[0].password,l.entries[0].password);
  assert.equal(result.vault.entries[1].notes,r.entries[1].notes);
  assert(!result.vault.entries[1].deletedAt);
  await local.lock();
  const reopened=await local.unlock();
  assert.equal(reopened.vault.entries[0].alias,"reviewed");
  assert.equal(reopened.vault.entries[1].notes,r.entries[1].notes);
});

test("a narrower query clears the old detail and pending actions until an explicit choice",async t=>{
  const copies=[];
  const {w,q,list,input,key,calls}=await app(t,sample,{copyText:async text=>copies.push(text)});
  list()[0].click(); await tick();
  q("#toggleReadPassword").click();
  q("#copyPassword").click();
  input("#searchInput","日常");
  assert.equal(list().length,1);
  assert(q("#readView").classList.contains("hidden"));
  assert(!q("#emptyDetailState").classList.contains("hidden"));
  assert.doesNotMatch(q("#readView").textContent,/release63|exact example/);
  assert.equal(q("#entryPasswordInput").value,"");
  q("#copyPassword").click(); await tick();
  assert.deepEqual(copies,[]);
  key("#searchInput","Enter",{isComposing:true});
  assert(q("#readView").classList.contains("hidden"));
  key("#searchInput","Enter"); await tick();
  assert.equal(q("#accountValue").textContent,sample.entries[1].account);
  assert.equal(q("#passwordValue").textContent,"未填写");
  assert(q("#copyPassword").disabled && q("#toggleReadPassword").disabled);
  assert(q('[data-copy-field="url"]').disabled);
  q("#folderScope").value="-";
  q("#folderScope").dispatchEvent(new w.Event("change"));
  assert(q("#readView").classList.contains("hidden"));
  q("#returnToEntry").click(); await tick();
  assert.equal(q("#accountValue").textContent,sample.entries[1].account);
  assert.equal(calls.length,0);
});

test("losing the window masks secrets and disarms confirmation without discarding edits",async t=>{
  const copies=[];
  const {q,w,list,input,doc}=await app(t,sample,{copyText:async text=>copies.push(text)});
  list()[0].click(); await tick();
  q("#toggleReadPassword").click();
  q("#copyPassword").click();
  w.dispatchEvent(new w.Event("blur"));
  assert.match(q("#passwordValue").textContent,/^•+$/);
  q("#copyPassword").click(); await tick();
  assert.deepEqual(copies,[]);
  q("#editEntryBtn").click();
  input("#entryPasswordInput","unsaved test");
  q("#toggleEntryPassword").click();
  Object.defineProperty(doc,"hidden",{value:true});
  doc.dispatchEvent(new w.Event("visibilitychange"));
  assert.equal(q("#entryPasswordInput").type,"password");
  assert.equal(q("#entryPasswordInput").value,"unsaved test");
});

test("last tag, IME and folder belong to the draft even while browsing or synchronizing",async t=>{
  const {q,w,key,input,calls,events}=await app(t);
  q("#folderScope").value="f:work";
  q("#folderScope").dispatchEvent(new w.Event("change"));
  q("#newEntryBtn").click();
  input("#siteInput","样例");
  q("#clearSearch").click();
  assert.equal(q("#entryFolder").value,"work");
  q("#tagsInput").value="最后 标签";
  q("#tagsInput").dispatchEvent(new w.InputEvent("input",{isComposing:true}));
  key("#tagsInput","Enter",{isComposing:true});
  assert.equal(q("#tagsInput").value,"最后 标签");
  assert.equal(q("#tagPreview").children.length,0);
  q("#tagsInput").dispatchEvent(new w.Event("compositionend"));
  input("#tagsInput","保留");
  events.update({vault:structuredClone(sample)});
  assert.equal(q("#entryFolder").value,"work");
  q("#tagsInput").dispatchEvent(new w.Event("blur"));
  key("#tagsInput","s",{ctrlKey:true}); await tick();
  assert.equal(calls.length,1);
  assert.equal(calls[0].entries[0].tags,"最后 / 标签 / 保留");
  assert.equal(calls[0].entries[0].folderId,"work");
});

test("a pending tag and a folder change both require consent to discard",async t=>{
  const {q,input,list,key,calls}=await app(t);
  list()[0].click();await tick();
  q("#editEntryBtn").click();
  input("#tagsInput","保留");
  q("#cancelEditBtn").click();
  assert(!q("#confirmModal").classList.contains("hidden"));
  q("#confirmModalCancelBtn").click(); await tick();
  assert.equal(q("#tagsInput").value,"保留");
  input("#tagsInput","");
  q("#entryFolder").value="";
  key("#aliasInput","Escape");
  assert(!q("#confirmModal").classList.contains("hidden"));
  q("#confirmModalConfirmBtn").click(); await tick();
  assert(!q("#readView").classList.contains("hidden"));
  assert.equal(q("#entryFolder").value,"work");
  assert.equal(calls.length,0);
});

test("the window close request asks before discarding and never carries draft values to the host",async t=>{
  const actions=[];
  let request;
  const {q,input,events}=await app(t,sample,{
    setEditorOpen:open=>actions.push(open),onRequestClose:callback=>{request=callback;},
    confirmExit:id=>actions.push(id)
  });
  q("#newEntryBtn").click();
  input("#entryPasswordInput","unsaved test");
  request("first");
  q("#confirmModalCancelBtn").click();await tick();
  assert.equal(q("#entryPasswordInput").value,"unsaved test");
  assert.deepEqual(actions,[true]);
  request("second");
  q("#confirmModalConfirmBtn").click();await tick();
  assert.deepEqual(actions,[true,"second"]);
  request("third");
  events.clear();
  q("#confirmModalConfirmBtn").click();await tick();
  assert(!actions.includes("third"));
});

test("generator meets site rules, validates the range and only copies a confirmed current candidate",async t=>{
  const copies=[];
  const {q,input,list,w,doc}=await app(t,sample,{copyText:async value=>copies.push(value)});
  list()[0].click();await tick();
  q("#editEntryBtn").click();
  q("#generatePasswordBtn").click();
  const result=()=>q("#passwordCandidate").value;
  input("#lengthSlider","24");
  assert.equal(result().length,24);
  for (const re of [/[A-Z]/,/[a-z]/,/[2-9]/,/[^a-zA-Z0-9]/]) assert.match(result(),re);
  assert.doesNotMatch(result(),/[0Oo1Il]/);
  q('[data-category="symbols"]').click();
  assert.match(result(),/^[a-zA-Z0-9]{24}$/);
  input("#lengthNumber","7");
  assert.equal(result(),"");
  assert(q("#useCandidate").disabled && q("#copyCandidate").disabled);
  input("#lengthNumber","12");
  q("#copyCandidate").click();
  assert.equal(copies.length,0);
  q("#randomPin").click();
  assert.match(result(),/^\d{6}$/);
  q("#copyCandidate").click();
  assert.equal(copies.length,0);
  w.dispatchEvent(new w.Event("blur"));
  input("#lengthNumber","4");
  assert.match(result(),/^\d{4}$/);
  q("#copyCandidate").click();q("#copyCandidate").click();await tick();
  assert.deepEqual(copies,[result()]);
  assert.equal(q("#entryPasswordInput").value,sample.entries[0].password);
  q("#randomPassword").click();
  assert.match(result(),/^[a-zA-Z0-9]{12}$/);
  for(const option of doc.querySelectorAll("[data-category]:checked")) option.click();
  assert(q("#useCandidate").disabled);
  assert.equal(result(),"");
  q('[data-category="digits"]').click();
  assert.match(result(),/^[2-9]{12}$/);
  q("#cancelCandidate").click();
  assert.equal(q("#entryPasswordInput").value,sample.entries[0].password);
});

test("a generated password stays masked and separate until adopted and is erased on lock",async t=>{
  const {q,list,events,w}=await app(t);
  list()[0].click(); await tick();
  q("#editEntryBtn").click();
  q("#generatePasswordBtn").click();
  assert.equal(q("#entryPasswordInput").value,sample.entries[0].password);
  assert.equal(q("#passwordCandidate").type,"password");
  q("#showCandidate").click();
  assert.equal(q("#passwordCandidate").type,"text");
  w.dispatchEvent(new w.Event("blur"));
  assert.equal(q("#passwordCandidate").type,"password");
  q("#cancelCandidate").click();
  assert.equal(q("#passwordCandidate").value,"");
  assert.equal(q("#entryPasswordInput").value,sample.entries[0].password);
  q("#generatePasswordBtn").click();
  q("#regenerateCandidate").click();
  const generated=q("#passwordCandidate").value;
  assert(generated.length>=12);
  q("#useCandidate").click();
  assert.equal(q("#entryPasswordInput").value,generated);
  assert.equal(q("#entryPasswordInput").type,"password");
  q("#generatePasswordBtn").click();
  events.clear();
  assert.equal(q("#passwordCandidate").value,"");
  assert(!q("#generatorDialog").open);
});

test("an Android deletion with only folderId restores to the original folder, with a visible fallback",async t=>{
  const oldAndroid={...archived,folderId:"work",deletedFromFolderId:"",deletedFromFolderName:""};
  const {q,calls,input}=await recycleApp(t,[oldAndroid,{...archived,id:"lost",alias:"已搬迁",deletedFromFolderId:"gone"}]);
  input("#recycleSearch","工作");
  assert.match(q(".recycle-card").textContent,/工作/);
  q(".recycle-card-actions button").click(); await tick();
  assert.equal(calls[0].entries.find(e=>e.id===oldAndroid.id).folderId,"work");
  input("#recycleSearch","已搬迁");
  assert.match(q(".recycle-card").textContent,/恢复到未分组/);
  q(".restore-target").click();
  assert.equal(q(".recycle-card select").value,"");
  q(".recycle-card select").value="work";
  assert.doesNotMatch(q(".recycle-card-main p:last-of-type").textContent,/恢复到未分组/);
  assert.equal(q(".recycle-card select").selectedOptions[0].textContent,"工作");
  q(".recycle-card-actions button").click();await tick();
  const recovered=calls[1].entries.find(e=>e.id==="lost");
  assert.equal(recovered.folderId,"work");
  assert.equal(recovered.deletedAt,"");
  assert.equal(recovered.deletedFromFolderId,"");
});

test("custom lock and clipboard durations survive unrelated edits and a new password can default to 64",async t=>{
  const data=structuredClone(sample);
  Object.assign(data.settings,{autoLockMinutes:2,clipboardClearSeconds:15,passwordLength:48});
  const {q,w,calls,events}=await app(t,data);
  q("#settingsBtn").click();await tick();
  assert.equal(q("#autoLockMinutes").value,"2");
  assert.equal(q("#clipboardClearSeconds").value,"15");
  assert.equal(q("#clipboardClearSeconds option:checked").textContent,"15 秒");
  assert.equal(q("#passwordLengthSetting").value,"48");
  const change=async control=>{q(control).dispatchEvent(new w.Event("change"));await tick();};
  q("#copyConfirmSetting").checked=false;
  await change("#copyConfirmSetting");
  assert.equal(calls[0].settings.autoLockMinutes,2);
  assert.equal(calls[0].settings.clipboardClearSeconds,15);
  assert.equal(calls[0].settings.copyConfirm,false);
  assert.equal(calls[0].settings.passwordLength,48);
  q("#passwordLengthSetting").value="65";
  await change("#passwordLengthSetting");
  assert.equal(q("#passwordLengthSetting").value,"48");
  assert.equal(calls.length,1);
  q("#passwordLengthSetting").value="64";
  await change("#passwordLengthSetting");
  assert.equal(calls[1].settings.passwordLength,64);
  q("#settingsBtn").click();await tick();
  q("#newEntryBtn").click();q("#generatePasswordBtn").click();
  assert.equal(q("#passwordCandidate").value.length,64);
  q("#cancelCandidate").click();
  q("#cancelEditBtn").click();await tick();
  Object.assign(data.settings,{autoLockMinutes:0,clipboardClearSeconds:0});
  events.update({vault:data});
  assert.equal(q("#autoLockMinutes").value,"0");
  assert.equal(q("#clipboardClearSeconds").value,"0");
  assert(!q("#clipboardClearSeconds [data-custom]"));
});

test("changing retention or moving the entire vault requires a current, count-specific decision",async t=>{
  const {q,events,w,calls}=await app(t);
  q("#settingsBtn").click();await tick();
  q('[data-settings-section="backup"]').click();
  const expire=()=>{
    q("#recycleRetentionSetting").value="1d";
    q("#recycleRetentionSetting").dispatchEvent(new w.Event("change"));
  };
  expire();
  assert.match(q("#confirmModalMessage").textContent,/彻底删除.*1 条/);
  q("#confirmModalCancelBtn").click(); await tick();
  assert.equal(q("#recycleRetentionSetting").value,"off");
  assert.equal(calls.length,0);
  q("#clearAllEntriesBtn").click();
  assert.match(q("#confirmModalMessage").textContent,/全部 3 条/);
  events.update({vault:structuredClone(sample)});
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(calls.length,0);
  expire();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(calls[0].entries.length,3);
  assert.equal(calls[0].settings.recycleRetention,"1d");
  q("#clearAllEntriesBtn").click();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(calls[1].entries.filter(e=>e.deletedAt).length,3);
  assert(!q("#quickImport").closest(".hidden"));
});

test("a new data key is private until the user explicitly reveals or copies the draft and approves saving",async t=>{
  const copies=[],saved=[];
  const status={supported:true,remembered:false,sessionActive:false};
  const {q,w,events,input}=await app(t,sample,{
    getDataKeyStatus:async()=>status, generateDataKey:async()=>({ok:true,dataKey:"example-draft",status}),
    copyText:async text=>copies.push(text),
    saveDataKey:async(value,remember)=>{
      saved.push([value,remember]);
      return {ok:true,status:{...status,remembered:true,sessionActive:true,required:true}};
    }
  });
  q("#settingsBtn").click();await tick();
  q('[data-settings-section="data-key"]').click();
  assert(q("#copyDraftKey").disabled);
  q("#generateDataKeyBtn").click();await tick();
  assert.equal(q("#dataKeyInput").value,"example-draft");
  assert.equal(q("#dataKeyInput").type,"password");
  q("#showDraftKey").click();
  assert.equal(q("#dataKeyInput").type,"text");
  q("#copyDraftKey").click();
  w.dispatchEvent(new w.Event("blur"));
  assert.equal(q("#dataKeyInput").type,"password");
  q("#copyDraftKey").click();
  assert.equal(copies.length,0);
  input("#dataKeyInput","new-draft");
  q("#copyDraftKey").click();
  assert.equal(copies.length,0);
  q("#copyDraftKey").click();await tick();
  assert.deepEqual(copies,["new-draft"]);
  q("#generateDataKeyBtn").click();
  q("#confirmModalCancelBtn").click();await tick();
  assert.equal(q("#dataKeyInput").value,"new-draft");
  q("#rememberDataKeySetting").click();
  q("#saveDataKeyBtn").click();
  assert.doesNotMatch(q("#confirmModal").outerHTML,/new-draft/);
  q("#confirmModalCancelBtn").click();await tick();
  assert.equal(saved.length,0);
  q("#saveDataKeyBtn").click();q("#confirmModalConfirmBtn").click();await tick();
  assert.deepEqual(saved,[["new-draft",true]]);
  assert(q("#copyDraftKey").disabled);
  assert.notEqual(q("#dataKeyInput").value,"new-draft");
  events.clear();
  assert.equal(q("#dataKeyInput").value,"");
});

test("unlock checks stay quiet, with recovery reachable from an empty vault and settings", async t=>{
  const {q}=await app(t,{entries:[]});
  assert(q("#toast").classList.contains("hidden"));
  assert(!q("#quickImport").closest(".hidden"));
  q("#settingsBtn").click();await tick();
  q('[data-settings-section="backup"]').click();
  assert(!q("#importVaultBtn").closest(".hidden"));
  assert.match(q("#changePasswordModal").textContent,/先备份/);
  assert.doesNotMatch(q("#changePasswordModal").textContent,/不会自动备份/);
});

test("add a sibling from either menu reuses the site and group without duplicating account details",async t=>{
  const data=structuredClone(sample);
  Object.assign(data.entries[0],{url:"https://u:p@example.test/login?user=me#secret",notes:"private",favorite:true,pinned:true,priority:"red"});
  const {q,doc,calls,input,key}=await app(t,data);
  q('[data-entry="build"]').click();await tick();
  q("#switchAccountBtn").click();
  q("#addPeer").click();await tick();
  assert(!q("#accountDialog").open);
  assert.equal(doc.activeElement.id,"aliasInput");
  assert.equal(q("#editTitle").textContent,"新增同站账号");
  assert.equal(q("#siteInput").value,"GitHub");
  assert.equal(q("#entryFolder").value,"work");
  assert.equal(q("#urlInput").value,"https://example.test/login");
  for(const selector of ["#accountInput","#entryPasswordInput","#aliasInput","#notesInput","#tagsInput"]) {
    assert.equal(q(selector).value,"");
  }
  assert.equal(q("#tagPreview").textContent,"");
  q("#cancelEditBtn").click();await tick();
  assert.equal(q("#siteValue").textContent,"GitHub · 正式发布");
  assert.equal(calls.length,0);
  q("#moreEntryBtn").click();q("#addSiteAccount").click();
  input("#aliasInput","新用途");
  input("#accountInput","newuser");
  input("#entryPasswordInput","newpassword");
  key("#entryPasswordInput","s",{ctrlKey:true});await tick();
  assert.equal(calls.length,1);
  const sibling=calls[0].entries.find(e=>e.alias==="新用途");
  const original=calls[0].entries.find(e=>e.id==="build");
  assert.notEqual(sibling.id,original.id);
  assert.equal(sibling.folderId,"work");
  assert.equal(sibling.account,"newuser");
  assert.equal(sibling.password,"newpassword");
  assert(!sibling.favorite && !sibling.pinned && !sibling.notes && !sibling.tags);
  assert.equal(original.password,sample.entries[0].password);
  assert.equal(original.url,data.entries[0].url);
  assert.equal(q("#siblingCount").textContent,"4");
});

test("cancel a new record returns to the previous account unless it was removed", async t=>{
  const {q,events}=await app(t);
  q('[data-entry="build"]').click();await tick();
  q("#newEntryBtn").click();
  q("#cancelEditBtn").click();await tick();
  assert.equal(q("#siteValue").textContent,"GitHub · 正式发布");
  q("#addSiteAccount").click();
  const next=structuredClone(sample);
  next.entries[0].deletedAt="2026-07-01";
  events.update({vault:next});
  q("#cancelEditBtn").click();await tick();
  assert.equal(q("#siteValue").textContent,"-");
  assert.equal(q("#accountValue").textContent,"-");
});

test("empty credentials have a direct add action with the matching editor focus",async t=>{
  const data=structuredClone(sample);
  data.entries[1].account="";
  const {q,list,doc,key,calls}=await app(t,data);
  q('[data-entry="dev"]').click();await tick();
  for (const [field,id] of [["password","entryPasswordInput"],["url","urlInput"],["account","accountInput"]]) {
    const button=q('[data-fill="'+field+'"]');
    assert(!button.classList.contains("hidden"));
    button.click();await tick();
    assert.equal(doc.activeElement.id,id);
    q("#cancelEditBtn").click();await tick();
    assert.equal(q("#siteValue").textContent,"GitHub · 日常开发");
  }
  list()[0].click();await tick();
  assert(q('[data-fill="password"]').classList.contains("hidden"));
  key("#searchInput","e",{ctrlKey:true});
  assert(q("#editView").classList.contains("hidden"));
  key("body","e",{ctrlKey:true});
  assert.equal(doc.activeElement.id,"siteInput");
  assert.equal(calls.length,0);
});

test("draft copy reads current input without saving, revealing or retaining a stale confirmation",async t=>{
  const copies=[];
  const {q,w,calls,input,events}=await app(t,sample,{copyText:async value=>copies.push(value)});
  q("#newEntryBtn").click();await tick();
  const password=q('[data-draft-copy="password"]'), account=q('[data-draft-copy="account"]');
  assert(account.disabled && password.disabled);
  input("#accountInput","test-user");
  account.click();account.click();await tick();
  assert(account.classList.contains("copied"));
  input("#entryPasswordInput","old");
  password.click();
  assert(password.classList.contains("armed"));
  input("#entryPasswordInput","  new password  ");
  password.click();
  assert.deepEqual(copies,["test-user"]);
  w.dispatchEvent(new w.Event("blur"));
  password.click();
  assert.equal(copies.length,1);
  password.click();await tick();
  assert.equal(copies[1],"  new password  ");
  assert.equal(q("#entryPasswordInput").type,"password");
  assert(!q("#editView").innerHTML.includes("new password"));
  password.click();
  q("#generatePasswordBtn").click();
  const next=q("#passwordCandidate").value;
  q("#useCandidate").click();
  password.click();
  assert.equal(copies.length,2);
  password.click();await tick();
  assert.equal(copies[2],next);
  assert.equal(calls.length,0);
  events.clear();
  password.click();password.click();await tick();
  assert.equal(copies.length,3);
  assert.equal(q("#copyAnnouncement").textContent,"");
});

test("clear clipboard survives switching windows, tracks quick copies and cannot wipe newer feedback",async t=>{
  const copies=[], clears=[];
  const pending=Promise.withResolvers();
  let report;
  const {q,w,events,list}=await app(t,sample,{
    copyText:async (value,id)=>{copies.push(id);return true;},
    clearCopiedText:async id=>{clears.push(id);return clears.length===1 ? pending.promise : clears.length===2 ? null : false;},
    onClipboardStatus:fn=>{report=fn;}
  });
  const clear=q("#clearClipboardNow"),password=q("#copyPassword");
  const copy=async button=>{button.click();button.click();await tick();};
  assert(clear.classList.contains("hidden"));
  list()[0].click();await tick();
  await copy(password);
  w.dispatchEvent(new w.Event("blur"));
  assert(!clear.classList.contains("hidden"));
  clear.click();
  assert(clear.disabled);
  await copy(q('[data-entry="dev"] [data-quick-copy=account]'));
  pending.resolve(true);
  await tick();
  assert.deepEqual(clears,[copies[0]]);
  assert(!clear.disabled && !clear.classList.contains("hidden"));
  report({id:copies[0],cleared:true});
  assert(!clear.classList.contains("hidden"));
  clear.click();await tick();
  assert(!clear.disabled && !clear.classList.contains("hidden"));
  clear.click();await tick();
  assert.deepEqual(clears,[copies[0],copies[1],copies[1]]);
  assert.match(q("#toast").textContent,/保留新内容/);
  assert(clear.classList.contains("hidden"));
  await copy(password);
  report({id:copies[2],cleared:true});
  assert(clear.classList.contains("hidden"));
  await copy(password);
  events.clear();
  assert(clear.classList.contains("hidden"));
});

test("copy feedback follows the field, confirmation preference and actual clipboard ownership",async t=>{
  const copies=[];
  let onCleared;
  const {q,w,list,events}=await app(t,sample,{
    copyText:async (text,id)=>{copies.push({text,id});return true;},
    onClipboardStatus:fn=>{onCleared=fn;}
  });
  list()[0].click();await tick();
  const account=q('[data-copy-field="account"]'), password=q("#copyPassword");
  assert.match(password.getAttribute("aria-label"),/正式发布/);
  password.click();
  assert.match(password.textContent,/确认复制/);
  assert(!q("#toast").textContent.includes("再次点击"));
  account.click();
  assert.match(password.textContent,/复制密码/);
  assert.equal(copies.length,0);
  account.click();await tick();
  assert.equal(copies[0].text,sample.entries[0].account);
  assert.match(q("#copyFeedback").textContent,/5 秒/);
  password.click();password.click();await tick();
  assert.equal(copies[1].text,sample.entries[0].password);
  assert.notEqual(copies[0].id,copies[1].id);
  onCleared({id:copies[0].id,cleared:true});
  assert.doesNotMatch(q("#copyFeedback").textContent,/已清/);
  onCleared({id:copies[1].id,cleared:false});
  assert.doesNotMatch(q("#copyFeedback").textContent,/已清/);
  password.click();password.click();await tick();
  onCleared({id:copies[2].id,cleared:true});
  assert.match(q("#copyFeedback").textContent,/已清/);
  events.clear();
  assert.equal(q("#copyFeedback").textContent,"");
  assert.doesNotMatch(password.outerHTML,/正式发布/);
  w.dispatchEvent(new w.Event("blur"));
});

test("a unique or keyboard-highlighted result is immediately usable without opening its private fields",async t=>{
  const copies=[];
  const {q,key,input,events}=await app(t,sample,{copyText:async value=>copies.push(value)});
  input("#searchInput","正式发布");
  q("#searchInput").focus();
  const preview=q("#searchPreview");
  assert(!preview.classList.contains("hidden"));
  assert.doesNotMatch(preview.outerHTML,/release63|exact example/);
  assert.equal(q("#accountValue").textContent,"-");
  for(let i=0;i<2;i++) key("#searchInput","p",{ctrlKey:true,shiftKey:true});
  await tick();
  assert.deepEqual(copies,[sample.entries[0].password]);
  input("#searchInput","GitHub");
  assert(!preview.textContent);
  key("#searchInput","ArrowDown");
  const stale=q("#searchPreview [data-quick-copy=account]");
  stale.click();
  key("#searchInput","ArrowDown");
  assert.match(preview.textContent,/日常开发/);
  stale.click();stale.click();
  const copy=q("#searchPreview [data-quick-copy=account]");
  copy.focus();
  copy.click();
  assert.equal(copies.length,1);
  copy.click();await tick();
  assert.equal(copies[1],sample.entries[1].account);
  q("#searchInput").focus();
  key("#searchInput","Enter");await tick();
  assert.equal(q("#siteValue").textContent,"GitHub · 日常开发");
  assert(!preview.textContent);
  events.clear();
  assert(!q("#searchPreview").textContent);
});

test("the idle pane stays clear after unlock, refresh and relock even with legacy home preferences",async t=>{
  const data=structuredClone(sample);
  data.entries[0].favorite=true;
  data.entries[1].pinned=true;
  data.entries[2].lastUsedAt="2026-01-01";
  data.entries[3].favorite=true;
  for (const preference of ["useful","favorites","simple"]) {
    const {q,events,input,list,calls}=await app(t,data,{},undefined,{"next-ui-home":preference});
    const checkHome=()=>{
      assert.equal(q("#quickShelf, #homeChoice"),null);
      assert(q("#emptyDetailState").classList.contains("resting"));
      assert.equal(q("#emptyTitle").textContent,"Coco_Dense");
      assert.equal(q("#welcomeAppIcon").getAttribute("src"),"../../assets/app-icon.png");
      assert.equal(q("#emptyHint").textContent,"");
      assert(q("#searchPreview").classList.contains("hidden"));
      assert.equal(q("#searchPreview").childElementCount,0);
      assert.doesNotMatch(q("#emptyDetailState").outerHTML,/快速取用|GitHub|正式发布|日常开发|个人开源|exact example/);
      assert.equal(list().length,3);
    };
    checkHome();
    events.update({vault:structuredClone(data)});
    await tick();checkHome();
    input("#searchInput","正式发布");
    assert.match(q("#searchPreview").textContent,/正式发布/);
    q("#clearSearch").click();
    checkHome();
    input("#searchInput","个人开源");
    events.clear();
    assert.equal(q("#searchPreview").childElementCount,0);
    events.show({vault:structuredClone(data)});
    await tick();checkHome();
    assert.equal(calls.length,0);
  }
});

test("the search preview only opens the current match and never shares copy confirmation with a list row",async t=>{
  const copies=[];
  const {q,input,doc}=await app(t,sample,{copyText:async text=>copies.push(text)});
  input("#searchInput","正式发布");
  const first=q("#searchPreview [data-quick-copy=password]");
  const stale=q("#searchPreview .match-entry");
  first.click();
  q('[data-entry="build"] [data-quick-copy=password]').click();
  assert(!first.classList.contains("armed"));
  first.click();
  assert.deepEqual(copies,[]);
  first.click();await tick();
  assert.deepEqual(copies,[sample.entries[0].password]);
  assert(first.classList.contains("copied"));
  input("#searchInput","日常开发");
  first.click();first.click();stale.click();await tick();
  assert.equal(copies.length,1);
  assert.equal(q("#accountValue").textContent,"-");
  q("#openMatch").click();await tick();
  assert.equal(q("#accountValue").textContent,sample.entries[1].account);
  assert.equal(doc.activeElement.dataset.entry,"dev");
  assert.equal(q("#searchPreview").childElementCount,0);
});

test("list copy stays on its row, supports keyboard, cancels on a changed result, and preserves detail",async t=>{
  const data=structuredClone(sample);
  const copies=[];
  const {q,w,doc,list,input,key,events}=await app(t,data,{copyText:async text=>copies.push(text)});
  list()[1].click();await tick();
  const row=q('[data-entry="build"]');
  row.focus();
  key(":focus","ArrowRight");
  assert.equal(doc.activeElement.dataset.quickCopy,"account");
  const action=doc.activeElement;
  action.click();action.click();await tick();
  assert.equal(q("#accountValue").textContent,data.entries[1].account);
  assert.equal(doc.activeElement,action);
  assert.equal(list()[0],row);
  assert.deepEqual(copies,[data.entries[0].account]);
  const hotkey=()=>key(":focus","p",{ctrlKey:true,shiftKey:true});
  hotkey();w.dispatchEvent(new w.Event("blur"));
  hotkey();assert.equal(copies.length,1);
  hotkey();await tick();
  assert.equal(copies[1],data.entries[0].password);
  assert.equal(q("#accountValue").textContent,data.entries[1].account);
  assert(!row.outerHTML.includes(data.entries[0].password));
  input("#searchInput","正式");
  q("#searchInput").focus();
  key("#searchInput","ArrowDown");
  hotkey();
  input("#searchInput","正式发布");
  key("#searchInput","ArrowDown");
  hotkey();
  assert.equal(copies.length,2);
  events.clear();
  row.querySelector("[data-quick-copy=account]").click();
  assert.equal(copies.length,2);
  assert.equal(q("#quickCopyInfo").textContent,"");
});

test("saving a purpose keeps filters and only the dedicated continue action advances",async t=>{
  const data=structuredClone(sample);
  data.entries=Array.from({length:10},(_,index)=>({
    id:"work"+index, site:"GitHub", folderId:"work", account:"tester"+index+"@example.com"
  }));
  const {q,input,doc,list,calls,key}=await app(t,data);
  q('[data-view="待补用途"]').click();
  input("#searchInput","GitHub");
  list()[0].click();await tick();
  q("#editEntryBtn").click();
  input("#aliasInput","测试 0");
  q("#newEntryBtn").click();await tick();
  assert(!q("#readView").classList.contains("hidden"));
  assert.equal(q("#searchInput").value,"GitHub");
  assert.equal(q("#matchCount").textContent,"9 条");
  assert(!q("#locateActive").classList.contains("hidden"));
  list()[0].click();await tick();q("#editEntryBtn").click();
  assert.equal(doc.activeElement,q("#aliasInput"));
  q("#saveContinueBtn").click();await tick();
  assert.equal(calls.length,1);
  for(let i=1;i<10;i++){
    assert(!q("#saveContinueBtn").classList.contains("hidden"));
    assert.equal(q("#accountInput").value,data.entries[i].account);
    input("#aliasInput","测试 "+i);
    if(i===2) key("#aliasInput","s",{ctrlKey:true,shiftKey:true});
    else q("#saveContinueBtn").click();
    await tick();
    if(i<9) assert.equal(doc.activeElement,q("#aliasInput"));
    assert.equal(q('[data-view="待补用途"]').getAttribute("aria-pressed"),"true");
  }
  assert.equal(calls.length,10);
  assert.equal(q("#matchCount").textContent,"0 条");
  assert.equal(q("#searchInput").value,"GitHub");
  assert(calls.at(-1).entries.every((e,i)=>e.alias==="测试 "+i));
  assert.match(q("#toast").textContent,/已完成/);
});

test("purpose organizer can start in a folded list and skip with no write or loss of a draft",async t=>{
  const data=structuredClone(sample);
  data.entries=[
    {id:"first",site:"A",account:"a1"},
    {id:"second",site:"A",account:"a2"},
    {id:"third",site:"B",account:"b1"},
    {id:"fourth",site:"B",account:"b2"}
  ];
  const {q,w,doc,input,list,calls}=await app(t,data);
  q("#listGrouping").value="sites";
  q("#listGrouping").dispatchEvent(new w.Event("change"));
  q('[data-view="待补用途"]').click();
  for (const title of ["A","B"]) {
    [...doc.querySelectorAll(".site-heading")].find(el=>el.querySelector("strong").textContent===title).click();
  }
  assert.equal(list().length,0);
  assert.match(q("#emptyTitle").textContent,/4 条/);
  q("#startAliases").click();
  assert.equal(doc.activeElement,q("#aliasInput"));
  assert.equal(q("#accountInput").value,"a1");
  input("#aliasInput","尚未核对");
  q("#skipAlias").click();
  assert(q("#confirmModal").open);
  q("#confirmModalCancelBtn").click();await tick();
  assert.equal(q("#aliasInput").value,"尚未核对");
  q("#skipAlias").click();
  q("#confirmModalConfirmBtn").click();await tick();
  assert.equal(q("#accountInput").value,"a2");
  assert.equal(q("#aliasInput").value,"");
  assert.equal(calls.length,0);
  input("#aliasInput","工作");
  q("#saveContinueBtn").click();await tick();
  assert.equal(q("#accountInput").value,"a1");
  input("#aliasInput","个人");
  q("#saveContinueBtn").click();await tick();
  assert.equal(q("#accountInput").value,"b1");
  assert.equal(doc.activeElement,q("#aliasInput"));
  q("#skipAlias").click();await tick();
  assert.equal(q("#accountInput").value,"b2");
  assert.equal(calls.length,2);
  assert.match(q("#queueCount").textContent,/2 条/);
});

test("an incoming change never inherits a revealed password or an armed copy or delete",async t=>{
  const copies=[];
  const {q,list,calls,events}=await app(t,sample,{copyText:async text=>{copies.push(text);return true;}});
  list()[0].click(); await tick();
  q("#toggleReadPassword").click();
  assert.equal(q("#passwordValue").textContent,sample.entries[0].password);
  q("#deleteEntryBtn").click();
  q("#copyPassword").click();
  const remote=structuredClone(sample);
  remote.entries[0].password="new-demo-password";
  events.update({vault:remote,revision:"remote"});
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert.equal(q("#toggleReadPassword").getAttribute("aria-pressed"),"false");
  q("#copyPassword").click(); await tick();
  assert.deepEqual(copies,[]);
  q("#deleteEntryBtn").click(); await tick();
  assert.equal(calls.length,0);
});

test("an attempted deletion expires after leaving an account and coming back",async t=>{
  const {q,list,calls}=await app(t);
  list()[0].click(); await tick();
  q("#deleteEntryBtn").click();
  list()[1].click(); await tick();
  list()[0].click(); await tick();
  q("#deleteEntryBtn").click(); await tick();
  assert.equal(calls.length,0);
  q("#deleteEntryBtn").click(); await tick();
  assert.ok(calls[0].entries[0].deletedAt);
});

test("same site sections group nonadjacent names, fold independently and show purposes first",async t=>{
  const vault=structuredClone(sample);
  vault.entries[1].site="ＧｉｔＨｕｂ ";
  vault.entries.splice(1,0,{id:"des1",site:"Figma",alias:"设计协作"});
  vault.entries.push({id:"des2",site:"Figma",alias:"评审"},{id:"other",site:"GitHub Projects"});
  const {list,q,doc,key,input}=await app(t,vault);
  q('[data-view="同站"]').click();
  const headings=()=>[...doc.querySelectorAll(".site-heading")];
  assert.equal(headings().length,2);
  assert.deepEqual(list().map(e=>e.dataset.entry),["build","dev","personal","des1","des2"]);
  assert.equal(list()[0].querySelector("strong").textContent,"正式发布");
  headings()[0].click();
  assert.equal(headings()[0].getAttribute("aria-expanded"),"false");
  assert.deepEqual(list().map(e=>e.dataset.entry),["des1","des2"]);
  assert.equal(doc.activeElement,headings()[0]);
  input("#searchInput","日常开发");
  assert.equal(list()[0].dataset.entry,"dev");
  key("#searchInput","Enter");await tick();
  assert.equal(q("#accountValue").textContent,"normal18@example.com");
});

test("switcher reaches hidden siblings without leaving filters, cancels on lock and does not expose credentials",async t=>{
  const data=structuredClone(sample);
  data.entries[1].notes="confidentialmemo";
  data.entries[2].password="hiddenexample";
  data.entries.push({id:"other",site:"GitHub Projects",alias:"其他"});
  const {w,q,doc,input,key,events,list,calls}=await app(t,data);
  q("#folderScope").value="f:work";
  q("#folderScope").dispatchEvent(new w.Event("change"));
  input("#searchInput","正式");
  list()[0].click();await tick();
  q("#toggleReadPassword").click();
  assert.equal(q("#siblingCount").textContent,"3");
  q("#switchAccountBtn").click();
  assert.ok(q("#accountDialog").open);
  assert.equal(doc.activeElement,q("#peerSearch"));
  assert.match(q("#passwordValue").textContent,/^•+$/);
  assert.equal(doc.querySelectorAll("#peerChoices [role=option]").length,3);
  assert.doesNotMatch(q("#accountDialog").outerHTML,/hiddenexample|release63|normal18|confidentialmemo|已删除|其他/);
  for(const term of ["confidentialmemo","hiddenexample"]) {
    input("#peerSearch",term);
    assert.equal(q(".peer-option"),null);
  }
  input("#peerSearch","个人");
  key("#peerSearch","Enter",{isComposing:true});
  assert.ok(q("#accountDialog").open);
  key("#peerSearch","Enter");await tick();
  assert.equal(q("#accountValue").textContent,"name21@example.com");
  assert.equal(q("#folderScope").value,"f:work");
  assert.equal(q("#searchInput").value,"正式");
  assert.equal(list().length,1);
  assert.ok(!q("#locateActive").classList.contains("hidden"));
  assert.equal(q("#peerSearch").value,"");
  assert.equal(calls.length,0);
  q("#switchAccountBtn").click();
  q("#accountDialog").dispatchEvent(new w.Event("cancel",{cancelable:true}));
  assert.ok(!q("#accountDialog").open);
  assert.equal(q("#accountValue").textContent,"name21@example.com");
  q("#switchAccountBtn").click();input("#peerSearch","个人");
  events.update({vault:data});
  assert.ok(!q("#accountDialog").open);
  q("#switchAccountBtn").click();input("#peerSearch","日常开发");
  events.clear();
  assert.equal(q("#peerSearch").value,"");
  assert.equal(q("#siblingCount").textContent,"");
  assert.doesNotMatch(q("#accountDialog").outerHTML,/日常开发|GitHub|name21|正式发布/);
});

test("1000 siblings stay windowed, arrow selection wraps and first Enter requires intent",async t=>{
  const entries=Array.from({length:1000},(_,i)=>({id:"id"+i,site:"Site",alias:"用途"+i,account:"acc"+i}));
  const {q,list,key,doc}=await app(t,{entries});
  list()[0].click();await tick();q("#switchAccountBtn").click();
  assert.ok(doc.querySelectorAll(".peer-option").length<24);
  key("#peerSearch","Enter");assert.ok(q("#accountDialog").open);
  key("#peerSearch","ArrowUp");
  assert.match(q("#peerChoices .keyboard-target").textContent,/用途999/);
  key("#peerSearch","Enter");await tick();
  assert.equal(q("#accountValue").textContent,"acc999");
  assert.equal(q("#vaultList").scrollTop,0);
  assert.equal(q("#peerChoices").querySelector(".peer-option"),null);
});

test("IME composition does not replace results until a complete query is available",async t=>{
  const {w,q,list}=await app(t);
  const input=q("#searchInput");
  input.value="zhengshi";
  input.dispatchEvent(new w.InputEvent("input",{isComposing:true,bubbles:true}));
  assert.equal(list().length,3);
  input.value="正式";
  input.dispatchEvent(new w.Event("compositionend"));
  assert.deepEqual(list().map(node=>node.dataset.entry),["build"]);
});

test("account picker commits IME results even without a trailing input and deduplicates it when present",async t=>{
  const {w,q,list,key,doc}=await app(t);
  list()[0].click();await tick();
  q("#switchAccountBtn").click();
  const input=q("#peerSearch");
  input.value="geren";
  input.dispatchEvent(new w.InputEvent("input",{isComposing:true,bubbles:true}));
  assert.equal(doc.querySelectorAll(".peer-option").length,3);
  input.value="个人";
  input.dispatchEvent(new w.CompositionEvent("compositionend",{data:"个人",bubbles:true}));
  assert.equal(doc.querySelectorAll(".peer-option").length,1);
  assert.match(q(".peer-option").textContent,/个人开源/);
  key("#peerSearch","ArrowDown");
  const target=q(".keyboard-target");
  assert.ok(target);
  input.dispatchEvent(new w.InputEvent("input",{isComposing:false,bubbles:true}));
  assert.equal(q(".keyboard-target"),target);
  key("#peerSearch","Enter");await tick();
  assert.equal(q("#accountValue").textContent,"name21@example.com");
  q("#switchAccountBtn").click();
  assert.equal(doc.querySelectorAll(".peer-option").length,3);
});
