(function (root, makeApi) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = makeApi();
  else root.VaultSearch = makeApi();
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  // ASCII and basic CJK ideographs are already in NFKC. Notes use this path
  // afresh for each lookup, so avoid building a temporary normalized string.
  function normalize(value) {
    const s = String(value ?? "");
    return /[^\x00-\x40\x5b-\x7f\u2022\u3001\u3002\u4e00-\u9fff]/.test(s) ? s.normalize("NFKC").toLowerCase() : s;
  }
  const splitTags = (value) => value.split(/[、/|;；,，\s]+/).filter(Boolean);
  const han = /\p{Script=Han}+/gu;

  // An address is never a display label. Accept only plain DNS host names
  // from web origins without userinfo, escapes, IP literals or control chars.
  function siteHost(url) {
    if (typeof url !== "string") return "";
    const origin = /^https?:\/\/([a-z0-9.-]{1,253})(?::(\d{1,5}))?(?:[/?#]|$)/i.exec(url);
    if (!origin || Number(origin[2]) > 65535) return "";
    const host = origin[1].toLowerCase();
    return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) ? host : "";
  }

  function create({ toPinyinInitials, parseTags = splitTags, normalizePriority = normalize } = {}) {
    // Entries are edited in place and also replaced wholesale on sync. Neither IDs
    // nor updatedAt alone can tell us whether the indexed text is still current.
    let cache = new WeakMap();
    let hints = new WeakMap(), hintCount = 0;

    function hint(entry) {
      const item = hints.get(entry);
      if (item?.display) return item.display;
      if (!item || (!item.peers && !item.matches)) {
        const account = maskAccount(entry.account);
        const tag = account && parseTags(String(entry.tags ?? ""))[0];
        const display = { account, label: entry.alias || (tag ? "#" + tag : ""), badge: "" };
        if (item) item.display = display;
        return display;
      }
      // Group work is demand-driven. Opening a folder need not mask every
      // account in other folders or label unrelated sites in the vault.
      if (item.peers) labelSite(item.peers);
      numberMatches(item.matches);
      return item.display;
    }

    function labelSite(peers) {
      const byTags = new Map(), frequencies = new Map(), labels = new Map();
      const differentFolders = peers.some(p => p.folder !== peers[0].folder);
      let differentHosts;
      for (const { tags } of peers) {
        if (!byTags.has(tags)) byTags.set(tags, [...new Set(parseTags(tags))]);
        for (const tag of byTags.get(tags)) frequencies.set(tag, (frequencies.get(tag) || 0) + 1);
      }
      for (const item of peers) {
        const { alias, tags, folder, url } = item;
        let label = alias || "";
        if (!label) {
          // Prefer the least common tag at the site, preserving order on ties.
          // For entries without accounts, tags already occupy the second line.
          let best;
          if (item.account) {
            for (const tag of byTags.get(tags)) {
              if (!best || frequencies.get(tag) < frequencies.get(best)) best = tag;
            }
          }
          if (!best || frequencies.get(best) === peers.length) {
            if (differentFolders) label = folder || "未分组";
            else {
              if (differentHosts === undefined) {
                const first = siteHost(peers[0].url);
                differentHosts = peers.some(p => siteHost(p.url) !== first);
              }
              if (differentHosts) label = siteHost(url);
            }
          }
          if (!label && best) label = "#" + best;
        }
        const key = normalize(label);
        if (!labels.has(key)) labels.set(key, []);
        item.label = label;
        item.peers = null;
        item.matches = labels.get(key);
        item.matches.push(item);
      }
    }

    function numberMatches(matches) {
      const collisions = new Map();
      for (const item of matches) {
        const account = maskAccount(item.account);
        item.display = { label: item.label, account, badge: "" };
        item.matches = null;
        if (matches.length === 1) break;
        const key = normalize(account || parseTags(item.tags).join(" · "));
        if (!collisions.has(key)) collisions.set(key, []);
        collisions.get(key).push(item);
      }
      for (const items of collisions.values()) {
        if (items.length < 2) continue;
        // IDs determine order only. Never render raw IDs or unmask more
        // characters to resolve identical labels and identical masks.
        items.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
        items.forEach((item, i) => { item.display.badge = String(i + 1).padStart(2, "0"); });
      }
    }

    // Prepare against the whole vault, before filtering or sorting. Changing
    // a favorite, recency or priority must not renumber or relabel the list.
    function prepareHints(entries, folders = []) {
      const names = new Map(folders.map(folder => [folder.id, folder.name]));
      let count = 0;
      for (const entry of entries) {
        if (!entry || entry.deletedAt) continue;
        const prev = hints.get(entry);
        if (!prev || prev.site !== entry.site || prev.id !== entry.id ||
            prev.alias !== entry.alias || prev.account !== entry.account ||
            prev.tags !== String(entry.tags ?? "") || prev.url !== entry.url ||
            prev.folder !== names.get(entry.folderId)) {
          count = -1;
          break;
        }
        count++;
      }
      if (count === hintCount) return;

      const sites = new Map();
      hints = new WeakMap();
      hintCount = 0;
      for (const entry of entries) {
        if (!entry || entry.deletedAt) continue;
        const { site, id, alias, account, url } = entry;
        const tags = String(entry.tags ?? ""), folder = names.get(entry.folderId);
        const key = normalize(site).trim();
        const item = { site, id, alias, account, url, tags, folder, peers: null,
          label: "", display: null, matches: null };
        hints.set(entry, item);
        hintCount++;
        if (key) {
          const owner = sites.get(key);
          if (!owner) { sites.set(key, entry); continue; }
          const first = hints.get(owner);
          // Share one membership list per site. The display-label pass can
          // release its temporary peers without losing the switcher group.
          item.members = first.members ??= [owner];
          item.members.push(entry);
          item.peers = first.peers ??= [first];
          item.peers.push(item);
        }
      }
    }

    function filter(entries, {
      query = "", folders = [], tag = "", priority = "", filter: view = "全部", includeNotes = true,
    } = {}) {
      const terms = [...new Set(normalize(query).split(/\s+/).filter(Boolean))];
      const names = new Map();
      if (terms.length) {
        for (const folder of folders) {
          if (folder?.id) names.set(folder.id, folder.name);
        }
      }

      // Repeated names, labels and folder names share a single preload call per
      // Han run in this pass. No global dictionary survives a deleted record.
      const readings = new Map(), labels = new Map();
      function initials(word) {
        if (!readings.has(word)) {
          let result;
          try {
            result = toPinyinInitials(word);
          } catch {
            // A dictionary failure must not disable ordinary text search.
          }
          readings.set(word, result ? normalize(result) : word);
        }
        return readings.get(word);
      }

      // The renderer searches the same vault array on every keystroke. Keep
      // only projected fields in adjacent slots, keyed weakly by this array.
      // Every slot is revalidated, including after a splice, sort or sync.
      let docs = cache.get(entries);
      if (!docs) {
        docs = [];
        cache.set(entries, docs);
      }
      docs.length = entries.length;
      return entries.filter((entry, index) => {
        if (!entry || entry.deletedAt) {
          docs[index] = undefined;
          return false;
        }
        if (view === "同站" && !hints.get(entry)?.members) return false;
        if (view === "待补用途" && String(entry.alias || "").trim()) return false;
        if (view === "收藏" && !entry.favorite) return false;
        if (view === "最近" && !entry.lastUsedAt) return false;
        if (priority && normalizePriority(entry.priority) !== priority) return false;
        if (!terms.length && !tag) return true;

        const tags = String(entry.tags ?? "");
        let doc = docs[index];
        if (!doc || doc.tags !== tags) {
          doc = { tags, parsedTags: null, site: "", alias: "", account: "", url: "",
            folder: "", labels: "", address: "" };
          docs[index] = doc;
        }
        if (tag && !(doc.parsedTags ??= parseTags(tags)).includes(tag)) return false;
        if (!terms.length) return true;

        const { site, alias, account, url } = entry;
        const folder = names.get(entry.folderId) || "未分组";
        if (doc.folder !== folder || doc.site !== site || doc.alias !== alias ||
            doc.account !== account || doc.url !== url) {
          // Match whitespace-separated terms across fields without duplicating
          // every account and URL in a second, transliterated copy of the text.
          const label = [site, alias, tags, folder].join(" ");
          if (!labels.has(label)) labels.set(label, searchable(label));
          doc.labels = labels.get(label);
          doc.address = searchable([account, url].join(" "));
          doc.site = site;
          doc.alias = alias;
          doc.account = account;
          doc.url = url;
          doc.folder = folder;
        }

        // Notes are searched literally only on demand. Never cache, transliterate
        // or pass them across the preload boundary. Passwords are never read.
        let notes;
        for (const term of terms) {
          if (doc.labels.includes(term) || doc.address.includes(term)) continue;
          if (!includeNotes || !(notes ??= normalize(entry.notes)).includes(term)) return false;
        }
        return true;
      });

      function searchable(raw) {
        const text = normalize(raw);
        if (!toPinyinInitials || !/\p{Script=Han}/u.test(text)) return text;
        const phonetic = text.replace(han, initials);
        return phonetic === text ? text : text + " " + phonetic;
      }
    }

    function clear() {
      cache = new WeakMap();
      hints = new WeakMap();
      hintCount = 0;
    }
    return { filter, prepareHints, hint, clear, siteMembers: entry => hints.get(entry)?.members };
  }

  let segmenter;
  function characters(text) {
    if (/^[\x00-\x7f]*$/.test(text) || !Intl.Segmenter) return Array.from(text);
    segmenter ??= new Intl.Segmenter("und", { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }

  function maskAccount(value) {
    const text = String(value ?? "").trim();
    if (!text) return "";
    if (/^\d{11}$/.test(text)) return text.slice(0, 3) + "••••" + text.slice(-4);

    if (/[/?#]/.test(text)) return "•••";
    const email = /^([^@\s]+)(@[\p{L}\p{N}._-]+)$/u.exec(text);
    if (!email && text.includes("@")) return "•••";
    const local = email ? email[1] : text;
    const name = /^[\x00-\x7f]*$/.test(local) ? local : characters(local);
    const domain = email ? email[2] : "";
    const prefix = name.length >= 7 ? 2 : name.length >= 5 ? 1 : 0;
    const suffix = name.length >= 7 ? 2 : name.length >= 3 ? 1 : 0;
    const first = name.slice(0, prefix), last = name.slice(name.length - suffix);
    if (typeof name === "string") return first + "•••" + last + domain;
    return first.join("") + "•••" + last.join("") + domain;
  }

  return { create, maskAccount };
});
