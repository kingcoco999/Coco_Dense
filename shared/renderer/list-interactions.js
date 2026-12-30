// List-only interactions. No credentials, ids or titles leave this window via
// the OS dragboard. A drop is always resolved against the current list model.
window.createListInteractions = function ({list, model, canChange, place, move, closeMenus}) {
  const notice = document.getElementById("moveNotice");
  const status = document.getElementById("moveStatus");
  const undo = document.getElementById("undoMove");
  const outside = document.getElementById("dropOutside");
  undo.title = "撤销 (" + (window.vault?.platform === "darwin" ? "⌘Z" : "Ctrl+Z") + ")";
  let undoAction, timer;
  function clearNotice() {
    clearTimeout(timer);
    undoAction = null;
    notice.classList.add("hidden");
    status.title = status.textContent = "";
  }
  function countdown() {
    clearTimeout(timer);
    if (undoAction && !notice.matches(":hover") && document.activeElement !== undo) {
      timer = setTimeout(clearNotice, 8000);
    }
  }
  function notify(label, onUndo) {
    undoAction = onUndo;
    status.title = status.textContent = label;
    notice.classList.remove("hidden");
    countdown();
  }
  function undoLast() {
    if (!undoAction || !canChange()) return false;
    const action = undoAction;
    clearNotice();
    action();
    return true;
  }
  undo.onclick = undoLast;
  notice.addEventListener("pointerenter", () => clearTimeout(timer));
  notice.addEventListener("pointerleave", countdown);
  undo.addEventListener("focus", () => clearTimeout(timer));
  undo.addEventListener("blur", countdown);

  function open(menu, event, target) {
    const rect = target.getBoundingClientRect();
    const atAnchor = event.type === "keydown" || !(event.clientX || event.clientY);
    place(menu, atAnchor ? rect.left + 12 : event.clientX, atAnchor ? rect.bottom : event.clientY);
    menu.scrollTop = 0;
    menu.querySelector("button:enabled")?.focus({preventScroll:true});
    menu.onkeydown = e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") e.preventDefault();
        closeMenus();
        if (target.isConnected) target.focus({preventScroll:true});
        else document.getElementById("searchInput").focus();
        return;
      }
      if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const options = [...menu.querySelectorAll("button:enabled")];
      const i = options.indexOf(document.activeElement);
      const last = options.length - 1;
      const forward = e.key === "ArrowDown" || e.key === "ArrowRight";
      const next = e.key === "Home" ? 0 : e.key === "End" ? last :
        (i + (forward ? 1 : -1) + options.length) % options.length;
      options[next]?.focus();
    };
  }

  let drag, frame, target, draggedPointer = null;
  // Chromium emits a click at the capture target after pointerup, even when
  // the pointer crossed the entire list. Don't interpret that as a blank click.
  document.addEventListener("pointerdown", () => { draggedPointer = null; }, true);
  document.addEventListener("click", e => {
    if (draggedPointer === null || e.pointerId !== draggedPointer) return;
    draggedPointer = null;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  function highlight(node) {
    if (node === target) return;
    target?.classList.remove("drop-target");
    target = node;
    target?.classList.add("drop-target");
  }
  function destination(x,y) {
    const hit = document.elementFromPoint(x,y);
    const group = hit?.closest(".folder-item");
    if (group && list.contains(group) && group.dataset.folder !== drag.folderId) return group;
    if (outside.contains(hit) && drag.folderId) return outside;
    return null;
  }
  function stop() {
    if (!drag) return;
    const {node, pointerId} = drag;
    drag = null;
    window.removeEventListener("pointermove", moving);
    window.removeEventListener("pointerup", drop);
    window.removeEventListener("pointercancel", stop);
    if (list.hasPointerCapture?.(pointerId)) list.releasePointerCapture(pointerId);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    highlight(null);
    node.classList.remove("drag-source");
    outside.classList.add("hidden");
    document.body.classList.remove("moving-record");
  }
  function scrollEdge() {
    frame = 0;
    if (!drag?.active) return;
    const {x,y} = drag;
    const rect = list.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
    const dy = Math.max(0,y-rect.bottom+30) - Math.max(0,rect.top+30-y);
    if (!dy) return;
    const before = list.scrollTop;
    list.scrollTop += Math.sign(dy) * Math.ceil(Math.abs(dy)/3);
    highlight(destination(x,y));
    if (list.scrollTop !== before) frame = requestAnimationFrame(scrollEdge);
  }
  function moving(e) {
    if (e.pointerId !== drag.pointerId) return;
    if (!(e.buttons & 1) || !canChange() || model() !== drag.model) return stop();
    if (!drag.active) {
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y) < 6) return;
      drag.active = true;
      closeMenus();
      try { list.setPointerCapture(e.pointerId); }
      catch { return stop(); } // The pointer can be released while a frame is queued.
      draggedPointer = e.pointerId;
      drag.node.classList.add("drag-source");
      document.body.classList.add("moving-record");
      outside.textContent = drag.folderId ? "拖到这里移出分组" : "拖到分组名称上";
      outside.classList.remove("hidden");
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    highlight(destination(drag.x,drag.y));
    if (!frame) frame = requestAnimationFrame(scrollEdge);
  }
  function drop(e) {
    if (e.pointerId !== drag.pointerId) return;
    const {entry,active,model:started} = drag;
    const to = active && destination(e.clientX,e.clientY);
    stop();
    if (to && canChange() && started === model()) move(entry, to.dataset.folder || "");
  }
  list.addEventListener("pointerdown", e => {
    if (e.button !== 0 || e.pointerType === "touch" || e.ctrlKey || e.metaKey || drag || !canChange() ||
        e.target.closest("[data-quick-copy]")) return;
    const node = e.target.closest(".vault-item");
    const current = model();
    if (!node || current?.flat || !current?.byFolder.size) return;
    const row = current.rows[Number(node.dataset.row)];
    if (!row?.entry) return;
    drag = {node, model:current, entry:row.entry, folderId:row.folder?.id || "",
      x:e.clientX,y:e.clientY,pointerId:e.pointerId};
    window.addEventListener("pointermove", moving);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", stop);
  });
  list.addEventListener("lostpointercapture", stop);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && drag) { e.preventDefault(); stop(); }
  });
  return {
    open, notify, stop, undoLast,
    reset() { stop(); closeMenus(); clearNotice(); },
  };
};
