"use strict";

// From the project root: node scripts/native-smoke.cjs [--capture] [--roundtrip] [--scale=1.25|1.5] [--asar=dist/.../app.asar]
// The fixture can take screenshots. The real disk round trip always gets its
// own Electron process and disposable profile, and never takes screenshots.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const workspace = process.cwd();
const archive = process.argv.find(arg => arg.startsWith("--asar="))?.slice(7);
const root = archive ? path.resolve(workspace,archive) : workspace;
const capture = process.argv.includes("--capture");
const roundtrip = process.argv.includes("--roundtrip");
// A hosted Mac can spend over a minute resizing and capturing the full UI tour.
// Keep individual interaction deadlines and the separate disk round trip strict.
const smokeTimeoutMs = (useDisk) => capture && !useDisk ? 180000 : 45000;
const motion = capture && process.env.DENSE_CAPTURE_MOTION === "true";
const scale = process.argv.find(arg => /^--scale=(1\.25|1\.5)$/.test(arg))?.slice(8);

function launch(useDisk) {
  const { spawnSync } = require("node:child_process");
  const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "dense-smoke-"));
  try {
    // Electron 45 may download its runtime on first require. Bound that separately.
    const dir = path.join(workspace, "node_modules", "electron");
    if (!fs.existsSync(path.join(dir, "path.txt"))) {
      const install = spawnSync(process.execPath, [path.join(dir, "install.js")], {
        stdio: "inherit", timeout: 150000, killSignal: "SIGKILL",
      });
      if (install.error) throw install.error;
      assert.equal(install.status, 0, "Electron runtime installation failed");
    }
    const args = [`--user-data-dir=${profile}`];
    if (scale) args.push("--force-device-scale-factor=" + scale);
    if (useDisk && process.platform === "darwin") args.push("--use-mock-keychain");
    args.push(__filename);
    if (archive) args.push("--asar=" + root);
    if (useDisk) {
      fs.writeFileSync(path.join(profile, ".roundtrip"), "fresh", { flag: "wx" });
      args.push("--roundtrip");
    } else if (capture) args.push("--capture");
    const env = { ...process.env, DENSE_SMOKE_PROFILE: profile };
    delete env.ELECTRON_RUN_AS_NODE;
    const child = spawnSync(require(dir), args, {
      env, stdio: "inherit", timeout: smokeTimeoutMs(useDisk) + 15000, killSignal: "SIGKILL",
    });
    if (child.error) throw child.error;
    assert.equal(child.status, 0, "Electron exited with " + (child.signal || child.status));
    assert.ok(fs.existsSync(path.join(profile, "passed")), "Smoke test did not finish");
    if (useDisk) {
      console.log("PASS: production IPC, encrypted save, lock, exact master password and record recovery");
      return;
    }
    if (capture) {
      const out = path.join(workspace, "artifacts", "native-" + process.platform + (scale ? "-" + 100 * Number(scale) : "") + ".png");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      for (const file of fs.readdirSync(profile)) {
        const match = /^preview(-[a-z-]+)?\.png$/.exec(file);
        if (match) fs.copyFileSync(path.join(profile, file), out.replace(".png", (match[1] || "") + ".png"));
      }
      if (motion) for (const name of fs.readdirSync(profile)) {
        if (/^motion-\d+-\d+\.png$/.test(name)) {
          fs.copyFileSync(path.join(profile,name), path.join(workspace,"artifacts","native-"+name));
        }
      }
      console.log("Fixture preview:", out);
    }
    console.log("PASS: native window chrome, unlock, list, account picker, review, edit, copy, settings, restore preview and lock");
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
  }
}

