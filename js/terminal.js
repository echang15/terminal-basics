/* The on-screen terminal window: draws output, reads the keyboard, and can type by itself for demos. */
(() => {
const TB = globalThis.TB, { INT } = TB;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = () => matchMedia('(pointer: coarse)').matches;
TB.esc = esc; TB.touch = touch;
let uid = 0;

TB.Terminal = class {
  /* opts: os, setup(sh), demo (no keyboard), onRun(result), onReset(), title */
  constructor(box, opts) {
    this.o = opts; this.box = box; const id = this.id = 'term' + ++uid;
    box.classList.add('term', opts.os === 'p' ? 'ps' : 'sh');
    box.innerHTML = `<div class="bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="name">${opts.os === 'p' ? 'PowerShell' : 'Terminal'}${opts.demo ? ' (demo)' : ''}</span>
      ${opts.demo ? '' : `<button type="button" data-a="new" id="${id}-new">New window</button><button type="button" data-a="reset" id="${id}-reset">Start over</button>`}</div>
      <div class="screen"><div class="log" role="log" aria-live="${opts.demo ? 'off' : 'polite'}"></div>
      <div class="line"><span class="prompt"></span>${opts.demo ? '<span class="typed"></span><i class="caret"></i>' : `<input id="${id}-in" type="text" aria-label="Type a command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">`}</div></div>
      ${opts.demo ? '' : `<div class="keys" role="group" aria-label="Helper keys"><button type="button" data-k="Tab">Tab</button><button type="button" data-k="ArrowUp" aria-label="Up arrow, previous command">↑</button><button type="button" data-k="ArrowDown" aria-label="Down arrow, next command">↓</button><button type="button" data-k="int">Ctrl+C</button><button type="button" data-k="Enter" class="go">Enter</button></div>`}
      <div class="editor" hidden></div>`;
    const q = s => box.querySelector(s);
    this.log = q('.log'); this.screen = q('.screen'); this.line = q('.line'); this.pr = q('.prompt'); this.input = q('input'); this.typed = q('.typed'); this.ed = q('.editor');
    this.wake = new Set();
    if (!opts.demo) this.keyboard();
    this.reset();
  }
  reset() {
    this.interrupt(); this.gen = (this.gen || 0) + 1;
    this.sh = new (this.o.os === 'p' ? TB.Pwsh : TB.Bash)(); this.o.setup?.(this.sh);
    this.log.textContent = ''; this.ed.hidden = true; this.busy = false; this.waiting = null; this.h = null;
    if (this.input) this.input.value = '';
    return this.ready = this.sh.start(this.io(this.gen)).then(() => { this.log.textContent = ''; this.showPrompt(); });
  }
  async newWindow() {
    this.interrupt(); await 0; this.gen++; this.busy = false; this.waiting = null; this.ed.hidden = true; this.log.textContent = '';
    this.note('New window. Files are still here. Settings made in the old window are gone.');
    await this.sh.start(this.io(this.gen)); this.showPrompt(); if (this.input) this.input.value = '';
    const r = { act: 'new', cmd: '', out: '', err: '', code: 0 }; this.o.onRun?.(r, this.sh); return r;
  }
  promptHTML(p = this.sh.prompt()) { return `<b>${esc(p.who)}</b>${this.o.os === 'p' ? ' ' : ':'}<u>${esc(p.path)}</u>${esc(p.end)}`; }
  showPrompt() { this.pr.innerHTML = this.promptHTML(); this.line.classList.remove('hidden', 'secret'); this.line.hidden = false; this.scroll(); }
  scroll() { this.screen.scrollTop = this.screen.scrollHeight; }
  print(s, cls = '') {
    const el = document.createElement('span'); if (cls) el.className = cls;
    el.innerHTML = esc(s).replace(/\u0001(.)/g, '<span class="c-$1">').replace(/\u0002/g, '</span>');
    this.log.append(el);
    while (this.log.childNodes.length > 1200) this.log.firstChild.remove();
    this.scroll();
  }
  note(s, label = '') { const el = document.createElement('div'); el.className = 'note'; el.innerHTML = (label ? `<b>${label}</b> ` : '') + TB.md(s, true); this.log.append(el); this.scroll(); }
  echo(line) { const el = document.createElement('div'); el.innerHTML = `<span class="prompt">${this.promptHTML()}</span>${esc(line)}`; this.log.append(el); this.scroll(); }
  /* what programs inside the shell can ask the screen to do */
  io(gen, demo) {
    const live = f => (...a) => { if (gen === this.gen) return f(...a); };
    return {
      out: live(s => this.print(s)), err: live(s => this.print(s, 'err')), clear: live(() => { this.log.textContent = ''; }),
      sleep: ms => new Promise((ok, no) => {
        if (gen !== this.gen) return no(INT);
        const w = { no: () => { clearTimeout(t); no(INT); } }, t = setTimeout(() => { this.wake.delete(w); if (demo?.stop && ++demo.n >= demo.stop) return no(INT); ok(); }, demo?.fast ? 0 : ms);
        this.wake.add(w);
      }),
      ask: demo ? (p, o) => this.demoAsk(p, o, demo) : (p, o = {}) => new Promise((ok, no) => {
        if (gen !== this.gen) return no(INT);
        const parts = p.split('\n'), last = parts.pop(); if (parts.length) this.print(parts.join('\n') + '\n');
        this.pr.textContent = last; this.line.hidden = false; this.line.classList.toggle('secret', !!o.hidden); this.input.value = '';
        const done = v => { this.wake.delete(w); this.waiting = null; this.print(last + (o.hidden || o.key ? '' : v) + '\n'); this.line.hidden = true; this.line.classList.remove('secret'); this.input.value = ''; ok(v); };
        const w = { no: () => { this.waiting = null; this.line.classList.remove('secret'); no(INT); } }; this.wake.add(w);
        this.waiting = { key: o.key, done }; this.scroll(); this.focus();
      }),
      edit: demo ? (p, s, n) => this.demoEdit(p, s, n, demo) : (p, s, name) => new Promise((ok, no) => {
        const id = this.id; this.ed.hidden = false;
        this.ed.innerHTML = `<p><b>${esc(name)}</b> ${esc(p)}</p><textarea id="${id}-ed" aria-label="Contents of ${esc(p)}" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><p><button type="button" class="save" id="${id}-save">Save</button><button type="button" id="${id}-cancel">Cancel</button></p>`;
        const t = this.ed.querySelector('textarea'); t.value = s; t.focus();
        const end = f => { this.wake.delete(w); this.ed.hidden = true; f(); }, w = { no: () => { this.ed.hidden = true; no(INT); } }; this.wake.add(w);
        this.ed.querySelector('.save').onclick = () => end(() => { this.print(`(saved ${p})\n`, 'dim'); ok(t.value); });
        this.ed.querySelector(`#${id}-cancel`).onclick = () => end(() => { this.print('(closed without saving)\n', 'dim'); ok(null); });
        t.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && 'so'.includes(e.key.toLowerCase()) || e.ctrlKey && e.key.toLowerCase() === 'x') { e.preventDefault(); this.ed.querySelector('.save').click(); } if (e.key === 'Escape') this.ed.querySelector(`#${id}-cancel`).click(); };
      }),
    };
  }
  interrupt() { const w = [...(this.wake || [])]; this.wake?.clear(); w.forEach(x => x.no()); return w.length > 0; }
  focus() { if (this.input) this.input.focus({ preventScroll: true }); }

  /* ----- a person typing ----- */
  async run(line) {
    if (this.busy) return; await this.ready;
    const gen = this.gen; this.echo(line); this.h = null; this.input.value = '';
    if (!line.trim()) return;
    this.busy = true; this.line.hidden = true;
    const r = await this.sh.exec(line, this.io(gen));
    if (gen !== this.gen) return;
    this.busy = false; r.out = r.out.replace(/\u0001./g, '').replace(/\u0002/g, '');
    if (this.log.lastChild && !/\n$/.test(this.log.textContent) && this.log.lastChild.nodeName === 'SPAN') this.print('\n');
    if (r.hint) this.note(r.hint, 'Tip:');
    if (r.quit) return this.newWindow();
    this.showPrompt(); if (!touch() || document.activeElement === document.body) this.focus();
    this.o.onRun?.(r, this.sh); this.scroll();
  }
  key(k) {
    const i = this.input;
    if (k === 'Enter') { const v = i.value; if (this.waiting) { if (!this.waiting.key) this.waiting.done(v); else i.value = ''; } else this.run(v); }
    else if (k === 'int') {
      if (this.interrupt()) return; if (this.busy) return;
      this.echo(i.value + '^C'); i.value = ''; this.h = null;
    } else if (this.waiting || this.busy) return;
    else if (k === 'Tab') {
      if (!i.value.trim()) return;
      const c = this.sh.complete(i.value);
      if (c.line !== i.value) { i.value = c.line; this.lastTab = null; }
      else if (c.opts.length > 1) { this.echo(i.value); this.print(c.opts.join('  ') + '\n'); }
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      const h = this.sh.hist; if (!h.length) return;
      this.h = Math.max(0, Math.min(h.length, (this.h ?? h.length) + (k === 'ArrowUp' ? -1 : 1))); i.value = h[this.h] ?? '';
      requestAnimationFrame(() => i.setSelectionRange(i.value.length, i.value.length));
    }
  }
  keyboard() {
    const i = this.input;
    i.addEventListener('keydown', e => {
      if (e.isComposing) return;
      const k = e.key;
      if (this.waiting?.key && k.toLowerCase() === this.waiting.key) { e.preventDefault(); return this.waiting.done(k); }
      if (e.ctrlKey && k.toLowerCase() === 'c' && i.selectionStart === i.selectionEnd) { e.preventDefault(); return this.key('int'); }
      if (e.ctrlKey && k.toLowerCase() === 'l') { e.preventDefault(); this.log.textContent = ''; return; }
      if (k === 'Tab' && !e.shiftKey && i.value.trim()) { e.preventDefault(); return this.key('Tab'); }
      if (k === 'Enter' || k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); this.key(k); }
    });
    i.addEventListener('input', () => { if (this.waiting?.key && i.value.toLowerCase().includes(this.waiting.key)) this.waiting.done(this.waiting.key); });
    this.box.addEventListener('keydown', e => { // Ctrl+C while something is running and the input is hidden
      if (e.target !== i && e.ctrlKey && e.key.toLowerCase() === 'c' && this.busy && !String(getSelection())) { e.preventDefault(); this.key('int'); }
    });
    this.screen.tabIndex = -1;
    this.screen.addEventListener('click', () => { if (!String(getSelection())) (this.line.hidden ? this.screen : this.input).focus({ preventScroll: true }); });
    this.box.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => { this.key(b.dataset.k); if (!this.line.hidden) this.focus(); }; });
    this.box.querySelector('[data-a=new]').onclick = () => this.newWindow().then(() => this.focus());
    this.box.querySelector('[data-a=reset]').onclick = async () => { await this.reset(); this.o.onReset?.(); this.focus(); };
  }

  /* ----- typing by itself, for demos ----- */
  pause(ms, d) { return d.fast || calm() && ms < 100 ? Promise.resolve() : this.io(this.gen).sleep(ms); }
  async typeOut(s, d, el = this.typed) {
    el.textContent = '';
    if (d.fast || calm()) { el.textContent = s; return; }
    for (const ch of s) { el.textContent += ch; await this.pause(28 + Math.random() * 45, d); this.scroll(); }
    await this.pause(350, d);
  }
  async demoAsk(p, o = {}, d) {
    const parts = p.split('\n'), last = parts.pop(); if (parts.length) this.print(parts.join('\n') + '\n');
    this.pr.textContent = last; this.line.hidden = false; const v = d.feed.shift() ?? '';
    await this.pause(500, d);
    if (o.hidden || o.key) await this.pause(900, d); else await this.typeOut(v, d);
    this.typed.textContent = ''; this.line.hidden = true; this.print(last + (o.hidden || o.key ? '' : v) + '\n'); return v;
  }
  async demoEdit(p, s, name, d) {
    const v = d.feed.shift() ?? s; this.ed.hidden = false;
    this.ed.innerHTML = `<p><b>${esc(name)}</b> ${esc(p)}</p><pre></pre><p><button type="button" class="save" tabindex="-1">Save</button></p>`;
    try { await this.pause(400, d); await this.typeOut(v, d, this.ed.querySelector('pre')); this.ed.querySelector('.save').classList.add('press'); await this.pause(600, d); } finally { this.ed.hidden = true; }
    this.print(`(saved ${p})\n`, 'dim'); return v;
  }
  async demoStep(st, fast) {
    const d = { fast, feed: [...(st.in ?? [])], stop: st.stop, n: 0 }, gen = this.gen;
    if (st.act === 'new') { await this.newWindow(); return; }
    this.showPrompt(); await this.typeOut(st.type, d);
    this.echo(st.type); this.typed.textContent = ''; this.line.hidden = true;
    const r = await this.sh.exec(st.type, this.io(gen, d));
    if (gen !== this.gen) throw INT;
    this.showPrompt(); return r;
  }
};
})();
