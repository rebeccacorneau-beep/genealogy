/* =========================================================================
 * app.js — wires the tree, the detail panel, search, and history together.
 * ========================================================================= */

(function () {
  const G = FamilyGraph;
  const $ = (sel) => document.querySelector(sel);

  const history = [];
  let historyIdx = -1;

  // ---------------------------------------------------------------------
  // Detail panel
  // ---------------------------------------------------------------------
  function relLink(person) {
    const a = document.createElement("a");
    a.href = "#" + person.id;
    a.className = "rel";
    a.textContent = G.fullName(person);
    const span = document.createElement("span");
    span.className = "rel-dates";
    const ls = G.lifespan(person);
    if (ls) span.textContent = " " + ls;
    a.appendChild(span);
    a.addEventListener("click", (e) => {
      e.preventDefault();
      goTo(person.id);
    });
    return a;
  }

  function relList(label, people) {
    const wrap = document.createElement("div");
    wrap.className = "rel-group";
    const h = document.createElement("h4");
    h.textContent = `${label} (${people.length})`;
    wrap.appendChild(h);
    if (!people.length) {
      const em = document.createElement("p");
      em.className = "muted";
      em.textContent = "—";
      wrap.appendChild(em);
      return wrap;
    }
    const ul = document.createElement("ul");
    people
      .slice()
      .sort((a, b) => (G.year(a.birth.date) || 9999) - (G.year(b.birth.date) || 9999))
      .forEach((p) => {
        const li = document.createElement("li");
        li.appendChild(relLink(p));
        ul.appendChild(li);
      });
    wrap.appendChild(ul);
    return wrap;
  }

  function factRow(label, value) {
    if (!value) return null;
    const row = document.createElement("div");
    row.className = "fact";
    const l = document.createElement("span");
    l.className = "fact-label";
    l.textContent = label;
    const v = document.createElement("span");
    v.className = "fact-value";
    v.textContent = value;
    row.appendChild(l);
    row.appendChild(v);
    return row;
  }

  function attachmentEl(att) {
    const file = att.file || "";
    const isImg = /\.(jpe?g|png|gif|webp|svg)$/i.test(file);
    const el = document.createElement("a");
    el.className = "attachment " + (isImg ? "att-img" : "att-doc");
    el.href = file;
    el.target = "_blank";
    el.rel = "noopener";
    if (isImg) {
      const img = document.createElement("img");
      img.src = file;
      img.alt = att.label || att.type || "attachment";
      img.loading = "lazy";
      el.appendChild(img);
    } else {
      const icon = document.createElement("span");
      icon.className = "att-icon";
      icon.textContent = "📄";
      el.appendChild(icon);
    }
    const cap = document.createElement("span");
    cap.className = "att-cap";
    cap.textContent = att.label || att.type || file.split("/").pop();
    el.appendChild(cap);
    return el;
  }

  function renderPanel(person) {
    const panel = $("#detail");
    panel.innerHTML = "";

    // header
    const head = document.createElement("div");
    head.className = "detail-head";

    const avatar = document.createElement("div");
    avatar.className = "avatar sex-" + (person.sex ? person.sex.toLowerCase() : "u");
    if (person.photo) {
      const img = document.createElement("img");
      img.src = person.photo;
      img.alt = G.fullName(person);
      avatar.appendChild(img);
    } else {
      avatar.textContent = (person.first || "?").charAt(0) + (person.last || "").charAt(0);
    }
    head.appendChild(avatar);

    const htext = document.createElement("div");
    const h2 = document.createElement("h2");
    h2.textContent = G.fullName(person);
    htext.appendChild(h2);
    const ls = G.lifespan(person);
    if (ls) {
      const sub = document.createElement("div");
      sub.className = "detail-sub";
      sub.textContent = ls;
      htext.appendChild(sub);
    }
    head.appendChild(htext);
    panel.appendChild(head);

    // name breakdown + vitals
    const facts = document.createElement("div");
    facts.className = "facts";
    [
      factRow("First", person.first),
      factRow("Middle", person.middle),
      factRow("Maiden", person.maiden),
      factRow("Last", person.last),
      factRow("Born", [person.birth.date, person.birth.place].filter(Boolean).join(" · ")),
      factRow("Died", [person.death.date, person.death.place].filter(Boolean).join(" · ")),
    ]
      .filter(Boolean)
      .forEach((r) => facts.appendChild(r));
    panel.appendChild(facts);

    if (person.notes) {
      const notes = document.createElement("div");
      notes.className = "notes";
      notes.textContent = person.notes;
      panel.appendChild(notes);
    }

    // attachments
    const atts = person.attachments || [];
    const attWrap = document.createElement("div");
    attWrap.className = "attachments";
    const ah = document.createElement("h4");
    ah.textContent = `Attachments (${atts.length})`;
    attWrap.appendChild(ah);
    if (atts.length) {
      const grid = document.createElement("div");
      grid.className = "att-grid";
      atts.forEach((a) => grid.appendChild(attachmentEl(a)));
      attWrap.appendChild(grid);
    } else {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No documents or photos attached yet.";
      attWrap.appendChild(p);
    }
    panel.appendChild(attWrap);

    // relationships
    const rels = document.createElement("div");
    rels.className = "rels";
    rels.appendChild(relList("Parents", G.parents(person)));
    rels.appendChild(relList("Spouse", G.spouses(person)));
    rels.appendChild(relList("Siblings", G.siblings(person)));
    rels.appendChild(relList("Children", G.children(person)));
    panel.appendChild(rels);
  }

  // ---------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------
  function goTo(id, fromHistory) {
    const p = G.get(id);
    if (!p) return;
    TreeView.focus(id);
    renderPanel(p);
    updateBreadcrumb(p);
    if (!fromHistory) {
      history.splice(historyIdx + 1);
      history.push(id);
      historyIdx = history.length - 1;
    }
    updateHistoryButtons();
    if (location.hash.slice(1) !== id) history.length && (location.hash = id);
  }

  function updateBreadcrumb(p) {
    $("#focal-name").textContent = G.fullName(p);
  }

  function updateHistoryButtons() {
    $("#nav-back").disabled = historyIdx <= 0;
    $("#nav-fwd").disabled = historyIdx >= history.length - 1;
  }

  // ---------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------
  function setupSearch() {
    const input = $("#search");
    const results = $("#search-results");
    let active = -1;
    let items = [];

    function close() {
      results.hidden = true;
      results.innerHTML = "";
      active = -1;
      items = [];
    }

    function open(list) {
      results.innerHTML = "";
      items = list;
      list.forEach((p, i) => {
        const li = document.createElement("li");
        li.textContent = G.fullName(p);
        const s = document.createElement("span");
        s.className = "res-dates";
        const ls = G.lifespan(p);
        if (ls) s.textContent = " " + ls;
        li.appendChild(s);
        li.addEventListener("mousedown", (e) => {
          e.preventDefault();
          goTo(p.id);
          input.value = "";
          close();
        });
        results.appendChild(li);
      });
      results.hidden = list.length === 0;
    }

    input.addEventListener("input", () => open(G.search(input.value)));
    input.addEventListener("focus", () => {
      if (input.value) open(G.search(input.value));
    });
    input.addEventListener("blur", () => setTimeout(close, 120));
    input.addEventListener("keydown", (e) => {
      if (results.hidden) return;
      const lis = [...results.children];
      if (e.key === "ArrowDown") {
        e.preventDefault();
        active = Math.min(active + 1, lis.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        active = Math.max(active - 1, 0);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (active >= 0 && items[active]) {
          goTo(items[active].id);
          input.value = "";
          close();
        }
        return;
      } else if (e.key === "Escape") {
        close();
        return;
      }
      lis.forEach((li, i) => li.classList.toggle("active", i === active));
    });
  }

  // ---------------------------------------------------------------------
  // Controls
  // ---------------------------------------------------------------------
  function setupControls() {
    $("#zoom-in").addEventListener("click", () => TreeView.zoomIn());
    $("#zoom-out").addEventListener("click", () => TreeView.zoomOut());
    $("#zoom-fit").addEventListener("click", () => TreeView.fit({ animate: true }));
    $("#nav-home").addEventListener("click", () => goTo(G.meta.root));
    $("#nav-back").addEventListener("click", () => {
      if (historyIdx > 0) {
        historyIdx--;
        goTo(history[historyIdx], true);
      }
    });
    $("#nav-fwd").addEventListener("click", () => {
      if (historyIdx < history.length - 1) {
        historyIdx++;
        goTo(history[historyIdx], true);
      }
    });

    const ancVal = $("#anc-depth-val");
    const descVal = $("#desc-depth-val");
    function sync() {
      const d = TreeView.getDepth();
      ancVal.textContent = d.anc;
      descVal.textContent = d.desc;
    }
    $("#anc-plus").addEventListener("click", () => {
      TreeView.setDepth(TreeView.getDepth().anc + 1, null);
      sync();
    });
    $("#anc-minus").addEventListener("click", () => {
      TreeView.setDepth(TreeView.getDepth().anc - 1, null);
      sync();
    });
    $("#desc-plus").addEventListener("click", () => {
      TreeView.setDepth(null, TreeView.getDepth().desc + 1);
      sync();
    });
    $("#desc-minus").addEventListener("click", () => {
      TreeView.setDepth(null, TreeView.getDepth().desc - 1);
      sync();
    });
    sync();

    $("#panel-toggle").addEventListener("click", () => {
      document.body.classList.toggle("panel-collapsed");
      setTimeout(() => TreeView.fit({ animate: true }), 260);
    });
  }

  // ---------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------
  function boot() {
    TreeView.init("#chart", { onNavigate: (id) => goTo(id) });
    setupSearch();
    setupControls();

    $("#tree-title").textContent = G.meta.title || "Family Tree";
    document.title = G.meta.title || "Family Tree";

    const start = location.hash.slice(1);
    const startId = G.get(start) ? start : G.meta.root;
    goTo(startId);

    window.addEventListener("hashchange", () => {
      const id = location.hash.slice(1);
      if (G.get(id) && id !== (TreeView.current() && TreeView.current().id)) goTo(id);
    });
    window.addEventListener("resize", () => TreeView.fit());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