// Runs in Chromium's page context. Inspect only the public UI, never renderer state.
async function inspect(stage, sample) {
  const q = (selector) => document.querySelector(selector);
  const check = (result, label) => { if (!result) throw Error(stage + ": " + label); };
  async function waitFor(condition, label) {
    const deadline = Date.now() + 8000;
    while (!condition()) {
      check(Date.now() < deadline, "timeout waiting for " + label);
      await new Promise((resolve) => setTimeout(resolve, 35));
    }
  }
  const visible = (selector) => Boolean(q(selector)?.getClientRects().length);
  const records = () => [...document.querySelectorAll("#vaultList [data-entry]")];
  function change(selector, value) {
    const el = q(selector);
    el.value = value;
    el.dispatchEvent(new Event("change",{bubbles:true}));
  }
  function fits(...selectors) {
    for (const selector of selectors) {
      const el = q(selector);
      check(visible(selector), selector + " not displayed");
      const delta = el.scrollWidth - el.clientWidth;
      check(delta <= 2, selector + " overflows by " + delta);
    }
  }
  function inView(...selectors) {
    for (const selector of selectors) {
      const el = q(selector);
      const {top,bottom,left,right,height} = el.getBoundingClientRect();
      check(height >= 23, selector + " target too short: " + height);
      check(visible(selector) && top >= -1 && bottom <= innerHeight+1 && left >= -1 && right <= innerWidth+1,
        selector + " clipped " + [left,top,right,bottom].join(" / ") + " in " + innerWidth + "×" + innerHeight);
      check(el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2)), selector + " covered");
    }
  }
  function selectView(name) {
    const selector = '[data-view="' + name + '"]';
    inView("#viewButton");
    q("#viewButton").click();
    inView(selector);
    check(document.activeElement.matches("#viewOptions [aria-pressed=true]"), "scope focus");
    q(selector).click();
    check(!visible("#viewOptions") && q("#activeView").textContent === name, "scope selection");
  }
  function center(selector) {
    const {left,top,width,height} = q(selector).getBoundingClientRect();
    return {x:Math.floor(left+width/2),y:Math.floor(top+height/2)};
  }
  function checkTiles() {
    const fields = ["site","url","account","password"];
    const cells = fields.map(field => {
      const selector = "[data-copy-field=" + field + "]";
      inView(selector);
      const point = center("#" + field + "Value");
      check(q(selector).contains(document.elementFromPoint(point.x,point.y)),field + " value cannot be clicked");
      return q(selector).getBoundingClientRect();
    });
    const [site,url,account,password] = cells;
    check(site.right < url.left && account.right < password.left && site.bottom < account.top &&
      url.bottom < password.top && site.left === account.left && url.left === password.left, "detail grid changed");
    inView("#toggleReadPassword","#largePassword","#switchAccountBtn","#openUrlBtn","#editEntryBtn","#deleteEntryBtn");
  }
  function checkHome() {
    check(document.title === "Coco_Dense" && [...document.querySelectorAll(".auth-top .eyebrow,.brand-compact .eyebrow")].every(
      el => el.textContent === document.title && getComputedStyle(el).textTransform === "none"),"window branding");
    check(visible("#welcomeAppIcon") && q("#emptyTitle").textContent==="Coco_Dense", "expected icon home");
    check(!q("#quickShelf,#homeChoice") && !visible("#searchPreview") &&
      !q("#searchPreview").childElementCount, "unexpected shortcuts or search card");
    check(!/GitHub|Figma|fixture-secret|team28|release63/.test(q("#emptyDetailState").outerHTML),"record in idle pane");
    check(!visible("#quickAdd") && !visible("#quickFind") && !visible("#quickImport"), "unexpected idle actions");
    const mark = q("#welcomeAppIcon").getBoundingClientRect();
    const pane = q(".content").getBoundingClientRect();
    check(Math.abs(mark.left+mark.right-pane.left-pane.right)<4 && mark.top>pane.top && mark.bottom<pane.bottom,
      "home icon off center or clipped");
    fits(".content","#emptyDetailState");
    inView("#newEntryBtn","#searchInput");
  }
  function chrome(scope) {
    const buttons = [...q(scope).querySelectorAll(".traffic-lights button")];
    check(buttons.length === 3 && buttons.map(e => e.dataset.windowAction).join() === "close,minimize,maximize", "window buttons");
    if (window.vault.platform === "darwin") {
      check(!visible(scope + " .traffic-lights"),"duplicate native controls");
      return;
    }
    const colors = ["rgb(255, 95, 87)", "rgb(254, 188, 46)", "rgb(40, 200, 64)"];
    for (const [i,button] of buttons.entries()) {
      const r = button.getBoundingClientRect();
      check(r.left >= 0 && r.right < 90 && r.top >= 0 && r.top < 38 && Math.round(r.width) === 12,
        "traffic light geometry " + i);
      check(getComputedStyle(button).backgroundColor === colors[i],"traffic light color " + i);
    }
    if (scope === "#authScreen") {
      const bottom = buttons[0].getBoundingClientRect().bottom;
      const top = q(".auth-top").getBoundingClientRect().top;
      check(top - bottom >= 6, "login title too close to window controls: " + (top-bottom));
    }
  }
  check(typeof window.vault?.unlock === "function", "preload bridge unavailable");
  check(typeof window.require === "undefined", "Node exposed to renderer");
  if (stage === "create" || stage === "rejectTrimmed" || stage === "reopen") {
    const action = stage === "create" ? "创建保险箱" : "解锁";
    await waitFor(() => visible("#authScreen") &&
      q("#unlockForm [type=submit]").textContent.trim() === action, action);
    const input = q("#masterPassword");
    check(input.type === "password", "master password field not masked");
    input.value = stage === "rejectTrimmed" ? sample.master.trim() : sample.master;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    q("#unlockForm").requestSubmit();
    if (stage === "rejectTrimmed") {
      await waitFor(() => visible("#unlockForm .helper") && q("#unlockForm .helper").textContent.includes("密码错误"),
        "rejection of a trimmed master password");
    }
  } else if (stage === "save" || stage === "verify") {
    await waitFor(() => visible("#vaultScreen"), "vault window");
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (stage === "save") {
      check(!records().length, "expected empty vault");
      q("#newEntryBtn").click();
      await waitFor(() => visible("#editView"), "new record editor");
      for (const [id, value] of Object.entries(sample.fields)) {
        const input = q("#" + id);
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      q("#newEntryBtn").click();
    }
    await waitFor(() => records().length === 1 && !q("#newEntryBtn").disabled, "one saved record");
    const [row] = records();
    check(row.querySelector(".item-alias")?.textContent === sample.fields.aliasInput, "alias missing");
    if (stage === "verify") row.click();
    await waitFor(() => visible("#siteValue") && q("#siteValue").textContent.includes(sample.fields.siteInput),
      "saved record details");
    for (const [id, expected] of Object.entries(sample.fields)) {
      check(q("#" + id).value === expected, "changed field: " + id);
    }
    check(/^•+$/.test(q("#passwordValue").textContent), "record password visible");
  } else if (stage === "ready") {
    await waitFor(() => q("#unlockForm .helper")?.textContent.includes("输入主密码解锁"), "auth initialization");
    check(visible("#authScreen") && !visible("#vaultScreen"), "unexpected initial screen");
    check(q("#masterPassword").type === "password", "master password is visible");
    check(q("#unlockForm [type=submit]").textContent.trim() === "解锁", "expected an existing vault");
    chrome("#authScreen");
    fits(".auth-panel");
    inView("#masterPassword", "#unlockForm [type=submit]");
  } else if (stage === "login-key") {
    await waitFor(() => visible("#manualAuthKey"),"manual key available");
    check(!visible("#authDataKeyField"),"remembered key should start collapsed");
    q("#manualAuthKey").click();
    chrome("#authScreen");
    inView("#masterPassword", "#authDataKeyInput", "#unlockForm [type=submit]");
    check(q("#authDataKeyInput").type === "password","data key should be masked");
    fits(".auth-panel");
  } else if (stage === "login-small") {
    await waitFor(() => innerWidth <= 361 && innerHeight <= 281,"minimum login size");
    chrome("#authScreen");
    fits(".auth-panel",".auth-form");
    inView("#masterPassword","#authDataKeyInput","#unlockForm [type=submit]","#bioBtn");
  } else if (stage === "submit") {
    await waitFor(() => !visible("#authDataKeyField"),"key-free login");
    q("#masterPassword").value = "fixture-only";
    q("#unlockForm").requestSubmit();
  } else if (stage === "welcome") {
    await waitFor(() => visible("#vaultScreen") && records().length === 6, "six fixture records");
    chrome("#vaultScreen");
    const icon = q("#welcomeAppIcon");
    await icon.decode();
    check(visible("#welcomeAppIcon") && icon.naturalWidth > 0 && icon.getAttribute("src") === "../../assets/app-icon.png",
      "expected original application icon");
    checkHome();
  } else if (stage === "compact-home") {
    await waitFor(() => innerWidth <= 640 && visible("#welcomeAppIcon"),"compact home");
    checkHome();
  } else if (stage === "no-results") {
    selectView("收藏");
    const search = q("#searchInput");
    search.value = "GitHub 团队";
    search.dispatchEvent(new Event("input",{bubbles:true}));
    await waitFor(() => !records().length && visible("#broadenSearch"),"broader scope action");
    inView("#broadenSearch");
  } else if (stage === "matched") {
    q("#broadenSearch").click();
    await waitFor(() => innerWidth > 880 && records().length===1,"retained search query");
    check(q("#searchInput").value==="GitHub 团队" && q("#vaultList mark"),"no search highlights");
    inView("#openMatch","#searchPreview .match-entry","#searchPreview [data-quick-copy=password]");
    check(!/team28|fixture-secret/.test(q("#searchPreview").outerHTML), "unmasked search preview");
    fits(".sidebar",".content");
  } else if (stage === "vault") {
    if (visible("#clearSearch")) q("#clearSearch").click();
    check(q(".site-heading strong")?.textContent === "GitHub", "missing site heading above aliases");
    const github = records().filter(row => row.getAttribute("aria-label")?.startsWith("GitHub，"));
    check(github.length === 3 && new Set(github.map(row => row.querySelector(".item-alias")?.textContent)).size === 3,
      "same-site aliases indistinguishable");
    const release = '[data-entry="release"]';
    check(q(release + " .item-hint").textContent.includes("re•••63"), "account hint missing");
    check(!q("#vaultList").innerHTML.includes("release63"), "full account leaked in sidebar");
    const input = q("#searchInput");
    async function search(value, count) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await waitFor(() => records().length === count && visible("#clearSearch"), value);
    }
    selectView("同站");
    await waitFor(() => records().length === 5, "same-site subset");
    selectView("待补用途");
    await waitFor(() => records().length === 0, "no unlabeled fixtures");
    selectView("全部");
    await search("GitHub", 3);
    await search("GitHub 发布", 1);
    check(records()[0].dataset.entry === "release", "wrong alias result");
    await search("GitHub tdkf", 1);
    await waitFor(() => records()[0]?.dataset.entry === "team", "pinyin initials");
    q("#clearSearch").click();
    await waitFor(() => !input.value && records().length === 6 && !visible("#clearSearch"), "cleared results");
    q(release).click();
    await waitFor(() => q("#siteValue").textContent.includes("正式发布"), "selected record");
    check(!document.body.innerText.includes("fixture-secret") && /^•+$/.test(q("#passwordValue").textContent),
      "password visible");
    check(visible("#siteValue") && visible("#lockBtn"), "details or lock button not visible");
    await waitFor(() => !visible("#toast"), "transient messages to finish");
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  } else if (stage === "classic") {
    await waitFor(() => Math.abs(innerWidth-760)<2 && Math.abs(innerHeight-540)<2, "original window size");
    check(Math.abs(q(".sidebar").getBoundingClientRect().width-220)<1, "initial list width");
    const header = q(".app-header");
    check(header.contains(q("#newEntryBtn")) && visible(".sync-preview") && visible("#syncPreviewTime"),"original header");
    check(q("#lastSyncTimeText").textContent === q("#syncPreviewTime").textContent,"sync timestamps differ");
    inView("#newEntryBtn","#tagFilterSelect","#priorityFilterSelect","#viewButton","#listOptionsBtn","#detailImport");
    fits(".app-header",".sidebar-tools",".content",".detail-grid","#readActions",".footer-row");
    checkTiles();
  } else if (stage === "view-menu") {
    q("#viewButton").click();
    inView('#viewOptions [data-view="收藏"]','#viewOptions [data-view="待补用途"]');
    fits("#viewOptions");
  } else if (stage === "sites") {
    q("#viewButton").click();
    selectView("同站");
    check(records().length === 5 && document.querySelectorAll(".site-heading").length === 2 && visible(".site-heading"), "missing site group");
    check(records().every(r => r.querySelector("strong").textContent !== "GitHub"), "purpose should be prominent");
  } else if (stage === "switcher") {
    check(visible("#switchAccountBtn"), "switcher unavailable");
    q("#switchAccountBtn").click();
    await waitFor(() => visible("#accountDialog") && visible(".peer-option"), "account panel");
    check(q("#peerChoices").querySelectorAll(".peer-option").length === 3, "wrong number of accounts");
    check(!/fixture-secret|release63|team28|testing51/.test(q("#accountDialog").outerHTML), "sensitive account in picker");
    check(q("#peerChoices").scrollWidth <= q("#peerChoices").clientWidth + 1,"picker overflow");
    inView("#addPeer");
  } else if (stage === "filterPeers") {
    const input = q("#peerSearch");
    input.value = "ceshi";
    input.dispatchEvent(new InputEvent("input", {bubbles:true,isComposing:true}));
    check(q("#peerChoices").querySelectorAll(".peer-option").length === 3, "provisional IME filtered results");
    input.value = "测试";
    input.dispatchEvent(new CompositionEvent("compositionend", {bubbles:true,data:input.value}));
    check(q("#peerChoices").querySelectorAll(".peer-option").length === 1, "wrong filtered count");
    input.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true,cancelable:true}));
    input.dispatchEvent(new InputEvent("input", {bubbles:true}));
    check(visible(".peer-option.keyboard-target"),"keyboard selection");
  } else if (stage === "pickPeer") {
    q("#peerSearch").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
    await waitFor(() => !visible("#accountDialog") && q("#siteValue").textContent.includes("测试环境"),"select by keyboard");
    check(!q("#peerSearch").value && !q("#peerChoices").textContent.includes("团队开发"),"stale results");
    check(records().length === 5 && /^•+$/.test(q("#passwordValue").textContent), "lost scope or mask");
  } else if (stage === "original") {
    selectView("全部");
    q('[data-entry="release"]').click();
    await waitFor(() => records().length === 6 && q("#siteValue").textContent.includes("正式发布"),"back to original record");
  } else if (stage === "sibling") {
    q("#switchAccountBtn").click();
    q("#addPeer").click();
    await waitFor(() => visible("#editView") && document.activeElement === q("#aliasInput"),"new sibling");
    check(q("#siteInput").value === "GitHub" && q("#urlInput").value === "https://example.com/", "missing site context");
    check(!q("#entryPasswordInput").value && !q("#accountInput").value && !q("#notesInput").value,"duplicated private fields");
    inView("#aliasInput","#cancelEditBtn","#newEntryBtn");
  } else if (stage === "health") {
    q("#cancelEditBtn").click();
    await waitFor(() => visible("#readView") && q("#siteValue").textContent.includes("正式发布"),"return from adding sibling");
    q("#healthBtn").click();
    await waitFor(() => visible("#healthDialog") && q("#healthList").children.length === 3, "health");
    inView("#prevReuseGroup", "#nextReuseGroup");
    q("#nextReuseGroup").click();
    check(q("#healthList").textContent.includes("Figma") && !q("#healthList").textContent.includes("GitHub"),"separate reuse groups");
    q("#prevReuseGroup").click();
    check(!/fixture-secret|release63/.test(q("#healthDialog").outerHTML), "secret in report");
  } else if (stage === "conflict") {
    q("#healthClose").click();
    q("#topSyncStatus").click();
    check(visible("#syncPanel") && visible("#syncAction"), "sync popup");
    q("#syncAction").click();
    await waitFor(() => visible("#conflictDialog"), "conflict");
    check(q("#conflictNext").disabled, "implicit conflict choice");
    q('[data-side="local"]').click();
    check(!q("#conflictNext").disabled, "selection not registered");
  } else if (stage === "directory") {
    q("#browseConflicts").click();
    check(q("#choiceList").children.length === 2 && !visible("#conflictApply"), "directory cannot submit a partial choice");
    inView("#jumpPending","#conflictPrev");
  } else if (stage === "review") {
    q("#jumpPending").click();
    check(q("#conflictNext").disabled, "directory failed to reach a pending choice");
    q('[data-side="remote"]').click();
    q("#conflictNext").click();
    check(visible("#conflictReview") && q("#choiceList").children.length === 2,"missing conflict review");
    check(q("#removalSummary").textContent.includes("回收站"),"deleted item warning");
    check(!/fixture-secret|release63/.test(q("#conflictDialog").outerHTML), "secret in review");
    inView("#conflictCancel", "#conflictApply");
  } else if (stage === "compact") {
    q("#conflictCancel").click();
    await waitFor(() => innerWidth <= 640 && !visible("#toast"), "compact layout");
    chrome("#vaultScreen");
    fits(".app-card", ".app-header", ".content", ".sidebar", "#readView", ".list-foot");
    const bounds = q("#vaultList").getBoundingClientRect();
    const complete = records().filter(row => {
      const {top,bottom} = row.getBoundingClientRect();
      return top >= bounds.top - 1 && bottom <= bounds.bottom + 1;
    });
    check(complete.length >= 4, "too few full records at minimum size: " + complete.length);
    checkTiles();
    const divider = q("#sidebarDivider");
    const resize = key => divider.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
    resize("End");
    check(divider.getAttribute("aria-valuenow") === divider.getAttribute("aria-valuemax"), "wide sidebar");
    checkTiles();
    resize("Enter");
    check(divider.getAttribute("aria-valuenow") === "220","sidebar reset");
    inView("#newEntryBtn", "#filterButton", "#topSyncStatus", "#healthBtn", "#lockBtn", "#settingsBtn",
      "[data-copy-field=account]", "#copyPassword", "#toggleReadPassword", "#quickFolder", "#listOptionsBtn");
  } else if (stage === "large-type") {
    q('[data-entry="design"]').click();
    await waitFor(() => q("#siteValue").textContent.includes("设计协作"), "open demo record");
    q("#largePassword").click();
    check(q("#largeTypeDialog").open && q("#largeTypeGrid").children.length===4, "large type groups");
    check(q("#largeTypeGrid .type-space") && q("#largeTypeGrid .type-digit"), "character categories");
    fits("#largeTypeDialog","#largeTypeGrid");
    inView("#closeLargeType","#largeTypeGrid > div:last-child");
  } else if (stage === "shortcuts") {
    window.dispatchEvent(new Event("blur"));
    check(!q("#largeTypeDialog").open && !q("#largeTypeGrid").textContent, "large type visible after blur");
    q('[data-entry="release"]').click();
    await waitFor(() => q("#siteValue").textContent.includes("正式发布"), "return from large type");
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"/",ctrlKey:true,bubbles:true,cancelable:true}));
    check(visible("#shortcutsDialog") && document.activeElement === q("#closeShortcuts"), "keyboard guide");
    fits(".shortcut-grid","#shortcutsDialog");
    inView("#closeShortcuts",".shortcut-grid section:last-child > div:last-child");
    check(q("#shortcutsDialog").scrollHeight <= q("#shortcutsDialog").clientHeight+2,"guide must fit minimum window");
  } else if (stage === "filters") {
    q("#closeShortcuts").click();
    inView("#tagFilterSelect","#priorityFilterSelect");
    change("#tagFilterSelect","开发");
    change("#priorityFilterSelect","blue");
    check(records().length === 3 && q("#filterCount").textContent === "2","filter results");
    fits(".sidebar-tools",".sidebar-filters",".list-foot");
    inView('[data-clear-filter="tagFilterSelect"]','[data-clear-filter="priorityFilterSelect"]');
  } else if (stage === "group-filter") {
    q("#filterButton").click();
    fits("#filterPanel",".sidebar",".list-foot");
    inView("#doneFilters", "#folderScope", "#resetFiltersBtn");
  } else if (stage === "copy-targets") {
    q("#resetFiltersBtn").click();
    q("#doneFilters").click();
    checkTiles();
    return {eye:center("#toggleReadPassword"),password:center("#passwordValue")};
  } else if (stage === "reveal") {
    await waitFor(() => q("#toggleReadPassword").getAttribute("aria-pressed")==="true", "eye click");
    check(!q("#copyPassword").classList.contains("armed") && !visible("#copyFeedback"),"eye armed copy");
  } else if (stage === "mask") {
    await waitFor(() => /^•+$/.test(q("#passwordValue").textContent), "mask after revealing");
  } else if (stage === "armed") {
    await waitFor(() => q("#copyPassword").classList.contains("armed"),"copy confirmation");
    check(!visible("#copyFeedback"), "copy before confirmation");
  } else if (stage === "copy") {
    await waitFor(() => visible("#copyFeedback") && !q(".app-body").inert, "copy feedback");
    check(!document.body.innerText.includes("fixture-secret"),"unmasked secret after copy");
    fits("#readView", "#copyFeedback");
    inView("#copyPassword", "#editEntryBtn", "#clearClipboardNow","#topSyncStatus","#settingsBtn");
    fits(".app-header");
  } else if (stage === "quick-copy") {
    const current = q('[data-entry="team"]');
    current.focus({preventScroll:true});
    const copy = current.querySelector("[data-quick-copy=account]");
    copy.click();
    check(copy.classList.contains("armed"), "confirmation missing on the row");
    copy.click();
    await waitFor(() => copy.classList.contains("copied"),"quick copy feedback");
    check(q(".vault-item.active")?.dataset.entry === "release" && records()[0] === current,"quick copy reordered or switched account");
    inView('[data-entry="team"] [data-quick-copy=account]', '[data-entry="team"] [data-quick-copy=password]');
    fits(".sidebar",".list-foot",".app-header");
  } else if (stage === "compact-editor") {
    q("#clearClipboardNow").click();
    await waitFor(() => !visible("#clearClipboardNow") && !visible("#toast"),"manual clipboard clear");
    q("#editEntryBtn").click();
    await waitFor(() => visible("#editView"),"edit in small window");
    fits(".content",".form-grid","#editView");
    inView("#cancelEditBtn","#newEntryBtn","#siteInput","[data-draft-copy=account]","[data-draft-copy=password]");
    inView("#aliasInput","#entryFolder","#tagsInput","#notesInput","#pinnedToggle");
    q("#notesInput").style.height = "180px";
    q(".content").scrollTop = q(".content").scrollHeight;
    inView("#cancelEditBtn","#newEntryBtn","#notesInput");
    q("#notesInput").style.removeProperty("height");
    q(".content").scrollTop = 0;
  } else if (stage === "pin") {
    q("#generatePasswordBtn").click();
    fits("#generatorDialog",".generator-length","#generatorClasses");
    inView("#copyCandidate","#useCandidate","#cancelCandidate","#lengthNumber");
    q("#randomPin").click();
    q("#lengthSlider").value = "4";
    q("#lengthSlider").dispatchEvent(new Event("input"));
    check(/^\d{4}$/.test(q("#passwordCandidate").value) && q("#lengthNumber").value === "4", "PIN rule");
    check(!visible("#generatorClasses"),"irrelevant rules in PIN mode");
    inView("#randomPassword","#randomPin","#copyCandidate","#lengthNumber","#useCandidate","#cancelCandidate");
  } else if (stage === "editor") {
    q("#cancelCandidate").click();
    await waitFor(() => Math.abs(innerWidth-760)<2 && visible("#editView") && !visible("#toast"), "default editor");
    check(q("#entryPasswordInput").type === "password", "unmasked editor");
    check(q("#aliasInput").value === "正式发布", "missing alias");
    inView("#newEntryBtn","#viewEntryBtn","#generatePasswordBtn","#siteInput","#accountInput","#aliasInput",
      "#entryFolder","#notesInput","#tagsInput","#pinnedToggle","#cancelEditBtn");
    check(q(".app-header").contains(q("#newEntryBtn")) && q("#newEntryBtn").textContent === "保存", "save in title bar");
    fits(".content",".form-grid","#editView");
  } else if (stage === "generator") {
    q("#generatePasswordBtn").click();
    check(visible("#generatorDialog") && q("#passwordCandidate").type === "password" && q("#passwordCandidate").value,
      "masked candidate");
    check(q("#entryPasswordInput").value === "fixture-secret", "replaced password before accepting");
    inView("#useCandidate","#cancelCandidate","#regenerateCandidate","#lengthNumber","#copyCandidate");
    check(q("#avoidAmbiguous").checked && !/[0Oo1Il]/.test(q("#passwordCandidate").value),"ambiguous characters");
    fits("#generatorDialog",".generator-length","#generatorClasses");
  } else if (stage === "settings") {
    q("#cancelCandidate").click();
    check(!q("#passwordCandidate").value, "candidate retained after cancel");
    q("#cancelEditBtn").click();
    await waitFor(() => visible("#readView"), "exit unchanged editor");
    q("#settingsBtn").click();
    await waitFor(() => visible("#settingsNav"), "settings");
    q('[data-settings-section="sync"]').click();
    await waitFor(() => visible("#mergeWebdavBtn") && !visible("#toast"), "sync settings");
    check(q("#webdavAppPassword").type === "password", "app password should be masked");
    inView("#mergeWebdavBtn");
    fits(".content","#settingsView");
  } else if (stage === "sync-target") {
    q("#syncConnection").open = true;
    q("#webdavRemotePath").value="/second/vault.json";
    q("#webdavRemotePath").dispatchEvent(new Event("input",{bubbles:true}));
    q("#testWebdavBtn").click();
    await waitFor(() => !q("#testWebdavBtn").disabled && q("#connectionNotice").textContent.includes("未找到"),"connection test");
    q("#saveWebdavBtn").click();
    check(q("#confirmModal").matches(":modal") && q("#confirmModalMessage").textContent.includes("/second/vault.json"),"target not shown");
    inView("#confirmModalCancelBtn","#confirmModalConfirmBtn");
  } else if (stage === "security") {
    q("#confirmModalCancelBtn").click();
    q("#discardSyncDraft").click();
    q('[data-settings-section="security"]').click();
    fits(".content","#settingsView");
    if (window.vault.platform !== "darwin") check(!visible("#biometricToggleBtn"),"Touch ID on unsupported platform");
  } else if (stage === "change-password") {
    q("#changePasswordBtn").click();
    check(q("#changePasswordModal").matches(":modal"),"change password focus confinement");
    check(document.activeElement === q("#currentMasterPassword"),"focus current password");
    inView("#currentMasterPassword","#nextMasterPassword","#confirmMasterPassword","#cancelPasswordChangeBtn");
  } else if (stage === "data-key") {
    q("#cancelPasswordChangeBtn").click();
    check(!q("#changePasswordModal").open,"modal dismissed");
    q('[data-settings-section="data-key"]').click();
    q("#generateDataKeyBtn").click();
    await waitFor(() => !q("#showDraftKey").disabled && !visible("#toast"),"key generated");
    check(q("#dataKeyInput").type === "password", "key visible by default");
    fits(".content","#settingsView",".key-draft");
    inView("#saveDataKeyBtn","#copyDraftKey","#generateDataKeyBtn");
  } else if (stage === "backup") {
    q('[data-settings-section="backup"]').click();
    fits(".content","#settingsView");
    inView("#importVaultBtn");
  } else if (stage === "import") {
    q("#importVaultBtn").click();
    await waitFor(() => visible("#importDialog"),"import credentials");
    inView("#selectImport","#importPassword","#cancelImport");
  } else if (stage === "restore") {
    q("#importPassword").value = "test-only";
    q("#selectImport").click();
    await waitFor(() => visible("#importComparison"),"preview verification");
    check(!q("#importDialog").innerText.includes("test-only"),"exposed backup credentials");
    check(q("#selectImport").textContent.includes("备份并替换"),"restore needs an explicit overwrite");
    inView("#selectImport","#cancelImport");
    fits("#importDialog","#importComparison");
  } else if (stage === "recycle") {
    q("#cancelImport").click();
    check(!q("#importPassword").value && !q("#importFileName").textContent, "stale import state");
    q('[data-settings-section="backup"]').click();
    q("#openRecycleBinBtn").click();
    await waitFor(() => innerWidth <= 640 && visible("#recycleSearch"), "compact recycle bin");
    const input = q("#recycleSearch");
    input.value = "GitHub 工作";
    input.dispatchEvent(new Event("input", { bubbles:true }));
    const list = q("#recycleBinList");
    check(list.children.length === 2 && list.textContent.includes("旧版部署"), "wrong recycle results");
    check(!visible("#emptyRecycleBinBtn") && visible("#clearRecycleSearch"), "bulk delete during search");
    check(!/fixture-secret|archived41/.test(list.outerHTML), "unmasked deleted record");
    for (const sel of [".content", ".recycle-settings-page", ".recycle-card"]) {
      const el = q(sel);
      const bound = el.getBoundingClientRect().right;
      const clipped = [...el.querySelectorAll("*")].filter(child => child.getBoundingClientRect().right > bound+2);
      check(el.scrollWidth <= el.clientWidth + 2, sel + " overflows by " + (el.scrollWidth - el.clientWidth) +
        " at " + clipped.slice(0,4).map(child=>child.id || child.className).join(", "));
    }
  } else if (stage === "general") {
    q('[data-settings-section="general"]').click();
    await waitFor(() => Math.abs(innerWidth-760)<2 && visible("#appearanceChoice"),"general preferences");
    inView("#appearanceChoice","#uploadAvatarBtn","#newEntryBtn");
    check(!q("#homeChoice") && !q("#settingsView").textContent.includes("解锁后的首页"), "obsolete home setting");
    const theme = q("#appearanceChoice").closest(".setting-card").getBoundingClientRect();
    const avatar = q(".avatar-setting").getBoundingClientRect();
    check(Math.abs(theme.width-avatar.width)<2,"gap in general preferences");
    check(q(".app-header").contains(q("#newEntryBtn")) && q("#newEntryBtn").textContent === "返回","back in title bar");
    fits(".content","#settingsView");
  } else if (stage === "dark") {
    change("#appearanceChoice","dark");
    q("#newEntryBtn").click();
    await waitFor(() => document.documentElement.dataset.theme === "dark" && visible("#readView"),"dark theme");
    fits(".content",".app-header",".sidebar");
    chrome("#vaultScreen");
  } else if (stage === "wide") {
    change("#appearanceChoice","light");
    await waitFor(() => innerWidth >= 1200 && innerHeight >= 600, "wide workspace");
    fits(".content",".app-header",".sidebar");
    inView("#copyPassword","#editEntryBtn");
  } else if (stage === "long") {
    await waitFor(() => innerWidth < 700 && q("#siteValue").textContent.includes("长名称"),"long record");
    await waitFor(() => visible('[aria-controls="siteValue"]') && visible('[aria-controls="accountValue"]'),"expand long text");
    fits(".app-header",".content",".sidebar","#readView",".identity","#detailTitle","#readTags","#notesValue");
    inView("#copyPassword","[data-copy-field=account]");
    const expand = q('[aria-controls="accountValue"]');
    expand.click();
    fits("#accountValue");
    check(q("#accountValue").scrollHeight <= q("#accountValue").clientHeight + 1,"account clipped after expand");
    expand.click();
    check(!document.body.innerText.includes("fixture-secret"),"unmasked long password");
    q("#editEntryBtn").click();
    fits(".form-grid");
    q("#cancelEditBtn").click();
    await waitFor(() => visible("#readView"),"exit long editor");
  } else if (stage === "zoom-list") {
    await waitFor(() => innerWidth < 550 && visible("#returnToList") && q("#siteValue").innerText.includes("正式发布"),"zoomed record");
    q("#returnToList").click();
    check(!visible(".content") && visible("#vaultList"),"one pane required");
    q("#searchInput").value = "发布";
    q("#searchInput").dispatchEvent(new Event("input", {bubbles:true}));
    check(records().length === 1, "narrow search results");
    inView("#newEntryBtn","#searchInput","#lockBtn","#filterButton");
    fits(".sidebar",".app-header","#vaultList");
  } else if (stage === "zoom-detail") {
    q("#searchInput").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
    await waitFor(() => visible("#readView") && !visible(".sidebar"),"single detail view");
    check(document.activeElement === q("#returnToList"),"narrow detail focus");
    fits(".content","#readView");
    inView("#returnToList","#editEntryBtn","[data-copy-field=account]","#copyPassword");
    q("#returnToList").click();
    check(q("#searchInput").value === "发布" && records().length === 1,"scope lost after back");
    q("#clearQuery").click();
    q('[data-entry="release"]').click();
    await waitFor(() => visible("#returnToList"),"reselect");
  } else if (stage === "zoom-settings") {
    q("#settingsBtn").click();
    await waitFor(() => visible("#compactSection"),"compact section selector");
    change("#compactSection","security");
    inView("#compactSection","#newEntryBtn");
    fits(".app-header","#settingsNav",".content","#settingsView");
    check(visible("#autoLockMinutes"),"wrong settings section");
  } else if (stage === "empty") {
    q("#newEntryBtn").click();
    await waitFor(() => innerWidth >= 850 && visible("#quickImport"),"restore from an empty vault");
    check(!records().length && !q("#entryPasswordInput").value,"empty vault retained entries");
    inView("#quickImport", "#quickAdd");
    check(visible("#welcomeAppIcon"),"missing default icon in empty workspace");
  } else if (stage === "drag-start") {
    const center = selector => {
      const {left,top,width,height} = q(selector).getBoundingClientRect();
      return {x:Math.floor(left+width/2),y:Math.floor(top+height/2)};
    };
    inView('[data-entry="release"]',"#quickFolder");
    return {from:center('[data-entry="release"]'), to:center(".list-foot")};
  } else if (stage === "dragging") {
    await waitFor(() => q("#dropOutside.drop-target"), "active ungroup target");
    check(!visible("#quickFolder") && visible("#dropOutside"), "drag feedback");
    fits(".list-foot");
  } else if (stage === "moved") {
    await waitFor(() => visible("#undoMove"), "move receipt");
    check(q("#detailModeLabel").textContent === "未分组", "updated folder label " + q("#detailModeLabel").textContent);
    inView("#undoMove");
    fits(".list-foot");
    q("#undoMove").click();
    await waitFor(() => !visible("#undoMove") && q("#detailModeLabel").textContent === "工作项目","move undone");
  } else if (stage === "new-folder") {
    await waitFor(() => innerWidth <= 640 && !visible("#toast"),"small list");
    q("#quickFolder").click();
    check(document.activeElement === q("#newFolderName"),"missing group name focus");
    inView("#newFolderName","#confirmNewFolder","#cancelNewFolder");
    q("#newFolderName").value="工作项目";
    q("#confirmNewFolder").click();
    check(visible("#folderError"),"duplicate group should stay open");
    q("#cancelNewFolder").click();
    q("#returnToList").click();
  } else if (stage === "aliases") {
    selectView("待补用途");
    await waitFor(() => visible("#startAliases") && records().length===6,"organize aliases");
    q("#startAliases").click();
    const first = q("#accountInput").value;
    q("#skipAlias").click();
    await waitFor(() => q("#accountInput").value !== first && document.activeElement === q("#aliasInput"),"skip");
    q("#aliasInput").value = "日常开发";
    q("#aliasInput").dispatchEvent(new Event("input", {bubbles:true}));
    q("#saveContinueBtn").click();
    await waitFor(() => records().length===5 && !q("#aliasInput").value && document.activeElement===q("#aliasInput"),"next purpose");
    fits(".content-head","#editActions",".form-grid",".content",".list-foot","#queueCount");
    inView("#saveContinueBtn","#newEntryBtn","#skipAlias","#aliasInput");
    check(q("#siteInput").value === "GitHub" && /5/.test(q("#queueCount").textContent),"wrong next account or count");
  } else if (stage === "lock") {
    q("#lockBtn").click();
    await waitFor(() => visible("#authScreen") && !visible("#vaultScreen"), "locked screen");
    check(!records().length && !q("#entryPasswordInput").value && !q("#aliasInput").value, "stale vault data");
    check(!q("#recycleSearch").value && !q("#recycleBinList").children.length, "stale recycle data");
    check(!q("dialog[open]") && !/fixture-secret|release63|正式发布|archived41/.test(q("#vaultScreen").outerHTML), "secret retained after lock");
  } else if (stage === "cleared") {
    await waitFor(() => !q("#masterPassword").value, "cleared login");
  }
}

