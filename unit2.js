/**
 * ==========================================================================
 * MATHVERSE — UNIT 2 VISUALIZERS (Relations & Functions)
 * ==========================================================================
 * Loaded only on relations.html, AFTER script.js
 * (reuses parseSet(), parseRelationPairs(), analyzeRelation()).
 *
 *  2.1 Live digraph of R + "show me why" property animations + click-to-edit
 *  2.2 Reflexive / symmetric / transitive closures
 *  2.3 Warshall's algorithm (step / round / play)
 *  2.4 Equivalence classes, partitions, block matrix
 *  2.5 POSET -> Hasse diagram builder, comparability, chains & antichains
 *  2.6 Lattices: LUB (join) and GLB (meet) animation
 *  2.7 Functions: arrow diagrams, presets, editing, inverse view
 *  2.8 Composition g∘f trace
 *  2.9 Pigeonhole drop animation
 */

'use strict';

(function () {
  /* ---------------- small helpers ---------------- */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const pill = (text, extra = '') => `<span class="step-pill ${extra}">${esc(text)}</span>`;

  function wireSeg(container, attr, onPick) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      container.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      onPick(btn.dataset[attr]);
    });
  }
  function setSeg(container, attr, value) {
    if (!container) return;
    container.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset[attr] === value));
  }

  function sortEls(arr) {
    const numeric = arr.every((x) => x !== '' && !isNaN(Number(x)));
    return arr.slice().sort(numeric ? (a, b) => Number(a) - Number(b) : (a, b) => String(a).localeCompare(String(b)));
  }
  /** Reads a set input + pairs input; elements used in pairs are auto-included */
  function readRelation(setId, pairsId) {
    const typed = parseSet($(setId).value);
    const pairs = parseRelationPairs($(pairsId).value);
    const s = new Set(typed);
    pairs.forEach(([x, y]) => { s.add(x); s.add(y); });
    const base = s.size > typed.length ? sortEls(Array.from(s)) : typed;
    return { base, pairs };
  }
  const pairsToText = (pairs) => pairs.map(([x, y]) => `(${x},${y})`).join(', ');

  function transitiveClosure(base, pairs) {
    const n = base.length;
    const idx = new Map(base.map((e, i) => [e, i]));
    const M = Array.from({ length: n }, () => Array(n).fill(false));
    pairs.forEach(([x, y]) => { if (idx.has(x) && idx.has(y)) M[idx.get(x)][idx.get(y)] = true; });
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (M[i][k] && M[k][j]) M[i][j] = true;
    const out = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (M[i][j]) out.push([base[i], base[j]]);
    return out;
  }

  /* ---------------- generic SVG digraph renderer ---------------- */
  const COLORS = {
    def: '#8b7cf6', ok: '#22c55e', bad: '#ef4444', amber: '#fbbf24',
    dim: '#3a3a44', gray: '#6b6b78', blue: '#60a5fa',
  };
  function markerDefs(pfx) {
    return '<defs>' + Object.entries(COLORS).map(([k, c]) =>
      `<marker id="${pfx}-m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${c}"/></marker>`
    ).join('') + '</defs>';
  }
  function toward(p, q, d) {
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / L) * d, y: p.y + (dy / L) * d };
  }
  function edgeD(a, b, r, bend) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    if (!bend) {
      return `M${(a.x + ux * r).toFixed(1)},${(a.y + uy * r).toFixed(1)} L${(b.x - ux * (r + 2)).toFixed(1)},${(b.y - uy * (r + 2)).toFixed(1)}`;
    }
    const c = { x: (a.x + b.x) / 2 - uy * bend, y: (a.y + b.y) / 2 + ux * bend };
    const s = toward(a, c, r), e = toward(b, c, r + 2);
    return `M${s.x.toFixed(1)},${s.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)}`;
  }
  function circleLayout(ids, cx, cy, R) {
    const n = ids.length;
    return ids.map((id, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
      return { id, x: n === 1 ? cx : cx + R * Math.cos(ang), y: n === 1 ? cy : cy + R * Math.sin(ang) };
    });
  }
  /**
   * nodes: [{id, label?, x, y, cls?, tag?}]
   * edges: [{from, to, cls?, ghost?, draw?, delay?, bend?}]
   */
  function renderDigraph(svg, o) {
    const r = o.r || 16;
    const pos = {};
    o.nodes.forEach((n) => { pos[n.id] = n; });
    const keys = new Set(o.edges.map((e) => `${e.from}|${e.to}`));
    let loops = '', lines = '';
    o.edges.forEach((e) => {
      const a = pos[e.from], b = pos[e.to];
      if (!a || !b) return;
      const c = e.cls || 'def';
      const cls = `edge e-${c}${e.ghost ? ' ghost' : ''}${e.draw ? ' draw' : ''}`;
      const style = e.delay ? ` style="animation-delay:${e.delay}ms"` : '';
      if (e.from === e.to) {
        let dx = 0, dy = -1;
        if (o.center) {
          const vx = a.x - o.center.x, vy = a.y - o.center.y, L = Math.hypot(vx, vy);
          if (L > 1e-6) { dx = vx / L; dy = vy / L; }
        }
        loops += `<circle class="${cls}" cx="${(a.x + dx * (r + 9)).toFixed(1)}" cy="${(a.y + dy * (r + 9)).toFixed(1)}" r="10" pathLength="100"${style}/>`;
      } else {
        const bend = keys.has(`${e.to}|${e.from}`) ? 22 : (e.bend || 0);
        const marker = o.arrows === false ? '' : ` marker-end="url(#${o.pfx}-m-${c})"`;
        lines += `<path class="${cls}" d="${edgeD(a, b, r, bend)}" pathLength="100"${marker}${style}/>`;
      }
    });
    const nodes = o.nodes.map((n) =>
      `<g class="gnode ${n.cls || ''}" data-id="${esc(n.id)}"><circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${r}"/>` +
      `<text x="${n.x.toFixed(1)}" y="${(n.y + 4).toFixed(1)}">${esc(n.label !== undefined ? n.label : n.id)}</text>` +
      (n.tag ? `<text class="gtag" x="${n.x.toFixed(1)}" y="${(n.y - r - 7).toFixed(1)}">${esc(n.tag)}</text>` : '') + '</g>'
    ).join('');
    svg.innerHTML = markerDefs(o.pfx) + loops + lines + nodes + (o.extra || '');
  }

  /* ---------------- generic POSET engine ---------------- */
  function buildPoset(els, leSet) {
    const le = (a, b) => leSet.has(`${a}|${b}`);
    const lt = (a, b) => a !== b && le(a, b);
    const covers = [];
    els.forEach((a) => els.forEach((b) => {
      if (lt(a, b) && !els.some((c) => lt(a, c) && lt(c, b))) covers.push([a, b]);
    }));
    const level = {};
    const lv = (b) => {
      if (level[b] !== undefined) return level[b];
      let m = 0;
      covers.forEach(([a, c]) => { if (c === b) m = Math.max(m, lv(a) + 1); });
      level[b] = m;
      return m;
    };
    els.forEach(lv);
    const maxLevel = els.length ? Math.max(...els.map((e) => level[e])) : 0;
    return { els, le, lt, covers, level, maxLevel };
  }
  function layoutPoset(P, W = 460, gap = 70, top = 36) {
    const pos = {};
    for (let l = 0; l <= P.maxLevel; l++) {
      const row = P.els.filter((e) => P.level[e] === l);
      if (l > 0) {
        const bc = (e) => {
          const xs = P.covers.filter(([, b]) => b === e).map(([a]) => pos[a].x);
          return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : W / 2;
        };
        row.sort((a, b) => bc(a) - bc(b));
      }
      const sp = Math.min(92, (W - 50) / Math.max(1, row.length));
      row.forEach((e, i) => { pos[e] = { x: W / 2 + (i - (row.length - 1) / 2) * sp, y: top + (P.maxLevel - l) * gap }; });
    }
    return { pos, H: top * 2 + P.maxLevel * gap };
  }
  /** stage 0: full digraph · 1: no loops · 2: transitive edges marked · 3: Hasse */
  function renderPoset(svg, P, L, o = {}) {
    const stage = o.stage === undefined ? 3 : o.stage;
    const nodes = P.els.map((e) => ({ id: e, x: L.pos[e].x, y: L.pos[e].y, cls: (o.nodeCls && o.nodeCls[e]) || '', tag: o.tags && o.tags[e] }));
    const coverKeys = new Set(P.covers.map(([a, b]) => `${a}|${b}`));
    const edges = [];
    if (stage === 0) P.els.forEach((e) => edges.push({ from: e, to: e, cls: 'def' }));
    P.els.forEach((a) => P.els.forEach((b) => {
      if (!P.lt(a, b)) return;
      const k = `${a}|${b}`;
      if (coverKeys.has(k)) edges.push({ from: a, to: b, cls: (o.edgeCls && o.edgeCls[k]) || (stage === 3 ? 'gray' : 'def') });
      else if (stage <= 1) edges.push({ from: a, to: b, cls: 'def', bend: 26 });
      else if (stage === 2) edges.push({ from: a, to: b, cls: 'bad', ghost: true, bend: 26 });
    }));
    svg.setAttribute('viewBox', `0 0 460 ${L.H}`);
    renderDigraph(svg, { pfx: o.pfx, nodes, edges, r: 15, arrows: stage < 3 });
  }

  /* ========================================================================
     STICKY TOPIC NAV
     ======================================================================== */
  function initTopicNav() {
    const nav = $('topic-nav');
    if (!nav || !('IntersectionObserver' in window)) return;
    const links = Array.from(nav.querySelectorAll('.topic-link'));
    const byId = new Map(links.map((l) => [l.getAttribute('href').slice(1), l]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const link = byId.get(en.target.id);
        if (!link) return;
        links.forEach((l) => l.classList.toggle('active', l === link));
        nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2, behavior: 'smooth' });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    byId.forEach((_, id) => { const s = $(id); if (s) io.observe(s); });
  }

  /* ========================================================================
     2.1 LIVE DIGRAPH OF R
     ======================================================================== */
  function initRelGraph() {
    const svg = $('rel-graph');
    if (!svg || typeof window.analyzeRelation !== 'function') return;
    let mode = 'none';
    let selected = null;
    const C = { x: 230, y: 165 };

    function draw() {
      const { base, pairs } = readRelation('input-rel-set', 'input-rel-pairs');
      const hs = new Set(pairs.map(([x, y]) => `${x}|${y}`));
      const nodes = circleLayout(base, C.x, C.y, 118).map((nd) => ({ ...nd, cls: nd.id === selected ? 'n-sel' : '' }));
      const markNode = (id, cls) => { const nd = nodes.find((n) => n.id === id); if (nd && !nd.cls) nd.cls = cls; };
      const nonLoop = pairs.filter(([x, y]) => x !== y);
      const loops = pairs.filter(([x, y]) => x === y);
      const edges = [];
      let pass = null, cap = '';

      switch (mode) {
        case 'reflexive': {
          nonLoop.forEach(([x, y]) => edges.push({ from: x, to: y, cls: 'dim' }));
          const missing = base.filter((x) => !hs.has(`${x}|${x}`));
          base.forEach((x, i) => edges.push(hs.has(`${x}|${x}`)
            ? { from: x, to: x, cls: 'ok', draw: true, delay: i * 90 }
            : { from: x, to: x, cls: 'bad', ghost: true }));
          missing.forEach((x) => markNode(x, 'n-bad'));
          pass = missing.length === 0;
          cap = pass ? 'Every node has a loop (x, x), so R is reflexive ✓'
            : `Reflexive needs a loop on EVERY node. Missing (red dashed): ${missing.map((x) => `(${x},${x})`).join(', ')}.`;
          break;
        }
        case 'irreflexive': {
          nonLoop.forEach(([x, y]) => edges.push({ from: x, to: y, cls: 'dim' }));
          loops.forEach(([x], i) => { edges.push({ from: x, to: x, cls: 'bad', draw: true, delay: i * 90 }); markNode(x, 'n-bad'); });
          pass = loops.length === 0;
          cap = pass ? 'No node has a loop, so R is irreflexive ✓'
            : `Irreflexive means NO loops at all. These loops break it: ${loops.map(([x]) => `(${x},${x})`).join(', ')}.`;
          break;
        }
        case 'symmetric': {
          loops.forEach(([x]) => edges.push({ from: x, to: x, cls: 'dim' }));
          const missing = [];
          nonLoop.forEach(([x, y], i) => {
            if (hs.has(`${y}|${x}`)) edges.push({ from: x, to: y, cls: 'ok', draw: true, delay: i * 70 });
            else {
              edges.push({ from: x, to: y, cls: 'bad', draw: true, delay: i * 70 });
              edges.push({ from: y, to: x, cls: 'bad', ghost: true });
              missing.push(`(${y},${x})`);
            }
          });
          pass = missing.length === 0;
          cap = pass ? 'Every arrow x → y has a return arrow y → x, so R is symmetric ✓ (the matrix equals its transpose)'
            : `Symmetric needs a return arrow for every arrow. Missing returns (red dashed): ${missing.join(', ')}.`;
          break;
        }
        case 'antisymmetric': {
          loops.forEach(([x]) => edges.push({ from: x, to: x, cls: 'dim' }));
          const twoWay = new Set();
          nonLoop.forEach(([x, y], i) => {
            const both = hs.has(`${y}|${x}`);
            edges.push({ from: x, to: y, cls: both ? 'bad' : 'ok', draw: true, delay: i * 70 });
            if (both) twoWay.add([x, y].sort().join(' ⇄ '));
          });
          pass = twoWay.size === 0;
          cap = pass ? 'No pair of different nodes has arrows both ways, so R is anti-symmetric ✓ (loops are allowed)'
            : `Anti-symmetric forbids two-way arrows between DIFFERENT nodes. Red pairs break it: ${Array.from(twoWay).join(', ')}.`;
          break;
        }
        case 'transitive': {
          const viol = [];
          const seen = new Set();
          pairs.forEach(([x, y]) => pairs.forEach(([y2, z]) => {
            if (y === y2 && !hs.has(`${x}|${z}`) && !seen.has(`${x}|${z}`)) { seen.add(`${x}|${z}`); viol.push([x, y, z]); }
          }));
          pass = viol.length === 0;
          if (pass) {
            pairs.forEach(([x, y], i) => edges.push({ from: x, to: y, cls: 'ok', draw: true, delay: i * 60 }));
            cap = 'Every 2-step path x → y → z has its shortcut x → z, so R is transitive ✓';
          } else {
            const [x, y, z] = viol[0];
            pairs.forEach(([a, b]) => {
              const onPath = (a === x && b === y) || (a === y && b === z);
              edges.push({ from: a, to: b, cls: onPath ? 'amber' : 'dim', draw: onPath });
            });
            viol.forEach(([a, , c]) => edges.push({ from: a, to: c, cls: 'bad', ghost: true }));
            cap = `(${x},${y}) and (${y},${z}) are in R (amber path), but the shortcut (${x},${z}) is missing (red dashed). ${viol.length} missing shortcut${viol.length > 1 ? 's' : ''} in total.`;
          }
          break;
        }
        default:
          pairs.forEach(([x, y]) => edges.push({ from: x, to: y, cls: 'def' }));
          cap = `R has ${pairs.length} arrow${pairs.length === 1 ? '' : 's'} on ${base.length} node${base.length === 1 ? '' : 's'}. Choose a property to see WHY it passes or fails. ` +
            (selected !== null ? `Selected ${selected}: now click the target node.` : 'Click a node, then another (or the same one for a loop), to add or remove that arrow.');
      }

      renderDigraph(svg, { pfx: 'rg', nodes, edges, r: 17, center: C });
      const p = pass === null ? `${pairs.length} arrows` : pass ? 'PASS ✓' : 'FAIL ✗';
      $('rel-graph-caption').innerHTML = pill(p, pass === false ? 'pill-bad' : pass ? 'pill-ok' : '') + esc(cap);
    }

    function setMode(m) { mode = m; setSeg($('rel-graph-mode'), 'mode', m); draw(); }

    // Redraw the graph whenever the original analyzer runs (typing, presets, button)
    const original = window.analyzeRelation;
    window.analyzeRelation = function () {
      original.apply(this, arguments);
      draw();
    };

    wireSeg($('rel-graph-mode'), 'mode', (m) => { mode = m; draw(); });

    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.gnode');
      if (!g) { selected = null; draw(); return; }
      const id = g.dataset.id;
      if (selected === null) { selected = id; draw(); return; }
      const ta = $('input-rel-pairs');
      const pairs = parseRelationPairs(ta.value);
      const at = pairs.findIndex(([x, y]) => x === selected && y === id);
      if (at >= 0) pairs.splice(at, 1); else pairs.push([selected, id]);
      selected = null;
      ta.value = pairsToText(pairs);
      window.analyzeRelation();
    });

    $('checks-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.check-card');
      if (!card) return;
      const idx = Array.from(card.parentNode.children).indexOf(card);
      const MAP = ['reflexive', 'irreflexive', 'symmetric', 'antisymmetric', 'transitive', 'none', 'none', 'none'];
      setMode(MAP[idx] || 'none');
      svg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    $('rel-graph-clear').addEventListener('click', () => {
      $('input-rel-pairs').value = '';
      selected = null;
      window.analyzeRelation();
    });

    draw();
  }

  /* ========================================================================
     2.2 CLOSURES
     ======================================================================== */
  function initClosures() {
    const svg = $('cl-graph');
    if (!svg) return;
    let mode = 'reflexive';
    const C = { x: 230, y: 165 };

    function render() {
      const { base, pairs } = readRelation('cl-set', 'cl-pairs');
      const hs = new Set(pairs.map(([x, y]) => `${x}|${y}`));
      let added = [];
      if (mode === 'reflexive') added = base.filter((x) => !hs.has(`${x}|${x}`)).map((x) => [x, x]);
      else if (mode === 'symmetric') {
        const s = new Set();
        pairs.forEach(([x, y]) => { if (!hs.has(`${y}|${x}`) && !s.has(`${y}|${x}`)) { s.add(`${y}|${x}`); added.push([y, x]); } });
      } else {
        added = transitiveClosure(base, pairs).filter(([x, y]) => !hs.has(`${x}|${y}`));
      }
      const edges = pairs.map(([x, y]) => ({ from: x, to: y, cls: 'def' }))
        .concat(added.map(([x, y], i) => ({ from: x, to: y, cls: 'ok', draw: true, delay: 200 + i * 140 })));
      renderDigraph(svg, { pfx: 'cl', nodes: circleLayout(base, C.x, C.y, 118), edges, r: 17, center: C });

      const name = { reflexive: 'reflexive', symmetric: 'symmetric', transitive: 'transitive' }[mode];
      const rule = {
        reflexive: 'every node needs its loop (a, a)',
        symmetric: 'every arrow (a, b) needs its return (b, a)',
        transitive: 'every path a → … → b (any length) needs the direct arrow (a, b)',
      }[mode];
      const cap = added.length
        ? `Rule: ${rule}. Added ${added.length} pair${added.length > 1 ? 's' : ''}: ${pairsToText(added)}. R ∪ {these} is the SMALLEST ${name} relation containing R.`
        : `R is already ${name} (${rule}), so nothing needs to be added: the closure is R itself.`;
      $('cl-caption').innerHTML = pill(`+${added.length} pairs`) + esc(cap);
    }

    wireSeg($('cl-mode'), 'mode', (m) => { mode = m; render(); });
    $('cl-set').addEventListener('input', render);
    $('cl-pairs').addEventListener('input', render);
    render();
  }

  /* ========================================================================
     2.3 WARSHALL'S ALGORITHM
     ======================================================================== */
  function initWarshall() {
    const table = $('ws-matrix');
    if (!table) return;
    const playBtn = $('ws-play');
    const C = { x: 230, y: 165 };
    let S = null;
    let token = 0;

    function stop() {
      token++;
      playBtn.textContent = '▶ Play';
      playBtn.classList.remove('is-playing');
    }

    function reset() {
      stop();
      let { base, pairs } = readRelation('ws-set', 'ws-pairs');
      let warn = '';
      if (base.length > 6) { base = base.slice(0, 6); warn = ' (showing the first 6 vertices)'; }
      const n = base.length;
      const idx = new Map(base.map((e, i) => [e, i]));
      const W = Array.from({ length: n }, () => Array(n).fill(0));
      pairs.forEach(([x, y]) => { if (idx.has(x) && idx.has(y)) W[idx.get(x)][idx.get(y)] = 1; });
      S = { base, n, W, orig: W.map((r) => r.slice()), k: 0, c: 0, done: n === 0, added: [], warn };
      render(null);
    }

    function stepOnce() {
      if (S.done) return null;
      const { n, W, k } = S;
      const i = Math.floor(S.c / n), j = S.c % n;
      const old = W[i][j], a = W[i][k], b = W[k][j];
      const res = old || (a && b) ? 1 : 0;
      const changed = !old && res === 1;
      if (changed) { W[i][j] = 1; S.added.push([i, j, k]); }
      S.c++;
      if (S.c >= n * n) { S.c = 0; S.k++; if (S.k >= n) S.done = true; }
      return { i, j, k, old, a, b, res, changed };
    }

    function render(info, overrideCaption) {
      const { base, n, W, orig } = S;
      const k = info ? info.k : (S.done ? -1 : S.k);
      const L = (i) => esc(base[i]);

      $('ws-title').innerHTML = S.done
        ? `// W${SUB(n)} = transitive closure R*`
        : `// building W${SUB(k + 1)} · bridge k = ${L(k)}`;

      let h = '<thead><tr><th></th>';
      base.forEach((e, c) => { h += `<th class="${c === k ? 'k-head' : ''}">${esc(e)}</th>`; });
      h += '</tr></thead><tbody>';
      for (let r = 0; r < n; r++) {
        h += `<tr><th class="${r === k ? 'k-head' : ''}">${L(r)}</th>`;
        for (let c = 0; c < n; c++) {
          const v = W[r][c];
          let cls = v ? 'one' : 'zero';
          if (v && !orig[r][c]) cls += ' added';
          if (r === k) cls += ' k-row';
          if (c === k) cls += ' k-col';
          if (info && r === info.i && c === info.j) cls += info.changed ? ' cur flash' : ' cur';
          h += `<td class="${cls}">${v}</td>`;
        }
        h += '</tr>';
      }
      table.innerHTML = h + '</tbody>';

      const f = $('ws-formula');
      if (info) {
        const bi = base[info.i], bj = base[info.j], bk = base[info.k];
        f.innerHTML = esc(`W[${bi}][${bj}] ← W[${bi}][${bj}] ∨ ( W[${bi}][${bk}] ∧ W[${bk}][${bj}] ) = ${info.old} ∨ ( ${info.a} ∧ ${info.b} ) = ${info.res}`);
      } else {
        f.innerHTML = '';
      }

      // Graph: original arrows purple, discovered arrows green, newest one animated
      const nodes = circleLayout(base, C.x, C.y, 118).map((nd, i) => ({
        ...nd,
        cls: info ? (i === info.k ? 'n-amber' : (i === info.i || i === info.j ? 'n-sel' : '')) : (i === k ? 'n-amber' : ''),
      }));
      const edges = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!W[r][c]) continue;
          const isNew = info && info.changed && r === info.i && c === info.j;
          edges.push({ from: base[r], to: base[c], cls: orig[r][c] ? 'def' : 'ok', draw: isNew });
        }
      }
      renderDigraph($('ws-graph'), { pfx: 'ws', nodes, edges, r: 17, center: C });

      let cap;
      if (overrideCaption) cap = overrideCaption;
      else if (S.done) {
        const list = S.added.map(([i, j]) => `(${base[i]},${base[j]})`).join(', ');
        cap = `Done after ${n} rounds. ${S.added.length} new pair${S.added.length === 1 ? '' : 's'} discovered${S.added.length ? `: ${list}` : ''}. This matrix is the transitive closure R*.`;
      } else if (!info) {
        cap = S.c === 0 && S.k === 0
          ? `W₀ is just the matrix of R${S.warn}. In each round, vertex k (amber) acts as a bridge: row k and column k are highlighted. Press Step or Play.`
          : `Next round: bridge k = ${base[S.k]}. Rows with a 1 in column ${base[S.k]} can reach ${base[S.k]}; columns with a 1 in row ${base[S.k]} can be reached from it.`;
      } else {
        const bi = base[info.i], bj = base[info.j], bk = base[info.k];
        if (info.changed) cap = `NEW path discovered: ${bi} → ${bk} → ${bj}. Cell (${bi}, ${bj}) flips 0 → 1 and a green arrow appears.`;
        else if (info.old) cap = `(${bi}, ${bj}) is already 1 (reachable), so it stays 1.`;
        else if (!info.a) cap = `${bi} cannot reach the bridge ${bk} (W[${bi}][${bk}] = 0), so nothing changes.`;
        else cap = `${bi} reaches ${bk}, but ${bk} cannot reach ${bj} (W[${bk}][${bj}] = 0), so nothing changes.`;
      }
      const p = S.done ? 'R* ready' : `k = ${base[k] !== undefined ? base[k] : '—'}`;
      $('ws-caption').innerHTML = pill(p, S.done ? 'pill-ok' : '') + esc(cap);
    }

    async function play() {
      if (S.done) reset();
      const my = ++token;
      playBtn.textContent = '❚❚ Pause';
      playBtn.classList.add('is-playing');
      while (my === token && !S.done) {
        const info = stepOnce();
        render(info);
        await sleep(info && info.changed ? 1100 : 170);
      }
      if (my === token) { render(null); stop(); }
    }

    $('ws-step').addEventListener('click', () => {
      stop();
      if (S.done) { render(null); return; }
      render(stepOnce());
    });
    $('ws-nextk').addEventListener('click', () => {
      stop();
      if (S.done) return;
      const startK = S.k;
      const before = S.added.length;
      while (!S.done && S.k === startK) stepOnce();
      const found = S.added.slice(before).map(([i, j]) => `(${S.base[i]},${S.base[j]})`);
      render(null, `Round k = ${S.base[startK]} finished: ${found.length ? `found ${found.join(', ')}` : 'no new paths through this vertex'}.` +
        (S.done ? ' All rounds complete: this is R*.' : ` Next bridge: ${S.base[S.k]}.`));
    });
    playBtn.addEventListener('click', () => { if (playBtn.classList.contains('is-playing')) stop(); else play(); });
    $('ws-reset').addEventListener('click', reset);
    $('ws-set').addEventListener('input', reset);
    $('ws-pairs').addEventListener('input', reset);
    reset();
  }

  /* ========================================================================
     2.4 EQUIVALENCE RELATIONS & PARTITIONS
     ======================================================================== */
  function initEquivalence() {
    const bins = $('eqv-bins');
    if (!bins) return;
    const PAL = ['#8b7cf6', '#22c55e', '#60a5fa', '#fbbf24', '#f472b6', '#2dd4bf'];
    const ELS = Array.from({ length: 12 }, (_, i) => i + 1);
    let n = 3, order = 'class';

    function render() {
      const map = new Map();
      ELS.forEach((x) => { const r = x % n; if (!map.has(r)) map.set(r, []); map.get(r).push(x); });
      const groups = Array.from(map.values()).sort((a, b) => a[0] - b[0]);
      const gi = new Map();
      groups.forEach((g, i) => g.forEach((x) => gi.set(x, i)));

      bins.innerHTML = groups.map((g, i) => `
        <div class="eq-bin" style="--c:${PAL[i]}">
          <div class="eq-bin-head">[${g[0]}] = { ${g.join(', ')} }</div>
          <div class="eq-bin-chips">${g.map((x, j) => `<span class="eq-chip" style="animation-delay:${j * 40}ms">${x}</span>`).join('')}</div>
        </div>`).join('');

      const ord = order === 'class' ? groups.flat() : ELS;
      let h = '<thead><tr><th></th>' + ord.map((x) => `<th style="color:${PAL[gi.get(x)]}">${x}</th>`).join('') + '</tr></thead><tbody>';
      ord.forEach((r) => {
        h += `<tr><th style="color:${PAL[gi.get(r)]}">${r}</th>`;
        ord.forEach((c) => {
          const rel = gi.get(r) === gi.get(c);
          h += rel ? `<td class="rel" style="--c:${PAL[gi.get(r)]}" title="${r} ≡ ${c} (mod ${n})"></td>` : '<td></td>';
        });
        h += '</tr>';
      });
      $('eqv-matrix').innerHTML = h + '</tbody>';

      const total = groups.reduce((s, g) => s + g.length * g.length, 0);
      const cap = `${groups.length} class${groups.length > 1 ? 'es' : ''} → partition { ${groups.map((g) => `{${g.join(',')}}`).join(', ')} }. ` +
        `|R| = ${groups.map((g) => `${g.length}²`).join(' + ')} = ${total} pairs. ` +
        (order === 'class'
          ? 'Grouped by class, the related pairs form solid squares on the diagonal: one square per class, which is exactly the partition.'
          : 'In natural order the same relation looks scattered. Switch to "Group by class" to reveal the blocks.');
      $('eqv-caption').innerHTML = pill(`mod ${n}`) + esc(cap);
    }

    wireSeg($('eqv-mod'), 'n', (v) => { n = +v; render(); });
    wireSeg($('eqv-order'), 'order', (v) => { order = v; render(); });
    render();
  }

  /* ========================================================================
     2.5 POSET & HASSE DIAGRAM
     ======================================================================== */
  function longestChain(P) {
    const sorted = P.els.slice().sort((a, b) => P.level[a] - P.level[b]);
    const best = {}, prev = {};
    sorted.forEach((e) => { best[e] = 1; prev[e] = null; });
    sorted.forEach((e) => {
      P.covers.forEach(([a, b]) => { if (b === e && best[a] + 1 > best[e]) { best[e] = best[a] + 1; prev[e] = a; } });
    });
    let end = sorted[0];
    sorted.forEach((e) => { if (best[e] > best[end]) end = e; });
    const chain = [];
    for (let e = end; e !== null && e !== undefined; e = prev[e]) chain.unshift(e);
    return chain;
  }
  function maxAntichain(P) {
    const n = P.els.length;
    if (n > 14) return [];
    const comp = P.els.map((a) => P.els.map((b) => P.le(a, b) || P.le(b, a)));
    let best = [];
    for (let m = 1; m < (1 << n); m++) {
      const idx = [];
      for (let i = 0; i < n; i++) if ((m >> i) & 1) idx.push(i);
      if (idx.length <= best.length) continue;
      let ok = true;
      for (let x = 0; x < idx.length && ok; x++) for (let y = x + 1; y < idx.length; y++) if (comp[idx[x]][idx[y]]) { ok = false; break; }
      if (ok) best = idx;
    }
    return best.map((i) => P.els[i]);
  }

  function initHasse() {
    const svg = $('hs-svg');
    if (!svg) return;
    let mode = 'div', P = null, L = null, stage = 3, sel = [], timers = [];
    const STAGES = ['Step 1 · digraph with loops', 'Step 2 · loops removed', 'Step 3 · transitive edges removed', 'Hasse diagram'];
    const relName = () => (mode === 'div' ? '|' : '≼');

    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const caption = (p, text, extra) => { $('hs-caption').innerHTML = pill(p, extra) + esc(text); };

    function compute() {
      $('hs-error').textContent = '';
      const le = new Set();
      let els;
      if (mode === 'div') {
        els = Array.from(new Set(parseSet($('hs-nums').value).map(Number).filter((x) => Number.isInteger(x) && x > 0)))
          .sort((a, b) => a - b).slice(0, 12).map(String);
        els.forEach((a) => els.forEach((b) => { if (Number(b) % Number(a) === 0) le.add(`${a}|${b}`); }));
      } else {
        const typed = parseSet($('hs-els').value);
        const pairs = parseRelationPairs($('hs-pairs').value);
        const s = new Set(typed);
        pairs.forEach(([x, y]) => { s.add(x); s.add(y); });
        els = Array.from(s).slice(0, 12);
        const n = els.length;
        const idx = new Map(els.map((e, i) => [e, i]));
        const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
        pairs.forEach(([x, y]) => { if (idx.has(x) && idx.has(y)) M[idx.get(x)][idx.get(y)] = true; });
        for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (M[i][k] && M[k][j]) M[i][j] = true;
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            if (M[i][j] && M[j][i]) {
              $('hs-error').textContent = `${els[i]} ≼ ${els[j]} and ${els[j]} ≼ ${els[i]} with ${els[i]} ≠ ${els[j]}: there is a cycle, so the relation is not anti-symmetric and NOT a POSET.`;
              svg.innerHTML = '';
              $('hs-info').innerHTML = '';
              return false;
            }
          }
        }
        els.forEach((a, i) => els.forEach((b, j) => { if (M[i][j]) le.add(`${a}|${b}`); }));
      }
      if (!els.length) { $('hs-error').textContent = 'Enter at least one element.'; svg.innerHTML = ''; return false; }
      P = buildPoset(els, le);
      L = layoutPoset(P);
      return true;
    }

    function draw(extra = {}) {
      renderPoset(svg, P, L, { pfx: 'hs', stage, ...extra });
      $('hs-stage').textContent = STAGES[stage];
    }

    function info() {
      const minimal = P.els.filter((a) => !P.els.some((c) => P.lt(c, a)));
      const maximal = P.els.filter((a) => !P.els.some((c) => P.lt(a, c)));
      const least = P.els.find((a) => P.els.every((c) => P.le(a, c)));
      const greatest = P.els.find((a) => P.els.every((c) => P.le(c, a)));
      const chain = longestChain(P), anti = maxAntichain(P);
      const chip = (k, v) => `<div class="stat-chip"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`;
      $('hs-info').innerHTML =
        chip('Minimal', `{ ${minimal.join(', ')} }`) + chip('Maximal', `{ ${maximal.join(', ')} }`) +
        chip('Least', least !== undefined ? least : 'none') + chip('Greatest', greatest !== undefined ? greatest : 'none') +
        chip('Height (longest chain)', String(chain.length)) + chip('Width (largest antichain)', String(anti.length));
    }

    function full() {
      clearTimers();
      sel = [];
      stage = 3;
      if (!compute()) return;
      draw();
      info();
      caption('Hasse', `Every line goes UP from smaller to larger (${mode === 'div' ? 'a | b' : 'x ≼ y'}). Click two elements to test whether they are comparable, or press "Build step by step".`);
    }

    function build() {
      if (!P) return;
      clearTimers();
      sel = [];
      const caps = [
        'Every pair x ≼ y is drawn as an arrow, including the loops x ≼ x. Very cluttered!',
        'Reflexivity is understood, so all the loops are removed.',
        'Red dashed arrows are implied by transitivity (there is a path through a middle element). Remove them; keep only the covering pairs.',
        'Arrowheads removed and every edge points upward: this is the Hasse diagram.',
      ];
      [0, 1, 2, 3].forEach((s, i) => {
        timers.push(setTimeout(() => { stage = s; draw(); caption(`Step ${s + 1} / 4`, caps[s], s === 3 ? 'pill-ok' : ''); }, i * 2000));
      });
    }

    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.gnode');
      if (!g || !P) return;
      clearTimers();
      stage = 3;
      sel.push(g.dataset.id);
      if (sel.length === 1) {
        draw({ nodeCls: { [sel[0]]: 'n-sel' } });
        caption('1 / 2', `Picked ${sel[0]}. Now click a second element.`);
        return;
      }
      const [a, b] = sel;
      sel = [];
      if (a === b) {
        draw({ nodeCls: { [a]: 'n-sel' } });
        caption('same', `${a} ${relName()} ${a} always holds (reflexive). Pick two different elements.`);
        return;
      }
      if (P.le(a, b) || P.le(b, a)) {
        const lo = P.le(a, b) ? a : b, hi = lo === a ? b : a;
        // BFS upward along covering edges, staying below hi
        const prev = { [lo]: null };
        const queue = [lo];
        while (queue.length) {
          const cur = queue.shift();
          if (cur === hi) break;
          P.covers.forEach(([x, y]) => { if (x === cur && !(y in prev) && P.le(y, hi)) { prev[y] = cur; queue.push(y); } });
        }
        const path = [];
        for (let v = hi; v !== null && v !== undefined; v = prev[v]) path.unshift(v);
        const nodeCls = {}, edgeCls = {};
        path.forEach((v) => { nodeCls[v] = 'n-ok'; });
        for (let i = 0; i + 1 < path.length; i++) edgeCls[`${path[i]}|${path[i + 1]}`] = 'ok';
        draw({ nodeCls, edgeCls });
        caption('comparable', `${lo} ${relName()} ${hi}, so they are COMPARABLE. Upward path: ${path.join(' → ')}.`, 'pill-ok');
      } else {
        draw({ nodeCls: { [a]: 'n-bad', [b]: 'n-bad' } });
        caption('incomparable', `Neither ${a} ${relName()} ${b} nor ${b} ${relName()} ${a}: ${a} and ${b} are INCOMPARABLE (no upward path joins them). That is why this order is only "partial".`, 'pill-bad');
      }
    });

    $('hs-chain').addEventListener('click', () => {
      if (!P) return;
      clearTimers(); stage = 3; sel = [];
      const ch = longestChain(P);
      const nodeCls = {}, edgeCls = {};
      ch.forEach((v) => { nodeCls[v] = 'n-ok'; });
      for (let i = 0; i + 1 < ch.length; i++) edgeCls[`${ch[i]}|${ch[i + 1]}`] = 'ok';
      draw({ nodeCls, edgeCls });
      caption(`height ${ch.length}`, `Longest chain: ${ch.join(` ${relName()} `)}. Every pair in a chain is comparable; its length is the HEIGHT of the POSET.`, 'pill-ok');
    });
    $('hs-anti').addEventListener('click', () => {
      if (!P) return;
      clearTimers(); stage = 3; sel = [];
      const an = maxAntichain(P);
      const nodeCls = {};
      an.forEach((v) => { nodeCls[v] = 'n-amber'; });
      draw({ nodeCls });
      caption(`width ${an.length}`, `Largest antichain: { ${an.join(', ')} }. No two of these are comparable. By Dilworth's theorem the whole POSET can be covered by ${an.length} chain${an.length > 1 ? 's' : ''}.`);
    });
    $('hs-build').addEventListener('click', build);
    wireSeg($('hs-mode'), 'mode', (m) => {
      mode = m;
      $('hs-div-group').hidden = m !== 'div';
      $('hs-custom-group').hidden = m !== 'custom';
      full();
    });
    ['hs-nums', 'hs-els', 'hs-pairs'].forEach((id) => $(id).addEventListener('input', full));
    full();
  }

  /* ========================================================================
     2.6 LATTICES
     ======================================================================== */
  function initLattice() {
    const svg = $('lt-svg');
    if (!svg) return;
    let preset = 'd30', P = null, L = null, kind = 'div', sel = [], timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const caption = (p, text, extra) => { $('lt-caption').innerHTML = pill(p, extra) + esc(text); };

    const uppersOf = (a, b) => P.els.filter((c) => P.le(a, c) && P.le(b, c));
    const lowersOf = (a, b) => P.els.filter((c) => P.le(c, a) && P.le(c, b));
    const join = (a, b) => { const u = uppersOf(a, b); return u.find((x) => u.every((y) => P.le(x, y))); };
    const meet = (a, b) => { const l = lowersOf(a, b); return l.find((x) => l.every((y) => P.le(y, x))); };

    function load() {
      clearTimers();
      sel = [];
      const le = new Set();
      let els;
      if (preset[0] === 'd') {
        const n = Number(preset.slice(1));
        els = [];
        for (let d = 1; d <= n; d++) if (n % d === 0) els.push(String(d));
        els.forEach((a) => els.forEach((b) => { if (Number(b) % Number(a) === 0) le.add(`${a}|${b}`); }));
        kind = 'div';
      } else if (preset === 'sub') {
        const lab = (m) => (m ? `{${['a', 'b', 'c'].filter((_, i) => (m >> i) & 1).join(',')}}` : '∅');
        const masks = [0, 1, 2, 3, 4, 5, 6, 7];
        els = masks.map(lab);
        masks.forEach((a) => masks.forEach((b) => { if ((a & b) === a) le.add(`${lab(a)}|${lab(b)}`); }));
        kind = 'sub';
      } else {
        els = ['a', 'b', 'c', 'd'];
        els.forEach((x) => le.add(`${x}|${x}`));
        [['a', 'c'], ['a', 'd'], ['b', 'c'], ['b', 'd']].forEach(([x, y]) => le.add(`${x}|${y}`));
        kind = 'bow';
      }
      P = buildPoset(els, le);
      L = layoutPoset(P);

      let bad = null;
      for (const a of P.els) {
        for (const b of P.els) {
          if (join(a, b) === undefined || meet(a, b) === undefined) { bad = [a, b]; break; }
        }
        if (bad) break;
      }
      $('lt-badge').innerHTML = bad
        ? `<span class="overall-badge badge-danger">NOT A LATTICE · ${esc(bad[0])}, ${esc(bad[1])} lack a ${join(bad[0], bad[1]) === undefined ? 'LUB' : 'GLB'}</span>`
        : `<span class="overall-badge badge-success">LATTICE ✓ · every pair has a join and a meet</span>`;
      renderPoset(svg, P, L, { pfx: 'lt' });
      caption('ready', 'Click two elements (or press Random pair) to find their join and meet.');
    }

    function animate(a, b) {
      clearTimers();
      const ups = uppersOf(a, b), lows = lowersOf(a, b);
      const j = join(a, b), m = meet(a, b);
      const [jName, mName] = kind === 'div' ? [`lcm(${a}, ${b})`, `gcd(${a}, ${b})`] : kind === 'sub' ? [`${a} ∪ ${b}`, `${a} ∩ ${b}`] : [null, null];

      const paint = (st) => {
        const nc = {}, tags = {};
        if (st >= 2 && st < 4) ups.forEach((u) => { nc[u] = 'n-amber'; });
        if (st >= 4) lows.forEach((l) => { nc[l] = 'n-blue'; });
        nc[a] = 'n-sel'; nc[b] = 'n-sel';
        if (st >= 3 && j !== undefined) { nc[j] = 'n-lub'; tags[j] = `${a} ∨ ${b}`; }
        if (st >= 5 && m !== undefined) { nc[m] = 'n-glb'; tags[m] = `${a} ∧ ${b}`; }
        renderPoset(svg, P, L, { pfx: 'lt', nodeCls: nc, tags });
      };

      const steps = [
        () => { paint(1); caption('1 · pick', `a = ${a}, b = ${b}.`); },
        () => { paint(2); caption('2 · upper bounds', ups.length ? `Upper bounds (elements above BOTH): { ${ups.join(', ')} }.` : 'There is NO element above both of them!'); },
        () => {
          paint(3);
          if (j !== undefined) caption('3 · join', `The LEAST of those upper bounds is ${j}, so ${a} ∨ ${b} = ${j}${jName ? ` = ${jName}` : ''}.`, 'pill-ok');
          else caption('3 · join', `The upper bounds { ${ups.join(', ')} } have no single least element, so ${a} ∨ ${b} does NOT exist. This POSET is not a lattice.`, 'pill-bad');
        },
        () => { paint(4); caption('4 · lower bounds', lows.length ? `Lower bounds (elements below BOTH): { ${lows.join(', ')} }.` : 'There is NO element below both of them!'); },
        () => {
          paint(5);
          const jt = j !== undefined ? j : 'none', mt = m !== undefined ? m : 'none';
          if (m !== undefined) caption('5 · meet', `The GREATEST lower bound is ${m}, so ${a} ∧ ${b} = ${m}${mName ? ` = ${mName}` : ''}.  Summary: ${a} ∨ ${b} = ${jt}, ${a} ∧ ${b} = ${mt}.`, j !== undefined ? 'pill-ok' : 'pill-bad');
          else caption('5 · meet', `No greatest lower bound exists, so ${a} ∧ ${b} is undefined. Summary: ${a} ∨ ${b} = ${jt}, ${a} ∧ ${b} = ${mt}. Not a lattice.`, 'pill-bad');
        },
      ];
      steps.forEach((fn, i) => timers.push(setTimeout(fn, i * 1100)));
    }

    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.gnode');
      if (!g || !P) return;
      clearTimers();
      sel.push(g.dataset.id);
      if (sel.length === 1) {
        renderPoset(svg, P, L, { pfx: 'lt', nodeCls: { [sel[0]]: 'n-sel' } });
        caption('1 / 2', `Picked ${sel[0]}. Click a second element.`);
        return;
      }
      const [a, b] = sel;
      sel = [];
      animate(a, b);
    });
    $('lt-random').addEventListener('click', () => {
      if (!P || P.els.length < 2) return;
      sel = [];
      const i = Math.floor(Math.random() * P.els.length);
      let k = Math.floor(Math.random() * (P.els.length - 1));
      if (k >= i) k++;
      animate(P.els[i], P.els[k]);
    });
    wireSeg($('lt-preset'), 'p', (p) => { preset = p; load(); });
    load();
  }

  /* ========================================================================
     2.7 FUNCTIONS
     ======================================================================== */
  function analyzeMap(nL, nR, arrows) {
    const out = Array(nL).fill(0), inc = Array(nR).fill(0);
    arrows.forEach(([i, j]) => { out[i]++; inc[j]++; });
    const multi = out.some((c) => c > 1), undef = out.some((c) => c === 0);
    const isFunc = !multi && !undef;
    const injective = isFunc && inc.every((c) => c <= 1);
    const surjective = isFunc && inc.every((c) => c >= 1);
    return { out, inc, multi, undef, isFunc, partial: !multi && undef, injective, surjective, bijective: injective && surjective };
  }

  /** Two-column (or three-column) arrow diagram renderer */
  function columnY(i, cnt, rows) { return 56 + (rows - cnt) * 26 + i * 52; }
  function setColumn(x, labels, rows, title, side, clsOf) {
    const cy = 56 + (rows - 1) * 26;
    let h = `<ellipse class="set-oval" cx="${x}" cy="${cy}" rx="44" ry="${(rows - 1) * 26 + 38}"/>`;
    h += `<text class="set-title" x="${x}" y="16">${esc(title)}</text>`;
    labels.forEach((lab, i) => {
      const y = columnY(i, labels.length, rows);
      h += `<g class="gnode ${clsOf ? clsOf(i) : ''}" data-side="${side}" data-i="${i}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 4}">${esc(lab)}</text></g>`;
    });
    return h;
  }

  function initFunctions() {
    const svg = $('fn-svg');
    if (!svg) return;
    const PRESETS = {
      injective: { n: 3, m: 4, arrows: [[0, 0], [1, 2], [2, 3]] },
      surjective: { n: 4, m: 3, arrows: [[0, 0], [1, 1], [2, 2], [3, 1]] },
      bijective: { n: 4, m: 4, arrows: [[0, 1], [1, 3], [2, 0], [3, 2]] },
      neither: { n: 4, m: 4, arrows: [[0, 0], [1, 0], [2, 2], [3, 2]] },
      identity: { n: 4, m: 4, arrows: [[0, 0], [1, 1], [2, 2], [3, 3]], identity: true },
      constant: { n: 4, m: 3, arrows: [[0, 1], [1, 1], [2, 1], [3, 1]] },
      partial: { n: 4, m: 3, arrows: [[0, 0], [1, 2], [3, 1]] },
      notfunc: { n: 3, m: 3, arrows: [[0, 0], [0, 1], [1, 2], [2, 2]] },
    };
    const st = { n: 3, m: 4, arrows: [], identity: false, inverse: false, selLeft: null, animate: true };
    const labelsA = () => Array.from({ length: st.n }, (_, i) => String(i + 1));
    const labelsB = () => (st.identity ? labelsA() : Array.from({ length: st.m }, (_, i) => String.fromCharCode(97 + i)));

    function render() {
      let Lb = labelsA(), Rb = labelsB(), arrows = st.arrows;
      let lt = 'A · domain', rt = 'B · codomain';
      if (st.inverse) {
        [Lb, Rb] = [Rb, Lb];
        arrows = st.arrows.map(([i, j]) => [j, i]);
        lt = 'B · input of f⁻¹';
        rt = 'A · output of f⁻¹';
      }
      const an = analyzeMap(Lb.length, Rb.length, arrows);
      const rows = Math.max(Lb.length, Rb.length);
      const H = 74 + rows * 52;
      const LX = 120, RX = 340;

      let h = markerDefs('fn');
      h += `<text class="fn-label" x="230" y="16">${st.inverse ? 'f⁻¹' : 'f'}</text>`;
      h += setColumn(LX, Lb, rows, lt, 'L', (i) => (an.out[i] > 1 ? 'n-bad' : an.out[i] === 0 ? 'n-miss' : (st.selLeft === i && !st.inverse ? 'n-sel' : '')));
      h += setColumn(RX, Rb, rows, rt, 'R', (j) => (an.inc[j] === 0 ? 'n-miss' : an.inc[j] > 1 ? 'n-amber' : ''));
      let paths = '';
      arrows.forEach(([i, j], k) => {
        const a = { x: LX, y: columnY(i, Lb.length, rows) }, b = { x: RX, y: columnY(j, Rb.length, rows) };
        let cls = 'def';
        if (an.out[i] > 1) cls = 'bad';
        else if (an.inc[j] > 1) cls = 'amber';
        else if (an.isFunc) cls = 'ok';
        paths += `<path class="edge e-${cls}${st.animate ? ' draw' : ''}" style="animation-delay:${k * 170}ms" d="${edgeD(a, b, 16, 0)}" pathLength="100" marker-end="url(#fn-m-${cls})"/>`;
      });
      // arrows under nodes
      const parts = h.split('<g class="gnode');
      svg.setAttribute('viewBox', `0 0 460 ${H}`);
      svg.innerHTML = parts[0] + paths + (parts.length > 1 ? '<g class="gnode' + parts.slice(1).join('<g class="gnode') : '');
      st.animate = false;

      // Badges
      const B = (ok, text) => `<span class="overall-badge ${ok ? 'badge-success' : 'badge-muted'}">${text} ${ok ? '✓' : '✗'}</span>`;
      let badges = '';
      if (st.inverse) {
        badges = an.isFunc
          ? '<span class="overall-badge badge-success">f⁻¹ IS A FUNCTION → f is invertible ✓</span>'
          : '<span class="overall-badge badge-danger">f⁻¹ is NOT a function → f has no inverse</span>';
      } else {
        badges += an.isFunc ? '<span class="overall-badge badge-success">FUNCTION ✓</span>'
          : an.partial ? '<span class="overall-badge badge-warning">PARTIAL FUNCTION</span>'
            : '<span class="overall-badge badge-danger">NOT A FUNCTION</span>';
        if (an.isFunc) {
          badges += B(an.injective, 'INJECTIVE') + B(an.surjective, 'SURJECTIVE') + B(an.bijective, 'BIJECTIVE');
          const constant = st.n > 0 && arrows.every(([, j]) => j === arrows[0][1]);
          const identity = st.identity && arrows.every(([i, j]) => i === j);
          if (identity) badges += '<span class="overall-badge badge-info">IDENTITY f(x) = x</span>';
          else if (constant && st.n > 1) badges += `<span class="overall-badge badge-info">CONSTANT f(x) = ${esc(Rb[arrows[0][1]])}</span>`;
        }
      }
      $('fn-badges').innerHTML = badges;

      // Reasons
      const reasons = [];
      if (st.inverse) {
        if (an.isFunc) reasons.push('Reversing every arrow still gives each element exactly one output, so f⁻¹ is a function and f⁻¹(f(x)) = x.');
        an.out.forEach((c, i) => {
          if (c > 1) reasons.push(`f⁻¹(${Lb[i]}) would have ${c} values, because f was not injective.`);
          if (c === 0) reasons.push(`f⁻¹(${Lb[i]}) is undefined, because nothing mapped to ${Lb[i]} (f was not surjective).`);
        });
      } else {
        an.out.forEach((c, i) => {
          if (c > 1) reasons.push(`${Lb[i]} has ${c} arrows, but a function must give ONE output per input.`);
          if (c === 0) reasons.push(`${Lb[i]} has no arrow, so f(${Lb[i]}) is undefined (partial function).`);
        });
        if (an.isFunc) {
          an.inc.forEach((c, j) => {
            if (c > 1) {
              const ins = arrows.filter(([, y]) => y === j).map(([x]) => Lb[x]);
              reasons.push(`f(${ins.join(') = f(')}) = ${Rb[j]}: two inputs, one output, so NOT injective.`);
            }
            if (c === 0) reasons.push(`${Rb[j]} receives no arrow, so NOT surjective (range ≠ codomain).`);
          });
          if (an.bijective) reasons.push('Every output is hit exactly once: a perfect pairing (bijection), so f⁻¹ exists.');
        }
        if (st.n > st.m) reasons.push(`|A| = ${st.n} > |B| = ${st.m}: by pigeonhole, f can never be injective.`);
        else if (st.n < st.m) reasons.push(`|A| = ${st.n} < |B| = ${st.m}: there are too few inputs, so f can never be surjective.`);
      }
      const hint = st.inverse ? '' : (st.selLeft !== null ? ` Selected ${Lb[st.selLeft]}: click a codomain node to toggle the arrow.` : ' Edit: click a domain node, then a codomain node.');
      $('fn-caption').innerHTML = pill(st.inverse ? 'f⁻¹ view' : `|A|=${st.n}, |B|=${st.m}`) + esc(reasons.slice(0, 3).join(' ') + hint);
    }

    function loadPreset(p) {
      const pr = PRESETS[p];
      st.n = pr.n; st.m = pr.m; st.arrows = pr.arrows.map((a) => a.slice());
      st.identity = !!pr.identity; st.inverse = false; st.selLeft = null; st.animate = true;
      $('fn-inverse').classList.remove('is-playing');
      render();
    }
    function resize(dn, dm) {
      st.n = clamp(st.n + dn, 1, 6);
      st.m = clamp(st.m + dm, 1, 6);
      st.identity = false;
      st.arrows = st.arrows.filter(([i, j]) => i < st.n && j < st.m);
      st.selLeft = null;
      render();
    }

    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.gnode');
      if (!g) { st.selLeft = null; render(); return; }
      if (st.inverse) {
        $('fn-caption').innerHTML = pill('tip') + 'Switch off the f⁻¹ view to edit arrows.';
        return;
      }
      const i = Number(g.dataset.i);
      if (g.dataset.side === 'L') { st.selLeft = i; render(); return; }
      if (st.selLeft === null) return;
      const at = st.arrows.findIndex(([x, y]) => x === st.selLeft && y === i);
      if (at >= 0) st.arrows.splice(at, 1); else st.arrows.push([st.selLeft, i]);
      st.selLeft = null;
      render();
    });

    wireSeg($('fn-preset'), 'p', loadPreset);
    $('fn-a-minus').addEventListener('click', () => resize(-1, 0));
    $('fn-a-plus').addEventListener('click', () => resize(1, 0));
    $('fn-b-minus').addEventListener('click', () => resize(0, -1));
    $('fn-b-plus').addEventListener('click', () => resize(0, 1));
    $('fn-replay').addEventListener('click', () => { st.animate = true; render(); });
    $('fn-inverse').addEventListener('click', () => {
      st.inverse = !st.inverse;
      st.selLeft = null;
      st.animate = true;
      $('fn-inverse').classList.toggle('is-playing', st.inverse);
      render();
    });
    loadPreset('injective');
  }

  /* ========================================================================
     2.8 COMPOSITION
     ======================================================================== */
  function initComposition() {
    const svg = $('cp-svg');
    if (!svg) return;
    const A = ['1', '2', '3'], B = ['a', 'b', 'c', 'd'], Cc = ['x', 'y', 'z'];
    let f = [1, 3, 0], g = [2, 0, 1, 0], hl = -1, done = new Set(), timers = [];
    const X = [70, 230, 390], rows = 4;
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    function render() {
      let h = markerDefs('cp');
      h += '<text class="fn-label" x="150" y="16">f</text><text class="fn-label" x="310" y="16">g</text>';
      let paths = '';
      A.forEach((_, i) => {
        const on = hl === i;
        paths += `<path class="edge e-${on ? 'ok' : 'def'}${on ? ' draw' : ''}" d="${edgeD({ x: X[0], y: columnY(i, 3, rows) }, { x: X[1], y: columnY(f[i], 4, rows) }, 16, 0)}" pathLength="100" marker-end="url(#cp-m-${on ? 'ok' : 'def'})"/>`;
      });
      B.forEach((_, j) => {
        const on = hl >= 0 && f[hl] === j;
        paths += `<path class="edge e-${on ? 'ok' : 'blue'}${on ? ' draw' : ''}" style="${on ? 'animation-delay:450ms' : ''}" d="${edgeD({ x: X[1], y: columnY(j, 4, rows) }, { x: X[2], y: columnY(g[j], 3, rows) }, 16, 0)}" pathLength="100" marker-end="url(#cp-m-${on ? 'ok' : 'blue'})"/>`;
      });
      const nodesHtml =
        setColumn(X[0], A, rows, 'A', 'A', (i) => (hl === i ? 'n-ok' : done.has(i) ? 'n-sel' : '')) +
        setColumn(X[1], B, rows, 'B', 'B', (j) => (hl >= 0 && f[hl] === j ? 'n-ok' : '')) +
        setColumn(X[2], Cc, rows, 'C', 'C', (k) => (hl >= 0 && g[f[hl]] === k ? 'n-ok' : ''));
      // ovals + titles first, then arrows, then nodes
      const tmp = document.createElement('div');
      tmp.innerHTML = `<svg>${nodesHtml}</svg>`;
      const shapes = Array.from(tmp.firstChild.childNodes);
      const back = shapes.filter((n) => n.nodeName !== 'g').map((n) => n.outerHTML).join('');
      const front = shapes.filter((n) => n.nodeName === 'g').map((n) => n.outerHTML).join('');
      svg.setAttribute('viewBox', `0 0 460 ${74 + rows * 52}`);
      svg.innerHTML = h + back + paths + front;

      let t = '<thead><tr><th>x</th><th>f(x)</th><th>(g∘f)(x) = g(f(x))</th></tr></thead><tbody>';
      A.forEach((a, i) => {
        const show = done.has(i);
        t += `<tr class="${hl === i ? 'active-row' : ''}"><td>${a}</td><td>${show ? B[f[i]] : '?'}</td><td class="${show ? 't' : ''}">${show ? `g(${B[f[i]]}) = ${Cc[g[f[i]]]}` : '?'}</td></tr>`;
      });
      $('cp-table').innerHTML = t + '</tbody>';

      const props = (map, m) => ({ inj: new Set(map).size === map.length, surj: new Set(map).size === m });
      const pf = props(f, B.length), pg = props(g, Cc.length), gf = f.map((b) => g[b]), pgf = props(gf, Cc.length);
      const tag = (name, p) => `<div class="cp-prop"><span class="k">${name}</span>` +
        `<span class="overall-badge ${p.inj ? 'badge-success' : 'badge-muted'}">INJ ${p.inj ? '✓' : '✗'}</span>` +
        `<span class="overall-badge ${p.surj ? 'badge-success' : 'badge-muted'}">SURJ ${p.surj ? '✓' : '✗'}</span></div>`;
      $('cp-badges').innerHTML = tag('f : A→B', pf) + tag('g : B→C', pg) + tag('g∘f : A→C', pgf);
    }

    function trace() {
      clearTimers();
      done = new Set();
      hl = -1;
      render();
      A.forEach((a, i) => {
        timers.push(setTimeout(() => {
          hl = i; done.add(i); render();
          $('cp-caption').innerHTML = pill(`x = ${a}`) + esc(`First f: ${a} ↦ ${B[f[i]]}. Then g: ${B[f[i]]} ↦ ${Cc[g[f[i]]]}. So (g∘f)(${a}) = g(f(${a})) = g(${B[f[i]]}) = ${Cc[g[f[i]]]}.`);
        }, 300 + i * 1500));
      });
      timers.push(setTimeout(() => {
        hl = -1; render();
        const gf = f.map((b) => g[b]);
        const unused = B.filter((_, j) => !f.includes(j));
        $('cp-caption').innerHTML = pill('g∘f', 'pill-ok') + esc(`g∘f = { ${A.map((a, i) => `(${a}, ${Cc[gf[i]]})`).join(', ')} }. ` +
          (unused.length ? `Elements of B never reached by f (${unused.join(', ')}) play no part in g∘f. ` : '') +
          'Note that f∘g is not even defined here, because g ends in C but f starts in A.');
      }, 300 + A.length * 1500));
    }

    const rnd = (k) => Math.floor(Math.random() * k);
    $('cp-trace').addEventListener('click', trace);
    $('cp-rand-f').addEventListener('click', () => { clearTimers(); f = A.map(() => rnd(B.length)); done = new Set(); hl = -1; render(); $('cp-caption').innerHTML = pill('new f') + 'Press "Trace g ∘ f" to follow each element through both functions.'; });
    $('cp-rand-g').addEventListener('click', () => { clearTimers(); g = B.map(() => rnd(Cc.length)); done = new Set(); hl = -1; render(); $('cp-caption').innerHTML = pill('new g') + 'Press "Trace g ∘ f" to follow each element through both functions.'; });
    render();
    $('cp-caption').innerHTML = pill('ready') + esc('Purple arrows are f : A → B, blue arrows are g : B → C. Press "Trace g ∘ f".');
  }

  /* ========================================================================
     2.9 PIGEONHOLE
     ======================================================================== */
  function initPigeonhole() {
    const box = $('ph-boxes');
    if (!box) return;
    let mode = 'even', runId = 0;
    const playBtn = $('ph-play');

    function read() {
      let N = parseInt($('ph-n').value, 10), k = parseInt($('ph-k').value, 10);
      N = clamp(isNaN(N) ? 1 : N, 1, 60);
      k = clamp(isNaN(k) ? 1 : k, 1, 12);
      return { N, k };
    }
    function setup(k) {
      box.innerHTML = Array.from({ length: k }, (_, i) =>
        `<div class="ph-box" id="phb-${i}"><span class="ph-count" id="phc-${i}">0</span><div class="ph-stack" id="phs-${i}"></div><span class="ph-label">box ${i + 1}</span></div>`).join('');
    }
    function preview() {
      runId++;
      const { N, k } = read();
      setup(k);
      $('ph-caption').innerHTML = pill(`⌈${N}/${k}⌉ = ${Math.ceil(N / k)}`) + esc(`${N} items into ${k} boxes. The principle promises some box will hold at least ⌈${N}/${k}⌉ = ${Math.ceil(N / k)}. Press "Drop items" to check.`);
    }

    async function play() {
      const my = ++runId;
      const { N, k } = read();
      setup(k);
      const counts = Array(k).fill(0);
      const need = Math.ceil(N / k);
      const delay = clamp(Math.round(5000 / N), 60, 320);
      let firstShare = null;
      playBtn.disabled = true;
      for (let i = 0; i < N; i++) {
        await sleep(delay);
        if (my !== runId) { playBtn.disabled = false; return; }
        const b = mode === 'even' ? i % k : Math.floor(Math.random() * k);
        counts[b]++;
        const it = document.createElement('span');
        it.className = 'ph-item';
        $(`phs-${b}`).appendChild(it);
        $(`phc-${b}`).textContent = counts[b];
        if (counts[b] === 2 && firstShare === null) {
          firstShare = i + 1;
          $(`phb-${b}`).classList.add('shared');
          $('ph-caption').innerHTML = pill(`item ${i + 1}`, 'pill-bad') + esc(`Item #${i + 1} lands in box ${b + 1}, which is already occupied` +
            (mode === 'even' ? ` because the first ${k} items used up every empty box.` : ' (by chance, even before the boxes were full).'));
        } else if (firstShare === null) {
          $('ph-caption').innerHTML = pill(`item ${i + 1}`) + esc(`Item #${i + 1} goes into box ${b + 1}. ${k - (i + 1)} empty box${k - (i + 1) === 1 ? '' : 'es'} left.`);
        }
      }
      const max = Math.max(...counts);
      counts.forEach((c, i) => { if (c === max) $(`phb-${i}`).classList.add('full'); });
      $('ph-caption').innerHTML = pill(`max = ${max}`, 'pill-ok') + esc(`The fullest box holds ${max} item${max > 1 ? 's' : ''} ≥ ⌈${N}/${k}⌉ = ${need} ✓. ` +
        (N <= k ? `Since N ≤ k, no sharing is forced (⌈N/k⌉ = 1). ` : '') +
        (mode === 'even' ? 'Even the most even spreading possible reaches the bound, so no arrangement can avoid it.' : 'Random dropping can only do worse than even spreading, never better.'));
      playBtn.disabled = false;
    }

    wireSeg($('ph-mode'), 'mode', (m) => { mode = m; preview(); });
    playBtn.addEventListener('click', play);
    $('ph-n').addEventListener('input', preview);
    $('ph-k').addEventListener('input', preview);
    preview();
  }

  /* ========================================================================
     INIT
     ======================================================================== */
  [initTopicNav, initRelGraph, initClosures, initWarshall, initEquivalence, initHasse,
    initLattice, initFunctions, initComposition, initPigeonhole].forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[MathVerse] ${fn.name} failed:`, err); }
  });
})();
