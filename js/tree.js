/* =========================================================================
 * tree.js — the interactive "point of view" chart.
 *
 * Renders an hourglass around a focal person:
 *   • ancestors fan UPWARD   (parents, grandparents, …)
 *   • descendants fan DOWNWARD (children, grandchildren, …)
 *   • the focal person's spouse sits beside them
 * Pan by dragging, zoom with the wheel or the on-screen buttons, and click
 * any relative to make THEM the focal person ("their point of view").
 * ========================================================================= */

const TreeView = (function () {
  const G = FamilyGraph;

  const NODE_W = 168;
  const NODE_H = 52;
  const H_GAP = 26; // horizontal gap between siblings
  const V_GAP = 96; // vertical gap between generations

  let svg, viewport, zoom, gLinks, gNodes;
  let onSelect = () => {};
  let onNavigate = null;
  let current = null;
  let ancDepth = 4;
  let descDepth = 4;

  function init(selector, opts = {}) {
    onSelect = opts.onSelect || onSelect;
    onNavigate = opts.onNavigate || null;
    svg = d3.select(selector);
    viewport = svg.append("g").attr("class", "viewport");
    gLinks = viewport.append("g").attr("class", "links");
    gNodes = viewport.append("g").attr("class", "nodes");

    zoom = d3
      .zoom()
      .scaleExtent([0.15, 2.5])
      .on("zoom", (e) => viewport.attr("transform", e.transform));
    svg.call(zoom);
    svg.on("dblclick.zoom", null); // dblclick shouldn't zoom; we may use it later

    return api;
  }

  function setDepth(anc, desc) {
    if (anc != null) ancDepth = Math.max(0, anc);
    if (desc != null) descDepth = Math.max(0, desc);
    if (current) render(current, { animate: true });
  }
  function getDepth() {
    return { anc: ancDepth, desc: descDepth };
  }

  // Build a d3.hierarchy going up through parents.
  function buildAncestors(person, depth) {
    const node = { person, dir: "up" };
    if (depth > 0) {
      const ps = G.parents(person);
      if (ps.length) node.children = ps.map((p) => buildAncestors(p, depth - 1));
    }
    return node;
  }

  // Build a d3.hierarchy going down through children.
  function buildDescendants(person, depth) {
    const node = { person, dir: "down" };
    if (depth > 0) {
      const cs = G.children(person);
      if (cs.length) node.children = cs.map((c) => buildDescendants(c, depth - 1));
    }
    return node;
  }

  function layoutTree(rootData, direction) {
    const root = d3.hierarchy(rootData);
    const tree = d3
      .tree()
      .nodeSize([NODE_W + H_GAP, NODE_H + V_GAP])
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.15));
    tree(root);
    // d3 puts root at y=0 going positive-down. Flip for the upward tree.
    root.each((d) => {
      d.y = direction === "up" ? -d.depth * (NODE_H + V_GAP) : d.depth * (NODE_H + V_GAP);
    });
    return root;
  }

  function linkPath(s, t) {
    // vertical elbow between two node centers
    const my = (s.y + t.y) / 2;
    return `M${s.x},${s.y} C${s.x},${my} ${t.x},${my} ${t.x},${t.y}`;
  }

  function render(person, opts = {}) {
    current = person;
    const spouseList = G.spouses(person);
    const spouse = spouseList[0] || null;

    // Build both trees from the focal person.
    const ancRoot = layoutTree(buildAncestors(person, ancDepth), "up");
    const descRoot = layoutTree(buildDescendants(person, descDepth), "down");

    // Collect nodes/links, skipping the duplicated focal root in one of them.
    const nodes = [];
    const links = [];
    const seen = new Set();

    function collect(root, isAncestor) {
      root.each((d) => {
        const key = (isAncestor ? "a:" : "d:") + d.depth + ":" + d.data.person.id + ":" + d.x;
        // focal node: keep only from ancestor tree (depth 0)
        if (d.depth === 0) {
          if (isAncestor) {
            d._focal = true;
            nodes.push(d);
          }
        } else {
          nodes.push(d);
        }
      });
      root.links().forEach((l) => links.push(l));
    }
    collect(ancRoot, true);
    collect(descRoot, false);

    // Spouse node beside the focal person.
    let spouseNode = null;
    if (spouse) {
      spouseNode = {
        x: NODE_W + H_GAP,
        y: 0,
        data: { person: spouse, dir: "spouse" },
        _spouse: true,
      };
      nodes.push(spouseNode);
    }

    // ---- draw links ------------------------------------------------------
    const linkSel = gLinks.selectAll("path.link").data(links, (l) => {
      return l.source.data.person.id + ">" + l.target.data.person.id + ":" + l.target.data.dir;
    });
    linkSel.exit().remove();
    linkSel
      .enter()
      .append("path")
      .attr("class", "link")
      .merge(linkSel)
      .attr("d", (l) => linkPath(l.source, l.target));

    // marriage link (horizontal bar between focal + spouse)
    let marriage = gLinks.selectAll("path.marriage").data(spouseNode ? [spouseNode] : []);
    marriage.exit().remove();
    marriage
      .enter()
      .append("path")
      .attr("class", "marriage")
      .merge(marriage)
      .attr("d", (s) => `M0,0 L${s.x},0`);

    // ---- draw nodes ------------------------------------------------------
    const nodeSel = gNodes.selectAll("g.node").data(nodes, (d) => {
      const tag = d._focal ? "focal" : d._spouse ? "spouse" : d.data.dir + d.depth;
      return d.data.person.id + ":" + tag + ":" + Math.round(d.x);
    });
    nodeSel.exit().remove();

    const enter = nodeSel
      .enter()
      .append("g")
      .attr("class", "node")
      .on("click", (e, d) => {
        e.stopPropagation();
        // Route through the app so the panel, breadcrumb, and history update
        // too. Falls back to a plain re-center if no navigate handler is set.
        if (onNavigate) onNavigate(d.data.person.id);
        else api.focus(d.data.person.id);
      })
      .on("mouseenter", function () {
        d3.select(this).classed("hover", true);
      })
      .on("mouseleave", function () {
        d3.select(this).classed("hover", false);
      });

    enter
      .append("rect")
      .attr("class", "card")
      .attr("x", -NODE_W / 2)
      .attr("y", -NODE_H / 2)
      .attr("width", NODE_W)
      .attr("height", NODE_H)
      .attr("rx", 9);

    enter
      .append("text")
      .attr("class", "name")
      .attr("dy", "-2");

    enter
      .append("text")
      .attr("class", "dates")
      .attr("dy", "14");

    const all = enter.merge(nodeSel);
    all
      .attr("transform", (d) => `translate(${d.x},${d.y})`)
      .attr("class", (d) => {
        const p = d.data.person;
        const sexCls = p.sex === "M" ? "sex-m" : p.sex === "F" ? "sex-f" : "sex-u";
        return (
          "node " +
          sexCls +
          (d._focal ? " focal" : "") +
          (d._spouse ? " spouse" : "") +
          (d.data.dir === "up" ? " ancestor" : d.data.dir === "down" ? " descendant" : "")
        );
      });

    all.select("text.name").text((d) => truncate(G.shortName(d.data.person), 22));
    all.select("text.dates").text((d) => G.lifespan(d.data.person));

    all.select("rect.card").each(function (d) {
      // mark cards that have hidden further generations
      const p = d.data.person;
      const hasMoreUp = d.data.dir === "up" && d.depth === ancDepth && G.parents(p).length;
      const hasMoreDown = d.data.dir === "down" && d.depth === descDepth && G.children(p).length;
      d3.select(this).classed("has-more", !!(hasMoreUp || hasMoreDown));
    });

    if (opts.fit !== false) fit({ animate: opts.animate });
    onSelect(person);
  }

  function truncate(s, n) {
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  function bounds() {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    gNodes.selectAll("g.node").each((d) => {
      x0 = Math.min(x0, d.x - NODE_W / 2);
      x1 = Math.max(x1, d.x + NODE_W / 2);
      y0 = Math.min(y0, d.y - NODE_H / 2);
      y1 = Math.max(y1, d.y + NODE_H / 2);
    });
    if (!isFinite(x0)) return null;
    return { x0, x1, y0, y1 };
  }

  function fit(opts = {}) {
    const b = bounds();
    if (!b) return;
    const node = svg.node();
    const W = node.clientWidth || 800;
    const H = node.clientHeight || 600;
    const pad = 60;
    const bw = b.x1 - b.x0;
    const bh = b.y1 - b.y0;
    const scale = Math.min(2, Math.max(0.15, Math.min((W - pad * 2) / bw, (H - pad * 2) / bh)));
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    const t = d3.zoomIdentity.translate(W / 2 - scale * cx, H / 2 - scale * cy).scale(scale);
    const sel = opts.animate ? svg.transition().duration(500) : svg;
    sel.call(zoom.transform, t);
  }

  function zoomBy(k) {
    svg.transition().duration(200).call(zoom.scaleBy, k);
  }

  const api = {
    init,
    focus(id) {
      const p = G.get(id);
      if (p) render(p, { animate: true });
    },
    current: () => current,
    setDepth,
    getDepth,
    fit,
    zoomIn: () => zoomBy(1.3),
    zoomOut: () => zoomBy(1 / 1.3),
  };
  return api;
})();
