/**
 * ==========================================================================
 * MATHVERSE — CORE COMPUTATIONAL ENGINE
 * ==========================================================================
 * Client-side discrete mathematics algorithms:
 * 1. Set Theory Module (Operations, Venn SVG mapping, Power Sets, Laws)
 * 2. Relations & Functions Module (8 Property Verifications, Matrix, POSET)
 * 3. Counting Principles Module (nPr, nCr, Pascal Pyramid, Binomial, PHP)
 *
 * Modular architecture designed for seamless extension (e.g., Graph Theory,
 * Modular Arithmetic, Trees).
 */

'use strict';

/** Escapes user-typed text before it is inserted with innerHTML */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ==========================================================================
   GLOBAL NAVIGATION & TAB SWITCHING
   ========================================================================== */

function switchDemoTab(tabName) {
  const tabs = ['set-theory', 'relations', 'counting'];
  
  tabs.forEach(tab => {
    const pane = document.getElementById(`tab-${tab}`);
    const btn = document.getElementById(`tab-btn-${tab.split('-')[0]}`);
    
    if (tab === tabName) {
      if (pane) pane.classList.add('active');
      if (btn) {
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
      }
    } else {
      if (pane) pane.classList.remove('active');
      if (btn) {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
      }
    }
  });

  // Re-trigger layout calculations if needed
  if (tabName === 'counting') {
    renderPascalTriangle();
  }
}

/* ==========================================================================
   MODULE 1: SET THEORY ENGINE
   ========================================================================== */

// Current active set operation
let activeSetOp = 'union';

/**
 * Parses user input into a unique, sorted array of elements.
 * Handles comma-separated items, ignores braces, trims whitespace.
 */
function parseSet(inputStr) {
  if (!inputStr || typeof inputStr !== 'string') return [];
  
  // Clean surrounding braces and brackets
  const cleaned = inputStr.replace(/[{}[\]]/g, '').trim();
  if (cleaned.length === 0) return [];

  // Support both comma-separated and space-separated tokens
  let rawTokens = [];
  if (cleaned.includes(',')) {
    rawTokens = cleaned.split(',').map(t => t.trim()).filter(t => t.length > 0);
  } else {
    rawTokens = cleaned.split(/\s+/).map(t => t.trim()).filter(t => t.length > 0);
  }
  
  // Deduplicate and normalize
  const uniqueSet = new Set();
  rawTokens.forEach(token => {
    uniqueSet.add(token);
  });

  const array = Array.from(uniqueSet);

  // Sort logically: numeric sort if all tokens are numbers, else lexicographical
  const allNumeric = array.every(item => !isNaN(Number(item)) && item !== '');
  if (allNumeric) {
    return array.sort((a, b) => Number(a) - Number(b));
  } else {
    return array.sort((a, b) => String(a).localeCompare(String(b)));
  }
}

/** Formats a JS array into mathematical set notation { 1, 2, 3 } */
function formatSet(arr) {
  if (!arr || arr.length === 0) return '∅ (Empty Set)';
  return `{ ${arr.join(', ')} }`;
}

/** Set Operations */
const SetOps = {
  union: (A, B) => {
    const res = new Set([...A, ...B]);
    return Array.from(res).sort((a, b) => (!isNaN(a) && !isNaN(b) ? Number(a) - Number(b) : a.localeCompare(b)));
  },

  intersection: (A, B) => {
    const setB = new Set(B);
    return A.filter(x => setB.has(x));
  },

  difference: (A, B) => {
    const setB = new Set(B);
    return A.filter(x => !setB.has(x));
  },

  symmetricDifference: (A, B) => {
    const setA = new Set(A);
    const setB = new Set(B);
    const diff1 = A.filter(x => !setB.has(x));
    const diff2 = B.filter(x => !setA.has(x));
    const combined = [...diff1, ...diff2];
    return Array.from(new Set(combined)).sort((a, b) => (!isNaN(a) && !isNaN(b) ? Number(a) - Number(b) : a.localeCompare(b)));
  },

  complement: (A, U) => {
    const setA = new Set(A);
    return U.filter(x => !setA.has(x));
  },

  cartesianProduct: (A, B) => {
    const result = [];
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < B.length; j++) {
        result.push(`(${A[i]}, ${B[j]})`);
      }
    }
    return result;
  },

  powerSet: (A) => {
    let result = [[]];
    for (let i = 0; i < A.length; i++) {
      const current = A[i];
      const len = result.length;
      for (let j = 0; j < len; j++) {
        result.push([...result[j], current]);
      }
    }
    return result.map(subset => subset.length === 0 ? '∅' : `{${subset.join(',')}}`);
  }
};

