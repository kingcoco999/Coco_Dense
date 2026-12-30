// The report holds only record ids. Never retain a password index beyond this call.
(function (root) {
  function stamp(entry, previous, now) {
    delete entry.passwordChangedAt;
    delete entry.passwordChangedAtEstimated;
    if (!entry.password) return;
    if (previous?.password !== entry.password) {
      entry.passwordChangedAt = now;
      return;
    }
    for (const key of ["passwordChangedAt","updatedAt","createdAt"]) {
      if (!Number.isFinite(Date.parse(previous[key]))) continue;
      entry.passwordChangedAt = previous[key];
      if (key !== "passwordChangedAt" || previous.passwordChangedAtEstimated) entry.passwordChangedAtEstimated = true;
      break;
    }
  }
  function inspect(entries, now = Date.now()) {
    const report = { checked: 0, weak: [], reused: [], reuseGroups: [], old: [], estimated: 0 };
    const seen = new Map();
    for (const e of entries) {
      const p = e.password;
      if (e.deletedAt || typeof p !== "string" || !p) continue;
      ++report.checked;
      let length = 0, different = false;
      const first = p.codePointAt(0);
      for (const c of p) {
        different ||= c.codePointAt(0) !== first;
        if (++length >= 12 && different) break;
      }
      if (length < 12 || !different) report.weak.push(e.id);
      const previous = seen.get(p);
      if (previous) {
        if (!previous.group) {
          previous.group = [previous.id];
          report.reuseGroups.push(previous.group);
          report.reused.push(previous.id);
        }
        previous.group.push(e.id);
        report.reused.push(e.id);
      } else seen.set(p, { id: e.id });
      const changed = Date.parse(e.passwordChangedAt);
      let time = changed;
      if (!Number.isFinite(time)) time = Date.parse(e.updatedAt);
      if (!Number.isFinite(time)) time = Date.parse(e.createdAt);
      if (now - time >= 365 * 86400000) {
        report.old.push(e.id);
        if (!Number.isFinite(changed) || e.passwordChangedAtEstimated) ++report.estimated;
      }
    }
    report.reuseGroups.sort((a,b) => b.length-a.length);
    return report;
  }
  if (typeof module === "object") module.exports = { inspect, stamp };
  else root.VaultHealth = { inspect, stamp };
})(globalThis);