function restrictNetwork(isolated, fail) {
  isolated.webRequest.onBeforeRequest((details, callback) => {
    const remote = /^(https?|wss?|ftp):/i.test(details.url);
    callback({ cancel: remote });
    if (remote) fail(Error("Unexpected renderer network request"));
  });
}

function observe(w, fail) {
  w.webContents.on("preload-error", (_event, _file, error) => fail(error));
  w.webContents.on("render-process-gone", (_event, details) => fail(Error(details.reason)));
  w.webContents.on("console-message", ({ level, message, lineNumber }) => {
    if (level === "error") fail(Error("Renderer line " + lineNumber + ": " + message));
  });
}

function check(w, stage, sample) {
  return w.webContents.executeJavaScript(`(${inspect})(${JSON.stringify(stage)}, ${JSON.stringify(sample)})`);
}

async function runFixture({ app, BrowserWindow, ipcMain, session }, profile, fail) {
  await app.whenReady();
  const isolated = session.fromPartition("smoke", { cache: false });
  restrictNetwork(isolated, fail);
  const platform = require(path.join(root, "platforms")).getPlatformConfig();
  function page(width, height) {
    const w = new BrowserWindow({
      ...platform.browserWindow, width, height, useContentSize: true, show: false,
      webPreferences: {
        preload: path.join(root, "shared/preload.js"), session: isolated,
        sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false,
      },
    });
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    observe(w, fail);
    return w;
  }
  const login = page(420, 300);
  const vault = page(760, 540);
  const entries = [
    ["team", "GitHub", "团队开发", "team28"],
    ["release", "GitHub", "正式发布", "release63"],
    ["test", "GitHub", "测试环境", "testing51"],
    ["design", "Figma", "设计协作", "design85"],
    ["brand", "Figma", "品牌资产", "brand78"],
    ["cloud", "坚果云", "文档备份", "backup25"],
  ].map(([id, site, alias, user], i) => ({
    id, site, alias, account: user + "@example.com", password: i < 3 ? "fixture-secret" : "Demo 01lO@7k!2Fu",
    folderId: "work", tags: i < 3 ? "开发,代码仓库" : "协作", priority: i < 3 ? "blue" : "green",
    url: "https://example.com/", notes: "仅供界面测试的虚构记录。",
  }));
  entries[1].favorite = entries[3].favorite = true;
  entries[4].lastUsedAt = "2026-12-22T08:00:00Z";
  entries[5].lastUsedAt = "2026-12-19T09:20:00Z";
  const deleted = ["旧版部署", "临时协作", "设计归档"].map((alias,i) => ({
    id: "archived" + i, site: i < 2 ? "GitHub" : "Figma", alias,
    account: "archived" + (41 + i) + "@example.com", password: "fixture-secret",
    deletedFromFolderName: "工作项目", deletedAt: "2026-12-2" + (8 - i) + "T08:30:00Z",
  }));
  const fixture = { entries: [...entries, ...deleted], settings: { folders: [{ id: "work", name: "工作项目" }] } };
  const replies = {
    "app:getInfo": { ok: true, platform: process.platform, version: require(path.join(root, "package.json")).version },
    "vault:getStatus": { hasVault: true },
    "window:setEditorOpen": {ok:true},
    "vault:getRecoveryStatus": { configured: false },
    "vault:getBiometricStatus": { supported: false },
    "vault:getDataKeyStatus": { supported:true, required: false },
    "vault:generateDataKey": {ok:true,dataKey:"fixture-key-never-persisted",status:{supported:true}},
    "vault:save": {ok:true},
    "vault:chooseImport": {ok:true,id:"test",exists:true,fileName:"Coco-Dense-Backup.json"},
    "vault:previewImport": {ok:true,local:{active:6,deleted:3,folders:1,updatedAt:"2026-12-28T08:00:00Z"},
      backup:{active:9,deleted:1,folders:2,updatedAt:"2026-12-19T08:30:00Z"}},
    "vault:cancelImport": {ok:true},
    "avatar:get": { ok: true, avatar: null },
    "sync:getConfig": { ok: true, config: { configured:true, username:"example", serverUrl:"https://example.invalid/", remotePath:"/example.json" } },
    "sync:cancelChoice": {ok:true},
    "sync:upload": {ok:true},
    "sync:testConfig": {ok:true,remoteExists:false},
    "sync:peek": {ok:true, exists:true, remoteChanged:false, localPending:false},
    "update:check": { ok: true, updateAvailable: false },
  };
  for (const [channel, data] of Object.entries(replies)) ipcMain.handle(channel, () => data);
  let copies = 0, lastCopy;
  ipcMain.handle("clipboard:copy", (_event,text,id) => {
    assert.equal(text,copies === 0 ? "fixture-secret" : "team28@example.com");
    assert.ok(id);
    lastCopy = id;
    copies++;
    return true;
  });
  ipcMain.handle("clipboard:clear", (_event,id) => {
    assert.ok(lastCopy && id === lastCopy);
    lastCopy = null;
    return true;
  });
  let synced = false;
  ipcMain.handle("sync:syncNow", () => {
    if (!synced) {
      synced = true;
      return {ok:true,merged:false};
    }
    const local = {site:"GitHub",alias:"正式发布",accountHint:"r•••3",updatedAt:"2026-12-10T09:15:00Z"};
    const remote = {...local,alias:"生产发布",updatedAt:"2026-12-10T09:22:00Z"};
    return {ok:false,needsChoice:true,conflictToken:"fixture",conflicts:[
      {id:"release",kind:"entry",local,remote,fields:["用途","密码","备注"]},
      {id:"team",kind:"entry",local:{...local,alias:"开发"},remote:{...remote,alias:"团队开发",deleted:true},fields:["用途","回收站状态"]},
    ]};
  });
  let unlocked = false;
  ipcMain.handle("vault:unlock", ({ sender }, password) => {
    unlocked = sender === login.webContents && password === "fixture-only";
    return { ok: unlocked };
  });
  ipcMain.handle("window:showVault", ({ sender }) => {
    assert.ok(unlocked && sender === login.webContents, "expected a successful login first");
    login.webContents.send("app:clearAuth");
    vault.webContents.send("app:showVault", { vault: fixture });
    return { ok: true };
  });
  ipcMain.handle("window:lockVault", ({ sender }) => {
    assert.ok(unlocked && sender === vault.webContents);
    unlocked = false;
    vault.webContents.send("app:clearAuth");
    return { ok: true };
  });
  await Promise.all([login, vault].map(async w => {
    await w.loadFile(path.join(root, "shared/renderer/index.html"));
    await check(w, "ready");
  }));
  console.log("Chromium device scale", await vault.webContents.executeJavaScript("devicePixelRatio"));
  if (capture) fs.writeFileSync(path.join(profile,"preview-login.png"),(await stableCapture(login)).toPNG());
  login.webContents.send("app:status", {hasVault:true,dataKey:{supported:true,required:true,remembered:true}});
  await check(login,"login-key");
  if (capture) fs.writeFileSync(path.join(profile,"preview-login-key.png"),(await stableCapture(login)).toPNG());
  login.setContentSize(360,280);
  await check(login,"login-small");
  login.setContentSize(420,300);
  login.webContents.send("app:status", {hasVault:true,dataKey:{supported:true,required:false,remembered:false}});
  await check(login, "submit");
  await check(vault, "welcome");
  if (capture) fs.writeFileSync(path.join(profile,"preview-welcome.png"),(await stableCapture(vault)).toPNG());
  vault.setContentSize(620,440);
  for (const stage of ["compact-home","no-results","matched"]) {
    if (stage === "matched") vault.setContentSize(1000,700);
    await check(vault,stage);
    if (capture) fs.writeFileSync(path.join(profile,"preview-" + stage + ".png"),(await stableCapture(vault)).toPNG());
  }
  await check(vault, "vault");
  await check(login, "cleared");
  vault.setContentSize(760,540);
  await check(vault,"classic");
  const send = event => vault.webContents.sendInputEvent(event);
  function clickAt(point) {
    send({type:"mouseMove",...point});
    send({type:"mouseDown",button:"left",clickCount:1,...point});
    send({type:"mouseUp",button:"left",clickCount:1,...point});
  }
  // Only the synthetic profile can emit frames. Keep timing data so a
  // reviewer can distinguish actual motion from the holds between actions.
  const pages = ["", "view-menu", "sites", "switcher", "filterPeers", "pickPeer", "original", "sibling", "health", "conflict",
    "directory", "review", "compact", "large-type", "shortcuts", "filters", "group-filter", "copy", "quick-copy", "compact-editor", "pin", "editor", "generator", "settings", "sync-target", "security",
    "change-password", "data-key", "backup", "import", "restore", "recycle", "general", "dark", "wide", "long", "zoom-list", "zoom-detail",
    "zoom-settings", "empty"];
  for (const [i,page] of pages.entries()) {
    if (page === "compact" || page === "recycle") vault.setContentSize(620, 440);
    if (page === "editor" || page === "general") vault.setContentSize(760, 540);
    if (page === "copy") {
      const {eye,password} = await check(vault,"copy-targets");
      clickAt(eye);
      await check(vault,"reveal");
      clickAt(eye);
      await check(vault,"mask");
      clickAt(password);
      await check(vault,"armed");
      assert.equal(copies,0);
      clickAt(password);
      send({type:"mouseMove",x:8,y:8});
    }
    if (page === "wide") vault.setContentSize(1280, 800);
    if (page === "long") {
      vault.setContentSize(620,440);
      const long = structuredClone(fixture);
      Object.assign(long.entries.find(e=>e.id==="release"), {
        site:"长名称" + "非常长的中文站点名称".repeat(8), alias:"需要核对的记录".repeat(5),
        url:"https://example.com/" + "abc123".repeat(50), account:"example".repeat(14)+"@example.com",
        tags:"标签".repeat(50)+",设计", notes:"NoSpaces".repeat(100),
      });
      long.settings.folders[0].name = "很长的分组".repeat(16);
      vault.webContents.send("app:vaultUpdated", {vault:long});
    }
    if (page === "zoom-list") {
      vault.webContents.setZoomFactor(1.25);
      vault.webContents.send("app:vaultUpdated", {vault:fixture});
    }
    if (page === "zoom-detail") vault.webContents.setZoomFactor(1.5);
    if (page === "empty") {
      vault.webContents.setZoomFactor(1);
      vault.setContentSize(900,620);
      vault.webContents.send("app:vaultUpdated", {vault:{entries:[],settings:{}}});
    }
    if (page) await check(vault, page);
    if (!capture) continue;
    if (motion && i < 8) {
      const begin = Date.now();
      let last = -1;
      do {
        const still = await vault.webContents.capturePage(undefined, { stayHidden:true });
        const elapsed = Math.max(Date.now() - begin, last + 1);
        if (!still.isEmpty()) fs.writeFileSync(path.join(profile, "motion-" + i + "-" + elapsed + ".png"),still.toPNG());
        last = elapsed;
        await new Promise(resolve => setTimeout(resolve, 14));
      } while (Date.now() - begin < 280);
    }
    if (["filterPeers","pickPeer","original"].includes(page)) continue;
    const image = await stableCapture(vault);
    console.log("Checked preview:", page || "main");
    assert.ok(!image.isEmpty(), "empty screenshot");
    const pixels = image.resize({ width: 40, height: 28 }).toBitmap();
    assert.ok(new Set(pixels).size > 8, "blank screenshot");
    fs.writeFileSync(path.join(profile, page ? "preview-" + page + ".png" : "preview.png"), image.toPNG());
  }
  vault.webContents.send("app:vaultUpdated", { vault:fixture });
  await check(vault,"welcome");
  await check(vault,"vault");
  const {from,to} = await check(vault,"drag-start");
  send({type:"mouseMove",...from});
  send({type:"mouseDown",button:"left",clickCount:1,...from});
  for (const point of [{x:from.x+10,y:from.y},to]) {
    send({type:"mouseMove",button:"left",modifiers:["leftButtonDown"],...point});
  }
  await check(vault,"dragging");
  if (capture) fs.writeFileSync(path.join(profile,"preview-drag.png"),(await stableCapture(vault)).toPNG());
  send({type:"mouseUp",button:"left",clickCount:1,...to});
  await check(vault,"moved");
  vault.setContentSize(620,440);
  await check(vault,"new-folder");
  const pending = structuredClone(fixture);
  for (const e of pending.entries) e.alias = "";
  vault.webContents.send("app:vaultUpdated", {vault:pending});
  await check(vault,"aliases");
  if (capture) fs.writeFileSync(path.join(profile,"preview-aliases.png"),(await stableCapture(vault)).toPNG());
  await check(vault, "lock");
  assert.equal(copies,2,"one detail copy and one list copy, each confirmed once");
  assert.ok(!unlocked, "lock IPC not received");
}