/** Updates the Set Theory UI and SVG Venn Diagram */
function updateSetTheoryUI() {
  const inputA = document.getElementById('input-set-a');
  const inputB = document.getElementById('input-set-b');
  const inputU = document.getElementById('input-set-u');

  if (!inputA || !inputB || !inputU) return;

  const setA = parseSet(inputA.value);
  const setB = parseSet(inputB.value);
  let setU = parseSet(inputU.value);

  // U must be a SUPERSET of A ∪ B. Any element of A or B missing from U is
  // auto-added (and the user is told), instead of only comparing sizes.
  const combinedAB = SetOps.union(setA, setB);
  const missingFromU = combinedAB.filter(x => !setU.includes(x));
  let uNote = '';
  if (setU.length === 0) {
    setU = combinedAB.slice();
    uNote = ' (auto = A ∪ B)';
  } else if (missingFromU.length > 0) {
    setU = SetOps.union(setU, missingFromU);
    const shown = missingFromU.length > 3 ? `${missingFromU.slice(0, 3).join(', ')}, …` : missingFromU.join(', ');
    uNote = ` (auto-added ${shown})`;
  }

  // Update Cardinality Badges
  document.getElementById('cardinality-a').textContent = `|A| = ${setA.length}`;
  document.getElementById('cardinality-b').textContent = `|B| = ${setB.length}`;
  document.getElementById('cardinality-u').textContent = `|U| = ${setU.length}${uNote}`;

  // Partition elements into the 4 Venn regions
  const onlyA = SetOps.difference(setA, setB);
  const intersection = SetOps.intersection(setA, setB);
  const onlyB = SetOps.difference(setB, setA);
  const unionAB = SetOps.union(setA, setB);
  const outside = SetOps.difference(setU, unionAB);

  // Update Venn counts in SVG
  document.getElementById('badge-only-a').textContent = onlyA.length;
  document.getElementById('badge-inter').textContent = intersection.length;
  document.getElementById('badge-only-b').textContent = onlyB.length;
  document.getElementById('badge-outside').textContent = outside.length;

  // Update Venn legend values
  document.getElementById('legend-val-a').textContent = formatSet(onlyA);
  document.getElementById('legend-val-inter').textContent = formatSet(intersection);
  document.getElementById('legend-val-b').textContent = formatSet(onlyB);
  document.getElementById('legend-val-u').textContent = formatSet(outside);

  // Show the actual elements inside each Venn region (if the page has these labels)
  setRegionElems('elems-only-a', onlyA);
  setRegionElems('elems-inter', intersection);
  setRegionElems('elems-only-b', onlyB);

  // Perform active operation calculation
  executeSetOperation(activeSetOp, setA, setB, setU, onlyA, intersection, onlyB, outside);
}

/** Writes a short element list into an SVG Venn region label */
function setRegionElems(id, arr) {
  const el = document.getElementById(id);
  if (!el) return;
  if (arr.length === 0) el.textContent = '';
  else if (arr.length <= 4) el.textContent = arr.join(', ');
  else el.textContent = `${arr.slice(0, 3).join(', ')}, …`;
}

/** Renders the result of a set operation as animated element chips */
function renderResultChips(items, emptyMsg) {
  const box = document.getElementById('set-result-chips');
  if (!box) return;
  if (!items.length) {
    box.innerHTML = `<span class="chip-empty">${escapeHtml(emptyMsg || '∅ : the result has no elements')}</span>`;
    return;
  }
  const shown = items.slice(0, 40);
  box.innerHTML = shown
    .map((it, i) => `<span class="chip" style="animation-delay:${i * 25}ms">${escapeHtml(it)}</span>`)
    .join('') + (items.length > 40 ? `<span class="chip chip-more">+${items.length - 40} more</span>` : '');
}

