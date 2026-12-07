// Bug Hunt rules. Pure: no DOM, no Math.random, no Date. Randomness comes from the kernel tools (seeded).
// Each rule that decides an outcome carries a knowledge ID (K…) from design/knowledge.json.
(() => {
  const C = window.BUG_HUNT_CONTENT;
  const LESSONS = window.BUG_HUNT_LESSONS || [];
  const DEF = Object.fromEntries(C.DEFECTS.map((d) => [d.id, d]));
  const START_CONF = 10;
  const ESCAPE_LIMIT = 12; // total impact of escaped defects that sinks the release
  const RT_COST = { both: 2, confirm: 1, skip: 0 };

  const shuffle = (arr, t) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(t.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const say = (S, tone, head, text, lo) => { S.msg = { tone, head, text, lo: lo || '' }; S.feed.unshift(S.msg); if (S.feed.length > 6) S.feed.pop(); };
  const cur = (S) => S.queue.find((q) => q.k === S.cur);

  // K6 tests wear out: a technique used twice already costs +1 h (fresh test data needed).
  function costOf(S, id) {
    let c = C.CARDS[id].cost;
    if (id === 'staticx' && S.up.staticci) c = 0;
    if ((S.used[id] || 0) >= 2) c += 1;
    return c;
  }
  const worn = (S, id) => (S.used[id] || 0) >= 2;

  function instance(S, id, extra = {}) {
    const d = DEF[id];
    const boost = S.cluster[d.module] || 0; // K5 defects cluster
    return { k: 'q' + (S.nextK++), id, L: Math.min(5, d.L + boost), I: d.I, late: false, extra: 0, clustered: boost > 0, ...extra };
  }

  function enterLevel(S, t) {
    const lv = C.LEVELS[S.level];
    S.hours = lv.budget + (S.up.budget ? 2 : 0) + (S.learn ? 3 : 0);
    S.hinted = false;
    S.levelCaught = [];
    const pool = C.DEFECTS.filter((d) => d.level === S.level && !d.forced);
    // clustered modules are drawn first
    const ordered = shuffle(pool, t).sort((a, b) => (S.cluster[b.module] || 0) - (S.cluster[a.module] || 0));
    const take = S.level === 5 ? 3 : 4;
    const fresh = ordered.slice(0, take).map((d) => instance(S, d.id));
    const carry = (S.carry[S.level] || []).map((c) => ({ ...c, k: 'q' + (S.nextK++) }));
    const forced = C.DEFECTS.filter((d) => d.level === S.level && d.forced).map((d) => instance(S, d.id));
    S.queue = [...carry, ...fresh, ...forced];
    S.cur = null;
    const unused = C.EVENTS.filter((e) => !S.events.includes(e.id));
    S.event = unused[Math.floor(t.rand() * unused.length)].id;
    S.events.push(S.event);
    const ev = C.EVENTS.find((e) => e.id === S.event);
    const wrongs = shuffle([0, 1, 2, 3].filter((i) => i !== ev.right), t).slice(0, 2);
    S.order = shuffle([ev.right, ...wrongs], t);
    S.mode = 'plan';
    if (S.up.auto && S.level >= 3 && !S.toolHit) {
      // K21: automation needs maintenance. A UI change breaks scripts once.
      S.toolHit = true; S.hours = Math.max(1, S.hours - 1);
      say(S, 'bad', 'UI changed: automated scripts broke (−1 h)', 'A risk of test automation is the effort to maintain test scripts (FL-6.2.1).', 'FL-6.2.1');
    }
  }

  // Learn mode: a lesson before each level, one check question per page.
  function startLesson(S, t) {
    if (!LESSONS[S.level]) return enterLevel(S, t);
    S.lesson = { page: 0, answered: null };
    S.order = shuffle([0, 1, 2], t);
    S.mode = 'lesson';
  }

  function closeLevel(S, t) {
    const lv = S.level;
    for (const q of S.queue) {
      const d = DEF[q.id];
      if (lv === 0 && d.late) {
        // K4 early testing: an unreviewed requirement defect resurfaces in system testing, costlier.
        (S.carry[3] = S.carry[3] || []).push({ id: q.id, L: q.L, I: Math.min(5, q.I + 1), late: true, extra: 2 });
      } else if (d.forced) {
        S.fallacy = true; // K8 absence-of-defects fallacy
      } else {
        S.residual.push({ id: q.id, title: d.title, L: q.L, I: q.I, why: 'untested' });
      }
    }
    S.queue = [];
    S.cur = null;
    if (S.levelCaught.length) { S.order = shuffle([0, 1, 2, 3], t); S.mode = 'report'; }
    else startRetro(S, t);
  }

  function startRetro(S, t) {
    if (S.level === C.LEVELS.length - 1) return goLive(S, t);
    const open = C.RETROS.filter((r) => !S.up[r.id] || r.id === 'refresh');
    S.retro = shuffle(open, t).slice(0, 2).map((r) => r.id);
    S.mode = 'retro';
  }

  // K1 testing shows presence, not absence: residual defects may still escape at go-live.
  function goLive(S, t) {
    S.escaped = [];
    for (const r of S.residual) if (t.rand() < r.L / 6) S.escaped.push(r);
    S.escapedImpact = S.escaped.reduce((n, r) => n + r.I, 0);
    S.mode = 'done';
  }

  window.GAME_RULES = {
    init(seed, t) {
      const S = {
        mode: 'choose', learn: false, lesson: null, quiz: { right: 0, total: 0 }, hinted: false, level: 0, hours: 0, conf: START_CONF, queue: [], cur: null, hand: [], order: [0, 1, 2, 3],
        used: {}, caught: [], levelCaught: [], residual: [], escaped: [], escapedImpact: 0, cluster: {}, carry: {}, up: {},
        events: [], event: null, retro: [], pending: null, fallacy: false, nextK: 1, feed: [], msg: null, wrong: 0, stats: { right: 0, wrongCard: 0, wrongItem: 0 },
      };
      say(S, 'info', 'Release night at Kestrel Bank', 'Release 4.2 goes live after six test levels. You can’t test everything, so spend your hours where the risk is.', 'FL-1.3.1');
      return S;
    },

    actions(S) {
      const A = [];
      if (S.mode === 'choose') return [{ id: 'mode-learn' }, { id: 'mode-play', idle: true }];
      if (S.mode === 'lesson') {
        if (S.lesson.answered === null) { for (let i = 0; i < 3; i++) A.push({ id: 'quiz-' + i }); }
        else A.push({ id: 'lesson-next' });
        A.push({ id: 'lesson-skip', idle: true });
        return A;
      }
      if (S.mode === 'plan' || S.mode === 'item' || S.mode === 'report') {
        const n = S.mode === 'plan' ? 3 : S.mode === 'report' ? C.REPORTS.length : 4;
        for (let i = 0; i < n; i++) A.push({ id: `${S.mode}-${i}` });
        if (S.mode === 'item' && S.learn && !S.hinted) A.push({ id: 'hint' });
        A.push(S.mode === 'item' ? { id: 'back', idle: true } : { id: S.mode + '-skip', idle: true });
      } else if (S.mode === 'pick') {
        if (S.hours > 0) for (const q of S.queue) A.push({ id: 'cond-' + q.k, at: q.k });
        A.push({ id: 'close', idle: true });
      } else if (S.mode === 'card') {
        const q = cur(S);
        for (const id of S.hand) if (costOf(S, id) + (q.late ? q.extra : 0) <= S.hours) A.push({ id: 'card-' + id, at: id });
        if (S.learn && !S.hinted) A.push({ id: 'hint' });
        A.push({ id: 'back', idle: true });
      } else if (S.mode === 'retest') {
        const c = S.up.auto ? 1 : 2;
        if (c <= S.hours) A.push({ id: 'rt-both' });
        if (1 <= S.hours) A.push({ id: 'rt-confirm' });
        A.push({ id: 'rt-skip', idle: true });
      } else if (S.mode === 'retro') {
        S.retro.forEach((_, i) => A.push({ id: 'retro-' + i }));
        A.push({ id: 'retro-skip', idle: true });
      }
      return A;
    },

    apply(S, a, t) {
      const id = a.id;
      if (S.mode === 'choose') {
        S.learn = id === 'mode-learn';
        if (S.learn) { say(S, 'info', 'Learn mode', 'A short lesson comes before each level. In play you get free hints, 3 extra hours per level and no confidence loss for a wrong technique.', 'FL-1.1.1'); startLesson(S, t); }
        else { say(S, 'info', 'Exam drill', 'No lessons, no hints. Six levels between you and go-live.', 'FL-1.3.1'); enterLevel(S, t); }
        return;
      }
      if (S.mode === 'lesson') {
        const lesson = LESSONS[S.level]; const pg = lesson.pages[S.lesson.page];
        if (id === 'lesson-skip') { enterLevel(S, t); return; }
        if (id === 'lesson-next') {
          S.lesson.page += 1; S.lesson.answered = null; S.order = shuffle([0, 1, 2], t);
          if (S.lesson.page >= lesson.pages.length) { say(S, 'info', 'Lesson done: now apply it', `${lesson.title}. Use the Lessons button to look anything up again.`, pg.lo); enterLevel(S, t); }
          return;
        }
        const pick = S.order[Number(id.split('-')[1])];
        S.lesson.answered = pick;
        S.quiz.total += 1;
        if (pick === pg.check.right) { S.quiz.right += 1; say(S, 'good', 'Correct', pg.check.why, pg.lo); }
        else say(S, 'bad', 'Not quite', `Answer: ${pg.check.items[pg.check.right]}. ${pg.check.why}`, pg.lo);
        return;
      }
      if (id === 'hint') {
        const d = DEF[cur(S).id];
        S.hinted = true;
        say(S, 'info', 'Hint', S.mode === 'card' ? d.clue : `${C.CARDS[d.card].name}: ${C.CARDS[d.card].tip} ${d.clue}`, C.CARDS[d.card].lo);
        return;
      }
      if (S.mode === 'plan') {
        const ev = C.EVENTS.find((e) => e.id === S.event);
        if (id === 'plan-skip') { S.mode = 'pick'; say(S, 'info', 'Planning skipped', 'No estimate, no bonus. ' + ev.why, ev.lo); return; }
        const pick = S.order[Number(id.split('-')[1])];
        if (pick === ev.right) { S.hours += 2; S.stats.right++; say(S, 'good', 'Good call: +2 h', ev.why, ev.lo); }
        else { S.hours = Math.max(1, S.hours - 1); S.stats.wrongItem++; say(S, 'bad', 'Off plan: −1 h', ev.why, ev.lo); }
        S.mode = 'pick';
        return;
      }
      if (S.mode === 'pick') {
        if (id === 'close') {
          const left = S.queue.length;
          closeLevel(S, t);
          if (left && S.mode !== 'done') say(S, 'info', `${left} condition${left > 1 ? 's' : ''} left untested`, S.level === 0 ? 'Unreviewed requirement defects don’t disappear. They come back in system testing, where they cost more (principle 3).' : 'They become residual risk. Exhaustive testing is impossible, so risk decides what you skip (principle 2).', 'FL-1.3.1');
          return;
        }
        const q = S.queue.find((x) => 'cond-' + x.k === id);
        S.cur = q.k;
        S.hinted = false;
        const lv = C.LEVELS[S.level];
        const d = DEF[q.id];
        const others = shuffle(lv.hand.filter((c) => c !== d.card), t).slice(0, 4);
        S.hand = shuffle([d.card, ...others], t);
        S.mode = 'card';
        return;
      }
      if (S.mode === 'card') {
        if (id === 'back') { S.cur = null; S.mode = 'pick'; return; }
        const card = id.slice(5);
        const q = cur(S); const d = DEF[q.id];
        const cost = costOf(S, card) + (q.late ? q.extra : 0);
        const wasWorn = worn(S, card);
        S.hours = Math.max(0, S.hours - cost);
        S.used[card] = (S.used[card] || 0) + 1;
        if (card === d.card) {
          S.order = shuffle([0, 1, 2, 3], t);
          S.mode = 'item';
          say(S, 'info', `${C.CARDS[card].name}: right technique`, (wasWorn ? 'This test is worn, so fresh test data cost +1 h (principle 5: tests wear out). ' : '') + (q.late ? 'Found late: this requirement defect now costs +2 h to chase (principle 3). ' : '') + 'Now pick the test input or coverage item.', C.CARDS[card].lo);
        } else {
          // K1: the wrong technique runs green while the defect stays hidden.
          if (!S.learn) S.conf -= 1;
          S.stats.wrongCard++;
          say(S, 'bad', 'Test passed. The defect is still there.', `${C.CARDS[card].name} can’t expose this one. ${d.clue} A passing test doesn’t prove there are no defects (principle 1).`, 'FL-1.3.1');
          if (S.hours <= 0) { S.cur = null; S.mode = 'pick'; }
        }
        return;
      }
      if (S.mode === 'item') {
        if (id === 'back') { S.cur = null; S.mode = 'pick'; return; }
        const q = cur(S); const d = DEF[q.id];
        const pick = S.order[Number(id.split('-')[1])];
        if (pick === d.right) {
          S.stats.right++;
          S.queue = S.queue.filter((x) => x.k !== q.k);
          S.caught.push({ id: q.id, level: S.level, L: q.L, I: q.I, late: q.late });
          S.levelCaught.push(q.id);
          S.cluster[d.module] = (S.cluster[d.module] || 0) + 1;
          S.pending = { id: q.id, fixFails: t.rand() < 0.2, sideFx: t.rand() < 0.35 };
          S.cur = null;
          S.mode = 'retest';
          say(S, 'good', `Defect found: ${d.title}`, `${d.why} You report it and a developer debugs and fixes it, because debugging isn’t testing. Defects cluster, so ${d.module} is now more suspect.`, C.CARDS[d.card].lo);
        } else {
          S.stats.wrongItem++;
          S.hours = Math.max(0, S.hours - 1);
          say(S, 'bad', 'Executed: no failure (−1 h)', `That input doesn’t reach the defect. ${d.clue}`, C.CARDS[d.card].lo);
          if (S.hours <= 0) { S.cur = null; S.mode = 'pick'; say(S, 'bad', 'Out of hours', 'The defect stays in the queue. Close the level when you are ready.', 'FL-5.3.1'); }
        }
        return;
      }
      if (S.mode === 'retest') {
        // K10 confirmation testing checks the fix; regression testing checks for side effects.
        const p = S.pending; const d = DEF[p.id];
        const kind = id.slice(3);
        S.hours = Math.max(0, S.hours - (kind === 'both' ? (S.up.auto ? 1 : 2) : RT_COST[kind]));
        const add = (why, title) => S.residual.push({ id: p.id + '-' + why, title, L: 3, I: why === 'reg' ? 3 : d.I, why });
        if (kind === 'both') {
          const found = [p.fixFails && 'the fix didn’t work', p.sideFx && 'the fix broke something nearby'].filter(Boolean);
          say(S, 'good', 'Confirmation + regression', found.length ? `Your retests caught that ${found.join(' and ')}. Sent back, fixed and retested.` : 'The fix holds and nothing nearby broke.', 'FL-2.2.3');
        } else if (kind === 'confirm') {
          if (p.fixFails) say(S, 'good', 'Confirmation test failed', 'The fix didn’t work. Sent back and fixed. Nobody checked for side effects, though.', 'FL-2.2.3');
          else say(S, 'info', 'Confirmation passed', 'The fix works. Whether it broke anything else, you won’t know until go-live.', 'FL-2.2.3');
          if (p.sideFx) add('reg', `Regression after fixing: ${d.title}`);
        } else {
          say(S, 'info', 'No retest', 'Hours saved, but an unverified fix is a risk you carry to go-live.', 'FL-2.2.3');
          if (p.fixFails) add('fix', `Unconfirmed fix: ${d.title}`);
          if (p.sideFx) add('reg', `Regression after fixing: ${d.title}`);
        }
        S.pending = null;
        S.mode = 'pick';
        return;
      }
      if (S.mode === 'report' && id === 'report-skip') {
        say(S, 'info', 'No report filed', 'Unreported defects can’t be tracked or learned from (FL-5.5).', 'FL-5.5.1');
        startRetro(S, t);
        return;
      }
      if (S.mode === 'report') {
        const r = C.REPORTS[S.order[Number(id.split('-')[1])]];
        if (r.ok) { S.conf = Math.min(START_CONF + 4, S.conf + 1); say(S, 'good', 'Clear report: +1 confidence', 'Enough to reproduce and resolve it, and to track quality. Some fields can be filled in automatically by a defect management tool (FL-5.5.1).', 'FL-5.5.1'); }
        else { S.conf -= 1; say(S, 'bad', 'Report bounced: −1 confidence', r.why, 'FL-5.5.1'); }
        startRetro(S, t);
        return;
      }
      if (S.mode === 'retro') {
        if (id === 'retro-skip') say(S, 'info', 'Retrospective skipped', 'No lessons learned, no improvement (FL-2.1.6).', 'FL-2.1.6');
        else {
          const r = C.RETROS.find((x) => x.id === S.retro[Number(id.split('-')[1])]);
          if (r.id === 'refresh') S.used = {};
          else if (r.id === 'whole') S.conf += 2;
          else S.up[r.id] = true;
          say(S, 'info', `Retrospective: ${r.name}`, r.text, r.lo);
        }
        S.level += 1;
        if (S.learn) startLesson(S, t); else enterLevel(S, t);
      }
    },

    status(S) {
      if (S.conf <= 0) return 'lost';
      if (S.mode !== 'done') return 'playing';
      return S.fallacy || S.escapedImpact >= ESCAPE_LIMIT ? 'lost' : 'won';
    },
    progress(S) { return Math.min(1, (S.level + (S.mode === 'done' ? 1 : 0)) / C.LEVELS.length); },
    phase(S) { return C.LEVELS[Math.min(S.level, C.LEVELS.length - 1)].id; },
    tags() { return []; },

    // Helpers the view reads (pure).
    view: { costOf, worn, DEF, ESCAPE_LIMIT, START_CONF, cur, LESSONS },
  };
})();