// Hidden windows may return the previous composited frame on the first read.
// Wait for layout and finite transitions, then compare consecutive paints.
async function stableCapture(win) {
  const wc = win.webContents;
  await wc.executeJavaScript(`(async () => {
    await document.fonts.ready;
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.finish();
    }
    document.body.getBoundingClientRect();
  })()`);
  let previous;
  for (let i = 0; i < 15; ++i) {
    wc.invalidate();
    await new Promise(resolve => setTimeout(resolve, 40));
    const image = await wc.capturePage(undefined, {stayHidden:true});
    if (image.isEmpty()) continue;
    const bitmap = image.resize({width:180,height:120}).toBitmap();
    if (i >= 2 && previous?.equals(bitmap)) return image;
    previous = bitmap;
  }
  throw new Error("Capture did not settle");
}

async function runRoundtrip({ app, session }, profile, fail) {
  // No production imports, reads or writes before all isolation checks pass.
  assert.ok(!capture, "Disk test cannot capture the screen");
  assert.equal(fs.readFileSync(path.join(profile, ".roundtrip"), "utf8"), "fresh");
  for (const name of ["vault.json", "biometric.json", "data-key.json", "sync.json", "recovery.json"]) {
    assert.ok(!fs.existsSync(path.join(profile, name)), "Profile already contains application data");
  }
  const sample = {
    master: "  fixture master 7318  ",
    fields: {
      siteInput: "Roundtrip-Example",
      aliasInput: "独立测试发布",
      accountInput: "roundtrip51@example.com",
      entryPasswordInput: "  fake-entry-value-521!  ",
    },
  };
  globalThis.fetch = async (url) => {
    if (String(url) !== "https://api.github.com/repos/kingcoco999/Coco_Dense/releases?per_page=50") {
      fail(Error("Unexpected main process network request"));
    }
    return new Response("[]", { headers: { "Content-Type": "application/json" } });
  };
  app.whenReady().then(() => restrictNetwork(session.defaultSession, fail));
  const windows = [];
  const loaded = new Promise(resolve => {
    app.on("browser-window-created", (_event, w) => {
      observe(w, fail);
      w.webContents.once("did-finish-load", () => {
        windows.push(w);
        if (windows.length === 2) resolve();
      });
    });
  });
  require(path.join(root, "main.js"));
  await loaded;
  const deadline = Date.now() + 8000;
  while (!windows.some(w => w.isVisible())) {
    assert.ok(Date.now() < deadline, "login window not shown");
    await new Promise(resolve => setTimeout(resolve, 35));
  }
  const login = windows.find(w => w.isVisible());
  const vault = windows.find(w => !w.isVisible());
  assert.ok(login && vault, "expected one visible login and a hidden vault");
  await check(login, "create", sample);
  await check(vault, "save", sample);
  const source = fs.readFileSync(path.join(profile, "vault.json"), "utf8");
  const onDisk = JSON.parse(source);
  assert.equal(onDisk.entries.length, 1);
  assert.ok(onDisk.entries[0].sealed?.data, "missing encrypted record");
  for (const text of [sample.master, ...Object.values(sample.fields)]) {
    assert.ok(!source.includes(text.trim()), "fixture plaintext found on disk");
  }
  await check(vault, "lock");
  await check(login, "cleared");
  await check(login, "rejectTrimmed", sample);
  assert.ok(login.isVisible() && !vault.isVisible(), "trimmed password opened the vault");
  await check(login, "reopen", sample);
  await check(vault, "verify", sample);
  await check(vault, "lock");
}

