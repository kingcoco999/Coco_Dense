// Render visible characters only while the user explicitly has the sheet open.
// No plaintext in titles, tooltips, attributes or live-region announcements.
window.createLargeType = function () {
  const dialog = document.getElementById("largeTypeDialog");
  const grid = document.getElementById("largeTypeGrid");
  const count = document.getElementById("largeTypeCount");
  const dismiss = document.getElementById("closeLargeType");
  const segmenter = new Intl.Segmenter(undefined, {granularity:"grapheme"});
  function clear() {
    if (grid.firstChild) grid.replaceChildren();
    count.textContent = "";
  }
  function close() {
    if (dialog.open) dialog.close ? dialog.close() : dialog.removeAttribute("open");
    clear();
  }
  function open(value) {
    if (!value || dialog.open) return;
    let group, index = 0;
    const groups = document.createDocumentFragment();
    for (const {segment} of segmenter.segment(value)) {
      if (index % 4 === 0) {
        group = document.createElement("div");
        groups.append(group);
      }
      const cell = document.createElement("span");
      const char = document.createElement("b");
      const position = document.createElement("small");
      position.textContent = String(++index);
      if (segment === " ") char.textContent = "空格";
      else if (segment === "\t") char.textContent = "Tab";
      else if (/^[\r\n]+$/.test(segment)) char.textContent = "换行";
      else if (/^[\p{C}\p{Z}]+$/u.test(segment)) {
        char.textContent = "U+" + segment.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");
      } else char.textContent = segment;
      if (char.textContent !== segment) char.classList.add("type-space");
      if (/^\p{N}/u.test(segment)) char.classList.add("type-digit");
      else if (!/^\p{L}/u.test(segment)) char.classList.add("type-symbol");
      cell.append(char,position);
      group.append(cell);
    }
    count.textContent = index + " 位";
    grid.replaceChildren(groups);
    dialog.showModal ? dialog.showModal() : dialog.setAttribute("open","");
    grid.scrollTop = 0;
    dismiss.focus({preventScroll:true});
  }
  dismiss.onclick = close;
  dialog.oncancel = event => { event.preventDefault(); close(); };
  dialog.onclose = () => { if (!dialog.open) clear(); };
  return {open,close};
};
