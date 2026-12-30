// Native dialogs provide focus containment, keyboard navigation and Escape.
(function () {
  const byId = id => document.getElementById(id);
  const show = el => {
    if (!el.open) el.showModal ? el.showModal() : el.setAttribute("open", "");
  };
  const hide = el => {
    if (el.open) el.close ? el.close() : el.removeAttribute("open");
  };
  function line(type, text) {
    const node = document.createElement(type);
    node.textContent = text;
    return node;
  }

  // The picker has its own query and viewport. It never changes sidebar filters.
  function createAccountPicker({ hint, search, switchTo }) {
    const dialog = byId("accountDialog"), query = byId("peerSearch");
    const choices = byId("peerChoices"), total = byId("peerCount");
    let source, current, folders, renderedTerm, cursor = -1;
    const list = window.VaultList.attach({list:choices, empty:byId("peerEmpty"),
      renderRow({entry,folder},index) {
        const {account, label, badge} = hint(entry);
        const row = line("button", "");
        row.type = "button";
        row.tabIndex = -1;
        row.id = "peer-option-" + index;
        row.className = "peer-option";
        row.setAttribute("role","option");
        row.setAttribute("aria-selected", String(entry.id === current));
        const primary = line("b", [label || "未填写用途", badge].filter(Boolean).join(" · "));
        const context = folder?.name || "未分组";
        const details = line("span", [account || "未填写账号", context === label ? "" : context].filter(Boolean).join(" · "));
        const marker = line("span", entry.id === current ? "✓ 当前" : "");
        row.title = [primary.textContent, details.textContent].join(" · ");
        row.append(primary, details, marker);
        row.onmousedown = e => e.preventDefault();
        row.onclick = () => choose(index);
        row.classList.toggle("keyboard-target",cursor === index);
        return row;
      }
    });
    function choose(index) {
      const entry = list.model?.rows[index]?.entry;
      if (!source || !entry) return;
      const id = entry.id;
      close();
      switchTo(id);
    }
    function render() {
      if (!source) return;
      const term = query.value.trim();
      // Some IMEs finish with compositionend, others also send a final input.
      // Don't rebuild the same results or reset a keyboard selection twice.
      if (term === renderedTerm) return;
      renderedTerm = term;
      const matches = term ? search(source, {query:term, folders, includeNotes:false}) : source;
      const model = window.VaultList.makeModel({entries:matches, folders, flat:true, scope:null});
      cursor = -1;
      query.removeAttribute("aria-activedescendant");
      total.textContent = (term ? matches.length + " / " : "") + source.length + " 个";
      list.update(model, { scrollTop:0, reveal:term ? -1 : model.byId.get(current) });
    }
    function open(entry,entries,groups) {
      source = entries;
      current = entry.id;
      folders = groups;
      const title = byId("accountTitle");
      title.textContent = entry.site + " · 切换账号";
      title.title = title.textContent;
      show(dialog);
      render();
      query.focus({preventScroll:true});
    }
    function close() {
      if (!source) return;
      hide(dialog);
      source = folders = current = renderedTerm = null;
      cursor = -1;
      query.value = total.textContent = "";
      query.removeAttribute("aria-activedescendant");
      byId("accountTitle").textContent = "切换账号";
      byId("accountTitle").removeAttribute("title");
      list.update(window.VaultList.makeModel({entries:[], folders:[], flat:true, scope:null}));
    }
    query.oninput = e => { if (!e.isComposing) render(); };
    query.addEventListener("compositionend", render);
    query.onkeydown = event => {
      if (event.isComposing || event.keyCode === 229) return;
      const model = list.model, length = model?.rows.length;
      if (!source || !length) return;
      if (event.key === "Enter") {
        event.preventDefault();
        if (cursor >= 0 || query.value.trim()) choose(Math.max(cursor,0));
        return;
      }
      if (!["ArrowDown","ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const start = cursor >= 0 ? cursor : query.value.trim() ? (delta > 0 ? -1 : 0) : model.byId.get(current);
      cursor = (start + delta + length) % length;
      choices.querySelector(".keyboard-target")?.classList.remove("keyboard-target");
      const item = list.show(cursor);
      item.classList.add("keyboard-target");
      query.setAttribute("aria-activedescendant",item.id);
    };
    byId("accountClose").onclick = close;
    dialog.oncancel = e => { e.preventDefault(); close(); };
    return { open, close };
  }

  function create({ hint, select, cancel, resolve, search, switchTo }) {
    const accounts = createAccountPicker({ hint, search, switchTo });
    const health = byId("healthDialog"), conflicts = byId("conflictDialog");
    const list = byId("healthList"), filters = [...health.querySelectorAll("[data-risk]")];
    const pageSize = 32;
    let report, records, risk, page, lastCheckedId, relatedId;
    let groupIndex = 0;
    const reuseNav = byId("reuseNav"), groupLabel = byId("reuseGroup");
    const previousGroup = byId("prevReuseGroup"), nextGroup = byId("nextReuseGroup");
    const healthIds = () => risk === "reused" ? report.reuseGroups[groupIndex] || [] : report[risk];
    const healthEntry = byId("healthBtn");
    function rememberCheck(id) {
      lastCheckedId = id;
      relatedId = id && risk === "reused" ? healthIds().find(peer => peer !== id) : null;
      healthEntry.title = id ? "继续检查密码健康" : "密码健康";
      healthEntry.setAttribute("aria-label", healthEntry.title);
      healthEntry.querySelector("span").textContent = id ? "继续检查" : "密码健康";
      healthEntry.classList.toggle("in-progress", Boolean(id));
    }
    const reasons = {
      reused: "相同密码用于多条记录。请分别在对应网站设置不同的密码。",
      weak: "密码少于 12 个字符，或只重复同一字符。",
      old: "距离上次修改已满 365 天。请优先检查敏感账号。"
    };
    function renderHealth() {
      const ids = healthIds();
      const groupCount = risk === "reused" ? report.reuseGroups.length : 0;
      reuseNav.classList.toggle("hidden", groupCount < 2);
      groupLabel.textContent = groupCount > 1
        ? "第 " + (groupIndex+1) + " / " + groupCount + " 组 · " + ids.length + " 条" : "";
      previousGroup.disabled = groupIndex === 0;
      nextGroup.disabled = groupIndex + 1 >= groupCount;
      for (const btn of filters) {
        const key = btn.dataset.risk;
        btn.querySelector("strong").textContent = report[key].length;
        btn.setAttribute("aria-pressed", String(key === risk));
      }
      byId("healthReason").textContent = groupCount > 1
        ? "同组账号使用相同密码。请先在对应网站更改，再更新保险箱。"
        : reasons[risk] + (risk === "old" && report.estimated
          ? " 其中 " + report.estimated + " 条按记录修改或创建时间估算。" : "");
      list.replaceChildren();
      const offset = page * pageSize;
      for (const id of ids.slice(offset, offset + pageSize)) {
        const e = records.get(id);
        const {label, account, badge} = hint(e);
        const row = line("button", "");
        row.type = "button";
        row.append(line("b", [e.site || "未命名", label, badge].filter(Boolean).join(" · ")));
        if (risk === "old" && (e.passwordChangedAtEstimated || !Number.isFinite(Date.parse(e.passwordChangedAt)))) {
          row.append(line("em", "估算"));
        }
        row.append(line("span", account || "未填写账号"), line("span", "›"));
        row.addEventListener("click", () => { rememberCheck(id); closeHealth(); select(id); });
        if (id === lastCheckedId) row.setAttribute("aria-current", "true");
        list.append(row);
      }
      if (!ids.length) list.append(line("p", report.checked ? "本次未发现此类记录" : "暂无可检查的密码"));
      list.scrollTop = 0;
      byId("healthPage").textContent = ids.length ? (offset + 1) + "–" + Math.min(offset + pageSize, ids.length) + " / " + ids.length : "";
      byId("healthPrev").disabled = page === 0;
      byId("healthNext").disabled = offset + pageSize >= ids.length;
      byId("healthPages").classList.toggle("hidden", ids.length <= pageSize);
    }
    function openHealth(entries) {
      report = window.VaultHealth.inspect(entries);
      records = new Map(entries.map(e => [e.id, e]));
      if (!lastCheckedId) {
        risk = filters.find(b => report[b.dataset.risk].length)?.dataset.risk || "reused";
        groupIndex = page = 0;
      } else {
        // Password changes can dissolve or reorder the groups. Keep only an
        // id for the last item and a peer, and locate them in the new report.
        if (risk === "reused") {
          let current = report.reuseGroups.findIndex(group => group.includes(lastCheckedId));
          if (current < 0 && relatedId) current = report.reuseGroups.findIndex(group => group.includes(relatedId));
          groupIndex = current >= 0 ? current : Math.max(0, Math.min(groupIndex, report.reuseGroups.length-1));
        }
        const ids = healthIds();
        const position = ids.indexOf(lastCheckedId);
        page = position >= 0 ? Math.floor(position / pageSize)
          : Math.max(0, Math.min(page, Math.ceil(ids.length / pageSize) - 1));
      }
      byId("healthIntro").textContent = "已在本机检查 " + report.checked + " 条有密码的记录，同一条可命中多项。";
      renderHealth();
      show(health);
      if (lastCheckedId) {
        const current = list.querySelector("[aria-current]");
        (current || filters.find(b => b.dataset.risk === risk))?.focus();
        current?.scrollIntoView?.({block:"nearest"});
      }
    }
    function closeHealth() {
      hide(health);
      report = records = null;
      list.replaceChildren();
      reuseNav.classList.add("hidden");
      groupLabel.textContent = "";
      for (const id of ["healthReason", "healthIntro", "healthPage"]) byId(id).textContent = "";
      filters.forEach(btn => btn.querySelector("strong").textContent = "");
    }
    function resetHealth() {
      closeHealth();
      rememberCheck(null);
      risk = page = null;
    }
    filters.forEach(btn => btn.addEventListener("click", () => {
      if (!report) return;
      rememberCheck(null);
      risk = btn.dataset.risk; groupIndex = page = 0; renderHealth();
    }));
    function moveGroup(direction) {
      if (!report || risk !== "reused" || !report.reuseGroups[groupIndex+direction]) return;
      groupIndex += direction;
      page = 0;
      renderHealth();
      if (direction > 0 && nextGroup.disabled) previousGroup.focus();
      if (direction < 0 && previousGroup.disabled) nextGroup.focus();
    }
    previousGroup.onclick = () => moveGroup(-1);
    nextGroup.onclick = () => moveGroup(1);
    byId("healthPrev").onclick = () => { if (report && page > 0) { --page; renderHealth(); } };
    byId("healthNext").onclick = () => { if (report && (page + 1) * pageSize < healthIds().length) { ++page; renderHealth(); } };
    byId("healthClose").onclick = resetHealth;
    health.oncancel = e => { e.preventDefault(); resetHealth(); };

    const sides = [...conflicts.querySelectorAll("[data-side]")];
    const next = byId("conflictNext"), apply = byId("conflictApply"), prev = byId("conflictPrev");
    const choiceList = byId("choiceList"), reviewPageSize = 16;
    const browse = byId("browseConflicts"), jump = byId("jumpPending");
    let pending, choices, index, localCount, scene, reviewPage;
    function reviewMode(mode) {
      scene = mode;
      const review = mode === "review", directory = mode === "directory", compare = mode === "compare";
      byId("conflictTitle").textContent = review ? "复核选择" : directory ? "冲突目录" : "选择要保留的版本";
      byId("conflictIntro").textContent = review
        ? (pending.mode === "download" ? "本次只更新本机，后续自动同步仍可能上传本机改动。" : "确认后会更新本机和云端。") + " 点击任一项可修改选择。"
        : directory ? "选择一项查看两端差异，已做的选择会保留。"
        : "两端的修改不同。请选择要保留的完整版本，确认前不会应用任何选择。";
      byId("conflictOptions").classList.toggle("hidden", !compare);
      byId("conflictDescription").classList.toggle("hidden", !compare);
      byId("conflictReview").classList.toggle("hidden", compare);
      next.classList.toggle("hidden", !compare);
      jump.classList.toggle("hidden", !directory);
      apply.classList.toggle("hidden", !review);
      apply.disabled = !review;
      prev.textContent = compare ? "上一条" : "返回";
      if (!review) {
        byId("removalSummary").classList.add("hidden");
        byId("removalSummary").textContent = "";
      }
    }
    function sideName(value) {
      return [value.site, value.alias].filter(Boolean).join(" · ");
    }
    function renderChoices() {
      const items = pending.conflicts;
      const start = reviewPage * reviewPageSize, end = Math.min(items.length, start + reviewPageSize);
      choiceList.replaceChildren();
      for (let i = start; i < end; i++) {
        const item = items[i], side = choices.get(item.id);
        const value = item[side] || (item.local.missing ? item.remote : item.local);
        const other = value === item.local ? item.remote : item.local;
        const name = sideName(value) || sideName(other) || "未命名";
        const chosen = !side ? "待选择" : side === "local" ? "保留本机" : "保留云端";
        const effect = !side ? value.accountHint : value.missing ? "已永久删除" : value.deleted ? "在回收站" : value.accountHint;
        const row = line("button", "");
        row.type = "button";
        row.classList.toggle("undecided", !side);
        row.classList.toggle("removal", Boolean(side && (value.missing || value.deleted)));
        if (i === index) row.setAttribute("aria-current","true");
        const identity = line("span","");
        identity.append(line("b", (item.kind === "folder" ? "分组 · " : "") + name),
          line("small", [effect, item.fields.join("、")].filter(Boolean).join(" · ")));
        row.append(identity, line("span", chosen + " ›"));
        row.title = identity.textContent;
        row.onclick = () => { if (pending && scene !== "compare") editChoice(i); };
        choiceList.append(row);
      }
      byId("choicePages").classList.toggle("hidden", items.length <= reviewPageSize);
      byId("choicePage").textContent = (start + 1) + "–" + end + " / " + items.length;
      byId("choicePrev").disabled = !start;
      byId("choiceNext").disabled = end === items.length;
      choiceList.scrollTop = 0;
    }
    function reviewChoices() {
      if (choices.size !== pending.conflicts.length) return;
      reviewMode("review");
      byId("conflictProgress").textContent = "共 " + choices.size + " 项";
      let missing = 0, trashed = 0, unfiled = 0;
      for (const item of pending.conflicts) {
        const value = item[choices.get(item.id)];
        if (value.missing) missing++;
        else if (value.deleted) trashed++;
        if (value.missing && value.unfiled) {
          unfiled += value.unfiled.count;
          for (const linked of value.unfiled.conditional) unfiled += Number(choices.get(linked.id) === linked.side);
        }
      }
      const summary = byId("removalSummary");
      summary.classList.toggle("hidden", !(missing || trashed));
      summary.textContent = [missing && missing + " 项保留永久删除状态", trashed && trashed + " 项保留在回收站",
        unfiled && unfiled + " 条记录移到未分组"].filter(Boolean).join("，");
      prev.disabled = false;
      apply.textContent = pending.mode === "download" ? "仅合并到本机" : "应用选择并同步";
      renderChoices();
      choiceList.children[index - reviewPage * reviewPageSize]?.focus();
    }
    function editChoice(position) {
      index = position;
      reviewMode("compare");
      renderConflict();
      const selected = choices.get(pending.conflicts[index].id);
      (sides.find(button => button.dataset.side === selected) || sides[0]).focus();
    }
    function renderConflict() {
      const item = pending.conflicts[index];
      byId("choiceFill").style.transform = "scaleX(" + choices.size / pending.conflicts.length + ")";
      byId("choiceSummary").textContent = choices.size
        ? "本机 " + localCount + " · 云端 " + (choices.size - localCount)
        : "尚未选择";
      byId("conflictProgress").textContent = (item.kind === "folder" ? "分组" : "记录") +
        " " + (index + 1) + " / " + pending.conflicts.length;
      byId("conflictFields").textContent = "差异字段 · " + (item.fields.join("、") || "记录状态");
      for (const button of sides) {
        const side = button.dataset.side, value = item[side];
        const name = sideName(value);
        const time = Date.parse(value.updatedAt);
        const stamp = Number.isFinite(time)
          ? new Date(time).toLocaleString("zh-CN", {hour12:false}) : "修改时间未知";
        button.querySelector(".preview").replaceChildren(
          line("b", value.missing ? "已永久删除" : name || "未命名"),
          line("span", value.missing ? "保留删除状态" : value.deleted ? "已移至回收站" : value.accountHint || "正常"),
          line("small", value.missing ? "" : stamp));
        button.setAttribute("aria-pressed", String(choices.get(item.id) === side));
      }
      prev.disabled = index === 0;
      next.disabled = !choices.has(item.id);
      const remaining = pending.conflicts.length - choices.size;
      browse.classList.toggle("hidden", pending.conflicts.length < 2 || !remaining);
      next.textContent = !remaining || (remaining === 1 && !choices.has(item.id)) ? "复核选择" : "下一条";
    }
    function openConflict(data, stale = false) {
      pending = data;
      choices = new Map();
      localCount = 0;
      index = reviewPage = 0;
      reviewMode("compare");
      if (stale) byId("conflictIntro").textContent = "版本已变化，原选择未应用。请核对最新差异，重新选择要保留的完整版本。";
      renderConflict();
      show(conflicts);
    }
    function closeConflict() {
      hide(conflicts);
      reviewMode("compare");
      pending = choices = null;
      byId("choiceFill").style.transform = "scaleX(0)";
      byId("choiceSummary").textContent = "";
      for (const id of ["conflictFields","conflictProgress","choicePage","removalSummary","choiceList"]) byId(id).textContent = "";
      for (const btn of sides) {
        btn.setAttribute("aria-pressed","false");
        btn.querySelector(".preview").replaceChildren();
      }
    }
    sides.forEach(btn => btn.onclick = () => {
      if (!pending || scene !== "compare") return;
      const id = pending.conflicts[index].id;
      localCount += Number(btn.dataset.side === "local") - Number(choices.get(id) === "local");
      choices.set(id, btn.dataset.side);
      renderConflict();
    });
    browse.onclick = () => {
      if (!pending || scene !== "compare" || choices.size === pending.conflicts.length) return;
      reviewMode("directory");
      reviewPage = Math.floor(index / reviewPageSize);
      byId("conflictProgress").textContent = (pending.conflicts.length - choices.size) + " 项待选择";
      prev.disabled = false;
      renderChoices();
      choiceList.querySelector("[aria-current]")?.focus();
    };
    function nextPending() {
      const items = pending.conflicts;
      for (let step = 1; step <= items.length; step++) {
        const i = (index+step) % items.length;
        if (!choices.has(items[i].id)) return editChoice(i);
      }
    }
    jump.onclick = () => { if (pending && scene === "directory") nextPending(); };
    prev.onclick = () => {
      if (pending && (scene !== "compare" || index)) editChoice(scene !== "compare" ? index : index - 1);
    };
    byId("choicePrev").onclick = () => { if (pending && scene !== "compare" && reviewPage) { --reviewPage; renderChoices(); } };
    byId("choiceNext").onclick = () => {
      if (pending && scene !== "compare" && (reviewPage + 1) * reviewPageSize < pending.conflicts.length) { ++reviewPage; renderChoices(); }
    };
    next.onclick = () => {
      if (!pending || scene !== "compare" || next.disabled) return;
      if (choices.size === pending.conflicts.length) {
        reviewPage = Math.floor(index / reviewPageSize);
        reviewChoices();
      } else nextPending();
    };
    apply.onclick = event => {
      if (!pending || scene !== "review" || event.detail > 1 || choices.size !== pending.conflicts.length) return;
      const resolution = { conflictToken: pending.conflictToken,
        choices: Array.from(choices, ([id,side]) => ({ id, side })) };
      const mode = pending.mode;
      closeConflict();
      resolve(mode, resolution);
    };
    byId("conflictCancel").onclick = () => { closeConflict(); cancel(); };
    conflicts.oncancel = e => { e.preventDefault(); closeConflict(); cancel(); };
    return { accounts, openConflict, openHealth, closeConflict, closeHealth, resetHealth,
      clear() { accounts.close(); closeConflict(); resetHealth(); } };
  }
  window.ReviewPanels = { create };
})();
