/**
 * ==========================================================================
 * MATHVERSE — UNIT 3 VISUALIZERS (Counting Principles)
 * ==========================================================================
 * Loaded only on counting.html, AFTER script.js
 * (reuses calcCombination(), calcPermutation(), factorial()).
 *
 *  3.2 Sum & product rule (decision tree / OR menu)
 *  3.3 Permutations vs combinations + lexicographic permutation generator
 *  3.4 Pascal's triangle identities (build, Pascal, symmetry, row sum, hockey-stick, odd)
 *  3.5 Stars & bars + multiset words
 *  3.6 Pigeonhole drag & drop + Erdős–Szekeres
 *  3.7 Inclusion–exclusion apps: survey solver, sieve / Euler φ, onto functions
 *  3.8 Derangements (hat-check)
 *  3.9 Ramsey R(3,3) edge colouring + proof, Turán / Mantel graphs
 */

'use strict';

(function () {
  /* ---------------- helpers ---------------- */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const intOf = (id, lo, hi, def) => { const v = parseInt($(id).value, 10); return clamp(isNaN(v) ? def : v, lo, hi); };
  const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const pill = (text, extra = '') => `<span class="step-pill ${extra}">${esc(text)}</span>`;
  const fmt = (x) => Number(x).toLocaleString('en-IN');
  const nCr = (n, r) => calcCombination(n, r);
  const fact = (n) => factorial(n);
  const PAL = ['#8b7cf6', '#22c55e', '#60a5fa', '#fbbf24', '#f472b6', '#2dd4bf', '#fb923c', '#a3e635'];
  const range = (n) => Array.from({ length: n }, (_, i) => i);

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
    container.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset[attr] === String(value)));
  }
  function makePlayer(btn, tick, interval, onStart) {
    let timer = null;
    const label = btn.textContent;
    const stop = () => { if (timer) clearInterval(timer); timer = null; btn.textContent = label; btn.classList.remove('is-playing'); };
    const start = () => {
      if (onStart) onStart();
      btn.textContent = '❚❚ Pause';
      btn.classList.add('is-playing');
      timer = setInterval(() => { if (tick() === false) stop(); }, interval);
    };
    btn.addEventListener('click', () => (timer ? stop() : start()));
    return { stop };
  }
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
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
     3.2 SUM & PRODUCT RULE
     ======================================================================== */
  function initSumProduct() {
    const svg = $('sp-svg');
    if (!svg) return;
    let mode = 'product';

    function renderProduct() {
      const counts = [intOf('sp-a', 1, 3, 3), intOf('sp-b', 1, 3, 2), intOf('sp-c', 1, 3, 2)];
      const names = ['S', 'P', 'H'];
      const leaves = counts[0] * counts[1] * counts[2];
      const gap = 15, top = 12;
      const H = Math.max(110, top * 2 + leaves * gap);
      const X = [20, 135, 250, 365];
      const leafY = (t) => top + t * gap + gap / 2;
      const span = (L) => counts.slice(L).reduce((a, b) => a * b, 1);
      const nodeY = (L, j) => { const s = span(L); return leafY(j * s + (s - 1) / 2); };

      let edges = '', nodes = '';
      nodes += `<g class="tnode root"><circle cx="${X[0]}" cy="${nodeY(0, 0)}" r="9"/><text x="${X[0]}" y="${nodeY(0, 0) + 3}">★</text></g>`;
      for (let L = 1; L <= 3; L++) {
        const cnt = counts.slice(0, L).reduce((a, b) => a * b, 1);
        for (let j = 0; j < cnt; j++) {
          const parent = Math.floor(j / counts[L - 1]);
          const y = nodeY(L, j), py = nodeY(L - 1, parent);
          const d = (L - 1) * 500 + j * 10;
          edges += `<path class="edge e-def draw" style="animation-delay:${d}ms" d="M${X[L - 1] + 9},${py} C${X[L - 1] + 55},${py} ${X[L] - 55},${y} ${X[L] - 9},${y}" pathLength="100"/>`;
          const lab = `${names[L - 1]}${(j % counts[L - 1]) + 1}`;
          nodes += `<g class="tnode lvl${L}" style="animation-delay:${d + 350}ms"><circle cx="${X[L]}" cy="${y}" r="9"/><text x="${X[L]}" y="${y + 3}">${lab}</text></g>`;
          if (L === 3) {
            const s = Math.floor(j / (counts[1] * counts[2])) + 1;
            const p = (Math.floor(j / counts[2]) % counts[1]) + 1;
            const h = (j % counts[2]) + 1;
            nodes += `<text class="tleaf" x="${X[3] + 16}" y="${y + 3}" style="animation-delay:${1500 + j * 25}ms">#${j + 1}  S${s}·P${p}·H${h}</text>`;
          }
        }
      }
      svg.setAttribute('viewBox', `0 0 480 ${H}`);
      svg.innerHTML = edges + nodes;
      $('sp-caption').innerHTML = pill(`${counts.join(' × ')} = ${leaves}`, 'pill-ok') +
        esc(`Choose a shirt AND pants AND shoes: ${counts[0]} × ${counts[1]} × ${counts[2]} = ${leaves} outfits. Each choice multiplies the number of branches, and every leaf (a path from ★) is exactly one outfit.`);
    }

    function renderSum() {
      const x = intOf('sp-x', 0, 8, 4), y = intOf('sp-y', 0, 8, 3);
      const chips = (n, pre, cls) => range(n).map((i) => `<span class="sp-chip ${cls}" style="animation-delay:${i * 60}ms">${pre}${i + 1}</span>`).join('');
      $('sp-sum').innerHTML =
        `<div class="sp-group"><div class="sp-title">Veg · ${x}</div><div class="sp-chips">${chips(x, 'V', 'veg')}</div></div>` +
        '<div class="sp-or">OR</div>' +
        `<div class="sp-group"><div class="sp-title">Non-veg · ${y}</div><div class="sp-chips">${chips(y, 'N', 'nonveg')}</div></div>` +
        `<div class="sp-total">= ${x + y} choices</div>`;
      $('sp-caption').innerHTML = pill(`${x} + ${y} = ${x + y}`, 'pill-ok') +
        esc(`Order exactly ONE dish, from the veg list OR the non-veg list. The two lists do not overlap, so the counts simply add. (If a dish appeared in both lists it would be counted twice; subtracting the overlap is inclusion–exclusion.)`);
    }

    function render() {
      $('sp-product-controls').hidden = mode !== 'product';
      $('sp-sum-controls').hidden = mode !== 'sum';
      svg.style.display = mode === 'product' ? '' : 'none';
      $('sp-sum').hidden = mode !== 'sum';
      if (mode === 'product') renderProduct(); else renderSum();
    }

    wireSeg($('sp-mode'), 'mode', (m) => { mode = m; render(); });
    ['sp-a', 'sp-b', 'sp-c', 'sp-x', 'sp-y'].forEach((id) => $(id).addEventListener('input', render));
    render();
  }

  /* ========================================================================
     3.3 PERMUTATIONS vs COMBINATIONS (+ lexicographic generation)
     ======================================================================== */
  function initPermComb() {
    const grid = $('pc-grid');
    if (!grid) return;
    let n = 4, r = 3, ordered = true, picked = [];
    const LET = 'ABCDEF';
    const combos = (arr, k) => {
      const out = [];
      const rec = (start, cur) => {
        if (cur.length === k) { out.push(cur.slice()); return; }
        for (let i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
      };
      rec(0, []);
      return out;
    };
    const perms = (arr) => {
      if (arr.length <= 1) return [arr.slice()];
      const out = [];
      arr.forEach((x, i) => perms(arr.filter((_, j) => j !== i)).forEach((p) => out.push([x, ...p])));
      return out;
    };
    const tok = (ch) => `<b class="tk" style="color:${PAL[LET.indexOf(ch)]}">${ch}</b>`;

    function caption() {
      const rf = fact(r);
      if (picked.length === r) {
        const sel = picked.slice().sort();
        const ps = perms(sel).map((p) => p.join(''));
        $('pc-caption').innerHTML = pill(`{${sel.join(',')}}`, 'pill-ok') +
          esc(`As a COMBINATION this is one selection (one row). As PERMUTATIONS it gives ${r}! = ${rf} different orders: ${ps.join(', ')}.`);
        return;
      }
      $('pc-caption').innerHTML = pill(ordered ? 'order matters' : 'order ignored') + esc(ordered
        ? `Each row is one combination, and to its right are its ${r}! = ${rf} orderings. Total = rows × ${r}!, so P(n, r) = C(n, r) · r!. Click ${r} letters above to pick your own selection.`
        : `With order ignored, all ${rf} orderings of a row collapse into that single selection. That is why C(n, r) = P(n, r) / r!. Turn "order matters" back on to expand them.`);
    }

    function highlight() {
      grid.querySelectorAll('.pc-row').forEach((row) => row.classList.remove('hl'));
      $('pc-tokens').querySelectorAll('.pc-token').forEach((b) => b.classList.toggle('picked', picked.includes(b.dataset.ch)));
      if (picked.length === r) {
        const row = grid.querySelector(`.pc-row[data-key="${picked.slice().sort().join('')}"]`);
        if (row) {
          row.classList.add('hl');
          const stage = grid.parentNode;
          stage.scrollTop = Math.max(0, row.offsetTop - 30);
        }
      }
      caption();
    }

    function render() {
      if (r > n) { r = n; setSeg($('pc-r'), 'v', r); }
      picked = picked.filter((ch) => LET.indexOf(ch) < n).slice(0, r);
      $('pc-tokens').innerHTML = LET.slice(0, n).split('').map((ch, i) =>
        `<button type="button" class="pc-token" data-ch="${ch}" style="--c:${PAL[i]}">${ch}</button>`).join('');
      const cs = combos(LET.slice(0, n).split(''), r);
      grid.className = `pc-grid${ordered ? '' : ' unordered'}`;
      grid.innerHTML = cs.map((c, i) =>
        `<div class="pc-row" data-key="${c.join('')}" style="animation-delay:${i * 35}ms">` +
        `<span class="pc-comb">{${c.map(tok).join(',')}}</span>` +
        `<span class="pc-arrow">→ ${fact(r)} orders</span>` +
        `<span class="pc-perms">${perms(c).map((p) => `<span class="pc-perm">${p.map(tok).join('')}</span>`).join('')}</span></div>`).join('');
      const C = nCr(n, r), P = calcPermutation(n, r), rf = fact(r);
      $('pc-count').innerHTML = ordered
        ? `<span class="big">${P}</span><span>permutations = C(${n},${r}) = <b>${C}</b> selections × ${r}! = <b>${rf}</b> orders each</span>`
        : `<span class="big">${C}</span><span>combinations: C(${n},${r}) = P(${n},${r}) / ${r}! = ${P} / ${rf}</span>`;
      const ob = $('pc-order');
      ob.classList.toggle('on', ordered);
      ob.querySelector('.switch-val').textContent = ordered ? 'ON' : 'OFF';
      highlight();
    }

    wireSeg($('pc-n'), 'v', (v) => { n = +v; render(); });
    wireSeg($('pc-r'), 'v', (v) => { r = Math.min(+v, n); render(); });
    $('pc-order').addEventListener('click', () => { ordered = !ordered; render(); });
    $('pc-tokens').addEventListener('click', (e) => {
      const b = e.target.closest('.pc-token');
      if (!b) return;
      const ch = b.dataset.ch;
      if (picked.includes(ch)) picked = picked.filter((x) => x !== ch);
      else { picked.push(ch); if (picked.length > r) picked.shift(); }
      highlight();
    });
    render();

    /* ---- Lexicographic next-permutation stepper ---- */
    let lxN = 4, a = [], phase = 0, piv = -1, jj = -1, list = [], finished = false, sufDone = -1;
    function lxRender(cap) {
      $('lx-perm').innerHTML = a.map((v, i) => {
        let cls = '';
        if (i === piv) cls = 'piv';
        else if (i === jj) cls = 'succ';
        else if (piv >= 0 && i > piv) cls = 'suf';
        else if (sufDone >= 0 && i > sufDone) cls = 'suf done';
        return `<span class="lx-box ${cls}">${v}</span>`;
      }).join('');
      $('lx-list').innerHTML = list.map((p, i) => `<span class="lx-chip ${i === list.length - 1 ? 'cur' : ''}">${p}</span>`).join('');
      $('lx-caption').innerHTML = pill(`#${list.length} / ${fact(lxN)}`, finished ? 'pill-ok' : '') + esc(cap);
    }
    function lxReset() {
      a = range(lxN).map((i) => i + 1);
      phase = 0; piv = -1; jj = -1; sufDone = -1; finished = false;
      list = [a.join('')];
      lxRender('Start with the smallest arrangement (increasing order). Each "Next step" performs one stage of the algorithm that produces the next permutation in dictionary order.');
    }
    function lxStep() {
      if (finished) return false;
      sufDone = -1;
      if (phase === 0) {
        let i = a.length - 2;
        while (i >= 0 && a[i] >= a[i + 1]) i--;
        if (i < 0) {
          finished = true; piv = -1; jj = -1;
          lxRender(`No position has a[i] < a[i+1]: the arrangement is fully decreasing, so it is the LAST one. All ${lxN}! = ${fact(lxN)} permutations have been generated.`);
          return false;
        }
        piv = i; phase = 1;
        lxRender(`1 · Scan from the right for the first a[i] < a[i+1]. Pivot = ${a[i]} (amber). The blue part to its right is decreasing, so it is already as large as it can be.`);
      } else if (phase === 1) {
        let j = a.length - 1;
        while (a[j] <= a[piv]) j--;
        jj = j; phase = 2;
        lxRender(`2 · In the blue suffix, find the rightmost element larger than ${a[piv]}: it is ${a[j]} (green).`);
      } else if (phase === 2) {
        [a[piv], a[jj]] = [a[jj], a[piv]];
        phase = 3;
        lxRender(`3 · Swap the pivot and the green element → ${a.join(' ')}.`);
      } else {
        const p = piv;
        const suffix = a.splice(p + 1).reverse();
        a.push(...suffix);
        list.push(a.join(''));
        phase = 0; piv = -1; jj = -1; sufDone = p;
        lxRender(`4 · Reverse the suffix so it becomes increasing (as small as possible) → next permutation ${a.join('')}.`);
      }
      return true;
    }
    const lxPlayer = makePlayer($('lx-play'), lxStep, 650, () => { if (finished) lxReset(); });
    $('lx-step').addEventListener('click', () => { lxPlayer.stop(); lxStep(); });
    $('lx-reset').addEventListener('click', () => { lxPlayer.stop(); lxReset(); });
    wireSeg($('lx-n'), 'v', (v) => { lxPlayer.stop(); lxN = +v; lxReset(); });
    lxReset();
  }

  /* ========================================================================
     3.4 PASCAL'S TRIANGLE IDENTITIES
     ======================================================================== */
  function initPascalIds() {
    const tri = $('px-tri');
    if (!tri) return;
    let mode = 'pascal', rows = 11, sel = [6, 2], timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const cell = (n, k) => tri.querySelector(`.px-cell[data-n="${n}"][data-k="${k}"]`);
    const caption = (p, text, extra) => { $('px-caption').innerHTML = pill(p, extra) + esc(text); };

    function build(animate) {
      clearTimers();
      let h = '';
      for (let n = 0; n < rows; n++) {
        h += `<div class="px-row" data-n="${n}"${animate ? ' style="visibility:hidden"' : ''}><span class="px-idx">n=${n}</span>`;
        for (let k = 0; k <= n; k++) h += `<span class="px-cell" data-n="${n}" data-k="${k}">${nCr(n, k)}</span>`;
        h += '</div>';
      }
      tri.innerHTML = h;
      if (!animate) { apply(); return; }
      tri.querySelectorAll('.px-row').forEach((row, n) => {
        timers.push(setTimeout(() => {
          row.style.visibility = '';
          row.classList.add('px-in');
          if (n >= 2) {
            row.querySelectorAll('.px-cell').forEach((c) => {
              const k = +c.dataset.k;
              if (k > 0 && k < n) { cell(n - 1, k - 1).classList.add('flash-src'); cell(n - 1, k).classList.add('flash-src'); }
            });
            timers.push(setTimeout(() => tri.querySelectorAll('.flash-src').forEach((c) => c.classList.remove('flash-src')), 260));
          }
          caption(`row ${n}`, n < 2 ? 'The first rows are all 1s: there is one way to choose nothing and one way to choose everything.'
            : `Row ${n}: every inner entry is the sum of the two entries directly above it.`);
        }, n * 320));
      });
      timers.push(setTimeout(apply, rows * 320 + 200));
    }

    function apply() {
      tri.querySelectorAll('.px-cell').forEach((c) => { c.className = 'px-cell'; });
      tri.querySelectorAll('.px-row').forEach((r) => r.classList.remove('row-hl'));
      if (mode === 'odd') {
        tri.querySelectorAll('.px-cell').forEach((c) => c.classList.add(Number(c.textContent) % 2 ? 'odd' : 'even'));
        caption('Sierpiński', `Odd entries are highlighted. The pattern of nested triangles is Sierpiński's triangle, and it sharpens with more rows (try 16). Lucas' theorem: C(n, k) is odd exactly when every binary digit of k is ≤ the matching digit of n.`);
        return;
      }
      let [n, k] = sel;
      if (n >= rows) { n = rows - 1; k = Math.min(k, n); sel = [n, k]; }
      const c = cell(n, k);
      switch (mode) {
        case 'pascal':
          c.classList.add('target');
          if (k === 0 || k === n) {
            caption(`C(${n},${k}) = 1`, `Edge entries are always 1: there is exactly one way to choose ${k === 0 ? 'nobody' : 'everybody'}. Click an inner entry.`);
          } else {
            cell(n - 1, k - 1).classList.add('src');
            cell(n - 1, k).classList.add('src');
            caption(`${nCr(n - 1, k - 1)} + ${nCr(n - 1, k)} = ${nCr(n, k)}`,
              `C(${n},${k}) = C(${n - 1},${k - 1}) + C(${n - 1},${k}). Fix one person among the ${n}: groups that INCLUDE them (choose ${k - 1} more from the other ${n - 1}) plus groups that EXCLUDE them (choose all ${k} from the other ${n - 1}).`, 'pill-ok');
          }
          break;
        case 'symmetry':
          c.classList.add('target');
          if (k !== n - k) cell(n, n - k).classList.add('mirror');
          caption(`C(${n},${k}) = C(${n},${n - k})`, k === n - k
            ? `C(${n},${k}) = ${nCr(n, k)} is the middle entry: it is its own mirror image.`
            : `Both equal ${nCr(n, k)}. Choosing ${k} people to TAKE is the same as choosing the ${n - k} people to LEAVE, so every row reads the same from both ends.`, 'pill-ok');
          break;
        case 'rowsum': {
          tri.querySelector(`.px-row[data-n="${n}"]`).classList.add('row-hl');
          const coeffs = range(n + 1).map((i) => nCr(n, i));
          coeffs.forEach((_, i) => cell(n, i).classList.add('src'));
          caption(`Σ = 2^${n} = ${2 ** n}`,
            `Row ${n}: ${coeffs.join(' + ')} = ${2 ** n}. These are the coefficients of (x + y)^${n}; put x = y = 1. Combinatorially, they count all subsets of a ${n}-element set, grouped by size.`, 'pill-ok');
          break;
        }
        case 'hockey': {
          if (k === 0) { c.classList.add('target'); caption('pick', 'Pick an entry that is not on the left edge.'); break; }
          const vals = [];
          for (let i = k - 1; i <= n - 1; i++) { cell(i, k - 1).classList.add('src'); vals.push(nCr(i, k - 1)); }
          c.classList.add('target');
          caption(`${vals.join(' + ')} = ${nCr(n, k)}`,
            `Hockey-stick: C(${k - 1},${k - 1}) + … + C(${n - 1},${k - 1}) = C(${n},${k}). Add down a diagonal (the stick), then turn: the total sits just below-right of the last term (the blade).`, 'pill-ok');
          break;
        }
        default: break;
      }
    }

    tri.addEventListener('click', (e) => {
      const c = e.target.closest('.px-cell');
      if (!c) return;
      clearTimers();
      sel = [+c.dataset.n, +c.dataset.k];
      if (mode === 'odd') {
        const v = Number(c.textContent);
        caption(v % 2 ? 'odd' : 'even', `C(${sel[0]},${sel[1]}) = ${v} is ${v % 2 ? 'odd' : 'even'}.`);
        return;
      }
      apply();
    });
    wireSeg($('px-mode'), 'mode', (m) => { clearTimers(); mode = m; build(false); });
    $('px-rows').addEventListener('change', () => { rows = +$('px-rows').value; build(false); });
    $('px-build').addEventListener('click', () => build(true));
    build(false);
  }

  /* ========================================================================
     3.5 STARS & BARS + MULTISET WORDS
     ======================================================================== */
  function initStarsBars() {
    const row = $('sb-row');
    if (!row) return;
    let atleast = false;

    function render() {
      const n = intOf('sb-n', 0, 12, 7), k = intOf('sb-k', 2, 6, 3);
      const ab = $('sb-atleast');
      ab.classList.toggle('on', atleast);
      ab.querySelector('.switch-val').textContent = atleast ? 'ON' : 'OFF';
      const m = atleast ? n - k : n;
      if (m < 0) {
        row.innerHTML = '';
        $('sb-bins').innerHTML = '';
        $('sb-caption').innerHTML = pill('0 ways', 'pill-bad') + esc(`If every box needs at least 1 item, we need n ≥ k, but ${n} < ${k}.`);
        return;
      }
      const slots = m + k - 1;
      const bars = new Set();
      while (bars.size < k - 1) bars.add(Math.floor(Math.random() * slots));
      const seq = range(slots).map((i) => (bars.has(i) ? '|' : '★'));
      const counts = Array(k).fill(0);
      let b = 0;
      seq.forEach((t) => { if (t === '|') b++; else counts[b]++; });
      row.innerHTML = seq.map((t, i) => `<span class="sb-tok ${t === '|' ? 'bar' : 'star'}" style="animation-delay:${i * 45}ms">${t}</span>`).join('') || '<span class="chip-empty">(no tokens)</span>';
      const totals = counts.map((c) => c + (atleast ? 1 : 0));
      $('sb-bins').innerHTML = counts.map((c, i) =>
        `<div class="sb-bin" style="--c:${PAL[i]}"><div class="sb-bin-stars">${atleast ? '<span class="sb-given">★</span>' : ''}${'<span class="sb-s">★</span>'.repeat(c)}</div>` +
        `<div class="sb-bin-lab">x${SUB(i + 1)} = ${totals[i]}</div></div>`).join('');
      const val = nCr(slots, k - 1);
      $('sb-caption').innerHTML = pill(`C(${slots}, ${k - 1}) = ${fmt(val)}`, 'pill-ok') +
        esc(`This arrangement means x₁ + … + x${SUB(k)} = ${n} with (${totals.join(', ')}). ` +
          (atleast ? `First give every box one item (green), leaving ${m} to distribute freely. ` : '') +
          `Every arrangement of ${m} ★ and ${k - 1} | is a different distribution, so count the ways to place the ${k - 1} bars among ${slots} positions: C(${slots}, ${k - 1}) = ${fmt(val)}.`);
    }

    $('sb-shuffle').addEventListener('click', render);
    $('sb-atleast').addEventListener('click', () => { atleast = !atleast; render(); });
    $('sb-n').addEventListener('input', render);
    $('sb-k').addEventListener('input', render);
    render();

    /* ---- multiset words ---- */
    function renderWord() {
      const w = $('ms-word').value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 15);
      if (!w) {
        $('ms-letters').innerHTML = '';
        $('ms-caption').innerHTML = pill('—') + 'Type a word using letters A–Z.';
        return;
      }
      const order = [];
      const cnt = {};
      w.split('').forEach((ch) => { if (!(ch in cnt)) { cnt[ch] = 0; order.push(ch); } cnt[ch]++; });
      const colorOf = (ch) => PAL[order.indexOf(ch) % PAL.length];
      const tiles = w.split('').map((ch, i) => `<span class="ms-tile" style="--c:${colorOf(ch)};animation-delay:${i * 40}ms">${ch}</span>`).join('');
      const groups = order.map((ch) => `<span class="ms-group" style="--c:${colorOf(ch)}">${ch} × ${cnt[ch]}</span>`).join('');
      $('ms-letters').innerHTML = `<div class="ms-tiles">${tiles}</div><div class="ms-groups">${groups}</div>`;
      const denom = order.reduce((p, ch) => p * fact(cnt[ch]), 1);
      const total = fact(w.length) / denom;
      const top = order.slice().sort((x, y) => cnt[y] - cnt[x])[0];
      $('ms-caption').innerHTML = pill(fmt(total), 'pill-ok') +
        esc(`${w.length}! / (${order.map((ch) => `${cnt[ch]}!`).join(' · ')}) = ${fmt(fact(w.length))} / ${fmt(denom)} = ${fmt(total)} distinct words. ` +
          (cnt[top] > 1 ? `Why divide? The ${cnt[top]} copies of "${top}" can be swapped among themselves in ${cnt[top]}! = ${fact(cnt[top])} ways without changing the word, so those orderings were counted ${fact(cnt[top])} times.` : 'All letters are different, so the answer is just n!.'));
    }
    $('ms-word').addEventListener('input', renderWord);
    document.querySelectorAll('#generalized .preset-btn[data-w]').forEach((b) => b.addEventListener('click', () => { $('ms-word').value = b.dataset.w; renderWord(); }));
    renderWord();
  }

  /* ========================================================================
     3.6 PIGEONHOLE (DRAG & DROP) + ERDŐS–SZEKERES
     ======================================================================== */
  function initPigeonDrag() {
    const tray = $('pd-tray');
    if (!tray) return;
    const root = tray.parentNode;
    let N = 7, k = 3, place = [], selBall = null;

    function reset() {
      N = intOf('pd-n', 1, 15, 7);
      k = intOf('pd-k', 1, 8, 3);
      place = Array(N).fill(-1);
      selBall = null;
      render();
    }
    const ball = (i) => `<span class="pd-ball${selBall === i ? ' sel' : ''}" draggable="true" data-b="${i}">${i + 1}</span>`;

    function render() {
      tray.innerHTML = place.map((p, i) => (p === -1 ? ball(i) : '')).join('') || '<span class="chip-empty">tray empty: every ball is in a box</span>';
      const counts = Array(k).fill(0);
      place.forEach((p) => { if (p >= 0) counts[p]++; });
      const g = Math.ceil(N / k);
      $('pd-boxes').innerHTML = counts.map((c, b) =>
        `<div class="pd-box${c >= 2 ? ' shared' : ''}${g >= 2 && c >= g ? ' full' : ''}" data-box="${b}">` +
        `<div class="pd-box-head">box ${b + 1} · <b>${c}</b></div>` +
        `<div class="pd-box-body">${place.map((p, i) => (p === b ? ball(i) : '')).join('')}</div></div>`).join('');

      const placed = place.filter((p) => p >= 0).length;
      const max = Math.max(0, ...counts);
      let cap;
      if (placed < N) {
        const shared = counts.map((c, b) => (c >= 2 ? b + 1 : null)).filter((x) => x !== null);
        cap = `Placed ${placed}/${N}. ${shared.length ? `Box ${shared.join(', ')} already holds more than one ball: sharing!` : 'No box shared yet.'} Promise: some box will end with ≥ ⌈${N}/${k}⌉ = ${g}. Try to prevent it!`;
        $('pd-caption').innerHTML = pill(`${placed}/${N} placed`) + esc(cap);
      } else {
        cap = `All ${N} balls placed. The fullest box holds ${max} ≥ ⌈${N}/${k}⌉ = ${g} ✓. ` +
          (max === g ? 'That is the most even spreading possible, and the bound is still reached: it can never be beaten.' : `You could spread them more evenly, but never get below ${g}.`);
        $('pd-caption').innerHTML = pill(`max = ${max}`, 'pill-ok') + esc(cap);
      }
    }

    function moveBall(b, target) {
      if (b === null || isNaN(b)) return;
      place[b] = target;
      selBall = null;
      render();
    }

    root.addEventListener('dragstart', (e) => {
      const el = e.target.closest('.pd-ball');
      if (!el) return;
      e.dataTransfer.setData('text/plain', el.dataset.b);
      e.dataTransfer.effectAllowed = 'move';
    });
    root.addEventListener('dragover', (e) => {
      const zone = e.target.closest('.pd-box, .pd-tray');
      if (!zone) return;
      e.preventDefault();
      zone.classList.add('over');
    });
    root.addEventListener('dragleave', (e) => {
      const zone = e.target.closest('.pd-box, .pd-tray');
      if (zone) zone.classList.remove('over');
    });
    root.addEventListener('drop', (e) => {
      const zone = e.target.closest('.pd-box, .pd-tray');
      if (!zone) return;
      e.preventDefault();
      const b = parseInt(e.dataTransfer.getData('text/plain'), 10);
      moveBall(b, zone.classList.contains('pd-tray') ? -1 : Number(zone.dataset.box));
    });
    root.addEventListener('click', (e) => {
      const ballEl = e.target.closest('.pd-ball');
      if (ballEl && (ballEl.closest('.pd-tray') || ballEl.closest('.pd-box'))) {
        const b = Number(ballEl.dataset.b);
        selBall = selBall === b ? null : b;
        render();
        return;
      }
      const zone = e.target.closest('.pd-box, .pd-tray');
      if (zone && selBall !== null) moveBall(selBall, zone.classList.contains('pd-tray') ? -1 : Number(zone.dataset.box));
    });

    $('pd-reset').addEventListener('click', reset);
    $('pd-auto').addEventListener('click', () => { place = range(N).map((i) => i % k); selBall = null; render(); });
    $('pd-n').addEventListener('input', reset);
    $('pd-k').addEventListener('input', reset);
    reset();

    /* ---- Erdős–Szekeres ---- */
    let seq = [], show = null;
    function chainsOf(cmp) {
      const len = Array(seq.length).fill(1), prev = Array(seq.length).fill(-1);
      for (let i = 0; i < seq.length; i++) {
        for (let j = 0; j < i; j++) if (cmp(seq[j], seq[i]) && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; }
      }
      let end = 0;
      len.forEach((l, i) => { if (l > len[end]) end = i; });
      const chain = [];
      for (let i = end; i >= 0; i = prev[i]) chain.unshift(i);
      return { len, chain };
    }
    function esRender() {
      const inc = chainsOf((x, y) => x < y), dec = chainsOf((x, y) => x > y);
      const hl = show === 'inc' ? new Set(inc.chain) : show === 'dec' ? new Set(dec.chain) : new Set();
      $('es-bars').innerHTML = seq.map((v, i) =>
        `<div class="es-col"><span class="es-val">${v}</span><div class="es-bar ${hl.has(i) ? show : ''}" style="height:${Math.round((v / 30) * 120) + 8}px"></div>` +
        `<span class="es-lab">(${inc.len[i]},${dec.len[i]})</span></div>`).join('');
      const L1 = inc.chain.length, L2 = dec.chain.length;
      let cap = `Longest increasing run = ${L1}, longest decreasing = ${L2}; at least one is ≥ 4, as the theorem promises for 10 = 3² + 1 numbers. Each bar is labelled (i, d) = lengths of the longest increasing / decreasing run ending there. No two labels repeat: if every label stayed ≤ (3, 3) there would be only 9 possibilities for 10 bars, which pigeonhole forbids.`;
      if (show === 'inc') cap = `Increasing subsequence of length ${L1}: ${inc.chain.map((i) => seq[i]).join(' < ')}. ` + cap;
      if (show === 'dec') cap = `Decreasing subsequence of length ${L2}: ${dec.chain.map((i) => seq[i]).join(' > ')}. ` + cap;
      $('es-caption').innerHTML = pill(`inc ${L1} · dec ${L2}`, Math.max(L1, L2) >= 4 ? 'pill-ok' : '') + esc(cap);
    }
    $('es-new').addEventListener('click', () => { seq = shuffled(range(30).map((i) => i + 1)).slice(0, 10); show = null; esRender(); });
    $('es-inc').addEventListener('click', () => { show = 'inc'; esRender(); });
    $('es-dec').addEventListener('click', () => { show = 'dec'; esRender(); });
    seq = shuffled(range(30).map((i) => i + 1)).slice(0, 10);
    esRender();
  }

  /* ========================================================================
     3.7 INCLUSION–EXCLUSION APPLICATIONS
     ======================================================================== */
  function initIEApps() {
    const svg = $('ie3-svg');
    if (!svg) return;
    let tab = 'survey';
    const caption = (p, text, extra) => { $('ie3-caption').innerHTML = pill(p, extra) + esc(text); };

    /* ---- Survey Venn (regions built with clip-paths + masks) ---- */
    const CIRC = { a: [155, 120, 82], b: [265, 120, 82], c: [210, 205, 82] };
    const POS = { a: [110, 100], b: [310, 100], c: [210, 256], ab: [210, 84], ac: [151, 182], bc: [269, 182], abc: [210, 148] };
    const NAMES = { a: 'Cricket', b: 'Football', c: 'Basketball' };
    const L = ['a', 'b', 'c'];
    (function buildVenn() {
      const circ = (l, extra = '') => { const [cx, cy, r] = CIRC[l]; return `<circle cx="${cx}" cy="${cy}" r="${r}" ${extra}/>`; };
      let defs = '', shapes = '', labels = '';
      L.forEach((l) => { defs += `<clipPath id="ie3-clip-${l}">${circ(l)}</clipPath>`; });
      Object.keys(POS).forEach((rk) => {
        const inc = L.filter((l) => rk.includes(l)), exc = L.filter((l) => !rk.includes(l));
        let mask = '';
        if (exc.length) {
          defs += `<mask id="ie3-mask-${rk}"><rect x="0" y="0" width="420" height="300" fill="#fff"/>${exc.map((l) => circ(l, 'fill="#000"')).join('')}</mask>`;
          mask = `mask="url(#ie3-mask-${rk})"`;
        }
        let shape = circ(inc[0], `id="ie3-reg-${rk}" class="ie3-region" ${mask}`);
        inc.slice(1).forEach((l) => { shape = `<g clip-path="url(#ie3-clip-${l})">${shape}</g>`; });
        shapes += shape;
        labels += `<text class="ie-count" id="ie3-t-${rk}" x="${POS[rk][0]}" y="${POS[rk][1] + 5}">?</text>`;
      });
      L.forEach((l) => {
        shapes += circ(l, 'class="ie-outline"');
      });
      labels += `<text class="ie-setlabel" x="88" y="26">Cricket (C)</text><text class="ie-setlabel" x="332" y="26">Football (F)</text><text class="ie-setlabel" x="210" y="298">Basketball (B)</text>`;
      labels += `<text class="ie3-u" x="14" y="22" id="ie3-utext">U</text><text class="ie-count ie3-none" id="ie3-t-none" x="380" y="272">?</text><text class="ie3-u" x="380" y="288" text-anchor="middle">none</text>`;
      svg.innerHTML = `<defs>${defs}</defs><rect x="4" y="4" width="412" height="292" rx="8" class="venn-universal" id="ie3-urect"/>${shapes}${labels}`;
    })();

    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    function data() {
      const g = (id) => Math.max(0, parseInt($(id).value, 10) || 0);
      const T = g('ie3-T'), c = g('ie3-c'), f = g('ie3-f'), b = g('ie3-b'), cf = g('ie3-cf'), cb = g('ie3-cb'), fb = g('ie3-fb'), t = g('ie3-cfb');
      const R = { abc: t, ab: cf - t, ac: cb - t, bc: fb - t };
      R.a = c - R.ab - R.ac - t;
      R.b = f - R.ab - R.bc - t;
      R.c = b - R.ac - R.bc - t;
      const union = R.a + R.b + R.c + R.ab + R.ac + R.bc + R.abc;
      R.none = T - union;
      return { T, c, f, b, cf, cb, fb, t, R, union };
    }
    function paint(revealed, current) {
      const D = data();
      Object.keys(POS).concat('none').forEach((rk) => {
        const show = revealed.has(rk);
        const t = $(`ie3-t-${rk}`);
        t.textContent = show ? D.R[rk] : '?';
        t.classList.toggle('neg', show && D.R[rk] < 0);
        if (rk !== 'none') {
          const reg = $(`ie3-reg-${rk}`);
          reg.setAttribute('class', `ie3-region${show ? ' on' : ''}${current && current.includes(rk) ? ' cur' : ''}`);
        }
      });
      $('ie3-urect').setAttribute('class', `venn-universal${current && current.includes('none') ? ' ie3-ucur' : ''}`);
      $('ie3-utext').textContent = `U = ${D.T} students`;
    }
    function validate() {
      const D = data();
      const bad = Object.entries(D.R).filter(([, v]) => v < 0);
      if (bad.length) {
        const nm = { a: 'only cricket', b: 'only football', c: 'only basketball', ab: 'cricket & football only', ac: 'cricket & basketball only', bc: 'football & basketball only', abc: 'all three', none: 'none' };
        caption('inconsistent', `These numbers are impossible: "${nm[bad[0][0]]}" would be ${bad[0][1]} (negative). Check the inputs.`, 'pill-bad');
        return false;
      }
      return true;
    }
    function resetSurvey() {
      clearTimers();
      paint(new Set());
      if (validate()) caption('ready', 'Press "Solve inside-out" to fill the Venn diagram the way you would in an exam: centre first, then the overlaps, then the single sports, then "none".');
    }
    function solve() {
      clearTimers();
      if (!validate()) return;
      const D = data(), R = D.R;
      const rev = new Set();
      const steps = [
        [['abc'], `1 · Centre first: all three sports = ${D.t} (given).`],
        [['ab', 'ac', 'bc'], `2 · Exactly two sports = pair − centre.  C&F only = ${D.cf} − ${D.t} = ${R.ab},  C&B only = ${D.cb} − ${D.t} = ${R.ac},  F&B only = ${D.fb} − ${D.t} = ${R.bc}.`],
        [['a', 'b', 'c'], `3 · Only one sport = total − its overlaps.  Only C = ${D.c} − ${R.ab} − ${R.ac} − ${D.t} = ${R.a},  only F = ${D.f} − ${R.ab} − ${R.bc} − ${D.t} = ${R.b},  only B = ${D.b} − ${R.ac} − ${R.bc} − ${D.t} = ${R.c}.`],
        [[], `4 · At least one sport: |C∪F∪B| = ${D.c} + ${D.f} + ${D.b} − ${D.cf} − ${D.cb} − ${D.fb} + ${D.t} = ${D.union}  (check: the 7 regions also add to ${D.union}).`],
        [['none'], `5 · Play no sport = ${D.T} − ${D.union} = ${R.none}.`],
      ];
      steps.forEach(([regs, text], i) => {
        timers.push(setTimeout(() => {
          regs.forEach((r) => rev.add(r));
          paint(rev, regs);
          caption(`step ${i + 1} / 5`, text, i === 4 ? 'pill-ok' : '');
        }, i * 1900));
      });
    }
    $('ie3-solve').addEventListener('click', solve);
    $('ie3-show').addEventListener('click', () => {
      clearTimers();
      if (!validate()) return;
      const D = data();
      paint(new Set(Object.keys(POS).concat('none')));
      caption(`∪ = ${D.union}`, `At least one sport: ${D.union}. Exactly one: ${D.R.a + D.R.b + D.R.c}. Exactly two: ${D.R.ab + D.R.ac + D.R.bc}. All three: ${D.R.abc}. None: ${D.R.none}.`, 'pill-ok');
    });
    ['ie3-T', 'ie3-c', 'ie3-f', 'ie3-b', 'ie3-cf', 'ie3-cb', 'ie3-fb', 'ie3-cfb'].forEach((id) => $(id).addEventListener('input', resetSurvey));

    /* ---- Sieve / Euler phi ---- */
    let svMode = 'primes', svTimers = [];
    const clearSv = () => { svTimers.forEach(clearTimeout); svTimers = []; };
    const isPrime = (x) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
    function levelSums(N, P) {
      const sums = Array(P.length + 1).fill(0);
      for (let m = 1; m < (1 << P.length); m++) {
        let prod = 1, bits = 0;
        P.forEach((p, i) => { if ((m >> i) & 1) { prod *= p; bits++; } });
        sums[bits] += Math.floor(N / prod);
      }
      return sums;
    }
    function svSetup() {
      clearSv();
      const N = intOf('sv-n', 2, 150, 60);
      $('sv-grid').innerHTML = range(N).map((i) => `<span class="sv-cell" data-v="${i + 1}">${i + 1}</span>`).join('');
      $('sv-legend').innerHTML = '';
      $('sv-formula').innerHTML = '';
      return N;
    }
    function svRun() {
      const N = svSetup();
      const P = svMode === 'primes'
        ? range(Math.floor(Math.sqrt(N)) + 1).filter(isPrime)
        : range(N + 1).filter((p) => isPrime(p) && N % p === 0);
      $('sv-legend').innerHTML = P.map((p, i) => `<span class="sv-key" style="--c:${PAL[i % PAL.length]}">multiples of ${p}</span>`).join('') +
        (svMode === 'primes' ? '<span class="sv-key ok">prime</span>' : '<span class="sv-key ok">coprime to n</span>');
      const cells = Array.from($('sv-grid').children);
      const hits = Array(N + 1).fill(0);
      let t = 0;
      P.forEach((p, pi) => {
        const start = svMode === 'primes' ? 2 * p : p;
        const mult = [];
        for (let m = start; m <= N; m += p) mult.push(m);
        svTimers.push(setTimeout(() => caption(`× ${p}`, `Crossing out the multiples of ${p}${svMode === 'primes' ? ` (except ${p} itself)` : ''}: ${mult.length} numbers. Darker cells were already crossed by an earlier prime: they are being subtracted twice.`), t));
        mult.forEach((m, i) => {
          svTimers.push(setTimeout(() => {
            hits[m]++;
            const c = cells[m - 1];
            c.classList.add('x');
            c.style.setProperty('--c', PAL[pi % PAL.length]);
            if (hits[m] >= 2) c.classList.add('multi');
          }, t + i * 22));
        });
        t += mult.length * 22 + 700;
      });
      svTimers.push(setTimeout(() => {
        const sums = levelSums(N, P);
        const alt = sums.slice(1).map((s, i) => `${i % 2 ? '+' : '−'} ${s}`).join(' ');
        const notDiv = N + sums.slice(1).reduce((acc, s, i) => acc + (i % 2 ? s : -s), 0);
        if (svMode === 'primes') {
          let count = 0;
          cells.forEach((c, i) => { const v = i + 1; if (v === 1) c.classList.add('one'); else if (!hits[v]) { c.classList.add('prime'); count++; } });
          const pi = notDiv - 1 + P.length;
          $('sv-formula').innerHTML = esc(`Not divisible by ${P.join(', ') || '—'}:  ${N} ${alt} = ${notDiv}  (includes 1)  ⇒  π(${N}) = ${notDiv} − 1 + ${P.length} = ${pi}`);
          caption(`π(${N}) = ${count}`, `${count} primes up to ${N} (green). Only primes up to √${N} ≈ ${Math.sqrt(N).toFixed(1)} need to be sieved. The formula subtracts the multiples of each prime, adds back the multiples of each pair (the darker cells, subtracted twice), and so on.`, 'pill-ok');
        } else {
          let count = 0;
          cells.forEach((c, i) => { if (!hits[i + 1]) { c.classList.add('prime'); count++; } });
          const prodStr = P.map((p) => `(1 − 1/${p})`).join('');
          $('sv-formula').innerHTML = esc(`φ(${N}) = ${N} ${alt} = ${notDiv}   =   ${N}·${prodStr} = ${count}`);
          caption(`φ(${N}) = ${count}`, `The green numbers share no prime factor with ${N} (prime factors: ${P.join(', ')}), so there are φ(${N}) = ${count} of them. Inclusion–exclusion over the prime factors gives the product formula n · Π(1 − 1/p).`, 'pill-ok');
        }
      }, t + 200));
    }
    wireSeg($('sv-mode'), 'mode', (m) => {
      svMode = m;
      $('sv-n-label').textContent = m === 'primes' ? 'N' : 'n';
      $('sv-n').value = m === 'primes' ? 60 : 36;
      svSetup();
      caption('ready', m === 'primes' ? 'Press "Sieve" to cross out the multiples of each prime ≤ √N.' : 'Press "Sieve" to cross out every number sharing a prime factor with n.');
    });
    $('sv-run').addEventListener('click', svRun);
    $('sv-n').addEventListener('input', () => { svSetup(); caption('ready', 'Press "Sieve".'); });

    /* ---- Onto functions ---- */
    function renderOnto() {
      const m = intOf('on-m', 1, 10, 5), n = intOf('on-n', 1, 7, 3);
      let total = 0;
      let h = '<thead><tr><th>i</th><th>outputs missed</th><th>(−1)ⁱ</th><th>C(n, i)</th><th>(n − i)ᵐ</th><th>term</th></tr></thead><tbody>';
      for (let i = 0; i <= n; i++) {
        const term = (i % 2 ? -1 : 1) * nCr(n, i) * (n - i) ** m;
        total += term;
        h += `<tr><td>${i}</td><td>${i === 0 ? 'none fixed' : `${i} chosen`}</td><td>${i % 2 ? '−1' : '+1'}</td><td>${nCr(n, i)}</td><td>${n - i}^${m} = ${fmt((n - i) ** m)}</td><td class="${term >= 0 ? 't' : 'f'}">${term >= 0 ? '+' : '−'}${fmt(Math.abs(term))}</td></tr>`;
      }
      $('on-table').innerHTML = h + '</tbody>';
      const chip = (k, v) => `<div class="stat-chip"><span class="k">${k}</span><span class="v">${v}</span></div>`;
      $('on-result').innerHTML = chip(`All functions ${n}^${m}`, fmt(n ** m)) + chip('Onto functions', fmt(total)) + chip('Not onto', fmt(n ** m - total));
      caption(`onto = ${fmt(total)}`, `Start with all ${n}^${m} = ${fmt(n ** m)} functions. Subtract those that miss a chosen output (C(${n},1)·${n - 1}^${m}), add back those that miss two (they were subtracted twice), and so on. ` +
        (m < n ? `Since m < n, no function can be onto, and the terms cancel to 0.` : `Example: ways to give ${m} different tasks to ${n} people so that everyone gets at least one task = ${fmt(total)}.`), 'pill-ok');
    }
    $('on-m').addEventListener('input', renderOnto);
    $('on-n').addEventListener('input', renderOnto);

    /* ---- tabs ---- */
    wireSeg($('ie3-tab'), 'tab', (t) => {
      tab = t;
      ['survey', 'sieve', 'onto'].forEach((k) => { $(`ie3-${k}`).hidden = k !== t; });
      clearTimers(); clearSv();
      if (t === 'survey') resetSurvey();
      else if (t === 'sieve') { svSetup(); caption('ready', svMode === 'primes' ? 'Press "Sieve" to cross out the multiples of each prime ≤ √N.' : 'Press "Sieve" to cross out every number sharing a prime factor with n.'); }
      else renderOnto();
    });
    resetSurvey();
  }

  /* ========================================================================
     3.8 DERANGEMENTS
     ======================================================================== */
  function initDerange() {
    const people = $('dr-people');
    if (!people) return;
    const SLOT = 62;
    let n = 4, arr = [], token = 0;
    const D = (k) => { const d = [1, 0]; for (let i = 2; i <= k; i++) d[i] = (i - 1) * (d[i - 1] + d[i - 2]); return d[k]; };
    const allPerms = (k) => {
      const out = [];
      const rec = (cur, used) => {
        if (cur.length === k) { out.push(cur.slice()); return; }
        for (let i = 0; i < k; i++) if (!used[i]) { used[i] = true; cur.push(i); rec(cur, used); cur.pop(); used[i] = false; }
      };
      rec([], []);
      return out;
    };
    const isDer = (a) => a.every((h, i) => h !== i);

    function setup() {
      token++;
      $('dr-stage').style.width = `${n * SLOT}px`;
      people.innerHTML = range(n).map((i) => `<div class="dr-person" id="drp-${i}" style="left:${i * SLOT}px;--c:${PAL[i]}"><span>P${i + 1}</span></div>`).join('');
      $('dr-hats').innerHTML = range(n).map((h) => `<div class="dr-hat" id="drh-${h}" style="left:${h * SLOT}px;--c:${PAL[h]}"><span>H${h + 1}</span></div>`).join('');
      $('dr-listbox').hidden = true;
      const chip = (k, v) => `<div class="stat-chip"><span class="k">${k}</span><span class="v">${v}</span></div>`;
      $('dr-stats').innerHTML = chip(`${n}! arrangements`, fmt(fact(n))) + chip(`D(${n}) derangements`, fmt(D(n))) +
        chip('P(nobody own hat)', (D(n) / fact(n)).toFixed(4)) + chip('1 / e', '0.3679');
      place(range(n), 'Everyone is wearing their own hat: n fixed points. Shuffle the hats!');
    }
    function place(a, cap) {
      arr = a;
      a.forEach((h, slot) => {
        const el = $(`drh-${h}`);
        el.style.left = `${slot * SLOT}px`;
        el.classList.toggle('own', h === slot);
        el.classList.toggle('ok', h !== slot);
      });
      range(n).forEach((i) => $(`drp-${i}`).classList.toggle('own', a[i] === i));
      const fixed = range(n).filter((i) => a[i] === i);
      const der = fixed.length === 0;
      if (cap === undefined) {
        cap = der ? 'Nobody has their own hat ✓ This arrangement is a derangement.'
          : `${fixed.map((i) => `P${i + 1}`).join(', ')} got their own hat back (red): ${fixed.length} fixed point${fixed.length > 1 ? 's' : ''}, so this is NOT a derangement.`;
      }
      $('dr-caption').innerHTML = pill(der ? 'derangement ✓' : `${fixed.length} fixed`, der ? 'pill-ok' : 'pill-bad') + esc(cap);
    }

    $('dr-shuffle').addEventListener('click', () => { token++; place(shuffled(range(n))); });
    $('dr-derange').addEventListener('click', () => {
      token++;
      let a;
      do { a = shuffled(range(n)); } while (!isDer(a));
      place(a);
    });
    $('dr-walk').addEventListener('click', async () => {
      if (n > 5) { $('dr-caption').innerHTML = pill('too many') + esc(`${n}! = ${fact(n)} arrangements is too many to watch. Choose n ≤ 5.`); return; }
      const my = ++token;
      const ps = allPerms(n);
      let found = 0;
      const delay = n <= 3 ? 700 : n === 4 ? 420 : 140;
      for (let i = 0; i < ps.length; i++) {
        if (my !== token) return;
        const d = isDer(ps[i]);
        if (d) found++;
        place(ps[i], `#${i + 1} / ${ps.length}: ${ps[i].map((h) => h + 1).join('')} ${d ? '✓ derangement' : '✗ has a fixed point'} · derangements found so far: ${found}`);
        await sleep(delay);
      }
      if (my === token) $('dr-caption').innerHTML = pill(`D(${n}) = ${found}`, 'pill-ok') + esc(`Checked all ${ps.length} arrangements: exactly ${found} derangements, matching n! Σ(−1)ⁱ/i! = ${D(n)}.`);
    });
    $('dr-list').addEventListener('click', () => {
      const box = $('dr-listbox');
      if (n > 5) { $('dr-caption').innerHTML = pill('too many') + esc(`Listing ${fact(n)} arrangements is too much. Choose n ≤ 5.`); return; }
      if (!box.hidden) { box.hidden = true; return; }
      const ps = allPerms(n);
      box.innerHTML = ps.map((p) => `<span class="dr-item ${isDer(p) ? 'der' : ''}">${p.map((h, i) => `<b class="${h === i ? 'fx' : ''}">${h + 1}</b>`).join('')}</span>`).join('');
      box.hidden = false;
      $('dr-caption').innerHTML = pill(`${D(n)} / ${ps.length}`, 'pill-ok') + esc(`All ${ps.length} arrangements (digit = which hat person i gets). Green boxes are derangements; underlined red digits are fixed points.`);
    });
    wireSeg($('dr-n'), 'v', (v) => { n = +v; setup(); });
    setup();
  }

  /* ========================================================================
     3.9 RAMSEY R(3,3) + TURÁN / MANTEL
     ======================================================================== */
  function initRamsey() {
    const svg = $('rm-svg');
    if (!svg) return;
    let K = 6, col = {}, timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const key = (i, j) => (i < j ? `${i}-${j}` : `${j}-${i}`);
    const pos = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / K; return { x: 200 + 125 * Math.cos(a), y: 165 + 125 * Math.sin(a) }; };
    const CN = { 1: 'red', 2: 'blue' };
    const caption = (p, text, extra) => { $('rm-caption').innerHTML = pill(p, extra) + esc(text); };

    function triangles() {
      const out = [];
      for (let a = 0; a < K; a++) for (let b = a + 1; b < K; b++) for (let c = b + 1; c < K; c++) {
        const x = col[key(a, b)];
        if (x && x === col[key(a, c)] && x === col[key(b, c)]) out.push([a, b, c, x]);
      }
      return out;
    }
    function render(o = {}) {
      let poly = '';
      if (o.tri) {
        const pts = o.tri.slice(0, 3).map((v) => { const p = pos(v); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');
        poly = `<polygon class="rm-tri ${CN[o.tri[3]]}" points="${pts}"/>`;
      }
      let lines = '', hits = '';
      for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) {
        const k = key(i, j), c = col[k] || 0, a = pos(i), b = pos(j);
        let extra = '';
        if (o.edgeCls) extra = o.edgeCls[k] || 'dim';
        if (o.tri && [o.tri[0], o.tri[1], o.tri[2]].includes(i) && [o.tri[0], o.tri[1], o.tri[2]].includes(j)) extra = 'hl';
        lines += `<line class="rm-edge ${c === 1 ? 'rm-red' : c === 2 ? 'rm-blue' : 'rm-none'} ${extra}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
        hits += `<line class="rm-hit" data-e="${k}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
      }
      const nodes = range(K).map((i) => {
        const p = pos(i);
        const cls = o.nodeCls ? (o.nodeCls[i] || '') : (o.tri && o.tri.slice(0, 3).includes(i) ? 'n-sel' : '');
        return `<g class="gnode ${cls}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="15"/><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}">${i + 1}</text></g>`;
      }).join('');
      svg.innerHTML = poly + lines + hits + nodes;
    }
    function status() {
      const total = (K * (K - 1)) / 2;
      const colored = Object.values(col).filter(Boolean).length;
      const tris = triangles();
      if (tris.length) {
        const [a, b, c, x] = tris[0];
        render({ tri: tris[0] });
        caption(`${CN[x]} triangle`, `Monochromatic ${CN[x]} triangle ${a + 1}–${b + 1}–${c + 1} found (${tris.length} in total).` + (colored < total ? ` ${total - colored} edges are still uncoloured.` : ''), 'pill-bad');
      } else {
        render();
        if (colored < total) caption(`${colored}/${total} coloured`, 'No monochromatic triangle yet. Click an edge to cycle its colour: uncoloured → red → blue. On K₆ you cannot finish without creating one.');
        else caption('no triangle!', `All ${total} edges of K₅ are coloured with NO monochromatic triangle. So 5 vertices are not enough: R(3,3) > 5.`, 'pill-ok');
      }
    }
    function setK(k) { K = k; col = {}; setSeg($('rm-k'), 'v', k); }
    function randomFill(all) {
      for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) {
        const k = key(i, j);
        if (all || !col[k]) col[k] = Math.random() < 0.5 ? 1 : 2;
      }
    }

    svg.addEventListener('click', (e) => {
      const h = e.target.closest('.rm-hit');
      if (!h) return;
      clearTimers();
      const k = h.dataset.e;
      col[k] = ((col[k] || 0) + 1) % 3;
      status();
    });
    wireSeg($('rm-k'), 'v', (v) => { clearTimers(); setK(+v); status(); });
    $('rm-random').addEventListener('click', () => { clearTimers(); randomFill(true); status(); });
    $('rm-clear').addEventListener('click', () => { clearTimers(); col = {}; status(); });
    $('rm-pentagon').addEventListener('click', () => {
      clearTimers();
      setK(5);
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) col[key(i, j)] = (j - i === 1 || j - i === 4) ? 1 : 2;
      status();
    });
    $('rm-proof').addEventListener('click', () => {
      clearTimers();
      if (K !== 6) setK(6);
      randomFill(false);
      const v = 0;
      const nb = range(6).filter((u) => u !== v);
      const reds = nb.filter((u) => col[key(v, u)] === 1), blues = nb.filter((u) => col[key(v, u)] === 2);
      const c = reds.length >= 3 ? 1 : 2;
      const three = (c === 1 ? reds : blues).slice(0, 3);
      const other = c === 1 ? 2 : 1;
      timers.push(setTimeout(() => {
        const ec = {};
        nb.forEach((u) => { ec[key(v, u)] = 'hl'; });
        render({ edgeCls: ec, nodeCls: { [v]: 'n-sel' } });
        caption('step 1', `Look at vertex 1. It has 5 edges: ${reds.length} red and ${blues.length} blue. Five edges in two colours: by pigeonhole at least ⌈5/2⌉ = 3 share a colour, here ${CN[c]}.`);
      }, 100));
      timers.push(setTimeout(() => {
        const ec = {}, nc = { [v]: 'n-sel' };
        three.forEach((u) => { ec[key(v, u)] = 'hl'; nc[u] = 'n-amber'; });
        render({ edgeCls: ec, nodeCls: nc });
        caption('step 2', `Take three ${CN[c]} neighbours: ${three.map((u) => u + 1).join(', ')}. Now look at the 3 edges among them.`);
      }, 2100));
      timers.push(setTimeout(() => {
        const [x, y, z] = three;
        const inner = [[x, y], [x, z], [y, z]];
        const same = inner.find(([p, q]) => col[key(p, q)] === c);
        if (same) {
          const [p, q] = same;
          render({ tri: [v, p, q, c] });
          caption('step 3 ∎', `Edge ${p + 1}–${q + 1} is also ${CN[c]}, so it forms a ${CN[c]} triangle 1–${p + 1}–${q + 1} with vertex 1. Had none of the three edges been ${CN[c]}, all three would be ${CN[other]}, giving a ${CN[other]} triangle. Either way one exists ∎`, 'pill-ok');
        } else {
          render({ tri: [x, y, z, other] });
          caption('step 3 ∎', `None of the edges among ${x + 1}, ${y + 1}, ${z + 1} is ${CN[c]}, so all three are ${CN[other]}: a ${CN[other]} triangle! (If any had been ${CN[c]}, it would have formed a ${CN[c]} triangle with vertex 1.) Either way one exists ∎`, 'pill-ok');
        }
      }, 4300));
    });
    status();
  }

  function initTuran() {
    const svg = $('tu-svg');
    if (!svg) return;
    let r = 2, extra = null;

    function partition(n) {
      const base = Math.floor(n / r), rem = n % r;
      const partOf = [], sizes = [];
      for (let p = 0; p < r; p++) { const s = base + (p < rem ? 1 : 0); sizes.push(s); for (let i = 0; i < s; i++) partOf.push(p); }
      return { partOf, sizes };
    }
    function render() {
      const n = intOf('tu-n', 3, 10, 8);
      const { partOf, sizes } = partition(n);
      const pos = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return { x: 200 + 112 * Math.cos(a), y: 150 + 112 * Math.sin(a) }; };
      const clique = extra ? new Set(extra.clique) : null;
      let lines = '', E = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (partOf[i] === partOf[j]) continue;
        E++;
        const a = pos(i), b = pos(j);
        const hl = clique && clique.has(i) && clique.has(j);
        lines += `<line class="tu-edge${hl ? ' hl' : ''}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
      }
      if (extra) {
        const a = pos(extra.u), b = pos(extra.v);
        lines += `<line class="tu-edge new" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
      }
      const nodes = range(n).map((i) => {
        const p = pos(i);
        return `<g class="gnode tu-node ${clique && clique.has(i) ? 'n-amber' : ''}" style="--pc:${PAL[partOf[i]]}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13"/><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}">${i + 1}</text></g>`;
      }).join('');
      svg.innerHTML = lines + nodes;

      let cap = r === 2
        ? `T(${n},2) = K${SUB(sizes[0])},${SUB(sizes[1])}: two sides, every edge goes across. ${E} edges = ⌊${n}²/4⌋ = ${Math.floor((n * n) / 4)}, and no triangle (any 3 vertices put two on the same side, and those two are not adjacent). Mantel: any graph on ${n} vertices with more than ${E} edges contains a triangle.`
        : `T(${n},${r}) splits ${n} vertices into ${r} parts (sizes ${sizes.join(', ')}, shown by colour) and joins every pair from different parts: ${E} edges, with no K${SUB(r + 1)} (any ${r + 1} vertices put two in the same part). Turán: any graph on ${n} vertices with more than ${E} edges contains K${SUB(r + 1)}.`;
      if (extra) cap = `Adding edge ${extra.u + 1}–${extra.v + 1} inside one part instantly creates K${SUB(r + 1)} on {${extra.clique.map((x) => x + 1).join(', ')}} (amber). The Turán graph is as dense as possible without one. ` + cap;
      $('tu-caption').innerHTML = pill(`${E} edges`, extra ? 'pill-bad' : 'pill-ok') + esc(cap);
      return { n, partOf, sizes };
    }

    wireSeg($('tu-r'), 'v', (v) => { r = +v; extra = null; render(); });
    $('tu-n').addEventListener('input', () => { extra = null; render(); });
    $('tu-add').addEventListener('click', () => {
      extra = null;
      const { n, partOf } = render();
      const p = range(r).find((q) => partOf.filter((x) => x === q).length >= 2);
      if (p === undefined) {
        $('tu-caption').innerHTML = pill('complete') + esc('Every part has a single vertex, so the graph is already complete: there is no edge left to add.');
        return;
      }
      const members = range(n).filter((i) => partOf[i] === p);
      const [u, v] = members;
      const clique = [u, v];
      range(r).forEach((q) => { if (q !== p) clique.push(range(n).find((i) => partOf[i] === q)); });
      extra = { u, v, clique };
      render();
    });
    render();
  }

  /* ========================================================================
     INIT
     ======================================================================== */
  [initTopicNav, initSumProduct, initPermComb, initPascalIds, initStarsBars, initPigeonDrag,
    initIEApps, initDerange, initRamsey, initTuran].forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[MathVerse] ${fn.name} failed:`, err); }
  });
})();