async function run(electron, profile, fail) {
  const { app } = electron;
  const canonical = file => fs.realpathSync.native(file);
  if (roundtrip) {
    assert.match(path.basename(profile), /^dense-smoke-[a-zA-Z0-9]{6}$/);
    assert.ok(fs.lstatSync(profile).isDirectory(), "expected a dedicated directory, not a link");
    assert.equal(canonical(path.dirname(profile)), canonical(require("node:os").tmpdir()));
    assert.ok(app.commandLine.hasSwitch("user-data-dir"), "missing temporary profile switch");
    assert.equal(canonical(app.commandLine.getSwitchValue("user-data-dir")), canonical(profile));
    if (process.platform === "darwin") {
      assert.ok(app.commandLine.hasSwitch("use-mock-keychain"), "missing isolated keychain switch");
    }
  }
  for (const name of ["userData", "sessionData"]) {
    app.setPath(name, profile);
    if (roundtrip) assert.equal(canonical(app.getPath(name)), canonical(profile), "unexpected Electron profile");
  }
  app.disableHardwareAcceleration();
  app.commandLine.appendSwitch("disable-background-networking");
  if (roundtrip) await runRoundtrip(electron, profile, fail);
  else await runFixture(electron, profile, fail);
  fs.writeFileSync(path.join(profile, "passed"), "ok");
}

if (!process.versions.electron) {
  if (archive) {
    const relative = path.relative(path.resolve(workspace,"dist"),fs.realpathSync(root));
    assert(!relative.startsWith("..") && !path.isAbsolute(relative) && path.basename(relative)==="app.asar",
      "Expected an app.asar from the local dist folder");
    require("node:child_process").execFileSync(process.execPath,[path.join(__dirname,"verify-app.cjs"),root],{stdio:"inherit"});
  }
  if (!roundtrip || capture) launch(false);
  if (roundtrip) launch(true);
} else {
  const electron = require("electron");
  const fail = (error) => {
    console.error("[native smoke]", error.stack || error);
    electron.app.exit(1);
  };
  process.on("uncaughtException", fail);
  process.on("unhandledRejection", fail);
  const timeoutMs = smokeTimeoutMs(roundtrip);
  setTimeout(() => fail(Error(`Electron smoke timeout after ${timeoutMs / 1000}s`)), timeoutMs);
  run(electron, process.env.DENSE_SMOKE_PROFILE, fail).then(() => electron.app.exit(0), fail);
}
