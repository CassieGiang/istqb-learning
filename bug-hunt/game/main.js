// Bug Hunt view: renders state into the comic page and maps clicks and keys to legal actions.
{
  const C = window.BUG_HUNT_CONTENT;
  const R = window.GAME_RULES;
  const V = R.view;
  const K = window.GAKernel(R);
  const params = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MODULE_INK = { Payments: '#842950', Cards: '#553061', Savings: '#20584d', Loans: '#a7353a', Notifications: '#c7709f', Accounts: '#3c3a5c', 'Online banking': '#9b4d79', 'Mobile app': '#2e6b8a', Operations: '#6b5a2e' };
  const PRINCIPLES = ['Presence, not absence', 'Exhaustive impossible', 'Early testing saves', 'Defects cluster', 'Tests wear out', 'Context dependent', 'No-defects fallacy'];
  const riskClass = (n) => (n >= 15 ? 'hi' : n >= 9 ? 'md' : '');

  // A comic beetle: body, head, six legs, halftone shadow plane, one light edge. Spec defects carry a page.
  function bug(color, spec, small) {
    const legs = [-1, 0, 1].map((i) => `<path d="M${70 + i * 22} 84 l${-6 + i * 4} 26 M${70 + i * 22} 64 l${-6 + i * 4} -26" stroke="#241f3a" stroke-width="6" stroke-linecap="round" fill="none"/>`).join('');
    return `<svg class="${small ? '' : 'bug'}" viewBox="0 0 200 150" aria-hidden="true">
      <defs><pattern id="ht" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.7" fill="#241f3a" opacity=".45"/></pattern></defs>
      <ellipse cx="104" cy="136" rx="78" ry="10" fill="#241f3a" opacity=".25"/>
      ${legs}
      <ellipse cx="96" cy="74" rx="62" ry="40" fill="${color}" stroke="#241f3a" stroke-width="6"/>
      <path d="M40 84 Q96 124 152 84 Q150 108 96 113 Q46 110 40 84z" fill="url(#ht)"/>
      <path d="M96 36 V112" stroke="#241f3a" stroke-width="5"/>
      <path d="M58 52 Q72 40 90 40" stroke="#fffdf4" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/>
      <circle cx="162" cy="74" r="24" fill="${color}" stroke="#241f3a" stroke-width="6"/>
      <circle cx="168" cy="66" r="7" fill="#fffdf4" stroke="#241f3a" stroke-width="3"/><circle cx="170" cy="66" r="3" fill="#241f3a"/>
      <path d="M176 54 q10 -18 18 -20 M164 52 q2 -20 8 -26" stroke="#241f3a" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${spec ? '<g transform="translate(6 6) rotate(-10)"><rect width="44" height="54" fill="#fffdf4" stroke="#241f3a" stroke-width="4"/><path d="M8 14h28M8 24h28M8 34h18" stroke="#241f3a" stroke-width="4"/></g>' : '<g transform="translate(8 4)"><path d="M22 0 28 16 44 10 34 24 48 34 30 34 30 50 20 36 6 46 12 30 0 22 16 18z" fill="#ffe174" stroke="#241f3a" stroke-width="4"/></g>'}
    </svg>`;
  }

  function mast(S) {
    $('#track').innerHTML = C.LEVELS.map((l, i) => `<li class="${i < S.level || S.mode === 'done' ? 'done' : i === S.level ? 'now' : ''}" ${i === S.level ? 'aria-current="step"' : ''}>${esc(l.short)}</li>`).join('');
    const budget = C.LEVELS[S.level].budget + (S.up.budget ? 2 : 0) + 2;
    $('#stats').innerHTML = `
      <div class="stat"><b>${S.mode === 'choose' || S.mode === 'lesson' ? '–' : S.hours + ' h'}</b><div class="meter"><i style="width:${Math.min(100, (S.hours / budget) * 100)}%"></i></div><span>Test hours</span></div>
      <div class="stat"><b>${Math.max(0, S.conf)}</b><div class="meter conf"><i style="width:${Math.min(100, (Math.max(0, S.conf) / 14) * 100)}%"></i></div><span>Confidence</span></div>
      ${S.learn ? `<div class="stat"><b>${S.quiz.right}/${S.quiz.total}</b><span>Lesson checks</span></div>` : ''}<div class="stat"><b>${S.caught.length}</b><span>Found</span></div>
      <div class="stat"><b>${S.residual.length}</b><span>Residual risk</span></div>`;
  }

  function encounter(S, q, extra) {
    const d = V.DEF[q.id];
    const risk = q.L * q.I;
    const text = q.late ? d.late : d.symptom;
    return `<div class="panel-head"><div><h2>${esc(d.title)}</h2>
      <div class="chips"><span class="chip">${esc(d.module)}</span>${q.late ? '<span class="chip late">Found late: +2 h</span>' : ''}${q.clustered ? '<span class="chip cluster">Cluster: more defects likely here</span>' : ''}</div></div>
      <div data-ga-world-surface class="risk ${riskClass(risk)}"><b>${risk}</b><span>L${q.L} × I${q.I} risk</span></div></div>
      <div class="scene">${bug(MODULE_INK[d.module] || '#842950', d.show === 'spec' && !q.late)}
      <div data-ga-world-surface class="balloon"><span class="kind ${d.show === 'spec' && !q.late ? 'spec' : ''}">${d.show === 'spec' && !q.late ? 'Work product' : 'Failure!'}</span><div>${esc(text)}</div>${d.card === 'review' ? `<ol class="spec">${d.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div></div>${extra || ''}`;
  }

  function panel(S) {
    const lv = C.LEVELS[S.level];
    const p = $('#panel');
    if (S.mode === 'choose') {
      p.innerHTML = `<span data-ga-world-surface class="step">Release 4.2 · Kestrel Bank test lab</span>
        <div class="panel-head"><div><h2>How do you want to play?</h2></div></div>
        <div class="scene">${bug('#842950', false)}<div data-ga-world-surface class="balloon"><span class="kind">Choose</span><div><b>Learn from zero</b> teaches the whole ISTQB Foundation syllabus as you go: a short lesson before each test level, then you use it on real bank defects with free hints. <b>Exam drill</b> skips the lessons and hints. Use it to check yourself.</div></div></div>`;
    } else if (S.mode === 'lesson') {
      const lesson = V.LESSONS[S.level]; const pg = lesson.pages[S.lesson.page];
      const done = S.lesson.answered !== null;
      const ok = done && S.lesson.answered === pg.check.right;
      p.innerHTML = `<span data-ga-world-surface class="step">Lesson ${S.level + 1} · ${esc(lesson.chapter)} · page ${S.lesson.page + 1} of ${lesson.pages.length}</span>
        <div class="panel-head"><div><h2>${esc(pg.title)}</h2><div class="chips"><span class="chip">${esc(pg.lo)}</span><span class="chip">Next level: ${esc(lv.name)}</span></div></div></div>
        <div class="lesson">${pg.body.map((b) => b.startsWith('• ') ? `<p class="li">${esc(b.slice(2))}</p>` : `<p>${esc(b)}</p>`).join('')}</div>
        <div data-ga-world-surface class="example"><b>At Kestrel Bank:</b> ${esc(pg.example)}</div>
        <p data-ga-world-surface class="question">Check: ${esc(pg.check.q)}</p>
        ${done ? `<div class="verdict ${ok ? 'good' : 'bad'}"><b>${ok ? 'Correct.' : 'Not quite. Answer: ' + esc(pg.check.items[pg.check.right]) + '.'}</b> ${esc(pg.check.why)}</div>` : ''}`;
    } else if (S.mode === 'plan') {
      const ev = C.EVENTS.find((e) => e.id === S.event);
      p.innerHTML = `<span data-ga-world-surface class="step">Test planning · ${esc(lv.name)}</span>
        <div class="panel-head"><div><h2>${esc(ev.title)}</h2><div class="chips"><span class="chip">${esc(lv.budget + (S.up.budget ? 2 : 0))} h budgeted</span><span class="chip">Right call +2 h · wrong −1 h</span></div></div></div>
        <div class="scene">${bug('#553061', true)}<div data-ga-world-surface class="balloon"><span class="kind spec">Stand-up</span><div>${esc(lv.basis)} ${S.queue.length} test conditions are waiting.</div></div></div>
        <p data-ga-world-surface class="question">${esc(ev.text)}</p>`;
    } else if (S.mode === 'pick') {
      p.innerHTML = `<span data-ga-world-surface class="step">Test analysis · what to test?</span>
        <div class="panel-head"><div><h2>${esc(lv.name)}</h2><p data-ga-world-surface class="basis">${esc(lv.basis)}</p></div></div>
        ${S.queue.length ? `<div class="queue">${S.queue.map((q, i) => { const d = V.DEF[q.id]; const r = q.L * q.I; return `<button type="button" class="cond" data-ga-world-surface data-ga-action="cond-${q.k}" data-ga-world-object="${q.k}" ${S.hours <= 0 ? 'disabled' : ''}>${bug(MODULE_INK[d.module] || '#842950', d.show === 'spec' && !q.late, true)}<span><strong>${esc(d.title)}</strong><small>${esc(d.module)}${q.late ? ' · found late' : ''}${q.clustered ? ' · cluster' : ''}</small></span><span class="r ${riskClass(r)}">${r}</span></button>`; }).join('')}</div>` : '<p data-ga-world-surface class="question">All test conditions handled. Close the level to move on.</p>'}`;
    } else if (S.mode === 'card') {
      p.innerHTML = `<span data-ga-world-surface class="step">Test design · how to test?</span>${encounter(S, V.cur(S))}`;
    } else if (S.mode === 'item') {
      const d = V.DEF[V.cur(S).id];
      p.innerHTML = `<span data-ga-world-surface class="step">Implementation & execution · pick the test data</span>${encounter(S, V.cur(S), `<p data-ga-world-surface class="question">${esc(d.q)}</p>`)}`;
    } else if (S.mode === 'retest') {
      const d = V.DEF[S.pending.id];
      p.innerHTML = `<span data-ga-world-surface class="step">After the fix · confirmation & regression</span>
        <div class="panel-head"><div><h2>Fixed: ${esc(d.title)}</h2><div class="chips"><span class="chip">${esc(d.module)}</span></div></div></div>
        <div class="scene">${bug('#20584d', false)}<div data-ga-world-surface class="balloon"><span class="kind spec">Dev</span><div>“Fixed it in build 4.2-rc${S.caught.length + 2}. Can you check?”</div></div></div>
        <p data-ga-world-surface class="question">Confirmation testing reruns the failed test on the fix. Regression testing checks that nothing nearby broke. What do you run?</p>`;
    } else if (S.mode === 'report') {
      const last = V.DEF[S.levelCaught[S.levelCaught.length - 1]];
      p.innerHTML = `<span data-ga-world-surface class="step">Defect management · write it up</span>
        <div class="panel-head"><div><h2>Report: ${esc(last.title)}</h2></div></div>
        <p data-ga-world-surface class="basis">Which defect report do you file? It must let someone else reproduce and resolve the problem, and track quality.</p>`;
    } else if (S.mode === 'retro') {
      p.innerHTML = `<span data-ga-world-surface class="step">Test completion · retrospective</span>
        <div class="panel-head"><div><h2>${esc(lv.name)}: done</h2><div class="chips"><span class="chip">Found ${S.levelCaught.length}</span><span class="chip">Residual risk ${S.residual.length}</span></div></div></div>
        <p data-ga-world-surface class="basis">What went well, what didn’t, what to improve? Choose one improvement for the next levels.</p>`;
    } else p.innerHTML = '';
  }

  function tray(S) {
    const legal = new Set(K.api.legalActions().map((a) => a.id));
    const t = $('#tray');
    let n = 0;
    const key = () => `<span class="key">${++n}</span>`;
    if (S.mode === 'choose') {
      t.innerHTML = `<button type="button" class="opt w" data-ga-world-surface data-ga-action="mode-learn">${key()}<span>Learn from zero<small>Lessons before each level, free hints, gentler penalties. About 60–90 minutes.</small></span></button>
        <button type="button" class="opt w" data-ga-world-surface data-ga-action="mode-play">${key()}<span>Exam drill<small>Straight into the release. No lessons or hints. About 25 minutes.</small></span></button>`;
      return;
    }
    if (S.mode === 'lesson') {
      const pg = V.LESSONS[S.level].pages[S.lesson.page];
      t.innerHTML = (S.lesson.answered === null
        ? S.order.map((ix, i) => `<button type="button" class="opt w" data-ga-world-surface data-ga-action="quiz-${i}">${key()}<span>${esc(pg.check.items[ix])}</span></button>`).join('')
        : `<button type="button" class="opt w" data-primary-opt data-ga-world-surface data-ga-action="lesson-next">${key()}<span>${S.lesson.page + 1 < V.LESSONS[S.level].pages.length ? 'Next page →' : 'Start the level →'}<small>${esc(V.LESSONS[S.level].title)}</small></span></button>`) +
        `<button type="button" data-ga-world-surface class="side-btn" data-ga-action="lesson-skip"><b>Skip</b>straight to the level</button>`;
      return;
    }
    if (S.mode === 'card') {
      const q = V.cur(S);
      t.innerHTML = S.hand.map((id) => {
        const c = C.CARDS[id]; const cost = V.costOf(S, id) + (q.late ? q.extra : 0); const worn = V.worn(S, id);
        return `<button type="button" class="card f-${c.family}" data-ga-world-surface data-ga-action="card-${id}" ${legal.has('card-' + id) ? '' : 'disabled'}>
          <span class="top"><span>${esc(c.tag)}</span><span class="cost ${cost > c.cost ? 'up' : ''}">${cost}</span></span>
          <h4>${esc(c.name)}</h4><p>${esc(c.tip)}</p>
          <span class="foot">${key()}<span class="${worn ? 'worn' : ''}">${worn ? 'Worn +1 h' : esc(c.lo)}</span></span></button>`;
      }).join('') + (legal.has('hint') ? `<button type="button" data-ga-world-surface class="side-btn hint" data-ga-action="hint"><b>Hint</b>free in Learn mode</button>` : '') + `<button type="button" data-ga-world-surface class="side-btn" data-ga-action="back"><b>Back</b>to the conditions</button>`;
    } else if (S.mode === 'plan' || S.mode === 'item' || S.mode === 'report') {
      const items = S.mode === 'plan' ? C.EVENTS.find((e) => e.id === S.event).items : S.mode === 'item' ? V.DEF[V.cur(S).id].items : C.REPORTS.map((r) => r.text);
      const skip = { plan: ['plan-skip', 'Skip', 'no bonus, no risk'], item: ['back', 'Back', 'leave it for now'], report: ['report-skip', 'Skip', 'file nothing'] }[S.mode];
      t.innerHTML = S.order.slice(0, items.length).map((ix, i) => `<button type="button" class="opt w" data-ga-world-surface data-ga-action="${S.mode}-${i}">${key()}<span>${esc(items[ix])}</span></button>`).join('') +
        (legal.has('hint') ? `<button type="button" data-ga-world-surface class="side-btn hint" data-ga-action="hint"><b>Hint</b>free in Learn mode</button>` : '') +
        `<button type="button" data-ga-world-surface class="side-btn" data-ga-action="${skip[0]}"><b>${skip[1]}</b>${skip[2]}</button>`;
    } else if (S.mode === 'pick') {
      if (S.hours > 0) n = S.queue.length;
      t.innerHTML = `<button type="button" class="opt w" data-ga-world-surface data-ga-action="close">${key()}<span>Close ${esc(C.LEVELS[S.level].name.toLowerCase())}<small>${S.queue.length ? `${S.queue.length} untested condition${S.queue.length > 1 ? 's' : ''} ${S.level === 0 ? 'will come back later, at a higher cost.' : 'become residual risk at go-live.'}` : 'Exit criteria met: every condition handled.'}${S.hours <= 0 ? ' You are out of hours.' : ''}</small></span></button>`;
    } else if (S.mode === 'retest') {
      const both = S.up.auto ? 1 : 2;
      t.innerHTML = [
        ['rt-both', `Confirmation + regression · ${both} h`, 'Rerun the failed test and the regression suite around it.'],
        ['rt-confirm', 'Confirmation only · 1 h', 'Rerun the failed test on the new build.'],
        ['rt-skip', 'Skip retesting · 0 h', 'Trust the fix and save the hours.'],
      ].map(([id, h, s]) => `<button type="button" class="opt w" data-ga-world-surface data-ga-action="${id}" ${legal.has(id) ? '' : 'disabled'}>${key()}<span>${h}<small>${s}</small></span></button>`).join('');
    } else if (S.mode === 'retro') {
      t.innerHTML = S.retro.map((id, i) => { const r = C.RETROS.find((x) => x.id === id); return `<button type="button" class="opt w" data-ga-world-surface data-ga-action="retro-${i}">${key()}<span>${esc(r.name)}<small>${esc(r.text)} (${esc(r.lo)})</small></span></button>`; }).join('') +
        `<button type="button" data-ga-world-surface class="side-btn" data-ga-action="retro-skip"><b>Skip</b>no improvement</button>`;
    } else t.innerHTML = '';
  }

  function side(S) {
    const hit = new Set();
    for (const m of S.feed) { const mm = m.text.match(/principle (\d)/g); if (mm) mm.forEach((x) => hit.add(Number(x.slice(-1)))); }
    $('#side').innerHTML = `<div class="box"><p class="goal" data-ga-goal><b>Goal:</b> reach go-live with confidence above 0 and escaped-defect impact under ${V.ESCAPE_LIMIT}.</p><h3>The seven principles</h3><ul class="principles">${PRINCIPLES.map((p, i) => `<li style="${hit.has(i + 1) ? 'background:var(--surface)' : ''}">${i + 1}. ${p}</li>`).join('')}</ul></div>
      <div class="box feed"><h3>Test log</h3>${S.feed.slice(0, 1).map((m) => `<div class="msg ${m.tone}" ${lastAct ? `data-ga-confirmed="${esc(lastAct)}"` : ''}><b>${esc(m.head)}</b>${esc(m.text)}${m.lo ? `<br><span class="lo">${esc(m.lo)}</span>` : ''}</div>`).join('')}</div>`;
  }

  function ending(S) {
    const st = K.api.status();
    const end = $('#end');
    if (st === 'playing') { end.hidden = true; return; }
    const found = S.caught.length;
    const ddp = found + S.escaped.length ? Math.round((found / (found + S.escaped.length)) * 100) : 100;
    const cause = S.conf <= 0 ? 'Stakeholders lost confidence in testing and cancelled the release.'
      : S.fallacy ? 'Every test passed, but branch staff couldn’t use the new loan form. Absence-of-defects fallacy: verification without validation (principle 7).'
      : S.escapedImpact >= V.ESCAPE_LIMIT ? `Escaped defects hit customers with total impact ${S.escapedImpact}, beyond the limit of ${V.ESCAPE_LIMIT}.`
      : `Live, with escaped impact ${S.escapedImpact} of ${V.ESCAPE_LIMIT}. Testing reduced the risk; it didn’t prove the absence of defects (principle 1).`;
    end.className = 'ga-menu ' + st;
    $('#end-body').innerHTML = `<span class="stamp">${st === 'won' ? 'Released' : 'Release failed'}</span>
      <h2>Test completion report</h2><p data-ga-cause>${esc(cause)}</p>
      <div class="kpis"><div class="kpi"><b>${found}</b><span>defects found before release</span></div><div class="kpi"><b>${S.escaped.length}</b><span>escaped to production</span></div>
      <div class="kpi"><b>${ddp}%</b><span>defect detection percentage</span></div><div class="kpi"><b>${S.stats.wrongCard}</b><span>wrong-technique runs</span></div></div>
      ${S.escaped.length ? `<p><b>Escaped after go-live:</b></p><ul class="esc">${S.escaped.map((r) => `<li>${esc(r.title)} (impact ${r.I})${r.why === 'reg' ? ': a regression nobody looked for' : r.why === 'fix' ? ': an unconfirmed fix' : ': never tested'}</li>`).join('')}</ul>` : ''}
      <p class="recap">Metrics like DDP are typical test completion measures (FL-5.3.1).</p>
      <button type="button" class="ga-button" data-primary data-ga-ui="restart" data-ga-restart>New release (R)</button>`;
    end.hidden = false;
  }

  function codex(open) {
    const el = $('#codex');
    if (!open) { el.hidden = true; return; }
    el.innerHTML = `<div class="codex-head"><h2>Lessons</h2><button type="button" class="ga-button" id="codex-close">Close</button></div>
      <p>The whole syllabus as taught in Learn mode. Open any page to review it.</p>` +
      V.LESSONS.map((l, i) => `<section><h3>${i + 1}. ${esc(l.title)} <small>(${esc(l.chapter)}, before ${esc(C.LEVELS[i].name)})</small></h3>${l.pages.map((pg) => `<details><summary>${esc(pg.title)} <span class="lo">${esc(pg.lo)}</span></summary>${pg.body.map((b) => b.startsWith('• ') ? `<p class="li">${esc(b.slice(2))}</p>` : `<p>${esc(b)}</p>`).join('')}<p class="example"><b>At Kestrel Bank:</b> ${esc(pg.example)}</p></details>`).join('')}</section>`).join('');
    el.hidden = false;
    $('#codex-close').focus();
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#lessons-btn')) codex(true);
    else if (e.target.closest('#codex-close')) codex(false);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#codex').hidden) { e.stopImmediatePropagation(); codex(false); } }, true);

  let lastMsg = null;
  function toast(S) {
    if (!S.msg || S.msg === lastMsg || params.has('fast')) { lastMsg = S.msg; return; }
    lastMsg = S.msg;
    if (S.msg.tone === 'info') return;
    let el = document.getElementById('ga-toast');
    if (!el) { el = document.createElement('div'); el.id = 'ga-toast'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
    el.textContent = S.msg.tone === 'good' ? 'Gotcha!' : 'Missed!';
    el.className = S.msg.tone; void el.offsetWidth; el.classList.add('go');
  }

  function fit() { const z = Math.max(0.7, Math.min(innerWidth / 1280, innerHeight / 800, 1.6)); document.documentElement.style.setProperty('--z', z); }
  addEventListener('resize', fit); fit();
  const PROMPTS = { choose: 'Start here: new to ISTQB? Pick this', lesson: 'Next: read the page, then answer the check', plan: 'Start here: choose one of the answers', pick: 'Next: test the highest-risk condition', card: 'Next: play the technique that exposes it', item: 'Next: pick the test input', retest: 'Next: decide how to retest the fix', report: 'Next: file the clearest report', retro: 'Next: choose an improvement' };
  function prompt(S) {
    if (S.turn > 6 || K.api.status() !== 'playing' || !(S.mode === 'choose' || S.mode === 'lesson' || S.mode === 'plan' || S.mode === 'pick')) return;
    const acts = K.api.legalActions().filter((a) => !a.idle);
    let target = acts[0];
    if (S.mode === 'pick') target = acts.slice().sort((a, b) => { const q = (x) => S.queue.find((y) => 'cond-' + y.k === x.id); return q(b).L * q(b).I - q(a).L * q(a).I; })[0];
    const el = target && document.querySelector(`[data-ga-action="${target.id}"]`);
    if (!el) return;
    const tag = document.createElement('small');
    tag.className = 'prompt'; tag.dataset.gaPrompt = target.id; tag.textContent = PROMPTS[S.mode] || 'Next';
    (el.querySelector(':scope > span:not(.key)') || el).append(tag);
  }
  function render() { const S = K.S; $('#stage').classList.toggle('reading', S.mode === 'lesson'); mast(S); panel(S); tray(S); side(S); ending(S); toast(S); prompt(S);
    const st = document.querySelector('#panel .step'); if (st && lastAct) st.setAttribute('data-ga-confirmed', lastAct); }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-ga-restart]')) { K.api.reset(Math.floor(Math.random() * 1e6) + 1); return; }
    const b = e.target.closest('[data-ga-action]');
    if (b && !b.disabled) K.api.step(b.getAttribute('data-ga-action'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !$('#codex').hidden) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 9) {
      const btns = [...document.querySelectorAll('#panel .cond:not(:disabled)'), ...document.querySelectorAll('#tray [data-ga-action]:not(:disabled)')];
      const b = btns[n - 1];
      if (b) { e.preventDefault(); K.api.step(b.getAttribute('data-ga-action')); }
    }
    if (e.key.toLowerCase() === 'h' && document.querySelector('[data-ga-action="hint"]')) K.api.step('hint');
    if (e.key.toLowerCase() === 'b') { const b = document.querySelector('[data-ga-action="back"]'); if (b) K.api.step('back'); }
  });

  let lastAct = null;
  K.on((ev, a) => { lastAct = ev === 'step' && a ? a.id : ev === 'reset' ? null : lastAct; render(); });
  K.api.reset(Number(params.get('seed')) || Math.floor(Math.random() * 1e6) + 1);
  window.__GA__ = K.api;
  render();
}
