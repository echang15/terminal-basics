/* Pages, progress and the four stages of a lesson. */
{
const TB = globalThis.TB, { esc, INT } = TB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main-content');
/* `code` and **bold**, everything else escaped */
const md = TB.md = s => String(s).split('`').map((x, i) => i % 2 ? `<code>${esc(x)}</code>` : esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')).join('');

/* ---------- progress, kept in this browser ---------- */
const KEY = 'terminal-basics-v1';
let S = { os: /Win/.test(navigator.platform || navigator.userAgent) ? 'p' : 'b', done: {}, last: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.done) S = { ...S, ...s, last: s.last || {} }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const STAGES = [['learn', 'Learn'], ['watch', 'Watch'], ['practice', 'Practice'], ['check', 'Check']];
const prog = id => S.done[S.os + ':' + id] || {};
const mark = (id, st) => { (S.done[S.os + ':' + id] ??= {})[st] = 1; save(); refresh(); };
const finished = id => { const p = prog(id); return !!(p.practice && p.check); };
const count = l => l.filter(x => finished(x.id)).length;
const LS = TB.LESSONS, nextUp = () => LS.find(l => !finished(l.id));

let live = null; // whatever needs stopping when the page changes
const stop = () => { live?.(); live = null; };

/* ---------- pictures for the concept cards ---------- */
const VIS = {
  term: ([rows]) => `<pre class="mini ${S.os === 'p' ? 'ps' : 'sh'}">${rows.map(([p, t]) => p === '!' ? `<span class="err">${esc(t)}</span>` : p ? `<b>${esc(p)}</b> <span class="in">${esc(t)}</span>` : esc(t) || ' ').join('\n')}</pre>`,
  parts: ([p]) => `<ul class="parts">${p.map(([a, b, c]) => `<li><code>${esc(a)}</code><b>${esc(b)}</b><span>${esc(c)}</span></li>`).join('')}</ul>`,
  pair: ([a, b, rows]) => `<table class="pair"><thead><tr><th>${esc(a)}</th><th>${esc(b)}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${md(r[0])}</td><td>${md(r[1])}</td></tr>`).join('')}</tbody></table>`,
  flow: ([s]) => `<ol class="flow">${s.map(x => `<li>${md(x)}</li>`).join('')}</ol>`,
  tree: ([t]) => `<pre class="tree">${esc(t)}</pre>`,
  keys: ([k]) => `<dl class="kb">${k.map(([a, b]) => `<div><dt><kbd>${esc(a)}</kbd></dt><dd>${md(b)}</dd></div>`).join('')}</dl>`,
  tip: ([t]) => `<p class="tip">${md(t)}</p>`, warn: ([t]) => `<p class="tip warn"><b>Careful.</b> ${md(t)}</p>`,
};
const vis = ([k, ...a]) => VIS[k](a);

/* ---------- home ---------- */
const TILES = [
  ['Photos', 'ls Photos', 'ls Photos', '<circle cx="24" cy="17" r="5"/><path d="M6 40 19 24l8 9 5-6 10 13z"/>'],
  ['Notes', 'cat notes.txt', 'cat notes.txt', '<path d="M11 7h26v34H11z"/><path class="ln" d="M17 16h14M17 23h14M17 30h9"/>'],
  ['Clock', 'date', 'Get-Date', '<circle cx="24" cy="24" r="17"/><path class="ln" d="M24 13v11l8 5"/>'],
  ['New folder', 'mkdir Trips', 'mkdir Trips', '<path d="M5 12h15l4 5h19v23H5z"/><path class="ln" d="M24 23v11M18.500 28.500h11"/>'],
];
function home() {
  const n = count(LS), next = nextUp(), started = Object.keys(S.done).some(k => k.startsWith(S.os));
  document.title = 'Terminal basics';
  main.innerHTML = `<section class="hero band"><div class="hero-in"><div class="pitch">
      <h1>${n === LS.length ? 'You speak terminal now' : 'From tapping to typing'}</h1>
      <p>${n === LS.length ? 'Every lesson is done. Keep the cheat sheet handy, and go and use the real thing.' : 'You know how to tap and swipe. Learn the other way to run a computer, one small step at a time. Start with zero knowledge and finish ready for AWS CLI, Claude Code and tools like them.'}</p>
      <a class="btn" href="#${next ? next.id : 'playground'}">${next ? (started ? 'Continue: ' + esc(next.title) : 'Start the first lesson') : 'Open the playground'}</a>
    </div>
    <div class="stagepic"><div class="tablet"><p>Tap an icon</p><div class="tiles">${TILES.map((t, i) => `<button type="button" data-t="${i}"><svg viewBox="0 0 48 48" aria-hidden="true">${t[3]}</svg>${t[0]}</button>`).join('')}</div></div><div id="hero-term"></div></div></div></section>
    <section class="band how"><h2>Every lesson has the same four steps</h2><ol>
      <li><b>Learn</b>Swipe through a few short cards about one idea.</li><li><b>Watch</b>See it typed for real, with a note on each line.</li>
      <li><b>Practice</b>Do it yourself in a safe terminal. It checks your work and gives hints.</li><li><b>Check</b>Answer two or three quick questions.</li></ol></section>
    <section class="band course" id="outline"><div class="head"><h2>The course</h2><p><b>${n}</b> of ${LS.length} lessons done on the ${S.os === 'p' ? 'Windows' : 'Linux / Mac'} track</p></div>
      ${TB.MODULES.map(m => { const l = LS.filter(x => x.m === m.id); return `<div class="mod"><div><h3>${esc(m.title)}</h3><p>${esc(m.blurb)}</p><div class="meter" role="img" aria-label="${count(l)} of ${l.length} done"><i style="width:${count(l) / l.length * 100}%"></i></div></div>
        <ol>${l.map(x => `<li><a href="#${x.id}" class="${finished(x.id) ? 'done' : ''}"><span class="tick" aria-hidden="true"></span><span><b>${esc(x.title)}</b><small>${esc(x.sum)}</small></span>${x === next ? '<em>Next</em>' : ''}${finished(x.id) ? '<span class="sr">Done</span>' : ''}</a></li>`).join('')}</ol></div>`; }).join('')}
      <p class="fine">Your progress is saved in this browser only. <button type="button" class="link" id="wipe">Erase my progress</button></p></section>`;
  const t = new TB.Terminal($('#hero-term'), { os: S.os, onReset() {} });
  t.ready.then(() => t.note('A safe practice terminal. Tap an icon to see its command, or type `hello` to see what a harmless error looks like.'));
  live = () => { t.interrupt(); t.gen++; };
  $$('.tiles button').forEach(b => b.onclick = async () => { if (t.busy) return; const c = TILES[b.dataset.t][S.os === 'p' ? 2 : 1]; if (/mkdir/.test(c) && t.sh.has('Trips')) return t.run('ls'); t.input.value = ''; for (const ch of c) { t.input.value += ch; await new Promise(r => setTimeout(r, 35)); } t.run(t.input.value); });
  $('#wipe').onclick = e => { const b = e.target; if (b.dataset.sure) { S.done = {}; S.last = {}; save(); go(); } else { b.dataset.sure = 1; b.textContent = 'Click again to erase everything'; } };
}

/* ---------- lesson ---------- */
let refresh = () => {};
function lesson(raw, stage) {
  const l = TB.pick(raw, S.os), i = LS.indexOf(raw), mod = TB.MODULES.find(m => m.id === l.m), next = LS[i + 1], prev = LS[i - 1];
  document.title = l.title + ' · Terminal basics';
  main.innerHTML = `<div class="lesson"><aside><details ${innerWidth > 1040 ? 'open' : ''}><summary>All lessons</summary><nav aria-label="Lessons">${TB.MODULES.map(m => `<p>${esc(m.title)}</p><ol>${LS.filter(x => x.m === m.id).map(x => `<li><a href="#${x.id}" data-l="${x.id}" ${x === raw ? 'aria-current="page"' : ''}><span class="tick" aria-hidden="true"></span>${esc(TB.pick(x.title, S.os))}</a></li>`).join('')}</ol>`).join('')}</nav></details></aside>
    <article><p class="crumb">${esc(mod.title)}, lesson ${LS.filter(x => x.m === l.m).indexOf(raw) + 1} of ${LS.filter(x => x.m === l.m).length}</p><h1>${esc(l.title)}</h1><p class="sum">${esc(l.sum)}</p>
    <div class="stages" role="tablist" aria-label="Lesson steps">${STAGES.map(([k, n]) => `<button type="button" role="tab" id="tab-${k}" data-s="${k}" aria-controls="stage">${n}</button>`).join('')}</div>
    <div id="stage" role="tabpanel" tabindex="-1"></div></article></div>`;
  refresh = () => { const p = prog(l.id); $$('.stages button').forEach(b => { b.classList.toggle('done', !!p[b.dataset.s]); }); $$('aside [data-l]').forEach(a => a.classList.toggle('done', finished(a.dataset.l))); };
  const box = $('#stage');
  const open = (s, focus) => {
    stop(); S.last[l.id] = s; save(); $$('.stages button').forEach(b => { const on = b.dataset.s === s; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    box.setAttribute('aria-labelledby', 'tab-' + s); box.className = 's-' + s; ({ learn, watch, practice, check })[s](); refresh();
    if (focus) { const top = $('.stages').getBoundingClientRect().top; if (top < 0) scrollTo({ top: scrollY + top - 70 }); box.focus({ preventScroll: true }); }
  };
  $$('.stages button').forEach((b, k, all) => { b.onclick = () => open(b.dataset.s); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = all[(k + d + 4) % 4]; n.click(); n.focus(); } }; });

  function learn() {
    box.innerHTML = `<div class="deck" id="deck" tabindex="0" aria-label="Concept cards. Swipe or use the arrow keys.">${l.learn.map((c, k) => `<section class="card" aria-label="Card ${k + 1} of ${l.learn.length}"><div><h2>${md(c.h)}</h2><p>${md(c.t)}</p></div><div class="vis">${vis(c.v)}</div></section>`).join('')}</div>
      <div class="ctl"><button type="button" class="btn alt" id="card-prev">Back</button><span class="pips" aria-hidden="true">${l.learn.map(() => '<i></i>').join('')}</span><span class="sr" id="card-n" aria-live="polite"></span><button type="button" class="btn" id="card-next">Next</button></div>`;
    const deck = $('#deck'), cards = $$('.card', deck), N = cards.length; let at = 0;
    const show = () => { $$('.pips i', box).forEach((p, k) => p.classList.toggle('on', k <= at)); $('#card-prev').disabled = !at; $('#card-next').textContent = at === N - 1 ? 'Watch it in action' : 'Next'; $('#card-n').textContent = `Card ${at + 1} of ${N}`; if (at === N - 1) mark(l.id, 'learn'); };
    const to = k => { at = Math.max(0, Math.min(N - 1, k)); deck.scrollTo({ left: cards[at].offsetLeft - cards[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); show(); };
    let tm; deck.onscroll = () => { clearTimeout(tm); tm = setTimeout(() => { const k = Math.round(deck.scrollLeft / deck.clientWidth); if (k !== at) { at = k; show(); } }, 120); };
    deck.onkeydown = e => { if (e.key === 'ArrowRight') { e.preventDefault(); to(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); to(at - 1); } };
    $('#card-prev').onclick = () => to(at - 1); $('#card-next').onclick = () => at === N - 1 ? open('watch', true) : to(at + 1);
    live = () => clearTimeout(tm); show();
  }

  function watch() {
    const W = l.watch;
    box.innerHTML = `<div class="split"><div><div id="demo"></div><p class="say" id="say" aria-live="polite">Press play and watch. Click any line on the list to jump to it.</p>
      <div class="ctl"><button type="button" class="btn alt" id="w-play">Play</button><button type="button" class="btn alt" id="w-step">Next line</button><button type="button" class="btn" id="w-go">Try it yourself</button></div></div>
      <ol class="script">${W.map((w, k) => `<li><button type="button" data-w="${k}"><code>${w.act ? 'Open a new window' : esc(w.type)}</code><span>${md(w.say)}</span></button></li>`).join('')}</ol></div>`;
    const t = new TB.Terminal($('#demo'), { os: S.os, setup: raw.setup, demo: true }); let at = -1, playing = false, tok = 0, last = -1;
    const ui = () => { $$('.script button', box).forEach((b, k) => { b.classList.toggle('on', k === at); b.classList.toggle('past', k < at); }); $('#w-play').textContent = playing ? 'Pause' : last >= W.length - 1 ? 'Watch again' : 'Play'; $('#w-step').disabled = last >= W.length - 1; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const go = async (k, on) => { // rebuild the terminal if we are not simply moving to the next line
      const me = ++tok; playing = on; t.interrupt();
      try {
        if (k !== last + 1 || t.dirty) { await t.reset(); last = -1; for (let j = 0; j < k; j++) { await t.demoStep(W[j], true); if (me !== tok) return; last = j; } }
        else await t.ready;
        for (; k < W.length; k++) {
          at = k; ui(); $('#say').innerHTML = md(W[k].say); const li = $(`[data-w="${k}"]`).parentElement, ol = li.parentElement; if (ol.scrollHeight > ol.clientHeight) ol.scrollTop = li.offsetTop - ol.offsetTop - 40;
          if (playing) await wait(Math.min(2600, 500 + W[k].say.length * 18)); if (me !== tok) return;
          t.dirty = true; await t.demoStep(W[k]); if (me !== tok) return; t.dirty = false; last = k;
          if (k === W.length - 1) { mark(l.id, 'watch'); playing = false; }
          ui(); if (!playing) return; await wait(1700); if (me !== tok) return;
        }
      } catch (e) { if (e !== INT) throw e; }
    };
    $('#w-play').onclick = () => { if (playing) { playing = false; ui(); } else go(last >= W.length - 1 ? 0 : last + 1, true); };
    $('#w-step').onclick = () => go(last + 1, false);
    $$('.script button', box).forEach(b => b.onclick = () => go(+b.dataset.w, false));
    $('#w-go').onclick = () => { mark(l.id, 'watch'); open('practice', true); };
    live = () => { tok++; t.interrupt(); t.gen++; }; ui();
  }

  function practice() {
    box.innerHTML = `<div class="split"><div id="lab"></div><div class="tasks"><h2>Your turn <small id="step"></small></h2><ol id="tasks"></ol><p id="cheer" class="cheer" aria-live="polite"></p></div></div>`;
    let at = 0, tries = 0, help = 0;
    const T = l.tasks, fmt = s => typeof s === 'string' ? s : s.act ? 'Click "New window"' : s.type;
    const draw = () => {
      $('#step').textContent = at < T.length ? `${at + 1} of ${T.length}` : '';
      $('#tasks').innerHTML = T.map((x, k) => `<li class="${k < at ? 'done' : k === at ? 'now' : ''}"><span class="tick" aria-hidden="true"></span><div><p>${md(x.do)}</p>${k === at ? `${help > 0 ? `<p class="hint">${md(x.hint)}</p>` : ''}${help > 1 ? `<p class="hint">Type: ${x.sol.map(s => `<code>${esc(fmt(s))}</code>`).join(' then ')}</p>` : ''}${help < 2 ? `<button type="button" class="link" id="help">${help ? 'Show me the answer' : 'Give me a hint'}</button>` : ''}` : ''}</div></li>`).join('');
      const h = $('#help'); if (h) h.onclick = () => { help++; draw(); if (!TB.touch()) t.focus(); };
      if (at === T.length) { $('#cheer').innerHTML = '<b>All done.</b> You did that yourself. Keep playing here, or move on.<br><button type="button" class="btn" id="to-check">Quick check</button>'; $('#to-check').onclick = () => open('check', true); mark(l.id, 'practice'); }
    };
    const NICE = ['That worked.', 'Exactly right.', 'Yes, that is it.', 'You got it.'];
    const t = new TB.Terminal($('#lab'), { os: S.os, setup: raw.setup,
      onRun(r, sh) {
        if (at >= T.length) return;
        if (T[at].ok(r, sh)) { at++; tries = 0; help = 0; $('#cheer').textContent = at < T.length ? NICE[at % 4] + ' Now the next one.' : ''; draw(); }
        else if (++tries === 3 && !help) { help = 1; $('#cheer').textContent = 'Here is a hint to help.'; draw(); }
        else $('#cheer').textContent = '';
      },
      onReset() { at = tries = help = 0; $('#cheer').textContent = ''; draw(); } });
    live = () => { t.interrupt(); t.gen++; }; draw(); if (!TB.touch()) t.focus();
  }

  function check() {
    const Q = l.quiz.map((q, k) => { const o = q.a.map((a, j) => [a, j === 0]); const r = (l.id.length + k * 2) % 3; return { ...q, o: [...o.slice(r), ...o.slice(0, r)] }; }), right = new Set();
    box.innerHTML = `<div class="quiz">${Q.map((q, k) => `<fieldset id="q${k}"><legend>${md(q.q)}</legend>${q.o.map(([a], j) => `<button type="button" data-q="${k}" data-a="${j}">${md(a)}</button>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join('')}</div>
      <div class="after"><section><h2>Remember these</h2><dl class="kb">${l.keys.map(([a, b]) => `<div><dt><code>${esc(a)}</code></dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>
      <section class="real"><h2>On your own computer</h2><p>${md(l.real)}</p>${l.link ? `<p><a href="${l.link[1]}" target="_blank" rel="noopener">${esc(l.link[0])}</a></p>` : ''}</section></div>
      <div class="ctl end"><span id="q-msg" aria-live="polite"></span>${next ? `<a class="btn" href="#${next.id}">Next: ${esc(TB.pick(next.title, S.os))}</a>` : '<a class="btn" href="#start">Finish the course</a>'}</div>`;
    const msg = () => { const p = prog(l.id); $('#q-msg').textContent = p.check && p.practice ? 'Lesson complete.' : right.size === Q.length ? 'All correct. Finish the practice to complete this lesson.' : `${right.size} of ${Q.length} answered correctly`; };
    $$('.quiz button').forEach(b => b.onclick = () => {
      const k = +b.dataset.q, ok = Q[k].o[b.dataset.a][1], f = $('#q' + k); if (right.has(k)) return;
      b.classList.add(ok ? 'yes' : 'no'); b.setAttribute('aria-pressed', 'true'); $('.why', f).innerHTML = ok ? '<b>Right.</b> ' + md(Q[k].why) : '<b>Not quite.</b> Have another go.';
      if (ok) { right.add(k); f.classList.add('solved'); if (right.size === Q.length) mark(l.id, 'check'); } msg();
    }); msg();
  }
  open(stage || (STAGES.some(s => s[0] === S.last[l.id]) && !finished(l.id) ? S.last[l.id] : 'learn'));
}

/* ---------- cheat sheet ---------- */
function cheats() {
  document.title = 'Cheat sheet · Terminal basics';
  main.innerHTML = `<section class="band sheet"><h1>Cheat sheet</h1><p>The same jobs on each system. Click a command to copy it. Command Prompt (cmd) is the older Windows shell, in case you meet it.</p>
    <label for="find">Find</label><input id="find" type="search" placeholder="copy, PATH, delete…" autocomplete="off"><p id="none" hidden>Nothing matches that. Try a shorter word.</p>
    ${TB.CHEATS.map(([h, rows]) => `<div class="grp"><h2>${esc(h)}</h2><table class="stack"><thead><tr><th>To do this</th><th>Linux / Mac</th><th>PowerShell</th><th>Command Prompt</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${['Linux / Mac', 'PowerShell', 'Command Prompt'].map((n, k) => `<td data-l="${n}">${r[k + 1] ? `<button type="button" title="Copy"><code>${esc(r[k + 1])}</code></button>` : '<span class="na">no simple way</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</section>`;
  $('#find').oninput = e => { const q = e.target.value.trim().toLowerCase(); let any = false; $$('.grp').forEach(g => { let n = 0; $$('tbody tr', g).forEach(r => { const on = r.textContent.toLowerCase().includes(q); r.hidden = !on; n += on; }); g.hidden = !n; any ||= n; }); $('#none').hidden = !!any; };
  $$('.sheet td button').forEach(b => b.onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(b.textContent); } catch { ok = false; const r = document.createRange(); r.selectNodeContents(b); getSelection().removeAllRanges(); getSelection().addRange(r); } b.dataset.m = ok ? 'Copied' : 'Selected'; setTimeout(() => delete b.dataset.m, 1200); });
}

/* ---------- playground ---------- */
function playground() {
  document.title = 'Playground · Terminal basics';
  const ideas = S.os === 'p' ? ['ls -Recurse | sls milk', 'mkdir Trips\\Japan', 'tree', '$env:CITY = "Paris"', 'winget search claude', 'git --help', 'aws --version'] : ['grep -r milk .', 'mkdir -p Trips/Japan', 'tree', 'export CITY=Paris', 'apt search cowsay', 'git --help', 'aws --version'];
  main.innerHTML = `<section class="band play"><h1>Playground</h1><p>A practice computer with no tasks. Git, the AWS CLI and Claude Code stand-ins are installed. Break anything you like, then press Start over.</p><div id="free"></div><p class="ideas">Ideas: ${ideas.map(x => `<button type="button"><code>${esc(x)}</code></button>`).join(' ')}</p></section>`;
  const t = new TB.Terminal($('#free'), { os: S.os, setup: sh => { ['git', 'aws', 'claude'].forEach(x => sh.install(x)); if (sh.win) sh.policy = 'RemoteSigned'; } });
  $$('.ideas button').forEach(b => b.onclick = () => { if (!t.waiting && !t.busy) t.input.value = b.textContent; t.focus(); });
  live = () => { t.interrupt(); t.gen++; }; if (!TB.touch()) t.focus();
}

/* ---------- routing ---------- */
function go(keep) {
  const h = location.hash.slice(1), l = LS.find(x => x.id === h), st = keep === true ? $('.stages [aria-selected=true]')?.dataset.s : null;
  if (h === 'main-content') return;
  stop(); refresh = () => {};
  $$('.os button').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === S.os));
  $$('.top nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === (h === 'cheat-sheet' || h === 'playground' ? '#' + h : '#start')));
  l ? lesson(l, st) : h === 'cheat-sheet' ? cheats() : h === 'playground' ? playground() : home();
  if (keep !== true) scrollTo(0, 0);
}
$$('.os button').forEach(b => b.onclick = () => { if (S.os === b.dataset.os) return; S.os = b.dataset.os; save(); go(true); });
$('#skip').onclick = e => { e.preventDefault(); main.focus(); };
addEventListener('hashchange', go); go();
}