/** Executes selected set operation and reflects in console and Venn SVG */
function executeSetOperation(op, setA, setB, setU, onlyA, intersection, onlyB, outside) {
  activeSetOp = op;

  // Highlight active button
  document.querySelectorAll('.op-btn').forEach(btn => {
    if (btn.getAttribute('data-op') === op) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  const formulaEl = document.getElementById('set-output-formula');
  const resultEl = document.getElementById('set-output-result');
  const cardEl = document.getElementById('set-output-cardinality');
  const noteEl = document.getElementById('set-output-note');
  const badgeEl = document.getElementById('set-op-badge');
  const vennLabel = document.getElementById('venn-highlight-label');

  // SVG region elements
  const regionOnlyA = document.getElementById('venn-region-only-a');
  const regionInter = document.getElementById('venn-region-inter');
  const regionOnlyB = document.getElementById('venn-region-only-b');
  const regionOutside = document.getElementById('venn-region-outside');

  // Reset SVG highlights
  [regionOnlyA, regionInter, regionOnlyB, regionOutside].forEach(el => {
    if (el) el.classList.remove('highlighted');
  });

  let result = [];
  let formulaText = '';
  let noteText = '';
  let opBadgeText = '';
  let tooBig = false;

  switch (op) {
    case 'union':
      result = SetOps.union(setA, setB);
      formulaText = 'A ∪ B = { x | x ∈ A ∨ x ∈ B }';
      noteText = `Inclusion-Exclusion: |A ∪ B| = |A| + |B| - |A ∩ B| = ${setA.length} + ${setB.length} - ${intersection.length} = ${result.length}`;
      opBadgeText = 'A ∪ B';
      vennLabel.textContent = 'Region: A ∪ B';
      regionOnlyA.classList.add('highlighted');
      regionInter.classList.add('highlighted');
      regionOnlyB.classList.add('highlighted');
      break;

    case 'intersection':
      result = SetOps.intersection(setA, setB);
      formulaText = 'A ∩ B = { x | x ∈ A ∧ x ∈ B }';
      noteText = result.length === 0 ? 'Sets A and B are Disjoint (A ∩ B = ∅)' : `Common elements in both sets (${result.length} elements)`;
      opBadgeText = 'A ∩ B';
      vennLabel.textContent = 'Region: A ∩ B';
      regionInter.classList.add('highlighted');
      break;

    case 'diff-a-b':
      result = onlyA;
      formulaText = 'A \\ B = { x | x ∈ A ∧ x ∉ B }';
      noteText = `Elements strictly in Set A and not in Set B. |A \\ B| = |A| - |A ∩ B| = ${setA.length} - ${intersection.length} = ${result.length}`;
      opBadgeText = 'A \\ B';
      vennLabel.textContent = 'Region: Only A (A \\ B)';
      regionOnlyA.classList.add('highlighted');
      break;

    case 'diff-b-a':
      result = onlyB;
      formulaText = 'B \\ A = { x | x ∈ B ∧ x ∉ A }';
      noteText = `Elements strictly in Set B and not in Set A. |B \\ A| = |B| - |A ∩ B| = ${setB.length} - ${intersection.length} = ${result.length}`;
      opBadgeText = 'B \\ A';
      vennLabel.textContent = 'Region: Only B (B \\ A)';
      regionOnlyB.classList.add('highlighted');
      break;

    case 'sym-diff':
      result = SetOps.symmetricDifference(setA, setB);
      formulaText = 'A Δ B = (A \\ B) ∪ (B \\ A) = (A ∪ B) \\ (A ∩ B)';
      noteText = `Elements in either A or B, but not in both. |A Δ B| = ${onlyA.length} + ${onlyB.length} = ${result.length}`;
      opBadgeText = 'A Δ B';
      vennLabel.textContent = 'Region: A Δ B';
      regionOnlyA.classList.add('highlighted');
      regionOnlyB.classList.add('highlighted');
      break;

    case 'comp-a':
      result = SetOps.complement(setA, setU);
      formulaText = "A' = U \\ A = { x ∈ U | x ∉ A }";
      noteText = `Universal complement: |A'| = |U| - |A| = ${setU.length} - ${setA.length} = ${result.length}`;
      opBadgeText = "A'";
      vennLabel.textContent = "Region: Complement of A (A')";
      regionOnlyB.classList.add('highlighted');
      regionOutside.classList.add('highlighted');
      break;

    case 'cartesian':
      result = SetOps.cartesianProduct(setA, setB);
      formulaText = 'A × B = { (a, b) | a ∈ A ∧ b ∈ B }';
      noteText = `Product Rule: |A × B| = |A| × |B| = ${setA.length} × ${setB.length} = ${result.length}. Pairs are ordered, so A × B ≠ B × A in general.`;
      opBadgeText = 'A × B';
      // A × B is a set of ordered pairs: it is not a region of the Venn diagram
      vennLabel.textContent = 'A × B = ordered pairs (no Venn region)';
      break;

    case 'powerset-a':
      formulaText = '𝒫(A) = { S | S ⊆ A }';
      opBadgeText = '𝒫(A)';
      vennLabel.textContent = 'Every subset lives inside A';
      regionOnlyA.classList.add('highlighted');
      regionInter.classList.add('highlighted');
      if (setA.length > 7) {
        tooBig = true;
        noteText = `Cardinality Law: |𝒫(A)| = 2^|A| = 2^${setA.length} = ${Math.pow(2, setA.length)} (too many to list; keep |A| ≤ 7 to see every subset)`;
      } else {
        result = SetOps.powerSet(setA);
        noteText = `Cardinality Law: |𝒫(A)| = 2^|A| = 2^${setA.length} = ${result.length}. Each element is either IN or OUT of a subset → 2 choices per element.`;
      }
      break;
  }

  formulaEl.textContent = formulaText;
  badgeEl.textContent = opBadgeText;
  noteEl.textContent = noteText;

  if (tooBig) {
    const total = Math.pow(2, setA.length);
    resultEl.textContent = `[ ${total} subsets, not listed ]`;
    cardEl.textContent = `|𝒫(A)| = 2^${setA.length} = ${total}`;
    renderResultChips([], `${total} subsets: too many to show as chips`);
    return;
  }

  // Cartesian / Power Set can be long: truncate the console text
  if ((op === 'cartesian' || op === 'powerset-a') && result.length > 40) {
    resultEl.textContent = `{ ${result.slice(0, 30).join(', ')}, … (${result.length - 30} more) }`;
  } else {
    resultEl.textContent = formatSet(result);
  }
  cardEl.textContent = `|Result| = ${result.length}`;
  renderResultChips(result);
}

function computeSetOp(op) {
  activeSetOp = op;
  updateSetTheoryUI();
}

/** Set presets loader */
function loadSetPreset(presetKey) {
  const inputA = document.getElementById('input-set-a');
  const inputB = document.getElementById('input-set-b');
  const inputU = document.getElementById('input-set-u');

  if (presetKey === 'basic') {
    inputA.value = '1, 2, 3, 4';
    inputB.value = '3, 4, 5, 6';
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8';
  } else if (presetKey === 'disjoint') {
    inputA.value = '1, 3, 5, 7';
    inputB.value = '2, 4, 6, 8';
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8, 9, 10';
  } else if (presetKey === 'subset') {
    inputA.value = '2, 4';
    inputB.value = '1, 2, 3, 4, 5';
    inputU.value = '1, 2, 3, 4, 5, 6, 7';
  }

  updateSetTheoryUI();
}

/* ==========================================================================
   MODULE 2: RELATIONS & FUNCTIONS ENGINE
   ========================================================================== */

/**
 * Parses relation input string: "(1,1), (1,2), (2,3)" or "1,1; 1,2" or "1 1, 2 2"
 * Returns array of [x, y] string pairs.
 */
function parseRelationPairs(inputStr) {
  if (!inputStr || typeof inputStr !== 'string') return [];

  const raw = inputStr.trim();
  const pairs = [];
  const regex = /\(?\s*([a-zA-Z0-9_\-]+)\s*[,; \t]\s*([a-zA-Z0-9_\-]+)\s*\)?/g;
  
  let match;
  while ((match = regex.exec(raw)) !== null) {
    pairs.push([match[1], match[2]]);
  }

  // Deduplicate pairs
  const uniqueMap = new Map();
  pairs.forEach(([x, y]) => {
    uniqueMap.set(`${x}|${y}`, [x, y]);
  });

  return Array.from(uniqueMap.values());
}

/** Analyzes mathematical properties of relation R over set A */
function analyzeRelation() {
  const setInput = document.getElementById('input-rel-set');
  const pairsInput = document.getElementById('input-rel-pairs');

  const typedSet = parseSet(setInput.value);
  const pairs = parseRelationPairs(pairsInput.value);

  // Elements used in R but missing from A are included internally.
  // We never overwrite what the user is typing; we only show a note.
  const pairElements = new Set(typedSet);
  pairs.forEach(([x, y]) => {
    pairElements.add(x);
    pairElements.add(y);
  });
  let baseSet = typedSet;
  let autoNote = '';
  if (pairElements.size > typedSet.length) {
    const extra = Array.from(pairElements).filter(x => !typedSet.includes(x));
    baseSet = Array.from(pairElements);
    const allNumeric = baseSet.every(item => !isNaN(Number(item)) && item !== '');
    if (allNumeric) {
      baseSet.sort((a, b) => Number(a) - Number(b));
    } else {
      baseSet.sort((a, b) => String(a).localeCompare(String(b)));
    }
    autoNote = typedSet.length ? ` (+${extra.length} from R)` : ' (taken from R)';
  }

  // Update counts
  document.getElementById('rel-set-cardinality').textContent = `|A| = ${baseSet.length}${autoNote}`;
  document.getElementById('rel-pairs-count').textContent = `|R| = ${pairs.length}`;

  // Quick lookup set for pairs
  const pairSet = new Set(pairs.map(([x, y]) => `${x}|${y}`));

  // 1. Reflexive Check
  const missingReflexive = [];
  baseSet.forEach(x => {
    if (!pairSet.has(`${x}|${x}`)) {
      missingReflexive.push(`(${x},${x})`);
    }
  });
  const isReflexive = missingReflexive.length === 0;

  // 2. Irreflexive Check
  const presentDiagonal = [];
  baseSet.forEach(x => {
    if (pairSet.has(`${x}|${x}`)) {
      presentDiagonal.push(`(${x},${x})`);
    }
  });
  const isIrreflexive = presentDiagonal.length === 0;

  // 3. Symmetric Check
  let isSymmetric = true;
  let symCounterExample = null;
  for (const [x, y] of pairs) {
    if (!pairSet.has(`${y}|${x}`)) {
      isSymmetric = false;
      symCounterExample = `(${x}, ${y}) ∈ R, but (${y}, ${x}) ∉ R`;
      break;
    }
  }

  // 4. Anti-Symmetric Check
  let isAntiSymmetric = true;
  let antiSymCounterExample = null;
  for (const [x, y] of pairs) {
    if (x !== y && pairSet.has(`${y}|${x}`)) {
      isAntiSymmetric = false;
      antiSymCounterExample = `Both (${x}, ${y}) and (${y}, ${x}) ∈ R for ${x} ≠ ${y}`;
      break;
    }
  }

  // 5. Transitive Check
  let isTransitive = true;
  let transCounterExample = null;
  for (const [x, y] of pairs) {
    for (const [u, v] of pairs) {
      if (y === u) {
        if (!pairSet.has(`${x}|${v}`)) {
          isTransitive = false;
          transCounterExample = `(${x}, ${y}) and (${y}, ${v}) ∈ R, but (${x}, ${v}) ∉ R`;
          break;
        }
      }
    }
    if (!isTransitive) break;
  }

  // 6. Equivalence Relation
  const isEquivalence = isReflexive && isSymmetric && isTransitive;

  // 7. Partial Ordering (POSET)
  const isPoset = isReflexive && isAntiSymmetric && isTransitive;

  // 8. Function Classification (A -> A)
  const imageCountMap = new Map();
  baseSet.forEach(x => imageCountMap.set(x, []));
  pairs.forEach(([x, y]) => {
    if (imageCountMap.has(x)) {
      imageCountMap.get(x).push(y);
    }
  });

  let isFunction = true;
  let funcReason = 'Each element in A maps to exactly one element.';
  const mappedImages = [];

  for (const [x, targets] of imageCountMap.entries()) {
    if (targets.length === 0) {
      isFunction = false;
      funcReason = `Element '${x}' has no image (unassigned).`;
      break;
    } else if (targets.length > 1) {
      isFunction = false;
      funcReason = `Element '${x}' maps to multiple images: {${targets.join(', ')}}.`;
      break;
    } else {
      mappedImages.push(targets[0]);
    }
  }

  let funcClassification = 'Not a valid function';
  if (isFunction) {
    const uniqueImages = new Set(mappedImages);
    const isInjective = uniqueImages.size === baseSet.length;
    const isSurjective = baseSet.every(y => uniqueImages.has(y));

    if (isInjective && isSurjective) {
      funcClassification = 'Bijective (One-to-One & Onto)';
    } else if (isInjective) {
      funcClassification = 'Injective (One-to-One)';
    } else if (isSurjective) {
      funcClassification = 'Surjective (Onto)';
    } else {
      funcClassification = 'Standard Well-Defined Function';
    }
  }

  // Render Relation Matrix MR
  renderRelationMatrix(baseSet, pairSet);

  // Render Property Checks Grid
  renderChecksGrid([
    {
      title: '1. Reflexive',
      pass: isReflexive,
      reason: isReflexive ? '∀ x ∈ A, (x, x) ∈ R' : `Missing: ${missingReflexive.slice(0, 3).join(', ')}`
    },
    {
      title: '2. Irreflexive',
      pass: isIrreflexive,
      reason: isIrreflexive ? 'No (x, x) exists in R' : `Contains: ${presentDiagonal.slice(0, 3).join(', ')}`
    },
    {
      title: '3. Symmetric',
      pass: isSymmetric,
      reason: isSymmetric ? '(x, y) ∈ R ⟹ (y, x) ∈ R' : symCounterExample
    },
    {
      title: '4. Anti-Symmetric',
      pass: isAntiSymmetric,
      reason: isAntiSymmetric ? '(x, y) & (y, x) ∈ R ⟹ x = y' : antiSymCounterExample
    },
    {
      title: '5. Transitive',
      pass: isTransitive,
      reason: isTransitive ? '(x, y), (y, z) ∈ R ⟹ (x, z) ∈ R' : transCounterExample
    },
    {
      title: '6. Equivalence Relation',
      pass: isEquivalence,
      reason: isEquivalence ? 'Satisfies Reflexive ∧ Symmetric ∧ Transitive' : 'Fails one or more equivalence axioms'
    },
    {
      title: '7. Partial Order (POSET)',
      pass: isPoset,
      reason: isPoset ? 'Satisfies Reflexive ∧ Anti-Symmetric ∧ Transitive' : 'Fails one or more POSET axioms'
    },
    {
      title: '8. Function Check (A → A)',
      pass: isFunction,
      reason: isFunction ? funcClassification : funcReason
    }
  ]);

  // Overall classification badge
  const summaryBadge = document.getElementById('relation-summary-badge');
  if (isEquivalence) {
    summaryBadge.textContent = 'EQUIVALENCE RELATION';
    summaryBadge.className = 'overall-badge badge-success';
  } else if (isPoset) {
    summaryBadge.textContent = 'PARTIAL ORDER (POSET)';
    summaryBadge.className = 'overall-badge badge-info';
  } else if (isFunction) {
    summaryBadge.textContent = 'FUNCTION (MAPPING)';
    summaryBadge.className = 'overall-badge badge-info';
  } else if (isSymmetric) {
    summaryBadge.textContent = 'SYMMETRIC RELATION';
    summaryBadge.className = 'overall-badge badge-warning';
  } else {
    summaryBadge.textContent = 'GENERAL BINARY RELATION';
    summaryBadge.className = 'overall-badge badge-warning';
  }

  // Render Equivalence Classes / POSET Analysis in console
  renderRelationConsole(baseSet, pairs, pairSet, isEquivalence, isPoset, isFunction, funcClassification);
}

/** Renders the binary adjacency matrix MR */
function renderRelationMatrix(baseSet, pairSet) {
  const container = document.getElementById('relation-matrix-view');
  if (!container) return;

  document.getElementById('matrix-dim').textContent = `${baseSet.length} × ${baseSet.length}`;

  let html = '<table class="rel-matrix-table"><thead><tr><th></th>';
  baseSet.forEach(x => {
    html += `<th>${escapeHtml(x)}</th>`;
  });
  html += '</tr></thead><tbody>';

  baseSet.forEach(row => {
    html += `<tr><th>${escapeHtml(row)}</th>`;
    baseSet.forEach(col => {
      const isOne = pairSet.has(`${row}|${col}`);
      html += `<td class="${isOne ? 'cell-one' : 'cell-zero'}">${isOne ? '1' : '0'}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

/** Renders 8 property cards */
function renderChecksGrid(checks) {
  const grid = document.getElementById('checks-grid');
  if (!grid) return;

  grid.innerHTML = checks.map(c => `
    <div class="check-card">
      <div class="check-top">
        <span class="check-title">${c.title}</span>
        <span class="check-icon ${c.pass ? 'pass' : 'fail'}">${c.pass ? '✓' : '✗'}</span>
      </div>
      <div class="check-reason">${escapeHtml(c.reason)}</div>
    </div>
  `).join('');
}

/** Renders Equivalence Classes or POSET details */
function renderRelationConsole(baseSet, pairs, pairSet, isEquivalence, isPoset, isFunction, funcClassification) {
  const container = document.getElementById('relation-details-content');
  const deductionBadge = document.getElementById('deduction-badge');
  if (!container) return;

  let html = '';

  if (isEquivalence) {
    deductionBadge.textContent = 'EQUIVALENCE PARTITION';
    deductionBadge.className = 'console-badge badge-success';

    // Compute Equivalence Classes
    const visited = new Set();
    const classes = [];

    baseSet.forEach(x => {
      if (!visited.has(x)) {
        const eqClass = [];
        baseSet.forEach(y => {
          if (pairSet.has(`${x}|${y}`)) {
            eqClass.push(y);
            visited.add(y);
          }
        });
        classes.push({ rep: x, members: eqClass });
      }
    });

    const classStrings = classes.map(c => escapeHtml(`[${c.rep}] = { ${c.members.join(', ')} }`));
    const quotientSet = escapeHtml(`{ ${classes.map(c => `{${c.members.join(',')}}`).join(', ')} }`);

    html += `
      <div class="console-row">
        <span class="c-key">Equiv. Classes:</span>
        <span class="c-val text-accent">${classStrings.join('  ·  ')}</span>
      </div>
      <div class="console-row">
        <span class="c-key">Quotient Set:</span>
        <span class="c-val c-highlight">A / R = ${quotientSet}</span>
      </div>
      <div class="console-row">
        <span class="c-key">Partition Law:</span>
        <span class="c-val text-muted">Fundamental Theorem: Classes are pairwise disjoint and their union equals A.</span>
      </div>
    `;
  } else if (isPoset) {
    deductionBadge.textContent = 'POSET STRUCTURE';
    deductionBadge.className = 'console-badge badge-info';

    html += `
      <div class="console-row">
        <span class="c-key">Structure:</span>
        <span class="c-val text-accent">(A, R) forms a Partially Ordered Set (POSET)</span>
      </div>
      <div class="console-row">
        <span class="c-key">Hasse Diagram:</span>
        <span class="c-val">Reflexive loops and transitive shortcut edges can be pruned.</span>
      </div>
      <div class="console-row">
        <span class="c-key">Antisymmetry:</span>
        <span class="c-val text-muted">No cycles exist among distinct elements.</span>
      </div>
    `;
  } else {
    deductionBadge.textContent = 'GENERAL ANALYSIS';
    deductionBadge.className = 'console-badge';

    html += `
      <div class="console-row">
        <span class="c-key">Cardinality:</span>
        <span class="c-val">|R| = ${pairs.length} of ${baseSet.length * baseSet.length} possible pairs in A × A</span>
      </div>
      <div class="console-row">
        <span class="c-key">Function Status:</span>
        <span class="c-val ${isFunction ? 'text-emerald' : 'text-rose'}">${isFunction ? funcClassification : 'Not a Function'}</span>
      </div>
      <div class="console-row">
        <span class="c-key">Density:</span>
        <span class="c-val text-muted">Coverage ratio: ${((pairs.length / (baseSet.length * baseSet.length || 1)) * 100).toFixed(1)}%</span>
      </div>
    `;
  }

  container.innerHTML = html;
}

/** Relation presets loader */
function loadRelPreset(type) {
  const setInput = document.getElementById('input-rel-set');
  const pairsInput = document.getElementById('input-rel-pairs');

  if (type === 'equiv') {
    setInput.value = '1, 2, 3';
    pairsInput.value = '(1,1), (1,2), (2,1), (2,2), (3,3)';
  } else if (type === 'poset') {
    setInput.value = '1, 2, 3';
    pairsInput.value = '(1,1), (2,2), (3,3), (1,2), (2,3), (1,3)';
  } else if (type === 'identity') {
    setInput.value = '1, 2, 3, 4';
    pairsInput.value = '(1,1), (2,2), (3,3), (4,4)';
  } else if (type === 'function') {
    setInput.value = '1, 2, 3';
    pairsInput.value = '(1,2), (2,3), (3,1)';
  }

  analyzeRelation();
}

/* ==========================================================================
   MODULE 3: COUNTING PRINCIPLES ENGINE
   ========================================================================== */

/** Factorial using JS Numbers (exact for n ≤ 20, which is this app's input limit) */
function factorial(n) {
  if (n < 0) return 0;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

/** Permutations P(n, r) = n! / (n-r)! */
function calcPermutation(n, r) {
  if (n < 0 || r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 0; i < r; i++) {
    res *= (n - i);
  }
  return res;
}

/** Combinations C(n, r) = n! / [r! * (n-r)!] */
function calcCombination(n, r) {
  if (n < 0 || r < 0 || r > n) return 0;
  if (r === 0 || r === n) return 1;
  if (r > n / 2) r = n - r; // Symmetry optimization
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

/** Subfactorial !n (Derangements) = floor(n! / e + 0.5) */
function calcDerangement(n) {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let d0 = 1;
  let d1 = 0;
  let dCurrent = 0;
  for (let i = 2; i <= n; i++) {
    dCurrent = (i - 1) * (d1 + d0);
    d0 = d1;
    d1 = dCurrent;
  }
  return dCurrent;
}

/** Updates Permutations, Combinations, and Binomial Theorem */
function updateCountingEngine() {
  const nInput = document.getElementById('input-count-n');
  const rInput = document.getElementById('input-count-r');

  let n = parseInt(nInput.value, 10);
  let r = parseInt(rInput.value, 10);

  if (isNaN(n) || n < 0) n = 0;
  if (n > 20) n = 20; // Safe browser threshold for high degree expansions
  if (isNaN(r) || r < 0) r = 0;
  if (r > n) r = n;

  nInput.value = n;
  rInput.value = r;

  // Calculate nPr and nCr
  const nPr = calcPermutation(n, r);
  const nCr = calcCombination(n, r);

  document.getElementById('val-npr').textContent = nPr.toLocaleString();
  document.getElementById('val-ncr').textContent = nCr.toLocaleString();

  document.getElementById('sub-npr').textContent = `P(${n}, ${r}) = ${n}! / ${n - r}!`;
  document.getElementById('sub-ncr').textContent = `C(${n}, ${r}) = ${n}! / [${r}! · ${n - r}!]`;

  // Derangements for n
  const derange = calcDerangement(n);
  document.getElementById('badge-derangement').textContent = `!${n} = ${derange.toLocaleString()}`;

  // Binomial Expansion for (x + y)^n
  renderBinomialExpansion(n);

  // Update Pascal's Triangle highlight
  document.getElementById('pascal-n-label').textContent = n;
  renderPascalTriangle();
}

/** Renders algebraic binomial expansion (x + y)^n */
function renderBinomialExpansion(n) {
  const badge = document.getElementById('binomial-badge');
  const formulaBox = document.getElementById('binomial-formula');
  const sumCoeffsBox = document.getElementById('sum-coeffs');

  badge.textContent = `(x + y)${getSuperscript(n)}`;

  const terms = [];
  for (let k = 0; k <= n; k++) {
    const coeff = calcCombination(n, k);
    const xPow = n - k;
    const yPow = k;

    let termStr = '';

    // Coefficient formatting
    if (coeff !== 1 || (xPow === 0 && yPow === 0)) {
      termStr += `<span class="text-accent">${coeff}</span>`;
    }

    // x power formatting
    if (xPow > 0) {
      termStr += `x${xPow > 1 ? getSuperscript(xPow) : ''}`;
    }

    // y power formatting
    if (yPow > 0) {
      termStr += `y${yPow > 1 ? getSuperscript(yPow) : ''}`;
    }

    terms.push(termStr);
  }

  formulaBox.innerHTML = `(x + y)<sup>${n}</sup> = ${terms.join(' + ')}`;
  sumCoeffsBox.textContent = `2${getSuperscript(n)} = ${Math.pow(2, n).toLocaleString()}`;
}

/** Helper for clean superscripts */
function getSuperscript(num) {
  const map = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
  };
  return String(num).split('').map(d => map[d] || d).join('');
}

/** Renders Pascal's Triangle pyramid */
function renderPascalTriangle() {
  const container = document.getElementById('pascal-pyramid-container');
  const depthSelect = document.getElementById('pascal-depth');
  const nInput = document.getElementById('input-count-n');

  if (!container || !depthSelect) return;

  let depth = parseInt(depthSelect.value, 10) || 8;
  const activeN = parseInt(nInput.value, 10) || 0;
  // Grow the triangle so the active row n is always visible (n is capped at 20)
  if (activeN > depth) {
    depth = Math.min(activeN, 20);
  }

  let html = '';
  for (let row = 0; row <= depth; row++) {
    const isActive = row === activeN;
    html += `<div class="pascal-row ${isActive ? 'active-row' : ''}">`;
    html += `<span class="pascal-row-idx">n=${row}</span>`;

    for (let col = 0; col <= row; col++) {
      const val = calcCombination(row, col);
      html += `<span class="pascal-cell" title="C(${row}, ${col}) = ${val}">${val}</span>`;
    }

    html += `</div>`;
  }

  container.innerHTML = html;
}

/** Solves Pigeonhole Principle */
function calcPHP() {
  const itemsInput = document.getElementById('php-items');
  const holesInput = document.getElementById('php-holes');
  const resultText = document.getElementById('php-result-text');

  let N = parseInt(itemsInput.value, 10);
  let k = parseInt(holesInput.value, 10);

  if (isNaN(N) || N < 0) N = 0;
  if (isNaN(k) || k <= 0) {
    resultText.innerHTML = '<span class="text-rose">Boxes (k) must be at least 1.</span>';
    return;
  }

  const guaranteed = Math.ceil(N / k);
  resultText.innerHTML = `At least <strong class="text-accent">${guaranteed}</strong> item${guaranteed !== 1 ? 's' : ''} guaranteed in at least one box. (⌈${N} / ${k}⌉ = ${guaranteed})`;
}

/** Preset loader for counting */
function loadCountingPreset(n, r) {
  document.getElementById('input-count-n').value = n;
  document.getElementById('input-count-r').value = r;
  updateCountingEngine();
}

/* ==========================================================================
   INITIALIZATION & EVENT LISTENERS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Set Theory Listeners
  const inputA = document.getElementById('input-set-a');
  const inputB = document.getElementById('input-set-b');
  const inputU = document.getElementById('input-set-u');

  if (inputA) inputA.addEventListener('input', updateSetTheoryUI);
  if (inputB) inputB.addEventListener('input', updateSetTheoryUI);
  if (inputU) inputU.addEventListener('input', updateSetTheoryUI);

  // 2. Relations Listeners
  const setInput = document.getElementById('input-rel-set');
  const pairsInput = document.getElementById('input-rel-pairs');
  if (setInput) setInput.addEventListener('input', analyzeRelation);
  if (pairsInput) pairsInput.addEventListener('input', analyzeRelation);

  // 3. Counting Listeners
  const nInput = document.getElementById('input-count-n');
  const rInput = document.getElementById('input-count-r');
  if (nInput) nInput.addEventListener('input', updateCountingEngine);
  if (rInput) rInput.addEventListener('input', updateCountingEngine);

  // Pigeonhole updates live while typing (Solve button still works)
  const phpItems = document.getElementById('php-items');
  const phpHoles = document.getElementById('php-holes');
  if (phpItems) phpItems.addEventListener('input', calcPHP);
  if (phpHoles) phpHoles.addEventListener('input', calcPHP);
  if (phpItems) calcPHP();

  // Initialize engines with default values if their container elements are present
  if (document.getElementById('input-set-a')) updateSetTheoryUI();
  if (document.getElementById('input-rel-set')) analyzeRelation();
  if (document.getElementById('input-count-n')) updateCountingEngine();
});
