/* =========================================================================
 * data.js — loads window.FAMILY_DATA and builds a queryable graph.
 *
 * Canonical data stores, per person, only their own facts + biological
 * parents. Everything relational (children, siblings, spouses) is derived
 * here so the source data never has to be kept in sync on both sides.
 * ========================================================================= */

const FamilyGraph = (function () {
  const raw = window.FAMILY_DATA || { people: [], meta: {} };
  const byId = new Map();
  raw.people.forEach((p) => byId.set(p.id, p));

  // ---- derive children ---------------------------------------------------
  byId.forEach((p) => {
    p._children = [];
  });
  byId.forEach((p) => {
    (p.parents || []).forEach((parId) => {
      const par = byId.get(parId);
      if (par) par._children.push(p.id);
    });
  });

  // ---- derive spouses (explicit links + shared-child co-parents) --------
  byId.forEach((p) => {
    const set = new Set(p.spouses || []);
    // co-parents: anyone who shares a child with p
    p._children.forEach((cid) => {
      const child = byId.get(cid);
      (child.parents || []).forEach((par) => {
        if (par !== p.id) set.add(par);
      });
    });
    p._spouses = [...set].filter((id) => byId.has(id));
  });
  // make spouse links symmetric
  byId.forEach((p) => {
    p._spouses.forEach((sid) => {
      const s = byId.get(sid);
      if (s && !s._spouses.includes(p.id)) s._spouses.push(p.id);
    });
  });

  // ---- derive siblings (share at least one parent) ----------------------
  byId.forEach((p) => {
    const set = new Set();
    (p.parents || []).forEach((parId) => {
      const par = byId.get(parId);
      if (par) par._children.forEach((cid) => set.add(cid));
    });
    set.delete(p.id);
    p._siblings = [...set];
  });

  // ---- helpers ----------------------------------------------------------
  function get(id) {
    return byId.get(id);
  }

  function all() {
    return [...byId.values()];
  }

  function year(dateStr) {
    const m = /(1[5-9]\d\d|20\d\d)/.exec(dateStr || "");
    return m ? parseInt(m[1], 10) : null;
  }

  function lifespan(p) {
    const b = year(p.birth && p.birth.date);
    const d = year(p.death && p.death.date);
    if (b && d) return `${b}–${d}`;
    if (b) return `b. ${b}`;
    if (d) return `d. ${d}`;
    return "";
  }

  function fullName(p) {
    // First Middle (Maiden) Last  — maiden shown when it differs from last
    const bits = [p.first, p.middle].filter(Boolean).join(" ");
    let name = bits;
    if (p.maiden && p.maiden !== p.last) name += ` (${p.maiden})`;
    if (p.last) name += ` ${p.last}`;
    return name.trim() || "Unknown";
  }

  function shortName(p) {
    const last = p.last || p.maiden || "";
    return `${p.first || ""} ${last}`.trim() || "Unknown";
  }

  function parents(p) {
    return (p.parents || []).map(get).filter(Boolean);
  }
  function children(p) {
    return (p._children || []).map(get).filter(Boolean);
  }
  function siblings(p) {
    return (p._siblings || []).map(get).filter(Boolean);
  }
  function spouses(p) {
    return (p._spouses || []).map(get).filter(Boolean);
  }

  // Simple ranked search over names.
  function search(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    byId.forEach((p) => {
      const hay = [p.first, p.middle, p.maiden, p.last]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const idx = hay.indexOf(q);
      if (idx !== -1) results.push({ p, score: idx });
    });
    results.sort((a, b) => a.score - b.score || fullName(a.p).localeCompare(fullName(b.p)));
    return results.slice(0, 20).map((r) => r.p);
  }

  return {
    meta: raw.meta || {},
    get,
    all,
    year,
    lifespan,
    fullName,
    shortName,
    parents,
    children,
    siblings,
    spouses,
    search,
  };
})();
