// One logical list drives keyboard navigation, search results and DOM windowing.
// No credentials, queries or selections are persisted by this module.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.VaultList = factory();
})(typeof window === "undefined" ? globalThis : window, () => {
  "use strict";
  const ROW = 56, GROUP = 36;

  // Compute keys once per record instead of parsing two dates per comparison.
  // Keep source order for exact ties and never rearrange the vault array.
  function sortEntries(entries, priorityScore, byRecency = false, capture) {
    const compare = byRecency ? (a, b) => b.time - a.time
      : (a, b) => b.pinned - a.pinned || b.score - a.score || b.time - a.time;
    const keyed = new Array(entries.length);
    let sorted = true;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const lastUsed = entry.lastUsedAt;
      keyed[i] = {
        index:i, entry, pinned: Boolean(entry.pinned), score: priorityScore(entry.priority),
        time: (typeof lastUsed === "string" ? Date.parse(lastUsed) : Number(lastUsed)) || 0,
      };
      if (sorted && i && compare(keyed[i - 1], keyed[i]) > 0) sorted = false;
    }
    if (!sorted) keyed.sort(compare);
    if (capture) {
      const order = new Uint32Array(keyed.length);
      for (let i = 0; i < keyed.length; ++i) order[i] = keyed[i].index;
      capture(order);
    }
    return keyed.map(item => item.entry);
  }

  // The renderer commits edits by replacing the source array. Only cache
  // numeric positions from a complete sort, never the entries or text.
  function createSorter(priorityScore) {
    let orders = new WeakMap();
    function sort(source, matches, recent = false) {
      if (source.length < 50000 || matches.length < source.length / 20) {
        return sortEntries(matches, priorityScore, recent);
      }
      const cached = orders.get(source);
      if (!cached || cached.recent !== recent) {
        // Avoid sorting the entire vault for a narrow query or temporary view.
        if (matches.length !== source.length) return sortEntries(matches, priorityScore, recent);
        return sortEntries(matches, priorityScore, recent, order => orders.set(source, {recent,order}));
      }
      // filter() emits a subsequence in source order. Scan contiguous memory
      // first, then use the cached sort order only for matching rows.
      const mask = new Uint8Array(source.length);
      let n = 0;
      for (let i = 0; i < source.length && n < matches.length; ++i) {
        if (source[i] === matches[n]) { mask[i] = 1; ++n; }
      }
      if (n !== matches.length) return sortEntries(matches, priorityScore, recent);
      const sorted = new Array(n);
      let position = 0;
      for (let i = 0; i < cached.order.length; ++i) {
        const index = cached.order[i];
        if (mask[index]) sorted[position++] = source[index];
      }
      return sorted;
    }
    return { sort, clear() { orders = new WeakMap(); } };
  }

  const makeModel = ({ entries, folders, isCollapsed, flat, scope, groupFor, folded,
    subgroupFor, rowSize = ROW, nestedSize = rowSize, headingSize = GROUP }) => {
    const groups = new Map(folders.map(folder => [folder.id, { folder, entries: [] }]));
    const unfiled = { folder: null, entries: [] };
    const rows = [], byId = new Map(), byFolder = new Map();
    const sites = groupFor && [];
    let siteCount;
    let height = 0, count = 0;
    function appendEntry(entry, group, grouped = false) {
      byId.set(entry.id, rows.length);
      const size = !flat && group.folder ? nestedSize : rowSize;
      rows.push({ entry, folder: group.folder, flat, grouped, offset: height, size });
      height += size;
    }
    function appendSection(members, items, parent) {
      const collapsed = Boolean(folded?.has(members));
      rows.push({members, title:items[0].site, count:items.length, collapsed, offset:height, size:headingSize,
        firstHidden:collapsed ? items[0] : null});
      height += headingSize;
      if (!collapsed) for (const entry of items) appendEntry(entry, parent || groups.get(entry.folderId) || unfiled, true);
    }
    function appendSites(items, keyFor, parent) {
      // Unrelated accounts need neither a map key nor a one-element bucket.
      // Only buffer the suffix after the first site with multiple members.
      let buckets, order, singles = 0;
      for (const entry of items) {
        const key = keyFor?.(entry);
        if (!key) {
          ++singles;
          if (order) order.push(entry);
          else appendEntry(entry, parent || groups.get(entry.folderId) || unfiled);
          continue;
        }
        const same = buckets?.get(key);
        if (same) same.push(entry);
        else {
          const section = [entry];
          (buckets ??= new Map()).set(key, section);
          (order ??= []).push(section);
        }
      }
      // The same site can occur in more than one folder. Keep each folder's
      // collapse key independent. The order contains records or arrays of records.
      for (const element of order || []) {
        const section = Array.isArray(element);
        const entry = section ? element[0] : element;
        if (section && element.length > 1) appendSection(parent ? entry : keyFor(entry), element, parent);
        else appendEntry(entry, parent || groups.get(entry.folderId) || unfiled);
      }
      if (!parent) siteCount = singles + (buckets?.size || 0);
    }
    for (const entry of entries) {
      const group = groups.get(entry.folderId) || unfiled;
      if (scope !== null && scope !== (group.folder?.id || "")) continue;
      count++;
      if (sites) sites.push(entry);
      else if (flat) appendEntry(entry, group);
      else group.entries.push(entry);
    }
    if (sites) {
      appendSites(sites, groupFor);
    } else if (!flat) {
      for (const group of groups.values()) {
        const { folder, entries: items } = group;
        byFolder.set(folder.id, rows.length);
        rows.push({folder, items, offset: height, size: headingSize});
        height += headingSize;
        if (!isCollapsed(folder.id)) appendSites(items, subgroupFor, group);
      }
      appendSites(unfiled.entries, subgroupFor, unfiled);
    }
    return { rows, byId, byFolder, count, height, flat, siteCount };
  };

  function visibleRange(rows, scrollTop, viewport, margin = 224) {
    const start = Math.max(0, scrollTop - margin);
    let lo = 0, hi = rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (rows[mid].offset + rows[mid].size <= start) lo = mid + 1;
      else hi = mid;
    }
    let end = lo;
    while (end < rows.length && rows[end].offset < scrollTop + viewport + margin) end++;
    return [lo, end];
  }

  function attach({list, empty, renderRow}) {
    const sheet = list.ownerDocument.createElement("div");
    sheet.className = "vault-sheet";
    sheet.setAttribute("role", "presentation");
    list.insertBefore(sheet, empty);
    let model, scheduled = false, revision = 0;
    const mounted = new Map();
    const viewHeight = () => list.clientHeight || 480;
    function paint() {
      if (!model) return;
      const [start, end] = visibleRange(model.rows, list.scrollTop, viewHeight());
      let next = null;
      for (const [i, node] of mounted) {
        if (i >= start && i < end) continue;
        if (node.contains(list.ownerDocument.activeElement)) {
          if (i >= end) next = node;
          continue;
        }
        node.remove();
        mounted.delete(i);
      }
      // Insert in document order for native keyboard traversal. Keep nodes
      // already on screen in place, including a focused inline rename field.
      for (let i = end - 1; i >= start; i--) {
        let node = mounted.get(i);
        if (!node) {
          const item = model.rows[i];
          node = renderRow(item,i);
          node.dataset.row = String(i);
          node.style.top = item.offset + "px";
          node.style.height = item.size + "px";
          node.setAttribute("aria-posinset", String(i + 1));
          node.setAttribute("aria-setsize", String(model.rows.length));
          sheet.insertBefore(node, next);
          mounted.set(i, node);
        }
        next = node;
      }
    }
    function queuePaint() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; paint(); });
    }
    list.addEventListener("scroll", queuePaint, {passive:true});
    if (typeof ResizeObserver === "function") new ResizeObserver(queuePaint).observe(list);
    function show(i) {
      const item = model?.rows[i];
      if (!item) return;
      const bottom = item.offset + item.size;
      if (item.offset < list.scrollTop) list.scrollTop = item.offset;
      else if (bottom > list.scrollTop + viewHeight()) list.scrollTop = bottom - viewHeight();
      paint();
      return mounted.get(i);
    }
    function update(next, { scrollTop = list.scrollTop, reveal = -1 } = {}) {
      const round = ++revision;
      model = next;
      mounted.clear();
      sheet.replaceChildren();
      if (round !== revision) return;
      sheet.style.height = model.height + "px";
      sheet.hidden = !model.rows.length;
      empty.classList.toggle("hidden", Boolean(model.rows.length));
      list.scrollTop = Math.min(scrollTop, Math.max(model.height - viewHeight(), 0));
      if (reveal >= 0) show(reveal);
      else paint();
    }
    function select(id) {
      for (const [i, node] of mounted) {
        if (!model.rows[i].entry) continue;
        const active = model.rows[i].entry.id === id;
        node.classList.toggle("active", active);
        node.setAttribute("aria-current", String(active));
      }
    }
    return { update, select, show, get model() { return model; } };
  }
  return { sortEntries, createSorter, makeModel, visibleRange, attach };
});
