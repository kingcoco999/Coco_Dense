// Presentation preferences stay on this device. No vault IDs, names or search
// history are kept here.
window.createDesktopUI = function createDesktopUI({ refresh, onMenuClose }) {
  const get = id => document.getElementById(id);
  const root = document.documentElement;
  const density = get("listDensity"), grouping = get("listGrouping"), theme = get("appearanceChoice");
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)");
  const small = window.matchMedia?.("(max-height: 559px), (max-width: 740px)");
  const narrow = window.matchMedia?.("(max-width: 559px)");
  const mac = window.vault?.platform === "darwin";
  const shortcut = keys => mac ? "⌘" + keys.replace("Shift ","⇧") : "Ctrl+" + keys.replace(" ","+");
  for (const key of document.querySelectorAll("kbd[data-key]")) {
    key.textContent = shortcut(key.dataset.key);
  }
  get("quickFind").querySelector("kbd").textContent = shortcut("F");
  get("quickAdd").querySelector("kbd").textContent = shortcut("N");
  const key = control => "next-ui-" + control.id;
  const syncTheme = () => {
    root.dataset.theme = theme.value === "system" ? dark?.matches ? "dark" : "light" : theme.value;
  };
  function syncDensity() {
    root.dataset.density = density.value === "auto" ? small?.matches ? "compact" : "comfortable" : density.value;
  }
  for (const control of [theme, density, grouping]) {
    try {
      const saved = localStorage.getItem(key(control));
      if (saved && Array.from(control.options).some(o => o.value === saved)) control.value = saved;
    } catch {}
    control.addEventListener("change", () => {
      try { localStorage.setItem(key(control), control.value); } catch {}
      if (control === theme) syncTheme();
      else { syncDensity(); refresh(); }
    });
  }
  syncTheme();
  syncDensity();
  dark?.addEventListener?.("change", syncTheme);
  small?.addEventListener?.("change", () => {
    if (density.value !== "auto") return;
    syncDensity();
    refresh();
  });
  window.addEventListener("storage", event => {
    if (event.key === key(theme) && ["system","light","dark"].includes(event.newValue)) {
      theme.value = event.newValue;
      syncTheme();
    }
  });

  let opened;
  function close(focus = false) {
    if (!opened) return;
    const {panel, button} = opened;
    opened = null;
    panel.classList.add("hidden");
    button.setAttribute("aria-expanded","false");
    if (panel.id === "entryActions") {
      get("moveOptions").classList.add("hidden");
      get("moveOptions").replaceChildren();
      onMenuClose();
    }
    if (focus) button.focus({preventScroll:true});
  }
  for (const id of ["filterButton", "viewButton", "listOptionsBtn", "moreEntryBtn"]) {
    const button = get(id), panel = get(button.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      if (opened?.button === button) return close(true);
      close();
      opened = {button, panel};
      button.setAttribute("aria-expanded","true");
      panel.classList.remove("hidden");
      (panel.querySelector("select, [aria-pressed=true]") || panel.querySelector("button:not(:disabled)"))?.focus({preventScroll:true});
    });
  }
  for (const type of ["pointerdown","focusin"]) document.addEventListener(type, event => {
    if (opened && !opened.panel.contains(event.target) && !opened.button.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (!opened || event.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (["entryActions","viewOptions"].includes(opened.panel.id) && ["ArrowDown","ArrowUp","Home","End"].includes(event.key)) {
      event.preventDefault();
      const actions = [...opened.panel.querySelectorAll("button:not(:disabled)")].filter(el => !el.closest(".hidden"));
      const i = actions.indexOf(document.activeElement);
      actions[{Home:0,End:actions.length-1,ArrowDown:(i+1)%actions.length,
        ArrowUp:(i+actions.length-1)%actions.length}[event.key]]?.focus();
    }
  });
  get("doneFilters").onclick = () => close(true);
  get("resetFiltersBtn").onclick = () => {
    for (const id of ["folderScope","tagFilterSelect","priorityFilterSelect"]) get(id).selectedIndex = 0;
    refresh(true);
  };
  const removable = [...document.querySelectorAll("[data-clear-filter]")].map(button => {
    const select = get(button.dataset.clearFilter);
    button.onclick = () => {
      select.selectedIndex = 0;
      select.dispatchEvent(new Event("change"));
      (select.id === "folderScope" ? get("filterButton") : select).focus();
    };
    return {button,select};
  });

  // Mark only text already shown. Matching a private note or the hidden
  // middle of an account must never introduce it into the results list.
  let matches;
  function highlight(node) {
    if (!matches) return;
    const text = node.textContent;
    let offset = 0;
    const parts = [];
    for (const hit of text.matchAll(matches)) {
      const fragment = document.createElement("mark");
      fragment.textContent = hit[0];
      parts.push(text.slice(offset,hit.index),fragment);
      offset = hit.index + hit[0].length;
    }
    if (offset) node.replaceChildren(...parts,text.slice(offset));
  }
  function filters(query) {
    const terms = query.split(/\s+/).filter(Boolean).sort((a,b) => b.length-a.length);
    matches = terms.length && query.length < 1024
      ? new RegExp(terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"giu") : null;
    get("clearQuery").classList.toggle("hidden", !query);
    let applied = 0;
    for (const {button,select} of removable) {
      const active = select.selectedIndex > 0;
      if (active) applied++;
      const name = select.selectedOptions[0]?.textContent || "";
      select.classList.toggle("selected", active);
      select.title = name;
      button.classList.toggle("hidden", !active);
      button.title = active ? "移除筛选 · " + name : "";
      button.setAttribute("aria-label", button.title);
      if (select.id === "folderScope") button.querySelector("span").textContent = active ? name : "";
    }
    const count = get("filterCount");
    count.classList.toggle("hidden", !applied);
    count.textContent = applied ? String(applied) : "";
    get("filterButton").setAttribute("aria-label", applied ? "筛选记录，已应用 " + applied + " 项" : "筛选记录");
  }

  function mode(mode, stale) {
    const editing = mode === "edit", settings = mode === "settings";
    const primary = get("newEntryBtn");
    const label = settings ? "返回保险箱" : editing ? (stale ? "另存副本" : "保存") : "新增记录";
    primary.setAttribute("aria-label",label);
    const mod = window.vault?.platform === "darwin" ? "⌘" : "Ctrl+";
    primary.title = label + (settings ? "" : " (" + mod + (editing ? "S" : "N") + ")");
    get("readActions").classList.toggle("hidden",mode !== "read");
    get("editActions").classList.toggle("hidden",!editing);
    get("vaultScreen").dataset.mode = mode;
    if (mode !== "read" && opened?.panel.id === "entryActions") close();
  }

  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns,"svg");
    svg.setAttribute("class","icon");
    svg.setAttribute("aria-hidden","true");
    const use = document.createElementNS(ns,"use");
    use.setAttribute("href","#i-" + name);
    svg.append(use);
    return svg;
  }
  // Truncate only the visual presentation. Full field values remain available
  // for text selection, assistive technology and copying.
  const expanders = [...document.querySelectorAll(".expand-field")].map(button => {
    const id = button.getAttribute("aria-controls");
    const target = get(id), label = button.getAttribute("aria-label");
    function expand(value) {
      target.classList.toggle("expanded",value);
      button.setAttribute("aria-expanded",String(value));
      button.setAttribute("aria-label",value ? label.replace("展开完整","收起") : label);
      button.textContent = value ? "收起" : "展开";
    }
    button.onclick = () => expand(!target.classList.contains("expanded"));
    return {button, target, expand};
  });
  function measureFields() {
    if (get("readView").classList.contains("hidden")) return;
    for (const {button,target} of expanders) {
      // A single clipped pixel can replace an entire email suffix with an
      // ellipsis. CSSOM scrollWidth/clientWidth round to integer CSS pixels.
      const range = document.createRange();
      range.selectNodeContents(target);
      const truncated = target.scrollWidth > target.clientWidth || target.scrollHeight > target.clientHeight ||
        (range.getBoundingClientRect?.().width ?? 0) > target.getBoundingClientRect().width;
      button.classList.toggle("hidden", !truncated && !target.classList.contains("expanded"));
    }
  }
  function collapseFields() {
    for (const {button,expand} of expanders) {
      expand(false);
      button.classList.add("hidden");
    }
  }
  if (window.ResizeObserver) {
    const resizer = new ResizeObserver(measureFields);
    resizer.observe(get("readView"));
    for (const {target} of expanders) resizer.observe(target);
  }

  let measureFrame;
  function identity(entry, badge) {
    const title = get("siteValue");
    const site = entry.site || "未命名";
    title.textContent = [site, entry.alias, badge].filter(Boolean).join(" · ");
    get("pinEntryBtn").querySelector("span").textContent = entry.pinned ? "取消置顶" : "置顶记录";
    if (measureFrame) cancelAnimationFrame(measureFrame);
    measureFrame = requestAnimationFrame(measureFields);
  }
  return {close, mode, icon, identity, collapseFields, filters, highlight,
    get menuOpen() { return Boolean(opened); },
    get singlePane() { return Boolean(narrow?.matches); },
    get grouping() { return grouping.value; },
    get compact() { return root.dataset.density === "compact"; },
  };
};
