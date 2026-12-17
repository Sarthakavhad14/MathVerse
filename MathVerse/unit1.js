/**
 * ==========================================================================
 * MATHVERSE — UNIT 1 VISUALIZERS (Set Theory & Logic)
 * ==========================================================================
 * Loaded only on set-theory.html, AFTER script.js (reuses parseSet()).
 *
 *  1.2 Types of sets (number lines + filters + Russell's paradox)
 *  1.3 Inclusion–Exclusion (step animation with region multiplicities)
 *  1.4 Power set lattice (Hasse diagram <-> binary strings)
 *  1.5 Countable sets (N -> Z bijection, Q zigzag)
 *  1.6 Cantor's diagonal argument
 *  1.7 Logic connectives (switches, lamps, circuits, truth table)
 *  1.8 Truth-table generator & equivalence checker (expression parser)
 *  1.9 Quantifiers (domain scan, witness / counterexample)
 *  1.10 Proof methods (step reveal)
 *  1.11 Mathematical induction (dominoes)
 */

'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmtNum = (x) => (x < 0 ? `−${-x}` : String(x));

  /** Restart a CSS animation class on an element */
  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  /**
   * Play / pause helper. tick() is called every `interval` ms;
   * returning false from tick() stops the player.
   */
  function makePlayer(btn, tick, interval, onStart) {
    let timer = null;
    const label = btn ? btn.textContent : '';
    const stop = () => {
      if (timer) { clearInterval(timer); timer = null; }
      if (btn) { btn.textContent = label; btn.classList.remove('is-playing'); }
    };
    const start = () => {
      if (onStart) onStart();
      if (btn) { btn.textContent = '❚❚ Pause'; btn.classList.add('is-playing'); }
      timer = setInterval(() => { if (tick() === false) stop(); }, interval);
    };
    if (btn) btn.addEventListener('click', () => (timer ? stop() : start()));
    return { stop, start, isRunning: () => !!timer };
  }

  /** Wire a segmented control: calls onPick(value) with the button's data attribute */
  function wireSeg(container, attr, onPick) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      container.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      onPick(btn.dataset[attr]);
    });
  }

  /* ========================================================================
     STICKY TOPIC NAV — highlight the section currently on screen
     ======================================================================== */
  function initTopicNav() {
    const nav = $('topic-nav');
    if (!nav || !('IntersectionObserver' in window)) return;
    const links = Array.from(nav.querySelectorAll('.topic-link'));
    const byId = new Map(links.map((l) => [l.getAttribute('href').slice(1), l]));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const link = byId.get(entry.target.id);
        if (!link) return;
        links.forEach((l) => l.classList.toggle('active', l === link));
        nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2, behavior: 'smooth' });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    byId.forEach((_, id) => { const s = $(id); if (s) observer.observe(s); });
  }

  /* ========================================================================
     1.2 TYPES OF SETS
     ======================================================================== */
  function initSetTypes() {
    const grid = $('types-grid');
    if (!grid) return;

    const W = 300, H = 44, MIN = -6, MAX = 6, Y = 18;
    const X = (v) => 16 + ((v - MIN) / (MAX - MIN)) * (W - 32);

    const SETS = [
      { name: '{ 1, 2, 3, 4 }', note: 'You can count it and stop: |A| = 4.', finite: true, bounded: true, countable: true, draw: { dots: [1, 2, 3, 4] } },
      { name: 'ℕ = { 1, 2, 3, … }', note: 'Bounded below by 1, but no upper bound.', finite: false, bounded: false, countable: true, draw: { dots: [1, 2, 3, 4, 5], right: true } },
      { name: 'ℤ = { …, −1, 0, 1, … }', note: 'Runs off towards both −∞ and +∞.', finite: false, bounded: false, countable: true, draw: { dots: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], left: true, right: true } },
      { name: '[0, 3] ⊂ ℝ', note: 'Bounded, yet contains infinitely many reals.', finite: false, bounded: true, countable: false, draw: { seg: [0, 3], ends: ['closed', 'closed'] } },
      { name: '(0, ∞) ⊂ ℝ', note: '0 itself excluded (open dot), no upper bound.', finite: false, bounded: false, countable: false, draw: { seg: [0, 5.6], ends: ['open', null], right: true } },
      { name: '{ x ∈ ℤ : x² < 5 }', note: 'Set-builder form of { −2, −1, 0, 1, 2 }.', finite: true, bounded: true, countable: true, draw: { dots: [-2, -1, 0, 1, 2] } },
    ];

    function numberLine(d) {
      let s = `<svg class="viz-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      s += `<line class="nl-axis" x1="8" y1="${Y}" x2="${W - 8}" y2="${Y}"/>`;
      for (let v = MIN; v <= MAX; v++) {
        s += `<line class="nl-tick" x1="${X(v)}" y1="${Y - 3}" x2="${X(v)}" y2="${Y + 3}"/>`;
        if (v % 2 === 0) s += `<text class="nl-label" x="${X(v)}" y="${Y + 16}">${fmtNum(v)}</text>`;
      }
      if (d.seg) {
        const [a, b] = d.seg;
        s += `<line class="nl-seg" x1="${X(a)}" y1="${Y}" x2="${X(b)}" y2="${Y}"/>`;
        [a, b].forEach((v, i) => {
          const kind = d.ends[i];
          if (kind) s += `<circle class="${kind === 'closed' ? 'nl-dot' : 'nl-open'}" cx="${X(v)}" cy="${Y}" r="4"/>`;
        });
      }
      if (d.dots) d.dots.forEach((v) => { s += `<circle class="nl-dot" cx="${X(v)}" cy="${Y}" r="3.5"/>`; });
      if (d.right) s += `<path class="nl-arrow" d="M${W - 4},${Y} l-10,-5 v10 z"/>`;
      if (d.left) s += `<path class="nl-arrow" d="M4,${Y} l10,-5 v10 z"/>`;
      return s + '</svg>';
    }

    const tags = (s) => [
      s.finite ? ['Finite', 'tag-good'] : ['Infinite', 'tag-warn'],
      s.bounded ? ['Bounded', 'tag-info'] : ['Unbounded', 'tag-warn'],
      s.countable ? ['Countable', 'tag-good'] : ['Uncountable', 'tag-rose'],
    ];

    grid.innerHTML = SETS.map((s, i) => `
      <div class="type-card" data-i="${i}">
        <div class="type-name">${esc(s.name)}</div>
        ${numberLine(s.draw)}
        <div class="type-note">${esc(s.note)}</div>
        <div class="type-tags">${tags(s).map(([t, c]) => `<span class="tag ${c}">${t}</span>`).join('')}</div>
      </div>`).join('');

    const FILTERS = {
      all: () => true,
      finite: (s) => s.finite, infinite: (s) => !s.finite,
      bounded: (s) => s.bounded, unbounded: (s) => !s.bounded,
      countable: (s) => s.countable, uncountable: (s) => !s.countable,
    };
    const INSIGHT = {
      all: 'Three independent questions: How many? (finite / infinite) · How spread out? (bounded / unbounded) · Can we list them? (countable / uncountable).',
      finite: 'Every finite set is automatically bounded and countable.',
      infinite: 'Infinite does NOT mean unbounded: [0, 3] is infinite but sits between 0 and 3.',
      bounded: 'Bounded sets fit between two numbers, yet [0, 3] still has infinitely many elements.',
      unbounded: 'Unbounded sets escape towards ±∞ (arrows). ℕ is bounded below but not above, so it is unbounded.',
      countable: 'Countable = can be listed 1st, 2nd, 3rd, …, which includes the infinite sets ℕ and ℤ (see 1.5).',
      uncountable: 'Any interval of real numbers is uncountable. Cantor proved this with the diagonal argument (see 1.6).',
    };

    function apply(key) {
      const f = FILTERS[key];
      let count = 0;
      grid.querySelectorAll('.type-card').forEach((card) => {
        const ok = f(SETS[+card.dataset.i]);
        if (ok) count++;
        card.classList.toggle('dim', !ok);
        card.classList.toggle('match', ok && key !== 'all');
      });
      $('types-caption').innerHTML = `<span class="step-pill">${count} / ${SETS.length} match</span>${esc(INSIGHT[key])}`;
    }
    wireSeg($('types-filter'), 'filter', apply);
    apply('all');

    // Russell's paradox mini-demo
    const out = $('russell-out');
    const explain = (assumeIn) => {
      const lines = assumeIn
        ? ['Assume R ∈ R.', 'Members of R must satisfy the rule "x ∉ x".', 'So R must satisfy R ∉ R.', '✗ Contradiction: R ∈ R and R ∉ R.']
        : ['Assume R ∉ R.', 'Then R satisfies the rule "x ∉ x".', 'So R qualifies as a member: R ∈ R.', '✗ Contradiction: R ∉ R and R ∈ R.'];
      out.innerHTML = lines.map((l, i) => `<span class="ip-line" style="animation-delay:${i * 0.25}s">${esc(l)}</span>`).join('') +
        `<span class="ip-line russell-end" style="animation-delay:1.1s">Both answers are impossible, so R cannot be a set. Axiomatic set theory (ZFC) forbids building sets from arbitrary descriptions.</span>`;
    };
    $('russell-yes').addEventListener('click', () => explain(true));
    $('russell-no').addEventListener('click', () => explain(false));
  }

  /* ========================================================================
     1.3 INCLUSION–EXCLUSION
     ======================================================================== */
  function initIE() {
    const svg = $('ie-svg');
    if (!svg) return;

    const GEOM = {
      2: {
        circles: { a: [165, 150, 95], b: [255, 150, 95] },
        pos: { a: [118, 146], ab: [210, 146], b: [302, 146] },
        setLabel: { a: [130, 44], b: [290, 44] },
      },
      3: {
        circles: { a: [155, 115, 80], b: [265, 115, 80], c: [210, 205, 80] },
        pos: { a: [112, 92], b: [308, 92], c: [210, 250], ab: [210, 78], ac: [152, 178], bc: [268, 178], abc: [210, 143] },
        setLabel: { a: [90, 24], b: [330, 24], c: [210, 296] },
      },
    };
    const TERMS = {
      2: { t: ['a', 'b', 'ab'], s: [1, 1, -1] },
      3: { t: ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc'], s: [1, 1, 1, -1, -1, -1, 1] },
    };
    const NAMES = { a: 'Cricket', b: 'Football', c: 'Chess' };
    const state = {
      mode: 3,
      step: 0,
      data: { 2: { a: 15, ab: 6, b: 9 }, 3: { a: 12, b: 10, c: 8, ab: 5, ac: 4, bc: 3, abc: 2 } },
    };

    const letters = () => (state.mode === 3 ? ['a', 'b', 'c'] : ['a', 'b']);
    const covers = (region, term) => term.split('').every((ch) => region.includes(ch));
    const termLabel = (t) => `|${t.toUpperCase().split('').join('∩')}|`;
    const termSize = (t) => Object.entries(state.data[state.mode])
      .filter(([r]) => covers(r, t)).reduce((sum, [, v]) => sum + v, 0);

    function build() {
      const g = GEOM[state.mode];
      const L = letters();
      const circ = (l, extra = '') => {
        const [cx, cy, r] = g.circles[l];
        return `<circle cx="${cx}" cy="${cy}" r="${r}" ${extra}/>`;
      };
      let defs = '', shapes = '', labels = '';
      L.forEach((l) => { defs += `<clipPath id="ie-clip-${l}">${circ(l)}</clipPath>`; });

      // Each region = (first included circle) clipped by the other included circles,
      // masked to remove the excluded circles.
      Object.keys(g.pos).forEach((rk) => {
        const inc = L.filter((l) => rk.includes(l));
        const exc = L.filter((l) => !rk.includes(l));
        let mask = '';
        if (exc.length) {
          defs += `<mask id="ie-mask-${rk}"><rect x="0" y="0" width="420" height="300" fill="#fff"/>${exc.map((l) => circ(l, 'fill="#000"')).join('')}</mask>`;
          mask = `mask="url(#ie-mask-${rk})"`;
        }
        let shape = circ(inc[0], `id="ie-reg-${rk}" class="ie-region" ${mask}`);
        inc.slice(1).forEach((l) => { shape = `<g clip-path="url(#ie-clip-${l})">${shape}</g>`; });
        shapes += shape;

        const [x, y] = g.pos[rk];
        labels += `<text class="ie-count" x="${x}" y="${y}" id="ie-cnt-${rk}"></text>`;
        labels += `<text class="ie-mult" x="${x}" y="${y + 14}" id="ie-mul-${rk}"></text>`;
      });

      L.forEach((l) => {
        shapes += circ(l, `id="ie-out-${l}" class="ie-outline"`);
        const [x, y] = g.setLabel[l];
        labels += `<text class="ie-setlabel" x="${x}" y="${y}">${l.toUpperCase()} · ${NAMES[l]}</text>`;
      });

      svg.innerHTML = `<defs>${defs}</defs><rect x="4" y="4" width="412" height="292" rx="8" class="venn-universal"/>${shapes}${labels}`;
      update(false);
    }

    function update(pulse = true) {
      const { t, s } = TERMS[state.mode];
      const data = state.data[state.mode];
      const regions = Object.keys(data);
      const N = t.length;

      const mult = {};
      regions.forEach((r) => { mult[r] = 0; });
      for (let i = 0; i < state.step; i++) {
        regions.forEach((r) => { if (covers(r, t[i])) mult[r] += s[i]; });
      }
      const cur = state.step > 0 ? t[state.step - 1] : null;
      const curSign = state.step > 0 ? s[state.step - 1] : 0;

      regions.forEach((r) => {
        const m = Math.max(0, Math.min(3, mult[r]));
        const reg = $(`ie-reg-${r}`);
        reg.setAttribute('class', `ie-region m${m}`);
        if (pulse && cur && covers(r, cur)) retrigger(reg, 'pulse');
        const mu = $(`ie-mul-${r}`);
        mu.textContent = `×${mult[r]}`;
        mu.setAttribute('class', `ie-mult m${m}`);
        $(`ie-cnt-${r}`).textContent = data[r];
      });

      letters().forEach((l) => {
        const cls = cur && cur.includes(l) ? (curSign > 0 ? ' add' : ' sub') : '';
        $(`ie-out-${l}`).setAttribute('class', `ie-outline${cls}`);
      });

      // Formula strip with the running total
      let running = 0;
      const parts = t.map((term, i) => {
        const v = termSize(term);
        if (i < state.step) running += s[i] * v;
        const cls = i < state.step - 1 ? 'done' : i === state.step - 1 ? 'current' : '';
        const sign = i === 0 ? '' : (s[i] > 0 ? '+ ' : '− ');
        return `<span class="ie-term ${cls}"><span>${sign}${termLabel(term)}</span><small>${s[i] > 0 ? '+' : '−'}${v}</small></span>`;
      });
      const unionLabel = state.mode === 3 ? '|A∪B∪C|' : '|A∪B|';
      $('ie-formula').innerHTML = `<span class="ie-term done"><span>${unionLabel} =</span><small>&nbsp;</small></span>${parts.join('')}` +
        `<span class="ie-total">= ${running}${state.step === N ? ' ✓' : ''}</span>`;

      // Caption explaining WHY this step happens
      let cap;
      if (state.step === 0) {
        cap = 'Goal: count every person exactly once. Watch the ×-counter in each region and press Next.';
      } else {
        const v = termSize(cur);
        const maxM = Math.max(...regions.map((r) => mult[r]));
        const zero = regions.some((r) => mult[r] === 0);
        if (curSign > 0 && cur.length === 1) {
          cap = `Add ${termLabel(cur)} = ${v}. Every region inside ${cur.toUpperCase()} gets +1.`;
          if (maxM === 2) cap += ' The overlap is now counted TWICE (amber): double counting!';
          if (maxM >= 3) cap += ' Pairwise overlaps are counted twice and the centre THREE times (red).';
        } else if (curSign < 0) {
          cap = `Subtract ${termLabel(cur)} = ${v} to remove the extra copy of that overlap.`;
          if (zero) cap += ' ⚠ The centre was added 3× and has now been subtracted 3×, so it is counted 0 times!';
        } else {
          cap = `Add back ${termLabel(cur)} = ${v}. The centre needs one more +1 to be counted exactly once.`;
        }
        if (state.step === N) cap += ` Every region is now counted exactly once ✓ → total = ${running}.`;
      }
      $('ie-caption').innerHTML = `<span class="step-pill">Step ${state.step} / ${N}</span>${esc(cap)}`;
    }

    const total = () => TERMS[state.mode].t.length;
    const player = makePlayer($('ie-play'), () => {
      if (state.step >= total()) return false;
      state.step++;
      update();
      return state.step < total();
    }, 1700, () => { if (state.step >= total()) { state.step = 0; update(false); } });

    $('ie-next').addEventListener('click', () => { player.stop(); if (state.step < total()) { state.step++; update(); } });
    $('ie-prev').addEventListener('click', () => { player.stop(); if (state.step > 0) { state.step--; update(false); } });
    $('ie-reset').addEventListener('click', () => { player.stop(); state.step = 0; update(false); });
    $('ie-shuffle').addEventListener('click', () => {
      const d = state.data[state.mode];
      Object.keys(d).forEach((k) => { d[k] = 1 + Math.floor(Math.random() * 14); });
      update(false);
    });
    wireSeg($('ie-mode'), 'mode', (m) => { player.stop(); state.mode = +m; state.step = 0; build(); });

    build();
  }

  /* ========================================================================
     1.4 POWER SET LATTICE
     ======================================================================== */
  function initPowerSet() {
    const svg = $('ps-svg');
    if (!svg || typeof parseSet !== 'function') return;
    const input = $('ps-input');
    let els = [], n = 0, total = 1, countIdx = -1;

    const popcount = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
    // Element i is the (n-1-i)-th bit, so counting 0,1,2,… reads as normal binary
    const has = (m, i) => (m >> (n - 1 - i)) & 1;
    const label = (m) => {
      const items = els.filter((_, i) => has(m, i));
      return items.length ? `{${items.join(',')}}` : '∅';
    };
    const bits = (m) => els.map((_, i) => has(m, i)).join('');

    function defaultCaption() {
      const sizes = [];
      for (let k = 0; k <= n; k++) sizes.push(typeof calcCombination === 'function' ? calcCombination(n, k) : '?');
      return `<span class="step-pill">|𝒫(A)| = 2^${n} = ${total}</span>` + esc(n
        ? `Each subset ↔ a ${n}-bit string (bit order: ${els.join(', ')}). 1 = IN, 0 = OUT. Row sizes ${sizes.join(', ')} are C(${n}, k), a row of Pascal's triangle. Click any subset to highlight all of ITS subsets.`
        : 'A = ∅ has exactly one subset: ∅ itself (2⁰ = 1).');
    }

    function build() {
      player.stop();
      let parsed = parseSet(input.value);
      const warn = $('ps-warn');
      if (parsed.length > 4) {
        parsed = parsed.slice(0, 4);
        warn.textContent = 'Showing the first 4 elements (2⁴ = 16 subsets) to keep the diagram readable.';
      } else {
        warn.textContent = '';
      }
      els = parsed;
      n = els.length;
      total = 1 << n;
      countIdx = -1;

      const W = 560, gap = 74, top = 20, nodeH = 34, left = 70;
      const H = top * 2 + n * gap + nodeH;
      const levels = Array.from({ length: n + 1 }, () => []);
      for (let m = 0; m < total; m++) levels[popcount(m)].push(m);
      const pos = {};
      levels.forEach((arr, k) => arr.forEach((m, i) => {
        pos[m] = { x: left + ((i + 1) * (W - left)) / (arr.length + 1), y: top + (n - k) * gap + nodeH / 2 };
      }));

      let edges = '', nodes = '', lv = '';
      for (let m = 0; m < total; m++) {
        for (let j = 0; j < n; j++) {
          if (!((m >> j) & 1)) {
            const u = m | (1 << j);
            edges += `<line class="ps-edge" data-lo="${m}" data-hi="${u}" x1="${pos[m].x}" y1="${pos[m].y - nodeH / 2}" x2="${pos[u].x}" y2="${pos[u].y + nodeH / 2}"/>`;
          }
        }
      }
      for (let m = 0; m < total; m++) {
        const lb = label(m);
        const w = Math.max(40, lb.length * 7 + 16);
        nodes += `<g class="ps-node" data-m="${m}"><rect x="${pos[m].x - w / 2}" y="${pos[m].y - nodeH / 2}" width="${w}" height="${nodeH}" rx="6"/>` +
          `<text class="ps-label" x="${pos[m].x}" y="${pos[m].y - 1}">${esc(lb)}</text>` +
          `<text class="ps-bits" x="${pos[m].x}" y="${pos[m].y + 11}">${n ? bits(m) : '—'}</text></g>`;
      }
      levels.forEach((arr, k) => {
        lv += `<text class="ps-level" x="4" y="${top + (n - k) * gap + nodeH / 2 + 3}">k=${k} · ${arr.length}</text>`;
      });
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = edges + nodes + lv;
      $('ps-caption').innerHTML = defaultCaption();
    }

    function clearMarks() {
      svg.querySelectorAll('.ps-node').forEach((g) => g.classList.remove('hl', 'sel', 'counting'));
      svg.querySelectorAll('.ps-edge').forEach((e) => e.classList.remove('hl'));
    }

    svg.addEventListener('click', (e) => {
      const node = e.target.closest('.ps-node');
      if (!node) return;
      player.stop();
      clearMarks();
      const sel = +node.dataset.m;
      svg.querySelectorAll('.ps-node').forEach((g) => {
        const s = +g.dataset.m;
        if ((s & sel) === s) g.classList.add(s === sel ? 'sel' : 'hl');
      });
      svg.querySelectorAll('.ps-edge').forEach((ed) => {
        const lo = +ed.dataset.lo, hi = +ed.dataset.hi;
        if ((lo & sel) === lo && (hi & sel) === hi) ed.classList.add('hl');
      });
      const k = popcount(sel);
      const membership = els.map((el, i) => `${el} ${has(sel, i) ? '∈' : '∉'}`).join(', ');
      $('ps-caption').innerHTML = `<span class="step-pill">${esc(label(sel))}</span>` +
        esc(`has ${k} element${k === 1 ? '' : 's'}, so it has 2^${k} = ${1 << k} subsets (highlighted, with the ⊆ lines between them). Bits ${bits(sel) || '—'} mean: ${membership || 'nothing is in it'}.`);
    });

    const player = makePlayer($('ps-play'), () => {
      countIdx++;
      clearMarks();
      if (countIdx >= total) { $('ps-caption').innerHTML = defaultCaption(); countIdx = -1; return false; }
      const node = svg.querySelector(`.ps-node[data-m="${countIdx}"]`);
      if (node) node.classList.add('counting');
      $('ps-caption').innerHTML = `<span class="step-pill">${countIdx + 1} / ${total}</span>` +
        esc(`binary ${bits(countIdx) || '0'} = ${countIdx}  →  subset ${label(countIdx)}. Counting from 0 to 2^${n} − 1 visits every subset exactly once.`);
      return true;
    }, 750, () => { countIdx = -1; });

    input.addEventListener('input', build);
    build();
  }

  /* ========================================================================
     1.5 COUNTABLE SETS: N -> Z bijection and Q zigzag
     ======================================================================== */
  function initCountable() {
    const strip = $('nz-strip');
    if (!strip) return;

    // ---- N -> Z ----
    const N = 13;
    const f = (n) => (n % 2 === 0 ? n / 2 : -(n - 1) / 2);
    strip.innerHTML = Array.from({ length: N }, (_, i) => {
      const n = i + 1;
      return `<div class="pair on" id="nz-${n}"><span class="pn">${n}</span><span class="pa">↓</span><span class="pz">${fmtNum(f(n) || 0)}</span></div>`;
    }).join('') + '<div class="pair on"><span class="pn">…</span><span class="pa">&nbsp;</span><span class="pz">…</span></div>';

    const nzDefault = '<span class="step-pill">ℕ → ℤ</span>Rule: even n ↦ n/2, odd n ↦ −(n−1)/2. Every integer, positive or negative, gets exactly one partner, so ℤ is countable. Press Play.';
    $('nz-caption').innerHTML = nzDefault;
    let nzI = 0;
    makePlayer($('nz-play'), () => {
      nzI++;
      if (nzI > N) {
        $('nz-caption').innerHTML = '<span class="step-pill">Done</span>The list 0, 1, −1, 2, −2, 3, −3, … never misses an integer and never repeats one: a bijection ℕ ↔ ℤ.';
        return false;
      }
      const el = $(`nz-${nzI}`);
      el.classList.add('on');
      retrigger(el, 'pop');
      $('nz-caption').innerHTML = `<span class="step-pill">n = ${nzI}</span>` +
        esc(`${nzI} is ${nzI % 2 === 0 ? `even → ${nzI}/2 = ${f(nzI)}` : `odd → −(${nzI}−1)/2 = ${fmtNum(f(nzI) || 0)}`}`);
      return true;
    }, 500, () => {
      nzI = 0;
      strip.querySelectorAll('.pair[id]').forEach((p) => p.classList.remove('on'));
    });

    // ---- Q zigzag ----
    const zz = $('zz-svg');
    const S = 5, C = 50, OX = 34, OY = 26;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const order = [];
    for (let s = 2; s <= 2 * S; s++) {
      const diag = [];
      for (let p = 1; p <= S; p++) { const q = s - p; if (q >= 1 && q <= S) diag.push([p, q]); }
      if (s % 2 === 0) diag.reverse();
      order.push(...diag);
    }
    const cx = (q) => OX + (q - 1) * C + C / 2;
    const cy = (p) => OY + (p - 1) * C + C / 2;

    let cells = '';
    for (let q = 1; q <= S; q++) cells += `<text class="zz-head" x="${cx(q)}" y="16">q=${q}</text>`;
    for (let p = 1; p <= S; p++) cells += `<text class="zz-head" x="14" y="${cy(p) + 3}">p=${p}</text>`;
    for (let p = 1; p <= S; p++) {
      for (let q = 1; q <= S; q++) {
        cells += `<g class="zz-cell" id="zz-${p}-${q}"><rect x="${cx(q) - 21}" y="${cy(p) - 21}" width="42" height="42" rx="5"/>` +
          `<text class="zz-frac" x="${cx(q)}" y="${cy(p) + 4}">${p}/${q}</text>` +
          `<text class="zz-idx" x="${cx(q) + 18}" y="${cy(p) - 10}" id="zzi-${p}-${q}"></text></g>`;
      }
    }
    zz.innerHTML = `<polyline class="zz-path" id="zz-path" points=""/>${cells}`;
    // Draw the zigzag path on top of the grid cells
    zz.appendChild($('zz-path'));

    let zi = 0, listed = 0;
    const pts = [];
    const zzDefault = '<span class="step-pill">ℚ⁺</span>Rows can never be finished one at a time (each is infinite), so walk the diagonals p + q = 2, 3, 4, … in a zigzag and skip fractions that are not in lowest terms.';
    $('zz-caption').innerHTML = zzDefault;

    function zzReset() {
      zi = 0; listed = 0; pts.length = 0;
      zz.querySelectorAll('.zz-cell').forEach((c) => c.classList.remove('visited', 'dup', 'current'));
      zz.querySelectorAll('.zz-idx').forEach((t) => { t.textContent = ''; });
      $('zz-path').setAttribute('points', '');
      $('zz-caption').innerHTML = zzDefault;
    }
    function zzStep() {
      if (zi >= order.length) return false;
      const [p, q] = order[zi++];
      zz.querySelectorAll('.zz-cell.current').forEach((c) => c.classList.remove('current'));
      const cell = $(`zz-${p}-${q}`);
      const g = gcd(p, q);
      pts.push(`${cx(q)},${cy(p)}`);
      $('zz-path').setAttribute('points', pts.join(' '));
      if (g === 1) {
        listed++;
        cell.classList.add('visited', 'current');
        $(`zzi-${p}-${q}`).textContent = `#${listed}`;
        $('zz-caption').innerHTML = `<span class="step-pill">#${listed}</span>${p}/${q} is in lowest terms, so it becomes item #${listed} of the list.`;
      } else {
        cell.classList.add('dup', 'current');
        $('zz-caption').innerHTML = `<span class="step-pill">skip</span>${p}/${q} = ${p / g}/${q / g}, which is already listed, so skip it (no repeats in a bijection).`;
      }
      if (zi >= order.length) {
        $('zz-caption').innerHTML += ' Continuing forever, every positive fraction p/q gets a finite position, so ℚ is countable.';
        return false;
      }
      return true;
    }
    const zzPlayer = makePlayer($('zz-play'), zzStep, 480, () => { if (zi >= order.length) zzReset(); });
    $('zz-step').addEventListener('click', () => { zzPlayer.stop(); zzStep(); });
    $('zz-reset').addEventListener('click', () => { zzPlayer.stop(); zzReset(); });
  }

  /* ========================================================================
     1.6 CANTOR'S DIAGONALIZATION
     ======================================================================== */
  function initCantor() {
    const table = $('cantor-table');
    if (!table) return;
    const N = 8, L = 11;
    let rows = [], step = 0;

    function render(popIdx = -1) {
      let h = '';
      rows.forEach((r, i) => {
        h += `<tr data-row="${i}"><th>f(${i + 1})</th><td class="lead">0.</td>`;
        r.forEach((b, j) => {
          let c = 'bit';
          if (j === i) {
            c += ' diag';
            if (i < step) c += i === step - 1 ? ' current' : ' done';
          }
          h += `<td class="${c}">${b}</td>`;
        });
        h += '<td class="ell">…</td></tr>';
      });
      h += `<tr class="sep"><td colspan="${L + 3}"></td></tr>`;
      h += '<tr class="new-row"><th>s*</th><td class="lead">0.</td>';
      for (let j = 0; j < L; j++) {
        if (j < N) {
          if (j < step) h += `<td class="bit${j === popIdx ? ' pop' : ''}" data-r="${j}" title="differs from f(${j + 1}) at digit ${j + 1}">${1 - rows[j][j]}</td>`;
          else h += '<td class="pending">?</td>';
        } else {
          h += '<td class="ell">·</td>';
        }
      }
      h += '<td class="ell">…</td></tr>';
      table.innerHTML = h;

      let cap;
      if (step === 0) {
        cap = 'Suppose this is a COMPLETE list of every infinite binary sequence. We will build a sequence s* that is NOT in it. Press Step.';
      } else if (step < N) {
        const d = rows[step - 1][step - 1];
        cap = `Digit ${step} of f(${step}) is ${d}, so s* gets ${1 - d} at position ${step}. Now s* ≠ f(${step}): they differ at digit ${step}.`;
      } else {
        cap = 's* differs from f(n) at digit n for EVERY n, so s* appears nowhere in the list. Contradiction: no list is complete, so the set of binary sequences (and ℝ) is uncountable. Hover a green digit to see which row it beats.';
      }
      $('cantor-caption').innerHTML = `<span class="step-pill">${step} / ${N}</span>${esc(cap)}`;
    }

    function newList() {
      rows = Array.from({ length: N }, () => Array.from({ length: L }, () => (Math.random() < 0.5 ? 0 : 1)));
      step = 0;
      render();
    }
    function next() {
      if (step >= N) return false;
      step++;
      render(step - 1);
      return step < N;
    }

    const player = makePlayer($('cantor-play'), next, 1100, () => { if (step >= N) { step = 0; render(); } });
    $('cantor-step').addEventListener('click', () => { player.stop(); next(); });
    $('cantor-reset').addEventListener('click', () => { player.stop(); step = 0; render(); });
    $('cantor-new').addEventListener('click', () => { player.stop(); newList(); });

    table.addEventListener('mouseover', (e) => {
      const td = e.target.closest('td[data-r]');
      if (!td) return;
      const tr = table.querySelector(`tr[data-row="${td.dataset.r}"]`);
      if (tr) tr.classList.add('row-hl');
    });
    table.addEventListener('mouseout', () => {
      table.querySelectorAll('tr.row-hl').forEach((tr) => tr.classList.remove('row-hl'));
    });

    newList();
  }

  /* ========================================================================
     1.7 LOGIC CONNECTIVES
     ======================================================================== */
  function initLogic() {
    const pBtn = $('lg-p');
    if (!pBtn) return;
    const qBtn = $('lg-q');
    let p = true, q = false;

    const OPS = [
      { k: 'notp', sym: '¬p', name: 'NOT', read: 'not p', f: (a) => !a },
      { k: 'and', sym: 'p ∧ q', name: 'AND', read: 'p and q', f: (a, b) => a && b },
      { k: 'or', sym: 'p ∨ q', name: 'OR', read: 'p or q (or both)', f: (a, b) => a || b },
      { k: 'xor', sym: 'p ⊕ q', name: 'XOR', read: 'exactly one of p, q', f: (a, b) => a !== b },
      { k: 'imp', sym: 'p → q', name: 'IMPLIES', read: 'if p then q', f: (a, b) => !a || b },
      { k: 'iff', sym: 'p ↔ q', name: 'IFF', read: 'p if and only if q', f: (a, b) => a === b },
    ];
    const ROWS = [[true, true], [true, false], [false, true], [false, false]];
    const T = (v) => (v ? 'T' : 'F');

    $('lg-lamps').innerHTML = OPS.map((o) => `
      <div class="lamp" id="lamp-${o.k}">
        <div class="lamp-top"><span>${o.sym}</span><span class="lamp-dot"></span></div>
        <span class="lamp-name">${o.name}</span>
        <span class="lamp-read">${o.read}</span>
        <span class="lamp-val" id="lampv-${o.k}">F</span>
      </div>`).join('');

    const tbl = $('lg-table');
    tbl.innerHTML = `<thead><tr><th>p</th><th>q</th>${OPS.map((o) => `<th>${o.sym}</th>`).join('')}</tr></thead><tbody>` +
      ROWS.map(([a, b], i) => `<tr data-i="${i}"><td class="${a ? 't' : 'f'}">${T(a)}</td><td class="${b ? 't' : 'f'}">${T(b)}</td>` +
        OPS.map((o) => { const v = o.f(a, b); return `<td class="${v ? 't' : 'f'}">${T(v)}</td>`; }).join('') + '</tr>').join('') +
      '</tbody>';

    function update() {
      pBtn.classList.toggle('on', p);
      qBtn.classList.toggle('on', q);
      pBtn.querySelector('.switch-val').textContent = T(p);
      qBtn.querySelector('.switch-val').textContent = T(q);

      OPS.forEach((o) => {
        const v = o.f(p, q);
        $(`lamp-${o.k}`).classList.toggle('on', v);
        $(`lampv-${o.k}`).textContent = v ? 'TRUE' : 'FALSE';
      });

      const idx = ROWS.findIndex(([a, b]) => a === p && b === q);
      tbl.querySelectorAll('tbody tr').forEach((tr, i) => tr.classList.toggle('active-row', i === idx));

      $('sw-and-p').classList.toggle('open', !p);
      $('sw-and-q').classList.toggle('open', !q);
      $('bulb-and').classList.toggle('on', p && q);
      $('sw-or-p').classList.toggle('open', !p);
      $('sw-or-q').classList.toggle('open', !q);
      $('bulb-or').classList.toggle('on', p || q);

      const imp = !p || q;
      let story = `p = "It rains" (${T(p)}), q = "I carry an umbrella" (${T(q)}). The promise p → q is ${imp ? 'TRUE' : 'FALSE'}: `;
      if (p && q) story += 'it rained and I carried one, so the promise was kept.';
      else if (p && !q) story += 'it rained and I did NOT carry one, so the promise is broken. This is the ONLY false row of p → q.';
      else if (!p && q) story += 'no rain, but carrying an umbrella anyway breaks nothing (vacuously true).';
      else story += 'no rain and no umbrella. The promise was never tested, so it is not broken (vacuously true).';
      $('lg-caption').innerHTML = `<span class="step-pill">Row ${idx + 1} / 4</span>${esc(story)}`;
    }

    const player = makePlayer($('lg-play'), () => {
      const idx = ROWS.findIndex(([a, b]) => a === p && b === q);
      [p, q] = ROWS[(idx + 1) % 4];
      update();
      return true;
    }, 1400);

    pBtn.addEventListener('click', () => { player.stop(); p = !p; update(); });
    qBtn.addEventListener('click', () => { player.stop(); q = !q; update(); });
    tbl.addEventListener('click', (e) => {
      const tr = e.target.closest('tbody tr');
      if (!tr) return;
      player.stop();
      [p, q] = ROWS[+tr.dataset.i];
      update();
    });
    update();
  }

  /* ========================================================================
     1.8 TRUTH-TABLE GENERATOR & EQUIVALENCE CHECKER
     ======================================================================== */
  const SYM = { and: '∧', or: '∨', xor: '⊕', imp: '→', iff: '↔' };

  function lex(src) {
    const rules = [
      [/^(<->|<=>|↔|⇔)/, 'iff'],
      [/^(->|=>|→|⇒)/, 'imp'],
      [/^(¬|~|!)/, 'not'],
      [/^(∧|&&|&|\^)/, 'and'],
      [/^(∨|\|\||\|)/, 'or'],
      [/^(⊕)/, 'xor'],
      [/^and(?![a-zA-Z])/i, 'and'],
      [/^or(?![a-zA-Z])/i, 'or'],
      [/^not(?![a-zA-Z])/i, 'not'],
      [/^xor(?![a-zA-Z])/i, 'xor'],
      [/^[()]/, 'paren'],
      [/^[TF](?![a-zA-Z])/, 'const'],
      [/^[a-zA-Z]/, 'var'],
    ];
    const toks = [];
    let i = 0;
    while (i < src.length) {
      if (/\s/.test(src[i])) { i++; continue; }
      const rest = src.slice(i);
      let hit = false;
      for (const [re, type] of rules) {
        const m = rest.match(re);
        if (m) {
          toks.push(type === 'paren' ? { t: m[0], v: m[0] } : { t: type, v: m[0] });
          i += m[0].length;
          hit = true;
          break;
        }
      }
      if (!hit) throw new Error(`unexpected symbol '${src[i]}'`);
    }
    return toks;
  }

  /** Recursive-descent parser. Precedence: ¬ > ∧ > ⊕ > ∨ > → (right-assoc) > ↔ */
  function parseExpr(src) {
    const toks = lex(src);
    if (!toks.length) throw new Error('type an expression');
    let pos = 0;
    const eat = (t) => (toks[pos] && toks[pos].t === t ? toks[pos++] : null);
    const bin = (op, a, b) => ({ t: 'bin', op, a, b });

    function pIff() { let l = pImp(); while (eat('iff')) l = bin('iff', l, pImp()); return l; }
    function pImp() { const l = pOr(); return eat('imp') ? bin('imp', l, pImp()) : l; }
    function pOr() { let l = pXor(); while (eat('or')) l = bin('or', l, pXor()); return l; }
    function pXor() { let l = pAnd(); while (eat('xor')) l = bin('xor', l, pAnd()); return l; }
    function pAnd() { let l = pNot(); while (eat('and')) l = bin('and', l, pNot()); return l; }
    function pNot() { return eat('not') ? { t: 'not', a: pNot() } : pAtom(); }
    function pAtom() {
      const tk = toks[pos];
      if (!tk) throw new Error('expression ends too early');
      if (tk.t === 'var') { pos++; return { t: 'var', n: tk.v }; }
      if (tk.t === 'const') { pos++; return { t: 'const', v: tk.v === 'T' }; }
      if (tk.t === '(') {
        pos++;
        const e = pIff();
        if (!eat(')')) throw new Error("missing ')'");
        return e;
      }
      throw new Error(`unexpected '${tk.v}'`);
    }
    const ast = pIff();
    if (pos < toks.length) throw new Error(`unexpected '${toks[pos].v}'`);
    return ast;
  }

  const wrapStr = (n) => (n.t === 'bin' ? `(${exprStr(n)})` : exprStr(n));
  function exprStr(n) {
    if (n.t === 'var') return n.n;
    if (n.t === 'const') return n.v ? 'T' : 'F';
    if (n.t === 'not') return `¬${wrapStr(n.a)}`;
    return `${wrapStr(n.a)} ${SYM[n.op]} ${wrapStr(n.b)}`;
  }
  function evalExpr(n, env) {
    switch (n.t) {
      case 'var': return env[n.n];
      case 'const': return n.v;
      case 'not': return !evalExpr(n.a, env);
      default: {
        const a = evalExpr(n.a, env), b = evalExpr(n.b, env);
        switch (n.op) {
          case 'and': return a && b;
          case 'or': return a || b;
          case 'xor': return a !== b;
          case 'imp': return !a || b;
          default: return a === b;
        }
      }
    }
  }
  function varsOf(n, out = new Set()) {
    if (n.t === 'var') out.add(n.n);
    if (n.a) varsOf(n.a, out);
    if (n.b) varsOf(n.b, out);
    return out;
  }
  /** Post-order list of compound sub-expressions (the "working" columns) */
  function subExprs(n, out = [], seen = new Set()) {
    if (n.t === 'var' || n.t === 'const') return out;
    if (n.a) subExprs(n.a, out, seen);
    if (n.b) subExprs(n.b, out, seen);
    const key = exprStr(n);
    if (!seen.has(key)) { seen.add(key); out.push(n); }
    return out;
  }

  function initEquiv() {
    const in1 = $('eq-e1');
    if (!in1) return;
    const in2 = $('eq-e2');
    let lastFocus = in1;
    [in1, in2].forEach((inp) => {
      inp.addEventListener('focus', () => { lastFocus = inp; });
      inp.addEventListener('input', run);
    });

    $('eq-syms').addEventListener('click', (e) => {
      const b = e.target.closest('.sym-btn');
      if (!b) return;
      const inp = lastFocus;
      const s = inp.selectionStart ?? inp.value.length;
      const en = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + b.dataset.ins + inp.value.slice(en);
      inp.focus();
      const caret = s + b.dataset.ins.length;
      inp.setSelectionRange(caret, caret);
      run();
    });

    $('eq-presets').addEventListener('click', (e) => {
      const b = e.target.closest('.preset-btn');
      if (!b) return;
      in1.value = b.dataset.e1;
      in2.value = b.dataset.e2;
      run();
    });

    function run() {
      const err = $('eq-error');
      const verdict = $('eq-verdict');
      const table = $('eq-table');
      const caption = $('eq-caption');
      err.textContent = '';

      let a1, a2 = null;
      try { a1 = parseExpr(in1.value); } catch (ex) { err.textContent = `E1: ${ex.message}`; return; }
      if (in2.value.trim()) {
        try { a2 = parseExpr(in2.value); } catch (ex) { err.textContent = `E2: ${ex.message}`; return; }
      }
      const vars = Array.from(new Set([...varsOf(a1), ...(a2 ? varsOf(a2) : [])])).sort();
      if (vars.length > 4) { err.textContent = 'Use at most 4 variables (16 rows).'; return; }

      const cols = subExprs(a1);
      if (!cols.length || cols[cols.length - 1] !== a1) cols.push(a1);
      const rows = 1 << vars.length;

      let head = vars.map((v) => `<th>${esc(v)}</th>`).join('');
      head += cols.map((c, i) => `<th class="${i === cols.length - 1 ? 'final' : ''}">${esc(exprStr(c))}${i === cols.length - 1 ? ' <small>E1</small>' : ''}</th>`).join('');
      if (a2) head += `<th class="final">${esc(exprStr(a2))} <small>E2</small></th>`;

      let body = '', trueCount = 0, diff = 0;
      for (let r = 0; r < rows; r++) {
        const env = {};
        vars.forEach((v, i) => { env[v] = !((r >> (vars.length - 1 - i)) & 1); });
        const v1 = evalExpr(a1, env);
        const v2 = a2 ? evalExpr(a2, env) : null;
        if (v1) trueCount++;
        const bad = a2 && v1 !== v2;
        if (bad) diff++;
        body += `<tr class="${bad ? 'bad-row' : ''}">`;
        body += vars.map((v) => `<td class="${env[v] ? 't' : 'f'}">${env[v] ? 'T' : 'F'}</td>`).join('');
        body += cols.map((c, i) => { const v = evalExpr(c, env); return `<td class="${v ? 't' : 'f'}${i === cols.length - 1 ? ' final' : ''}">${v ? 'T' : 'F'}</td>`; }).join('');
        if (a2) body += `<td class="${v2 ? 't' : 'f'} final">${v2 ? 'T' : 'F'}</td>`;
        body += '</tr>';
      }
      table.innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`;

      let kind, kindCls;
      if (trueCount === rows) { kind = 'E1 is a TAUTOLOGY'; kindCls = 'badge-success'; }
      else if (trueCount === 0) { kind = 'E1 is a CONTRADICTION'; kindCls = 'badge-danger'; }
      else { kind = `E1 is a CONTINGENCY (${trueCount}/${rows} rows true)`; kindCls = 'badge-warning'; }
      let html = `<span class="overall-badge ${kindCls}">${kind}</span>`;
      if (a2) {
        html += diff === 0
          ? '<span class="overall-badge badge-success">E1 ≡ E2 · LOGICALLY EQUIVALENT</span>'
          : `<span class="overall-badge badge-danger">E1 ≢ E2 · differ in ${diff} row${diff > 1 ? 's' : ''}</span>`;
      }
      verdict.innerHTML = html;

      let cap = `${vars.length} variable${vars.length === 1 ? '' : 's'} → 2^${vars.length} = ${rows} rows. The middle columns build E1 step by step, from the innermost brackets outwards.`;
      if (a2) {
        cap += diff === 0
          ? ' The E1 and E2 columns match in every row, so the two formulas are interchangeable in any proof.'
          : ' The red rows are where E1 and E2 disagree: one such row is enough to show they are NOT equivalent.';
      }
      caption.innerHTML = `<span class="step-pill">${rows} rows</span>${esc(cap)}`;
    }

    run();
  }

  /* ========================================================================
     1.9 QUANTIFIERS
     ======================================================================== */
  function initQuant() {
    const box = $('q-domain');
    if (!box) return;
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const DOMAINS = { pos: range(1, 10), mix: range(-4, 5) };
    const isPrime = (x) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
    const PREDS = {
      even: { label: 'x is even', f: (x) => x % 2 === 0 },
      pos: { label: 'x > 0', f: (x) => x > 0 },
      prime: { label: 'x is prime', f: isPrime },
      sq: { label: 'x² ≥ x', f: (x) => x * x >= x },
      div3: { label: 'x is divisible by 3', f: (x) => x % 3 === 0 },
      gt10: { label: 'x > 10', f: (x) => x > 10 },
    };
    let runId = 0;

    async function check() {
      const my = ++runId;
      const D = DOMAINS[$('q-dom-sel').value];
      const P = PREDS[$('q-pred-sel').value];
      box.innerHTML = D.map((x, i) => `<span class="dchip" id="qc-${i}">${fmtNum(x)}</span>`).join('');
      $('q-results').innerHTML = '';
      $('q-caption').innerHTML = `<span class="step-pill">scanning</span>${esc(`Checking P(x): ${P.label} for every x in the domain…`)}`;

      for (let i = 0; i < D.length; i++) {
        const el = $(`qc-${i}`);
        el.classList.add('scan');
        await sleep(160);
        if (my !== runId) return;
        el.classList.remove('scan');
        el.classList.add(P.f(D[i]) ? 'yes' : 'no');
      }

      const vals = D.map(P.f);
      const all = vals.every(Boolean);
      const any = vals.some(Boolean);
      const ceIdx = vals.indexOf(false);
      const wIdx = vals.indexOf(true);
      if (ceIdx >= 0) { const el = $(`qc-${ceIdx}`); el.classList.add('mark'); el.dataset.mark = 'counterexample'; }
      if (wIdx >= 0) { const el = $(`qc-${wIdx}`); el.classList.add('mark'); el.dataset.mark = 'witness'; }

      const tv = (v) => `<span class="tv ${v ? 't' : 'f'}">${v ? 'TRUE' : 'FALSE'}</span>`;
      const ce = ceIdx >= 0 ? fmtNum(D[ceIdx]) : '';
      const w = wIdx >= 0 ? fmtNum(D[wIdx]) : '';
      $('q-results').innerHTML = `
        <div class="qres"><div class="qres-head"><span>∀x P(x)</span>${tv(all)}</div>
          <div class="qres-sub">${all ? `Every x in D satisfies "${esc(P.label)}".` : `Counterexample x = ${ce}. One failure is enough to make ∀ false.`}</div></div>
        <div class="qres"><div class="qres-head"><span>∃x P(x)</span>${tv(any)}</div>
          <div class="qres-sub">${any ? `Witness x = ${w}. One success is enough to make ∃ true.` : 'No x in D satisfies it, so ∃ is false.'}</div></div>
        <div class="qres"><div class="qres-head"><span>¬∀x P(x) ≡ ∃x ¬P(x)</span>${tv(!all)}</div>
          <div class="qres-sub">"Not everyone" means "someone fails"${all ? ': nobody fails here.' : `: x = ${ce} fails.`}</div></div>
        <div class="qres"><div class="qres-head"><span>¬∃x P(x) ≡ ∀x ¬P(x)</span>${tv(!any)}</div>
          <div class="qres-sub">"Nobody" means "everyone fails"${any ? `, but x = ${w} succeeds.` : ': true here.'}</div></div>`;

      const count = vals.filter(Boolean).length;
      $('q-caption').innerHTML = `<span class="step-pill">${count} / ${D.length} satisfy P</span>` +
        esc(`Domain D = {${fmtNum(D[0])}, …, ${fmtNum(D[D.length - 1])}}, P(x): ${P.label}. Green chips satisfy P, red chips do not. Try switching the domain: the same predicate can change its answer.`);
    }

    $('q-run').addEventListener('click', check);
    $('q-dom-sel').addEventListener('change', check);
    $('q-pred-sel').addEventListener('change', check);
    check();
  }

  /* ========================================================================
     1.10 PROOF METHODS
     ======================================================================== */
  function initProofs() {
    const list = $('proof-steps');
    if (!list) return;
    const PROOFS = {
      direct: {
        theorem: 'If n is an odd integer, then n² is odd.',
        skeleton: 'p ⇒ step ⇒ step ⇒ q',
        steps: [
          ['Assume p: n is odd.', 'start from the hypothesis'],
          ['Then n = 2k + 1 for some integer k.', 'definition of an odd number'],
          ['n² = (2k + 1)² = 4k² + 4k + 1.', 'algebra'],
          ['n² = 2(2k² + 2k) + 1 = 2m + 1, where m = 2k² + 2k is an integer.', 'factor out 2'],
          ['So n² has the form 2m + 1: n² is odd, which is q. ∎', 'conclusion reached directly', 'last'],
        ],
      },
      contra: {
        theorem: 'If n² is even, then n is even.',
        skeleton: 'prove ¬q ⇒ ¬p, which is equivalent to p ⇒ q',
        steps: [
          ['Starting from "n² is even" leads nowhere easy (√ of an even number?). So flip the statement.', 'p → q ≡ ¬q → ¬p'],
          ['Contrapositive: if n is NOT even (odd), then n² is NOT even (odd).', 'negate both parts and swap them'],
          ['Let n = 2k + 1. Then n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1.', 'now we have a formula to work with'],
          ['So n² is odd, and the contrapositive is proved.', '¬q ⇒ ¬p holds'],
          ['A contrapositive is logically equivalent to the original, so: if n² is even, then n is even. ∎', 'logical equivalence', 'last'],
        ],
      },
      contradiction: {
        theorem: '√2 is irrational.',
        skeleton: 'assume ¬P ⇒ … ⇒ ⊥ (impossible) ⇒ P',
        steps: [
          ['Assume the opposite: √2 = a/b, where a, b are integers and the fraction is in lowest terms.', 'suppose ¬P'],
          ['Squaring: 2 = a²/b², so a² = 2b². Hence a² is even, and so a is even.', 'uses the Contrapositive-tab theorem'],
          ['Write a = 2c. Then 4c² = 2b², so b² = 2c², which means b is even too.', 'same reasoning again'],
          ['Both a and b are even, so a/b is NOT in lowest terms. This contradicts step 1.', '⊥ contradiction', 'contra'],
          ['The assumption must be false, so √2 is irrational. ∎', 'P holds', 'last'],
        ],
      },
      counter: {
        theorem: 'Claim: n² + n + 41 is prime for every natural number n.',
        skeleton: '¬∀n P(n) ≡ ∃n ¬P(n): one counterexample is enough',
        steps: [
          ['n = 1 → 43 (prime), n = 2 → 47 (prime), n = 3 → 53 (prime) …', 'looks true!'],
          ['It keeps working all the way to n = 39 (1601 is prime).', 'examples can never prove a "for all" claim'],
          ['Try n = 40: 40² + 40 + 41 = 1681.', 'choose a value that makes factoring easy'],
          ['1681 = 41 × 41, which is NOT prime.', 'counterexample found', 'contra'],
          ['So the claim is FALSE. A single counterexample disproves a "for all" statement. ∎', 'disproof complete', 'last'],
        ],
      },
    };
    let key = 'direct', shown = 0;

    function render() {
      const pr = PROOFS[key];
      $('proof-theorem').innerHTML = `<b>THEOREM</b>${esc(pr.theorem)}`;
      $('proof-skeleton').textContent = pr.skeleton;
      list.innerHTML = pr.steps.map(([text, why, flag], i) =>
        `<li class="${i < shown ? 'shown' : ''} ${flag || ''}"><span>${esc(text)}<span class="why">${esc(why)}</span></span></li>`).join('');
      const done = shown === pr.steps.length;
      $('proof-caption').innerHTML = `<span class="step-pill">Step ${shown} / ${pr.steps.length}</span>` +
        esc(done ? 'Proof complete. Compare the skeleton above with the steps: that pattern IS the method.' : 'Press "Next step" to reveal the next line of the argument.');
    }

    wireSeg($('proof-tabs'), 'proof', (k) => { key = k; shown = 0; render(); });
    $('proof-next').addEventListener('click', () => { if (shown < PROOFS[key].steps.length) { shown++; render(); } });
    $('proof-all').addEventListener('click', () => { shown = PROOFS[key].steps.length; render(); });
    $('proof-reset').addEventListener('click', () => { shown = 0; render(); });
    render();
  }

  /* ========================================================================
     1.11 MATHEMATICAL INDUCTION (dominoes)
     ======================================================================== */
  function initInduction() {
    const track = $('dom-track');
    if (!track) return;
    const N = 10, K = 4;
    const sumTo = (n, term) => { let s = 0; for (let i = 1; i <= n; i++) s += term(i); return s; };

    const ST = {
      sum: {
        L: (n) => sumTo(n, (i) => i), R: (n) => (n * (n + 1)) / 2, rel: '=',
        base: ['P(1):  LHS = 1', '       RHS = 1·2 / 2 = 1', '       LHS = RHS ✓  → the first domino falls'],
        hyp: ['Assume P(k) is true for some k ≥ 1:', '   1 + 2 + … + k = k(k+1)/2'],
        step: ['Goal P(k+1):  1 + … + k + (k+1) = (k+1)(k+2)/2', 'LHS = [1 + … + k] + (k+1)', '    = k(k+1)/2 + (k+1)        ← by P(k)', '    = (k+1)(k/2 + 1)', '    = (k+1)(k+2)/2  = RHS ✓'],
      },
      odd: {
        L: (n) => sumTo(n, (i) => 2 * i - 1), R: (n) => n * n, rel: '=',
        base: ['P(1):  LHS = 1', '       RHS = 1² = 1', '       LHS = RHS ✓  → the first domino falls'],
        hyp: ['Assume P(k) is true for some k ≥ 1:', '   1 + 3 + … + (2k−1) = k²'],
        step: ['Goal P(k+1):  1 + 3 + … + (2k−1) + (2k+1) = (k+1)²', 'LHS = [1 + 3 + … + (2k−1)] + (2k+1)', '    = k² + 2k + 1               ← by P(k)', '    = (k+1)²  = RHS ✓'],
      },
      pow: {
        L: (n) => 2 ** n, R: (n) => n + 1, rel: '≥',
        base: ['P(1):  LHS = 2¹ = 2', '       RHS = 1 + 1 = 2', '       2 ≥ 2 ✓  → the first domino falls'],
        hyp: ['Assume P(k) is true for some k ≥ 1:', '   2ᵏ ≥ k + 1'],
        step: ['Goal P(k+1):  2ᵏ⁺¹ ≥ k + 2', '2ᵏ⁺¹ = 2 · 2ᵏ', '     ≥ 2(k + 1)                 ← by P(k)', '     = 2k + 2 ≥ k + 2  ✓'],
      },
    };

    track.innerHTML = Array.from({ length: N }, (_, i) => `
      <div class="domino-slot">
        <span class="dom-tag" id="dt-${i}"></span>
        <div class="domino-wrap"><div class="domino" id="dm-${i}"></div></div>
        <span class="dom-n">n=${i + 1}</span>
        <span class="dom-check" id="dk-${i}">✓</span>
      </div>`).join('') + '<div class="domino-slot dom-more"><div class="domino-wrap"></div><span class="dom-n">…</span></div>';

    const doms = Array.from({ length: N }, (_, i) => $(`dm-${i}`));
    const checks = Array.from({ length: N }, (_, i) => $(`dk-${i}`));
    const tags = Array.from({ length: N }, (_, i) => $(`dt-${i}`));
    const proof = $('dom-proof');
    let timers = [];

    const st = () => ST[$('dom-stmt').value];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    function resetDominoes() {
      clearTimers();
      doms.forEach((d) => { d.className = 'domino'; });
      checks.forEach((c) => c.classList.remove('on'));
      tags.forEach((t) => { t.textContent = ''; });
    }
    function show(title, lines) {
      proof.innerHTML = `<span class="ip-title">${esc(title)}</span>` +
        lines.map((l, i) => `<span class="ip-line" style="animation-delay:${i * 0.22}s">${esc(l)}</span>`).join('');
    }
    function caption(pill, text) {
      $('dom-caption').innerHTML = `<span class="step-pill">${esc(pill)}</span>${esc(text)}`;
    }

    function intro() {
      resetDominoes();
      const s = $('dom-stmt');
      show('STATEMENT P(n)', [s.options[s.selectedIndex].text, 'Each domino n stands for the statement P(n).', 'Run steps 1 → 2 → 3, then the domino effect.']);
      caption('Ready', 'Domino n falling = P(n) is proved. Can we knock down ALL of them with finite work?');
    }
    function base() {
      resetDominoes();
      doms[0].classList.add('fallen', 'proved');
      checks[0].classList.add('on');
      tags[0].textContent = 'P(1) ✓';
      show('STEP 1 · BASE CASE', st().base);
      caption('Base case', 'Push the first domino: check the statement for n = 1 by direct calculation.');
    }
    function hyp() {
      resetDominoes();
      doms[K - 1].classList.add('fallen', 'hyp');
      tags[K - 1].textContent = 'assume P(k)';
      show('STEP 2 · INDUCTIVE HYPOTHESIS', [...st().hyp, '(k is ANY domino; k = 4 is drawn just for the picture)']);
      caption('Hypothesis', "Don't prove P(k): ASSUME it. Suppose some arbitrary domino k has fallen.");
    }
    function stepK() {
      resetDominoes();
      doms[K - 1].classList.add('hyp');
      tags[K - 1].textContent = 'P(k)';
      timers.push(setTimeout(() => doms[K - 1].classList.add('fallen'), 250));
      timers.push(setTimeout(() => {
        doms[K].classList.add('fallen', 'proved');
        checks[K].classList.add('on');
        tags[K].textContent = 'P(k+1) ✓';
      }, 650));
      show('STEP 3 · INDUCTIVE STEP  P(k) ⇒ P(k+1)', st().step);
      caption('Inductive step', 'Using the assumption P(k), show that domino k ALWAYS knocks over domino k+1.');
    }
    function chain() {
      resetDominoes();
      const s = st();
      const log = [];
      show('CONCLUSION · DOMINO EFFECT', ['P(1) true, and P(k) ⇒ P(k+1) for every k …']);
      caption('Domino effect', 'Base case + inductive step ⇒ P(1) ⇒ P(2) ⇒ P(3) ⇒ … every domino falls, so P(n) holds for ALL n ≥ 1.');
      doms.forEach((d, i) => {
        timers.push(setTimeout(() => {
          d.classList.add('fallen', 'proved');
          checks[i].classList.add('on');
          const n = i + 1;
          log.push(`n = ${n}:  ${s.L(n)} ${s.rel} ${s.R(n)}  ✓`);
          show('CONCLUSION · DOMINO EFFECT', ['P(1) true, and P(k) ⇒ P(k+1) for every k …', ...log.slice(-4)]);
          if (i === N - 1) {
            timers.push(setTimeout(() => {
              show('CONCLUSION · DOMINO EFFECT', [...log.slice(-3), '… and it continues forever.', '∴ P(n) is true for every n ≥ 1. ∎']);
            }, 500));
          }
        }, 250 + i * 300));
      });
    }

    $('dom-base').addEventListener('click', base);
    $('dom-hyp').addEventListener('click', hyp);
    $('dom-step').addEventListener('click', stepK);
    $('dom-chain').addEventListener('click', chain);
    $('dom-reset').addEventListener('click', intro);
    $('dom-stmt').addEventListener('change', intro);
    intro();
  }

  /* ========================================================================
     INIT (script tag is at the end of <body>, so the DOM is ready)
     ======================================================================== */
  [initTopicNav, initSetTypes, initIE, initPowerSet, initCountable, initCantor,
    initLogic, initEquiv, initQuant, initProofs, initInduction].forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[MathVerse] ${fn.name} failed:`, err); }
  });
})();
