# ∑ MathVerse

**An interactive web learning tool for Discrete Mathematics.**

Type an input and MathVerse draws the answer: Venn diagrams, digraphs, Hasse diagrams, Pascal's triangle, a modular clock and more, with the steps and formula shown next to each result.

🔗 **Demo:** clone the repo and double-click `index.html` (see *Run it locally*).

---

## 🎯 Why we built it

Topics like Venn diagrams, relations, Hasse diagrams and modular arithmetic are usually solved by hand on paper, which is slow and easy to get wrong. Textbook diagrams are also fixed, so a student cannot see how the result changes when the input changes. MathVerse lets a student enter their own values and see the result and the diagram instantly in the browser.

---

## ✨ Features

The website has four unit pages with **38 interactive topics** in total.

### Unit 1: Set Theory & Logic (11 topics)
- Set operations with a live Venn diagram (∪, ∩, −, △, complement)
- Finite / infinite and countable / uncountable sets, Cantor's diagonal argument
- Inclusion–Exclusion, Power Set (2ⁿ) as a Hasse lattice
- Truth-table generator, tautology / contradiction check, equivalence checker
- Quantifiers (∀ / ∃) with counterexample or witness
- Proof methods and an induction "domino" visual

### Unit 2: Relations & Functions (9 topics)
- Relation analyzer: all reflexive, symmetric, transitive and other properties, with matrix and digraph
- Closures (reflexive, symmetric, transitive)
- Warshall's algorithm, shown one vertex at a time
- Equivalence classes and partitions
- Partial orders → Hasse diagram, lattices (join / meet)
- Functions: injective, surjective, bijective, composition and inverse

### Unit 3: Counting Principles (9 topics)
- Counting calculator: nPr, nCr, binomial expansion, Pascal's row
- Sum and product rule decision tree
- Stars and bars, words with repeated letters
- Pigeonhole principle, Erdős–Szekeres
- Inclusion–Exclusion in action (survey Venn, sieve of primes, Euler's φ(n), onto functions)
- Derangements (hat-check problem)
- Ramsey and Turán examples

### Unit 4: Modular Arithmetic (9 topics)
- Division algorithm, prime factorisation (factor tree)
- Euclidean and Extended Euclidean algorithm (Bézout coefficients)
- Modular clock, addition / multiplication and inverses
- Chinese Remainder Theorem
- Fermat's Little and Euler's theorem
- RSA demo: key generation, encryption and decryption with small primes

Every unit page ends with a **Key Formulas / Key Laws** section for quick revision.

---

## 🛠️ Tech Stack

| Tech | Used for |
|---|---|
| HTML5 | Page structure for each unit |
| CSS3 | Dark theme, cards, animations, responsive layout |
| JavaScript (vanilla, ES6) | All calculations and interactivity |
| SVG | Diagrams drawn live as the input changes |

**No framework, no backend, no database, no external libraries.** Everything runs in the browser and works offline (only the Google Fonts need internet).

---

## 📁 Project Structure

```
MathVerse/
├── index.html          # Home page: hero, unit cards, live demo, how it works
├── script.js           # Home page logic
├── set-theory.html     # Unit 1 page
├── unit1.js            # Unit 1 engine: set parser, Venn, truth tables, proofs
├── relations.html      # Unit 2 page
├── unit2.js            # Unit 2 engine: digraph, Warshall, Hasse, functions
├── counting.html       # Unit 3 page
├── unit3.js            # Unit 3 engine: nPr/nCr, Pascal, pigeonhole, derangements
├── modular.html        # Unit 4 page
├── unit4.js            # Unit 4 engine: Euclid, mod clock, CRT, RSA
├── style.css           # Shared styles
└── MathVerse_CP_Report.html   # Course project report
```

---

## 🚀 Run it locally

```bash
git clone https://github.com/<your-username>/MathVerse.git
cd MathVerse
```

Then double-click **`index.html`** (or open it in Chrome / Edge / Firefox). No installation needed.

---

## 📸 Screenshots

_Add screenshots here_

<!-- ![Set operations](screenshots/sets.png) -->

---

## 👥 Author

Built as a **Discrete Mathematics** course project, Department of CSE (AI & ML), Vishwakarma Institute of Technology, Pune.

- **Sarthak Avhad**: _your role, e.g. built all four unit pages and their engines_

---

## 🔮 Future Scope

- Graph theory module (BFS, DFS, shortest path, spanning trees)
- Practice quizzes with automatic checking
- Saving and sharing user inputs
- Step-by-step hints for exam-type questions

---

## 📚 References

- Kenneth H. Rosen, *Discrete Mathematics and Its Applications*, McGraw Hill
- C. L. Liu, *Elements of Discrete Mathematics*, McGraw Hill
- Seymour Lipschutz & Marc Lipson, *Discrete Mathematics* (Schaum's Outline), McGraw Hill
- J. P. Tremblay & R. Manohar, *Discrete Mathematical Structures with Applications to Computer Science*, McGraw Hill
