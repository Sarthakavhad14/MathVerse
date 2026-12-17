/**
 * ==========================================================================
 * MATHVERSE — UNIT 4 VISUALIZERS (Modular Arithmetic)
 * ==========================================================================
 * Standalone (does not need script.js). Loaded on modular.html.
 *
 *  4.1 Division algorithm bar
 *  4.2 Factor tree (FTA) + gcd/lcm from prime exponents
 *  4.3 Euclid's algorithm: step table + square tiling
 *  4.4 Extended Euclid: back-substitution + tabular method
 *  4.5 Modular clock (+, −, ×) with wrap counting & congruence classes
 *  4.6 Multiplication table mod n (inverses) + linear congruence solver
 *  4.7 Chinese Remainder Theorem grid + construction
 *  4.8 Fermat / Euler: power cycle, exponent reduction, fast exponentiation
 *  4.9 RSA demo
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
  const pill = (text, extra = '') => `<span class="step-pill ${extra}">${esc(text)}</span>`;
  const fmt = (x) => Number(x).toLocaleString('en-IN');
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const SUP = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const PAL = ['#8b7cf6', '#22c55e', '#60a5fa', '#fbbf24', '#f472b6', '#2dd4bf', '#fb923c', '#a3e635'];
  const mod = (a, m) => ((a % m) + m) % m;
  const sgn = (c) => (c < 0 ? `(−${-c})` : String(c));

  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  function egcd(a, b) {
    let [r0, r1, s0, s1, t0, t1] = [a, b, 1, 0, 0, 1];
    while (r1 !== 0) {
      const q = Math.floor(r0 / r1);
      [r0, r1] = [r1, r0 - q * r1];
      [s0, s1] = [s1, s0 - q * s1];
      [t0, t1] = [t1, t0 - q * t1];
    }
    return [r0, s0, t0];
  }
  const modInv = (a, m) => { const [g, x] = egcd(mod(a, m), m); return g === 1 ? mod(x, m) : null; };
  const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  function factorize(n) {
    const out = [];
    for (let p = 2; p * p <= n; p++) {
      if (n % p === 0) { let e = 0; while (n % p === 0) { n /= p; e++; } out.push([p, e]); }
    }
    if (n > 1) out.push([n, 1]);
    return out;
  }
  const phi = (n) => factorize(n).reduce((acc, [p, e]) => acc * (p - 1) * p ** (e - 1), 1);
  function modPowBig(base, exp, m) {
    let b = BigInt(base) % BigInt(m), e = BigInt(exp), r = 1n;
    const M = BigInt(m);
    while (e > 0n) { if (e & 1n) r = (r * b) % M; b = (b * b) % M; e >>= 1n; }
    return Number(r);
  }
  const factorStr = (f) => f.map(([p, e]) => (e > 1 ? `${p}${SUP(e)}` : `${p}`)).join(' · ');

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
     4.1 DIVISION ALGORITHM
     ======================================================================== */
  function initDivision() {
    const svg = $('dv-svg');
    if (!svg) return;
    function render(animate) {
      const a = intOf('dv-a', 0, 200, 47), d = intOf('dv-d', 1, 200, 9);
      const q = Math.floor(a / d), r = a % d;
      const unit = 440 / Math.max(a, d, 1);
      const step = clamp(Math.round(2500 / Math.max(q, 1)), 40, 260);
      let h = `<rect class="dv-outline" x="10" y="30" width="${(a * unit).toFixed(1)}" height="36" rx="4"/>`;
      for (let i = 0; i < q; i++) {
        const x = 10 + i * d * unit, w = d * unit;
        h += `<g class="dv-piece${animate ? ' anim' : ''}" style="animation-delay:${i * step}ms"><rect class="dv-block b${i % 2}" x="${x.toFixed(1)}" y="30" width="${w.toFixed(1)}" height="36" rx="3"/>` +
          (w > 22 ? `<text class="dv-lab" x="${(x + w / 2).toFixed(1)}" y="52">${d}</text>` : '') +
          (w > 14 ? `<text class="dv-idx" x="${(x + w / 2).toFixed(1)}" y="24">${i + 1}</text>` : '') + '</g>';
      }
      if (r > 0) {
        const x = 10 + q * d * unit, w = r * unit;
        h += `<g class="dv-piece${animate ? ' anim' : ''}" style="animation-delay:${q * step + 200}ms"><rect class="dv-rem" x="${x.toFixed(1)}" y="30" width="${w.toFixed(1)}" height="36" rx="3"/>` +
          (w > 30 ? `<text class="dv-lab rem" x="${(x + w / 2).toFixed(1)}" y="52">r=${r}</text>` : `<text class="dv-lab rem" x="${(x + w / 2).toFixed(1)}" y="88">r=${r}</text>`) + '</g>';
      }
      h += `<line class="dv-axis" x1="10" y1="76" x2="${(10 + a * unit).toFixed(1)}" y2="76"/>`;
      h += `<text class="dv-tick" x="10" y="104">0</text><text class="dv-tick" x="${(10 + a * unit).toFixed(1)}" y="104">${a}</text>`;
      if (q > 0) h += `<text class="dv-tick acc" x="${(10 + q * d * unit).toFixed(1)}" y="104">${d * q}</text>`;
      svg.innerHTML = h;
      $('dv-eq').innerHTML = `<span>${a}</span> = <span>${d}</span> × <span class="q">${q}</span> + <span class="r">${r}</span>` +
        `<small>0 ≤ ${r} &lt; ${d}</small>`;
      $('dv-caption').innerHTML = r === 0
        ? pill(`${d} | ${a}`, 'pill-ok') + esc(`${q} pieces of length ${d} fit exactly, with nothing left over, so ${d} divides ${a} (written ${d} | ${a}) and ${a} mod ${d} = 0.`)
        : pill(`${a} mod ${d} = ${r}`) + esc(`${q} whole pieces of ${d} fit (covering ${d * q}); the leftover ${r} is smaller than ${d}, so no further piece fits. Hence ${a} div ${d} = ${q} and ${a} mod ${d} = ${r}. ${d} does not divide ${a}.`);
    }
    $('dv-play').addEventListener('click', () => render(true));
    $('dv-a').addEventListener('input', () => render(false));
    $('dv-d').addEventListener('input', () => render(false));
    render(true);
  }

  /* ========================================================================
     4.2 FACTOR TREE + gcd/lcm
     ======================================================================== */
  function initFactor() {
    const svg = $('ft-svg');
    if (!svg) return;
    const spf = (n) => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n; };

    function render(animate) {
      const n = intOf('ft-n', 2, 100000, 360);
      const steps = [];
      let cur = n;
      while (!isPrime(cur)) { const p = spf(cur); steps.push({ comp: cur, p, rest: cur / p }); cur /= p; }
      const L = steps.length;
      const dx = 40, dy = 50;
      const W = Math.max(460, 120 + L * dx + 60);
      const x0 = clamp((W - L * dx) / 2, 70, 220);
      const H = 40 + L * dy + 30;
      const box = (x, y, val, cls, i) => {
        const w = Math.max(30, String(val).length * 8 + 14);
        return `<g class="ft-node ${cls}${animate ? ' anim' : ''}" style="animation-delay:${i * 420}ms"><rect x="${x - w / 2}" y="${y - 12}" width="${w}" height="24" rx="6"/><text x="${x}" y="${y + 4}">${val}</text></g>`;
      };
      let edges = '', nodes = '';
      if (L === 0) {
        nodes = box(W / 2, 40, n, 'prime', 0);
      } else {
        steps.forEach((s, i) => {
          const x = x0 + i * dx, y = 30 + i * dy;
          const px = x - 44, nx = x + dx, ny = y + dy;
          const d = `${(i + 1) * 420 - 200}ms`;
          edges += `<line class="ft-edge${animate ? ' anim' : ''}" style="animation-delay:${d}" x1="${x}" y1="${y + 12}" x2="${px}" y2="${ny - 12}"/>`;
          edges += `<line class="ft-edge${animate ? ' anim' : ''}" style="animation-delay:${d}" x1="${x}" y1="${y + 12}" x2="${nx}" y2="${ny - 12}"/>`;
          nodes += box(x, y, s.comp, 'comp', i);
          nodes += box(px, ny, s.p, 'prime', i + 1);
          if (i === L - 1) nodes += box(nx, ny, s.rest, 'prime', i + 1);
        });
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = edges + nodes;
      const f = factorize(n);
      const tau = f.reduce((acc, [, e]) => acc * (e + 1), 1);
      $('ft-eq').innerHTML = isPrime(n)
        ? `<span>${n}</span> is <span class="q">prime</span>`
        : `<span>${n}</span> = <span class="q">${factorStr(f)}</span><small>τ(n) = ${tau} divisors · φ(n) = ${phi(n)}</small>`;
      $('ft-caption').innerHTML = isPrime(n)
        ? pill('prime', 'pill-ok') + esc(`No prime up to √${n} ≈ ${Math.sqrt(n).toFixed(1)} divides ${n}, so it is prime: the tree is a single leaf.`)
        : pill(`${L + 1} prime factors`, 'pill-ok') + esc(`At each level we split off the smallest prime factor (green leaf) and keep dividing the rest. The green leaves multiply to ${n}, and by the Fundamental Theorem no other collection of primes does. The divisor count is τ(n) = ${f.map(([, e]) => `(${e}+1)`).join('')} = ${tau}.`);
    }

    function renderGcd() {
      const a = intOf('ft-a', 1, 100000, 84), b = intOf('ft-b', 1, 100000, 90);
      const fa = new Map(factorize(a)), fb = new Map(factorize(b));
      const primes = Array.from(new Set([...fa.keys(), ...fb.keys()])).sort((x, y) => x - y);
      let g = 1, l = 1;
      let h = `<thead><tr><th>prime p</th><th>exp in ${a}</th><th>exp in ${b}</th><th>min → gcd</th><th>max → lcm</th></tr></thead><tbody>`;
      primes.forEach((p) => {
        const ea = fa.get(p) || 0, eb = fb.get(p) || 0, mn = Math.min(ea, eb), mx = Math.max(ea, eb);
        g *= p ** mn; l *= p ** mx;
        h += `<tr><td>${p}</td><td>${ea}</td><td>${eb}</td><td class="t">${p}${SUP(mn)}</td><td class="lcm">${p}${SUP(mx)}</td></tr>`;
      });
      h += `<tr class="active-row"><td>result</td><td>${a}</td><td>${b}</td><td class="t">${g}</td><td class="lcm">${fmt(l)}</td></tr></tbody>`;
      $('ft-table').innerHTML = primes.length ? h : '<tbody><tr><td>1 has no prime factors</td></tr></tbody>';
      $('ft-gcd-caption').innerHTML = pill(`gcd ${g} · lcm ${fmt(l)}`, 'pill-ok') +
        esc(`gcd(${a}, ${b}) = ${g} (smaller exponent of each prime), lcm(${a}, ${b}) = ${fmt(l)} (larger exponent). Check: ${g} × ${fmt(l)} = ${fmt(g * l)} = ${a} × ${b} ✓`);
    }

    $('ft-play').addEventListener('click', () => render(true));
    $('ft-n').addEventListener('input', () => render(false));
    document.querySelectorAll('#primes .preset-btn[data-n]').forEach((b) => b.addEventListener('click', () => { $('ft-n').value = b.dataset.n; render(true); }));
    $('ft-a').addEventListener('input', renderGcd);
    $('ft-b').addEventListener('input', renderGcd);
    render(true);
    renderGcd();
  }

  /* ========================================================================
     4.3 EUCLID'S ALGORITHM
     ======================================================================== */
  function euclidSteps(a, b) {
    const s = [];
    while (b !== 0) { const q = Math.floor(a / b), r = a % b; s.push({ a, b, q, r }); a = b; b = r; }
    return s;
  }

  function initEuclid() {
    const table = $('eu-table');
    if (!table) return;
    let steps = [], shown = 0, swapped = false, timer = null;
    const playBtn = $('eu-play');
    const stop = () => { if (timer) clearInterval(timer); timer = null; playBtn.textContent = '▶ Play'; playBtn.classList.remove('is-playing'); };

    function reset() {
      stop();
      let a = intOf('eu-a', 1, 99999, 252), b = intOf('eu-b', 1, 99999, 105);
      swapped = a < b;
      if (swapped) [a, b] = [b, a];
      steps = euclidSteps(a, b);
      shown = 0;
      render();
    }

    function renderTable() {
      let h = '<thead><tr><th>step</th><th>dividend</th><th></th><th>divisor</th><th></th><th>quotient</th><th></th><th>remainder</th></tr></thead><tbody>';
      for (let i = 0; i < shown; i++) {
        const s = steps[i], cur = i === shown - 1;
        const linkPrev = cur && i > 0;
        const linkNext = i === shown - 2;
        h += `<tr class="${cur ? 'cur' : ''}"><td>${i + 1}</td>` +
          `<td class="${linkPrev ? 'from-b' : ''}">${s.a}</td><td>=</td>` +
          `<td class="${linkPrev ? 'from-r' : linkNext ? 'to-a' : ''}">${s.b}</td><td>×</td>` +
          `<td class="${cur ? 'hq' : ''}">${s.q}</td><td>+</td>` +
          `<td class="${cur ? 'hr' : linkNext ? 'to-b' : ''}">${s.r}</td></tr>`;
      }
      if (shown === 0) h += '<tr><td colspan="8" class="muted">press Step to divide</td></tr>';
      table.innerHTML = h + '</tbody>';
    }

    function renderTiles() {
      const svg = $('eu-svg');
      const a = steps[0].a, b = steps[0].b;
      const unit = Math.min(440 / a, 220 / b);
      const W = a * unit + 20, H = b * unit + 20;
      let rect = { x: 0, y: 0, w: a, h: b };
      let h = `<rect class="eu-outer" x="10" y="10" width="${(a * unit).toFixed(1)}" height="${(b * unit).toFixed(1)}"/>`;
      for (let i = 0; i < shown; i++) {
        const { q, b: S } = steps[i];
        const horiz = rect.w >= rect.h;
        const cur = i === shown - 1;
        const col = PAL[i % PAL.length];
        const delay = (k) => (cur ? ` style="animation-delay:${Math.min(k * 90, 1200)}ms"` : '');
        if (q > 40) {
          const w = horiz ? q * S : S, hh = horiz ? S : q * S;
          h += `<g class="eu-sq${cur ? ' anim' : ''}" style="--c:${col}"><rect x="${(10 + rect.x * unit).toFixed(1)}" y="${(10 + rect.y * unit).toFixed(1)}" width="${(w * unit).toFixed(1)}" height="${(hh * unit).toFixed(1)}"/>` +
            `<text x="${(10 + (rect.x + w / 2) * unit).toFixed(1)}" y="${(10 + (rect.y + hh / 2) * unit + 4).toFixed(1)}">${q} squares of ${S}</text></g>`;
        } else {
          for (let k = 0; k < q; k++) {
            const x = rect.x + (horiz ? k * S : 0), y = rect.y + (horiz ? 0 : k * S);
            const side = S * unit;
            h += `<g class="eu-sq${cur ? ' anim' : ''}"${delay(k)}><rect style="--c:${col}" x="${(10 + x * unit).toFixed(1)}" y="${(10 + y * unit).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>` +
              (side > 26 ? `<text x="${(10 + (x + S / 2) * unit).toFixed(1)}" y="${(10 + (y + S / 2) * unit + 4).toFixed(1)}">${S}</text>` : '') + '</g>';
          }
        }
        rect = horiz ? { x: rect.x + q * S, y: rect.y, w: rect.w - q * S, h: rect.h } : { x: rect.x, y: rect.y + q * S, w: rect.w, h: rect.h - q * S };
      }
      if (shown > 0 && rect.w > 0 && rect.h > 0) {
        h += `<rect class="eu-left" x="${(10 + rect.x * unit).toFixed(1)}" y="${(10 + rect.y * unit).toFixed(1)}" width="${(rect.w * unit).toFixed(1)}" height="${(rect.h * unit).toFixed(1)}"/>`;
      }
      svg.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
      svg.innerHTML = h;
    }

    function render() {
      renderTable();
      renderTiles();
      const a0 = steps[0].a, b0 = steps[0].b;
      let cap;
      if (shown === 0) {
        cap = `Find gcd(${a0}, ${b0})${swapped ? ' (swapped so the larger number comes first)' : ''}. The rectangle is ${a0} × ${b0}. Press Step to cut off the biggest squares that fit.`;
        $('eu-caption').innerHTML = pill('ready') + esc(cap);
        return;
      }
      const s = steps[shown - 1];
      if (s.r > 0) {
        cap = `${s.a} = ${s.b} × ${s.q} + ${s.r}: ${s.q} square${s.q > 1 ? 's' : ''} of side ${s.b} fit, leaving a strip ${s.r} wide (amber dashes). The remainder ${s.r} becomes the next divisor, and ${s.b} becomes the next dividend: gcd(${s.a}, ${s.b}) = gcd(${s.b}, ${s.r}).`;
        $('eu-caption').innerHTML = pill(`step ${shown}`) + esc(cap);
      } else {
        cap = `${s.a} = ${s.b} × ${s.q} + 0. The remainder is 0: squares of side ${s.b} tile what is left exactly, and therefore the whole rectangle. gcd(${a0}, ${b0}) = ${s.b}, the last non-zero remainder, after ${steps.length} division${steps.length > 1 ? 's' : ''}.`;
        $('eu-caption').innerHTML = pill(`gcd = ${s.b}`, 'pill-ok') + esc(cap);
      }
    }

    const step = () => { if (shown < steps.length) { shown++; render(); } return shown < steps.length; };
    $('eu-step').addEventListener('click', () => { stop(); step(); });
    playBtn.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (shown >= steps.length) { shown = 0; render(); }
      playBtn.textContent = '❚❚ Pause';
      playBtn.classList.add('is-playing');
      timer = setInterval(() => { if (!step()) stop(); }, 1700);
    });
    $('eu-reset').addEventListener('click', reset);
    $('eu-a').addEventListener('input', reset);
    $('eu-b').addEventListener('input', reset);
    reset();
  }

  /* ========================================================================
     4.4 EXTENDED EUCLID
     ======================================================================== */
  function initExtEuclid() {
    const fwd = $('ex-forward');
    if (!fwd) return;
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    let back = [];

    function compute() {
      clearTimers();
      const a = intOf('ex-a', 1, 99999, 240), b = intOf('ex-b', 1, 99999, 46);
      const steps = euclidSteps(a, b);
      const m = steps.length;
      const g = m >= 2 ? steps[m - 2].r : b;
      const gi = m >= 2 ? m - 2 : -1;

      fwd.innerHTML = steps.map((s, i) =>
        `<div class="ex-line${i === gi ? ' gcd' : ''}"><span>${s.a} = ${s.b}·${s.q} + <b>${s.r}</b></span>` +
        (s.r > 0 ? `<span class="ex-note">→ ${s.r} = ${s.a} − ${s.q}·${s.b}</span>` : '<span class="ex-note">stop: remainder 0</span>') + '</div>').join('');

      // back-substitution lines
      back = [];
      let x, y;
      if (m === 1) {
        x = 0; y = 1;
        back.push({ html: `${g} = 0·${a} + 1·${b}`, note: `${b} divides ${a}, so the gcd is ${b} itself` });
      } else {
        let j = m - 2;
        x = 1; y = -steps[j].q;
        back.push({ html: `${g} = 1·${steps[j].a} + ${sgn(y)}·${steps[j].b}`, note: `start from line ${j + 1} (its remainder is the gcd)` });
        for (; j >= 1; j--) {
          const p = steps[j - 1];
          back.push({ html: `&nbsp;&nbsp;= ${sgn(x)}·${steps[j].a} + ${sgn(y)}·<span class="sub">(${p.a} − ${p.q}·${p.b})</span>`, note: `substitute ${p.r} = ${p.a} − ${p.q}·${p.b} from line ${j}` });
          const nx = y, ny = x - y * p.q;
          back.push({ html: `&nbsp;&nbsp;= <b>${sgn(nx)}</b>·${p.a} + <b>${sgn(ny)}</b>·${p.b}`, note: 'collect the terms' });
          x = nx; y = ny;
        }
      }
      $('ex-back').innerHTML = '<div class="ex-line muted">press "Back-substitute"</div>';

      // tabular method
      const rows = [{ r: a, q: '', s: 1, t: 0 }, { r: b, q: '', s: 0, t: 1 }];
      while (rows[rows.length - 1].r !== 0) {
        const p2 = rows[rows.length - 2], p1 = rows[rows.length - 1];
        const q = Math.floor(p2.r / p1.r);
        rows.push({ r: p2.r - q * p1.r, q, s: p2.s - q * p1.s, t: p2.t - q * p1.t });
      }
      let th = '<thead><tr><th>i</th><th>qᵢ</th><th>rᵢ</th><th>sᵢ</th><th>tᵢ</th><th>check a·s + b·t</th></tr></thead><tbody>';
      rows.forEach((rw, i) => {
        const isG = rw.r === g && rows[i + 1] && rows[i + 1].r === 0;
        th += `<tr class="${isG ? 'active-row' : ''}"><td>${i}</td><td>${rw.q}</td><td>${rw.r}</td><td>${rw.s}</td><td>${rw.t}</td><td class="${isG ? 't' : ''}">${a}·${sgn(rw.s)} + ${b}·${sgn(rw.t)} = ${a * rw.s + b * rw.t}</td></tr>`;
      });
      $('ex-table').innerHTML = th + '</tbody>';

      const chip = (k, v) => `<div class="stat-chip"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`;
      let chips = chip('gcd(a, b)', String(g)) + chip('x', String(x)) + chip('y', String(y)) + chip('check', `${a}·${sgn(x)} + ${b}·${sgn(y)} = ${a * x + b * y}`);
      if (g === 1) chips += chip(`${a}⁻¹ mod ${b}`, String(mod(x, b))) + chip(`${b}⁻¹ mod ${a}`, String(mod(y, a)));
      $('ex-result').innerHTML = chips;
      $('ex-caption').innerHTML = pill(`${a}·${sgn(x)} + ${b}·${sgn(y)} = ${g}`, 'pill-ok') +
        esc(`Bézout coefficients: x = ${x}, y = ${y}. ` + (g === 1
          ? `Because gcd = 1, reducing mod ${b} gives ${a}·${mod(x, b)} ≡ 1 (mod ${b}), so ${mod(x, b)} is the inverse of ${a} modulo ${b}.`
          : `gcd = ${g} ≠ 1, so ${a} has no inverse modulo ${b}.`));
      return { x, y, g };
    }

    function showBack(all) {
      clearTimers();
      const box = $('ex-back');
      box.innerHTML = '';
      back.forEach((ln, i) => {
        const add = () => {
          box.insertAdjacentHTML('beforeend', `<div class="ex-line anim${i === back.length - 1 ? ' gcd' : ''}"><span>${ln.html}</span><span class="ex-note">${esc(ln.note)}</span></div>`);
        };
        if (all) add(); else timers.push(setTimeout(add, i * 1000));
      });
    }

    $('ex-play').addEventListener('click', () => showBack(false));
    $('ex-all').addEventListener('click', () => showBack(true));
    $('ex-a').addEventListener('input', compute);
    $('ex-b').addEventListener('input', compute);
    compute();
  }

  /* ========================================================================
     4.5 MODULAR CLOCK
     ======================================================================== */
  function initClock() {
    const svg = $('mc-svg');
    if (!svg) return;
    let op = '+', classes = false, token = 0, n = 12;
    const C = { x: 200, y: 172 }, R = 118, TR = 92;
    const ang = (k) => -Math.PI / 2 + (2 * Math.PI * k) / n;
    const pt = (k, r) => ({ x: C.x + r * Math.cos(ang(k)), y: C.y + r * Math.sin(ang(k)) });
    const opSym = { '+': '+', '-': '−', '*': '×' };

    function build() {
      token++;
      n = intOf('mc-n', 2, 24, 12);
      let h = `<circle class="mc-ring" cx="${C.x}" cy="${C.y}" r="${R}"/><circle class="mc-track" cx="${C.x}" cy="${C.y}" r="${TR}"/><g id="mc-trail"></g>`;
      for (let k = 0; k < n; k++) {
        const p = pt(k, R), q = pt(k, TR);
        h += `<line class="mc-tick" x1="${q.x.toFixed(1)}" y1="${q.y.toFixed(1)}" x2="${pt(k, TR + 8).x.toFixed(1)}" y2="${pt(k, TR + 8).y.toFixed(1)}"/>`;
        h += `<g class="mc-num${k === 0 ? ' zero' : ''}" id="mcn-${k}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13"/><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}">${k}</text></g>`;
        if (classes && n <= 12) {
          const c = pt(k, R + 30);
          h += `<text class="mc-class" x="${c.x.toFixed(1)}" y="${(c.y + 3).toFixed(1)}">${k - n},${k + n},${k + 2 * n}</text>`;
        }
      }
      h += `<g id="mc-ptr" class="mc-ptr"><circle r="7"/></g>`;
      h += `<text class="mc-c1" id="mc-c1" x="${C.x}" y="${C.y - 14}"></text><text class="mc-c2" id="mc-c2" x="${C.x}" y="${C.y + 12}"></text><text class="mc-c3" id="mc-c3" x="${C.x}" y="${C.y + 32}"></text>`;
      svg.setAttribute('viewBox', classes && n <= 12 ? '-30 -20 460 384' : '0 0 400 340');
      svg.innerHTML = h;
      const a = intOf('mc-a', 0, 99, 9);
      setPtr(mod(a, n), true);
      $('mc-c1').textContent = `${a}`;
      $('mc-c2').textContent = `≡ ${mod(a, n)} (mod ${n})`;
      $('mc-c3').textContent = '';
      $('mc-caption').innerHTML = pill(`mod ${n}`) + esc(`The clock has ${n} positions, 0 to ${n - 1}. The pointer starts at ${a} mod ${n} = ${mod(a, n)}. Press Animate to compute ${a} ${opSym[op]} ${intOf('mc-b', 0, 99, 5)} on the clock.` +
        (classes ? (n <= 12 ? ' Grey labels show other members of each congruence class: all the numbers that land on that position.' : ' (Class labels are shown for n ≤ 12.)') : ''));
    }
    function setPtr(k, instant) {
      const ptr = $('mc-ptr');
      const p = pt(k, TR);
      if (instant) ptr.style.transition = 'none';
      ptr.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      if (instant) { void ptr.getBoundingClientRect(); ptr.style.transition = ''; }
      svg.querySelectorAll('.mc-num.cur').forEach((e) => e.classList.remove('cur'));
      const num = $(`mcn-${k}`);
      if (num) num.classList.add('cur');
    }
    function arc(from, steps, cls) {
      const trail = $('mc-trail');
      const s = ((steps % n) + n) % n;
      if (steps !== 0 && s === 0) {
        trail.insertAdjacentHTML('beforeend', `<circle class="mc-arc ${cls}" cx="${C.x}" cy="${C.y}" r="${TR}" pathLength="100"/>`);
        return;
      }
      const dir = steps >= 0 ? 1 : 0;
      const span = steps >= 0 ? s : n - s;
      const to = mod(from + steps, n);
      const p1 = pt(from, TR), p2 = pt(to, TR);
      const large = (span / n) > 0.5 ? 1 : 0;
      trail.insertAdjacentHTML('beforeend', `<path class="mc-arc ${cls}" pathLength="100" d="M${p1.x.toFixed(1)},${p1.y.toFixed(1)} A${TR},${TR} 0 ${large} ${dir} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}"/>`);
    }
    function flashZero() { const z = $('mcn-0'); if (!z) return; z.classList.remove('flash'); void z.getBoundingClientRect(); z.classList.add('flash'); }

    async function play() {
      build();
      const my = ++token;
      const a = intOf('mc-a', 0, 99, 9), b = intOf('mc-b', 0, 99, 5);
      let pos, val, wraps = 0;
      const c1 = $('mc-c1'), c2 = $('mc-c2'), c3 = $('mc-c3');
      if (op === '*') { pos = 0; val = 0; } else { pos = mod(a, n); val = a; }
      setPtr(pos, true);
      c1.textContent = op === '*' ? `${a} × ${b}` : `${a} ${opSym[op]} ${b}`;
      if (op === '*') {
        const dt = clamp(Math.round(3000 / Math.max(b, 1)), 160, 650);
        for (let i = 1; i <= b; i++) {
          await sleep(dt);
          if (my !== token) return;
          const nv = val + a;
          const crossed = Math.floor(nv / n) - Math.floor(val / n);
          if (crossed > 0) { wraps += crossed; flashZero(); }
          arc(pos, a, i % 2 ? 'odd' : 'even');
          pos = mod(nv, n); val = nv;
          setPtr(pos);
          c2.textContent = `${i} jump${i > 1 ? 's' : ''} of ${a} → ${val}`;
          c3.textContent = `wrapped ×${wraps}`;
        }
      } else {
        const d = op === '+' ? 1 : -1;
        const dt = clamp(Math.round(2400 / Math.max(b, 1)), 50, 260);
        for (let i = 1; i <= b; i++) {
          await sleep(dt);
          if (my !== token) return;
          arc(pos, d, 'step');
          const np = mod(pos + d, n);
          if ((d === 1 && np === 0) || (d === -1 && pos === 0)) { wraps++; flashZero(); }
          pos = np; val += d;
          setPtr(pos);
          c2.textContent = `= ${val}`;
          c3.textContent = `wrapped ×${wraps}`;
        }
      }
      if (my !== token) return;
      const res = mod(val, n);
      c2.textContent = `= ${val} ≡ ${res}`;
      c3.textContent = `(mod ${n}) · wrapped ×${wraps}`;
      const k = Math.floor(val / n);
      $('mc-caption').innerHTML = pill(`${a} ${opSym[op]} ${b} ≡ ${res} (mod ${n})`, 'pill-ok') +
        esc(`${a} ${opSym[op]} ${b} = ${val} = ${n}·${sgn(k)} + ${res}, so the answer mod ${n} is ${res}. The pointer crossed 0 ${wraps} time${wraps === 1 ? '' : 's'}; each crossing is a full multiple of ${n} that "disappears".` +
          (op === '*' ? ` Multiplication is repeated addition: ${b} jumps of ${a} starting at 0.` : ''));
    }

    wireSeg($('mc-op'), 'op', (o) => { op = o; build(); });
    $('mc-play').addEventListener('click', play);
    $('mc-classes').addEventListener('click', () => {
      classes = !classes;
      $('mc-classes').classList.toggle('on', classes);
      $('mc-classes').querySelector('.switch-val').textContent = classes ? 'ON' : 'OFF';
      build();
    });
    ['mc-a', 'mc-b', 'mc-n'].forEach((id) => $(id).addEventListener('input', build));
    build();
  }

  /* ========================================================================
     4.6 MODULAR INVERSE TABLE + LINEAR CONGRUENCE
     ======================================================================== */
  function initInverse() {
    const table = $('iv-table');
    if (!table) return;
    let n = 12;

    function render(sel) {
      n = intOf('iv-n', 2, 16, 12);
      let h = '<thead><tr><th>×</th>' + range(n - 1).map((x) => `<th>${x + 1}</th>`).join('') + '<th>inverse</th></tr></thead><tbody>';
      for (let a = 1; a < n; a++) {
        const inv = modInv(a, n);
        const rowCls = `${inv === null ? 'noinv' : ''}${sel === a ? ' sel' : ''}`;
        h += `<tr class="${rowCls}" data-a="${a}"><th>${a}</th>`;
        for (let x = 1; x < n; x++) {
          const v = (a * x) % n;
          const cls = v === 1 ? 'one' : v === 0 ? 'zero' : '';
          h += `<td class="${cls}${sel === a && x === inv ? ' hit' : ''}">${v}</td>`;
        }
        h += `<td class="inv">${inv === null ? '✗' : inv}</td></tr>`;
      }
      table.innerHTML = h + '</tbody>';
      if (sel === undefined) {
        const count = range(n - 1).filter((i) => gcd(i + 1, n) === 1).length;
        $('iv-caption').innerHTML = pill(`φ(${n}) = ${count}`) + esc(`${count} rows contain a 1 (green): exactly the a with gcd(a, ${n}) = 1. Faded rows never reach 1, so those numbers have no inverse mod ${n}. ${isPrime(n) ? `${n} is prime, so every row has an inverse.` : ''} Click a row.`);
        return;
      }
      const inv = modInv(sel, n);
      if (inv !== null) {
        $('iv-caption').innerHTML = pill(`${sel}⁻¹ ≡ ${inv} (mod ${n})`, 'pill-ok') + esc(`${sel} × ${inv} = ${sel * inv} = ${n}·${Math.floor((sel * inv) / n)} + 1 ≡ 1 (mod ${n}). Since gcd(${sel}, ${n}) = 1, every value 1 … ${n - 1} appears in this row exactly once.`);
      } else {
        const g = gcd(sel, n);
        const vals = Array.from(new Set(range(n - 1).map((x) => (sel * (x + 1)) % n))).sort((p, q) => p - q);
        $('iv-caption').innerHTML = pill(`no inverse`, 'pill-bad') + esc(`gcd(${sel}, ${n}) = ${g} ≠ 1. Every product ${sel}·x is a multiple of ${g}, so the row only takes the values {${vals.join(', ')}}, which never includes 1. ${sel} has no inverse mod ${n}.`);
      }
    }
    table.addEventListener('click', (e) => {
      const tr = e.target.closest('tbody tr');
      if (tr) render(Number(tr.dataset.a));
    });
    $('iv-n').addEventListener('input', () => render());
    document.querySelectorAll('#inverse .preset-btn[data-n]').forEach((b) => b.addEventListener('click', () => { $('iv-n').value = b.dataset.n; render(); }));
    render();

    function solve() {
      const a = intOf('lc-a', 1, 9999, 6), b = intOf('lc-b', 0, 9999, 4), m = intOf('lc-m', 2, 9999, 10);
      const g = gcd(a, m);
      const L = [];
      L.push([`Solve ${a}x ≡ ${b} (mod ${m})`, '']);
      L.push([`g = gcd(${a}, ${m}) = ${g}`, 'Euclid']);
      if (b % g !== 0) {
        L.push([`${g} ∤ ${b}  ⇒  NO solution`, `${a}x − ${m}k is always a multiple of ${g}, but ${b} is not`, 'bad']);
      } else {
        const a1 = a / g, b1 = b / g, m1 = m / g;
        if (g > 1) L.push([`divide by ${g}:  ${a1}x ≡ ${b1} (mod ${m1})`, 'reduce']);
        const inv = modInv(a1, m1);
        L.push([`${a1}⁻¹ mod ${m1} = ${m1 === 1 ? 0 : inv}`, 'Extended Euclid']);
        const x0 = m1 === 1 ? 0 : mod(b1 * inv, m1);
        L.push([`x₀ = ${b1} · ${m1 === 1 ? 0 : inv} mod ${m1} = ${x0}`, 'multiply both sides by the inverse']);
        const sols = range(g).map((k) => x0 + k * m1);
        L.push([`x ≡ ${sols.slice(0, 12).join(', ')}${g > 12 ? ', …' : ''}  (mod ${m})`, `${g} solution${g > 1 ? 's' : ''} modulo ${m}`, 'gcd']);
        L.push([`check: ${a}·${sols[0]} = ${a * sols[0]} ≡ ${mod(a * sols[0], m)} (mod ${m}) ✓`, '']);
      }
      $('lc-out').innerHTML = L.map(([t, note, cls]) => `<div class="ex-line ${cls || ''}"><span>${esc(t)}</span><span class="ex-note">${esc(note)}</span></div>`).join('');
    }
    ['lc-a', 'lc-b', 'lc-m'].forEach((id) => $(id).addEventListener('input', solve));
    solve();
  }

  /* ========================================================================
     4.7 CHINESE REMAINDER THEOREM
     ======================================================================== */
  function initCRT() {
    const grid = $('cr-grid');
    if (!grid) return;
    const COLS = ['#8b7cf6', '#fbbf24', '#60a5fa'];
    let use3 = true, timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    function read() {
      const eqs = [];
      [1, 2, 3].forEach((i) => {
        if (i === 3 && !use3) return;
        const m = intOf(`cr-m${i}`, 2, 99, 3);
        const a = mod(intOf(`cr-a${i}`, 0, 999, 0), m);
        eqs.push({ a, m });
      });
      const M = eqs.reduce((p, e) => p * e.m, 1);
      let badPair = null;
      for (let i = 0; i < eqs.length && !badPair; i++) for (let j = i + 1; j < eqs.length; j++) if (gcd(eqs[i].m, eqs[j].m) !== 1) { badPair = [eqs[i].m, eqs[j].m]; break; }
      return { eqs, M, badPair };
    }

    function setup() {
      clearTimers();
      const { eqs, M, badPair } = read();
      const err = $('cr-error');
      err.textContent = badPair ? `gcd(${badPair[0]}, ${badPair[1]}) = ${gcd(badPair[0], badPair[1])} ≠ 1: the moduli are not pairwise coprime, so CRT's guarantee does not apply (there may be no solution, or several).` : '';
      if (M > 420) {
        grid.innerHTML = '';
        err.textContent = `M = ${M} is too large for the grid (keep M ≤ 420).`;
      } else {
        grid.innerHTML = range(M).map((v) => `<div class="crt-cell" id="crc-${v}"><span class="v">${v}</span><span class="dots"></span></div>`).join('');
      }
      // construction table
      if (!badPair) {
        let sum = 0;
        let h = '<thead><tr><th>i</th><th>aᵢ</th><th>mᵢ</th><th>Mᵢ = M/mᵢ</th><th>yᵢ = Mᵢ⁻¹ mod mᵢ</th><th>aᵢ·Mᵢ·yᵢ</th></tr></thead><tbody>';
        eqs.forEach((e, i) => {
          const Mi = M / e.m, yi = modInv(Mi, e.m), term = e.a * Mi * yi;
          sum += term;
          h += `<tr><td style="color:${COLS[i]}">${i + 1}</td><td>${e.a}</td><td>${e.m}</td><td>${Mi}</td><td>${yi}  <small>(${Mi}·${yi} = ${Mi * yi} ≡ 1)</small></td><td>${term}</td></tr>`;
        });
        h += `<tr class="active-row"><td colspan="5">x = Σ = ${sum} ≡ ${mod(sum, M)} (mod ${M})</td><td class="t">${mod(sum, M)}</td></tr></tbody>`;
        $('cr-table').innerHTML = h;
      } else {
        $('cr-table').innerHTML = '<tbody><tr><td class="muted">The construction formula needs pairwise coprime moduli (each Mᵢ must have an inverse mod mᵢ).</td></tr></tbody>';
      }
      $('cr-caption').innerHTML = pill(`M = ${M}`) + esc(`Press "Mark solutions": each congruence will drop a coloured dot on every number it accepts, from 0 to M − 1 = ${M - 1}.`);
      return { eqs, M, badPair };
    }

    function play() {
      const { eqs, M, badPair } = setup();
      if (M > 420) return;
      let t = 0;
      const count = Array(M).fill(0);
      eqs.forEach((e, i) => {
        const hits = [];
        for (let v = e.a; v < M; v += e.m) hits.push(v);
        timers.push(setTimeout(() => {
          $('cr-caption').innerHTML = pill(`x ≡ ${e.a} (mod ${e.m})`) + esc(`Every ${e.m}-th number starting at ${e.a}: ${hits.slice(0, 10).join(', ')}${hits.length > 10 ? ', …' : ''} (${hits.length} numbers).`);
        }, t));
        const dt = clamp(Math.round(1600 / hits.length), 12, 90);
        hits.forEach((v, k) => {
          timers.push(setTimeout(() => {
            count[v]++;
            $(`crc-${v}`).querySelector('.dots').insertAdjacentHTML('beforeend', `<i style="background:${COLS[i]}"></i>`);
          }, t + k * dt));
        });
        t += hits.length * dt + 500;
        const need = i + 1;
        timers.push(setTimeout(() => {
          grid.querySelectorAll('.crt-cell').forEach((c, v) => c.classList.toggle('cand', count[v] === need));
          if (need < eqs.length) {
            const c = range(M).filter((v) => count[v] === need);
            $('cr-caption').innerHTML = pill(`${c.length} candidates`) + esc(`Numbers satisfying the first ${need} congruence${need > 1 ? 's' : ''}: ${c.slice(0, 12).join(', ')}${c.length > 12 ? ', …' : ''}. These candidates repeat every ${eqs.slice(0, need).reduce((p, e2) => p * e2.m, 1)}.`);
          }
        }, t));
        t += 700;
      });
      timers.push(setTimeout(() => {
        const sols = range(M).filter((v) => count[v] === eqs.length);
        sols.forEach((v) => $(`crc-${v}`).classList.add('sol'));
        if (!badPair && sols.length === 1) {
          const s = sols[0];
          $('cr-caption').innerHTML = pill(`x ≡ ${s} (mod ${M})`, 'pill-ok') + esc(`${s} is the ONLY number below ${M} carrying every dot. Check: ${eqs.map((e) => `${s} mod ${e.m} = ${e.a}`).join(', ')} ✓. All solutions: ${s}, ${s + M}, ${s + 2 * M}, … The construction table below gives the same answer without searching.`);
        } else if (sols.length) {
          $('cr-caption').innerHTML = pill(`${sols.length} solutions`, 'pill-bad') + esc(`The moduli are not coprime: solutions ${sols.join(', ')} exist, but the answer is not unique modulo ${M}.`);
        } else {
          $('cr-caption').innerHTML = pill('no solution', 'pill-bad') + esc('No number satisfies every congruence: with non-coprime moduli the conditions can contradict each other.');
        }
      }, t));
    }

    const PRESETS = {
      sun: [[2, 3], [3, 5], [2, 7], true],
      two: [[1, 4], [3, 9], [0, 7], false],
      bad: [[1, 4], [3, 6], [0, 7], false],
    };
    document.querySelectorAll('#crt .preset-btn[data-p]').forEach((b) => b.addEventListener('click', () => {
      const p = PRESETS[b.dataset.p];
      [0, 1, 2].forEach((i) => { $(`cr-a${i + 1}`).value = p[i][0]; $(`cr-m${i + 1}`).value = p[i][1]; });
      use3 = p[3];
      syncUse3();
      play();
    }));
    function syncUse3() {
      const btn = $('cr-use3');
      btn.classList.toggle('on', use3);
      btn.querySelector('.switch-val').textContent = use3 ? 'ON' : 'OFF';
      btn.closest('.crt-row').classList.toggle('off', !use3);
    }
    $('cr-use3').addEventListener('click', () => { use3 = !use3; syncUse3(); setup(); });
    $('cr-play').addEventListener('click', play);
    ['cr-a1', 'cr-m1', 'cr-a2', 'cr-m2', 'cr-a3', 'cr-m3'].forEach((id) => $(id).addEventListener('input', setup));
    syncUse3();
    setup();
  }

  /* ========================================================================
     4.8 FERMAT & EULER
     ======================================================================== */
  function initFermat() {
    const strip = $('fe-strip');
    if (!strip) return;
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    function readE() {
      const raw = $('fe-e').value.replace(/[^0-9]/g, '').slice(0, 30);
      return raw ? BigInt(raw) : 100n;
    }

    function compute() {
      const a = intOf('fe-a', 1, 999, 3), n = intOf('fe-n', 2, 999, 7), E = readE();
      const g = gcd(a, n), ph = phi(n), prime = isPrime(n);
      const pw = [];
      let cur = 1, ord = null;
      for (let k = 1; k <= Math.max(ph, 1) && k <= 1000; k++) { cur = (cur * a) % n; pw.push(cur); if (cur === 1 && ord === null) ord = k; }
      const L = Math.min(30, ord ? Math.max(2 * ord, Math.min(ph, 28)) + 1 : 14);
      const seq = [];
      cur = 1;
      for (let k = 1; k <= L; k++) { cur = (cur * a) % n; seq.push(cur); }
      return { a, n, E, g, ph, prime, ord, seq };
    }

    function staticParts(S) {
      const { a, n, E, g, ph, prime, ord } = S;
      const lines = [];
      const fast = modPowBig(a, E, n);
      if (g !== 1) {
        lines.push([`gcd(${a}, ${n}) = ${g} ≠ 1`, 'Euler / Fermat do not apply', 'bad']);
        lines.push([`powers of ${a} are always multiples of ${g} mod ${n}, so they never return to 1`, '']);
        lines.push([`${a}^${E} mod ${n} = ${fast}`, 'computed by fast exponentiation', 'gcd']);
      } else {
        lines.push([`φ(${n}) = ${ph}`, prime ? `${n} is prime, so φ = n − 1 (Fermat)` : `${n} = ${factorStr(factorize(n))}`]);
        lines.push([`${a}^${ph} ≡ 1 (mod ${n})`, prime ? "Fermat's little theorem" : "Euler's theorem"]);
        const P = BigInt(ph), k = E / P, r = E % P;
        lines.push([`E = ${E} = ${ph}·${k} + ${r}`, 'divide the exponent by φ(n)']);
        const small = modPowBig(a, r, n);
        lines.push([`${a}^${E} = (${a}^${ph})^${k} · ${a}^${r} ≡ 1 · ${a}^${r} ≡ ${small} (mod ${n})`, 'only E mod φ(n) matters', 'gcd']);
        if (ord && ord < ph) lines.push([`the cycle actually repeats every ord = ${ord} steps (and ${ord} divides ${ph})`, 'order of a']);
      }
      $('fe-reduce').innerHTML = lines.map(([t, note, cls]) => `<div class="ex-line ${cls || ''}"><span>${esc(t)}</span><span class="ex-note">${esc(note)}</span></div>`).join('');

      // fast exponentiation table
      let h = '<thead><tr><th>bit i</th><th>2ⁱ</th><th>bit of E</th><th>a^(2ⁱ) mod n</th><th>running result</th></tr></thead><tbody>';
      let e = E, sq = a % n, res = 1, i = 0;
      while (e > 0n && i < 64) {
        const bit = Number(e & 1n);
        if (bit) res = (res * sq) % n;
        h += `<tr class="${bit ? 'active-row' : ''}"><td>${i}</td><td>${i < 53 ? fmt(2 ** i) : `2^${i}`}</td><td>${bit}</td><td>${sq}</td><td class="${bit ? 't' : ''}">${bit ? res : '—'}</td></tr>`;
        sq = (sq * sq) % n; e >>= 1n; i++;
      }
      h += `<tr><td colspan="4">${a}^${E} mod ${n}</td><td class="t">${fast}</td></tr></tbody>`;
      $('fe-fast').innerHTML = h;
      return fast;
    }

    function play(animate) {
      clearTimers();
      const S = compute();
      const { a, n, seq, ph, prime, g, ord, E } = S;
      const fast = staticParts(S);
      strip.innerHTML = seq.map((v, i) => {
        const k = i + 1;
        let cls = v === 1 ? 'one' : '';
        if (g === 1 && k === ph) cls += prime ? ' fermat' : ' euler';
        return `<div class="fe-cell ${cls}${animate ? ' hidden' : ''}" id="fec-${k}"><span class="k">${a}${SUP(k)}</span><span class="v">${v}</span>${g === 1 && k === ph ? `<span class="tag">${prime ? 'Fermat' : 'Euler'}</span>` : ''}</div>`;
      }).join('<span class="fe-arrow">×' + a + '</span>');
      const finalCap = () => {
        $('fe-caption').innerHTML = (g === 1
          ? pill(`ord = ${ord}`, 'pill-ok') + esc(`The powers of ${a} mod ${n} cycle with period ${ord}: green cells are 1, so the pattern restarts there. ${prime ? `Fermat: ${a}^${n - 1} ≡ 1 (mod ${n}).` : `Euler: ${a}^φ(${n}) = ${a}^${ph} ≡ 1 (mod ${n}).`} That is why ${a}^${E} reduces to ${fast}.`)
          : pill('gcd ≠ 1', 'pill-bad') + esc(`gcd(${a}, ${n}) = ${g}, so the powers never hit 1: they get stuck cycling among multiples of ${g}. Euler's theorem needs gcd(a, n) = 1.`));
      };
      if (!animate) { finalCap(); return; }
      seq.forEach((v, i) => {
        timers.push(setTimeout(() => {
          const el = $(`fec-${i + 1}`);
          el.classList.remove('hidden');
          el.classList.add('pop');
          const prev = i === 0 ? 1 : seq[i - 1];
          $('fe-caption').innerHTML = pill(`${a}${SUP(i + 1)} mod ${n}`) + esc(`${a}^${i + 1} ≡ ${prev} × ${a} = ${prev * a} ≡ ${v} (mod ${n}). Reduce after every multiplication, so the numbers never grow.`);
        }, i * 320));
      });
      timers.push(setTimeout(finalCap, seq.length * 320 + 200));
    }

    $('fe-play').addEventListener('click', () => play(true));
    ['fe-a', 'fe-n', 'fe-e'].forEach((id) => $(id).addEventListener('input', () => play(false)));
    document.querySelectorAll('#fermat .preset-btn[data-p]').forEach((b) => b.addEventListener('click', () => {
      const [a, n, e] = b.dataset.p.split(',');
      $('fe-a').value = a; $('fe-n').value = n; $('fe-e').value = e;
      play(true);
    }));
    play(false);
  }

  /* ========================================================================
     4.9 RSA
     ======================================================================== */
  function initRSA() {
    const ps = $('rs-p');
    if (!ps) return;
    const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
    ps.innerHTML = PRIMES.map((p) => `<option value="${p}"${p === 17 ? ' selected' : ''}>${p}</option>`).join('');
    $('rs-q').innerHTML = PRIMES.map((p) => `<option value="${p}"${p === 23 ? ' selected' : ''}>${p}</option>`).join('');
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    function keys() {
      const p = Number(ps.value), q = Number($('rs-q').value);
      if (p === q) return { err: 'p and q must be different primes (otherwise n = p² is trivial to factor).' };
      const n = p * q, ph = (p - 1) * (q - 1);
      let e = intOf('rs-e', 3, 9999, 7), adjusted = false;
      if (e >= ph || gcd(e, ph) !== 1) {
        adjusted = true;
        e = 3;
        while (gcd(e, ph) !== 1) e += 2;
      }
      const d = modInv(e, ph);
      return { p, q, n, ph, e, d, adjusted };
    }

    function render(animate) {
      clearTimers();
      const K = keys();
      if (K.err) {
        $('rs-keys').innerHTML = `<div class="ex-line bad"><span>${esc(K.err)}</span></div>`;
        $('rs-chips').innerHTML = '';
        $('rs-table').innerHTML = '';
        $('rs-caption').innerHTML = pill('choose again', 'pill-bad');
        return;
      }
      const { p, q, n, ph, e, d, adjusted } = K;
      const k = (e * d - 1) / ph;
      const L = [
        [`1 · n = p·q = ${p}·${q} = ${n}`, 'public modulus'],
        [`2 · φ(n) = (p−1)(q−1) = ${p - 1}·${q - 1} = ${ph}`, 'kept secret'],
        [`3 · e = ${e}, gcd(${e}, ${ph}) = 1 ✓`, adjusted ? 'your e was not coprime to φ(n), so it was adjusted' : 'public exponent'],
        [`4 · d = ${e}⁻¹ mod ${ph} = ${d},  since ${e}·${d} = ${e * d} = ${k}·${ph} + 1`, 'Extended Euclid (4.4)', 'gcd'],
      ];
      $('rs-keys').innerHTML = L.map(([t, note, cls]) => `<div class="ex-line ${cls || ''}"><span>${esc(t)}</span><span class="ex-note">${esc(note)}</span></div>`).join('');
      const chip = (kk, v) => `<div class="stat-chip"><span class="k">${kk}</span><span class="v">${esc(v)}</span></div>`;
      $('rs-chips').innerHTML = chip('public key (e, n)', `(${e}, ${n})`) + chip('private key (d, n)', `(${d}, ${n})`) + chip('secret φ(n)', String(ph));

      const msg = $('rs-msg').value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12) || 'HI';
      const rows = msg.split('').map((ch) => {
        const m = ch.charCodeAt(0) - 64;
        const c = modPowBig(m, e, n);
        const back = modPowBig(c, d, n);
        return { ch, m, c, back, out: String.fromCharCode(64 + back) };
      });
      let h = '<thead><tr><th>letter</th><th>m (A=1…Z=26)</th><th>c = m^e mod n</th><th>c^d mod n</th><th>decrypted</th></tr></thead><tbody>';
      rows.forEach((r, i) => {
        h += `<tr id="rsr-${i}" class="${animate ? 'pending' : ''}"><td>${r.ch}</td><td>${r.m}</td><td class="cipher">${r.m}^${e} mod ${n} = <b>${r.c}</b></td><td>${r.c}^${d} mod ${n} = ${r.back}</td><td class="t">${r.out}</td></tr>`;
      });
      $('rs-table').innerHTML = h + '</tbody>';
      const cipher = rows.map((r) => r.c).join(' ');
      const final = () => {
        $('rs-caption').innerHTML = pill(`ciphertext: ${cipher}`, 'pill-ok') + esc(`Anyone can encrypt "${msg}" with the public key (${e}, ${n}). Only the holder of d = ${d} can decrypt it, and finding d requires factoring ${n} = ${p} × ${q}. That is easy here, but impossible for 600-digit numbers.`);
      };
      if (!animate) { final(); return; }
      rows.forEach((r, i) => {
        timers.push(setTimeout(() => {
          const tr = $(`rsr-${i}`);
          tr.classList.remove('pending');
          tr.classList.add('enc');
          $('rs-caption').innerHTML = pill(`${r.ch} → ${r.c}`) + esc(`Encrypt: ${r.ch} = ${r.m} → ${r.m}^${e} mod ${n} = ${r.c}.`);
        }, i * 1300));
        timers.push(setTimeout(() => {
          const tr = $(`rsr-${i}`);
          tr.classList.add('dec');
          $('rs-caption').innerHTML = pill(`${r.c} → ${r.out}`, 'pill-ok') + esc(`Decrypt: ${r.c}^${d} mod ${n} = ${r.back} = "${r.out}" ✓ (Euler's theorem guarantees m^(ed) ≡ m).`);
        }, i * 1300 + 650));
      });
      timers.push(setTimeout(final, rows.length * 1300 + 200));
    }

    $('rs-play').addEventListener('click', () => render(true));
    ['rs-p', 'rs-q'].forEach((id) => $(id).addEventListener('change', () => render(false)));
    ['rs-e', 'rs-msg'].forEach((id) => $(id).addEventListener('input', () => render(false)));
    render(false);
  }

  /* ========================================================================
     INIT
     ======================================================================== */
  [initTopicNav, initDivision, initFactor, initEuclid, initExtEuclid, initClock,
    initInverse, initCRT, initFermat, initRSA].forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[MathVerse] ${fn.name} failed:`, err); }
  });
})();
