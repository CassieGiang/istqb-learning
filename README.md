# ISTQB learning

Games for learning the ISTQB Certified Tester Foundation Level (CTFL v4.0.1) syllabus.

## Bug Hunt

A card roguelite set on release night in a fictional bank's test lab. Each run moves through six
test levels (requirements, component, component integration, system, system integration,
acceptance). Each defect shows up as a failure (or a flawed spec) with a risk level. Play the technique
card that exposes it, then choose the exact test input. The seven testing principles are game rules:
wrong techniques pass while the defect stays, hours run out before every condition is tested,
unreviewed specs come back in system testing at a higher cost, defects cluster, tests wear out, and a
release with zero open defects still fails if users never validated it.

All six syllabus chapters are in play. Every outcome cites its learning objective (FL-x.y.z).

### Play

**Online:** https://cassiegiang.github.io/istqb-learning/ (GitHub Pages)

Two modes on the first screen:

- **Learn from zero**: a short illustrated lesson before each test level (37 pages covering all six chapters, each with a check question), then you apply it on bank defects with free hints, extra hours and no confidence penalty for a wrong technique. The **Lessons** button opens every lesson at any time.
- **Exam drill**: no lessons or hints. Use it to test yourself.

Locally, open `bug-hunt/game/index.html` through any static server, for example:

```sh
cd bug-hunt/game && python -m http.server 8000
# then open http://localhost:8000
```

With Game-Anything installed: `npx ga serve bug-hunt`. Add `?seed=42` to replay a run.

Keys: 1–9 choose, H hint (Learn mode), B goes back, Esc pauses, R restarts after a run.

### Files

- `game/lessons.js`: the Learn mode lessons, one per test level
- `game/content.js`: cards, levels, the 35 bank defects, planning events, reports, retrospectives
- `game/rules.js`: pure seeded rules (Game-Anything kernel)
- `game/main.js`, `game/style.css`, `game/index.html`: the Bold Comic view
- `design/knowledge.json`: rule IDs (K1–K22) mapped to syllabus learning objectives
- `requirements.json`, `brief.md`: the agreed contract

Source: ISTQB® CTFL Syllabus v4.0.1 (2024-09-15). Kestrel Bank is fictional. Fonts: Anton and Archivo (SIL OFL 1.1).
ISTQB® is a registered trademark of the International Software Testing Qualifications Board; this project is not affiliated with it.
