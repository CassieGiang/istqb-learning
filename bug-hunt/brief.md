# Bug Hunt — brief

## Owner's words (verbatim)
[prompt] now setup a game for learning quality assurance. istqb stuff

[clarify reply]
- Core play: Bug Hunt deck (Recommended)
- Scope: all chapters in detail
- Setting: A bank's test lab (Recommended)
- Look: Bold Comic (Recommended)

[options chosen]
- Bug Hunt deck: Card roguelite. Each test technique is a card (BVA, EP, decision table, review, exploratory…) and only the right one catches a given defect. Catching it early costs less, and a test you reuse stops finding bugs.
- A bank's test lab: Transfers, card limits, loan approvals and login lockouts. Good practice for your banking QA goal.
- Bold Comic: Punchy outlines and big readable cards. Suits a card game.

## Pitch
You are the tester on release night at Kestrel Bank (fictional). A run is one release that
moves through the test levels: requirements review, component, component integration,
system, system integration, acceptance. Each encounter is a defect hidden in a bank feature.
You see its failure (or, before code exists, the ambiguous requirement) and its risk
(likelihood × impact). Play the technique card that exposes that kind of defect, then pick
the coverage item (the exact input, rule, transition or branch) that reveals it.

## Defaults (not asked)
- Domain boundary: ISTQB CTFL v4.0.1, chapters 1–6, learning objectives FL-1.1.1 to FL-6.2.1.
  Out: Agile Tester extension, advanced-level techniques (pairwise, MC/DC, use-case testing), real bank regulation.
- Players: one adult preparing for the CTFL exam. English only. Desktop, mouse and keyboard.
- Session: one run is about 12 minutes; five levels.
- Reference genre: deck-building roguelite (deck-building, intent-reading turn combat);
  comparison moment: reading an enemy's intent and answering with the exact card.
- Agent training: off for the first slice (claims.agents false).

## Source
ISTQB_CTFL_Syllabus_v4.0.1.pdf (2024-09-15), in the workspace parent folder.
