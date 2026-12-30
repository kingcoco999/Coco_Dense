// The list and the masked search preview share the same copy controls.
// Only an explicit search match may populate the preview.
window.createEntryPreview = function ({hint, icon, normalizePriority, open, copy}) {
  const preview = document.getElementById("searchPreview");
  const showResult = document.getElementById("openMatch");
  let current = null;
  showResult.onclick = () => {
    if (current) open(current);
  };

  function node(tag, name, text = "") {
    const el = document.createElement(tag);
    el.className = name;
    el.textContent = text;
    return el;
  }

  function actions(entry, compact = false) {
    const bar = node("div",compact ? "quick-copies row-copies" : "quick-copies");
    const who = [entry.site, entry.alias].filter(Boolean).join(" · ");
    for (const [field,label,symbol] of [["account","账号","account"],["password","密码","key"]]) {
      const button = node("button","quick-copy");
      button.type = "button";
      button.dataset.quickCopy = field;
      button.disabled = !entry[field];
      if (compact) button.tabIndex = -1;
      button.title = (button.disabled ? "未填写" : "复制") + label;
      button.setAttribute("aria-label", "复制「" + who + "」的" + label);
      button.append(icon(symbol),node("span","",compact ? label : "复制" + label));
      button.addEventListener("click",event=>{
        event.stopPropagation();
        if (!button.disabled && button.isConnected) copy(button,entry,field);
      });
      bar.append(button);
    }
    return bar;
  }

  function clear() {
    current = null;
    preview.replaceChildren();
    preview.classList.add("hidden");
    showResult.classList.add("hidden");
  }

  function render(entry) {
    clear();
    if (!entry || entry.deletedAt) return;
    current = entry;
    const main = node("button","match-entry");
    main.type = "button";
    const {label, account, badge} = hint(entry);
    const dot = node("span","priority-dot " + normalizePriority(entry.priority));
    dot.setAttribute("aria-hidden","true");
    const title = [entry.site,label,badge].filter(Boolean).join(" · ") || "未命名";
    const info = node("span","match-label");
    info.append(node("strong","",title),node("small","",account || "未填写账号"));
    main.append(dot,info);
    main.title = [title,account].filter(Boolean).join(" · ");
    main.onclick = () => { if (main.isConnected) open(entry); };
    preview.append(main,actions(entry));
    preview.classList.remove("hidden");
    showResult.classList.remove("hidden");
  }
  return {listActions:entry=>actions(entry,true), clear, render, get current(){ return current; }};
};
