/* Practice terminals: a small in-memory computer with a bash-like and a PowerShell-like shell.
   Nothing here touches the real machine. Works in the browser and in Node (for tests). */
(() => {
const TB = globalThis.TB = globalThis.TB || {};

class ShErr extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const INT = { interrupt: true };
const fail = (m, code) => { throw new ShErr(m, code); };
TB.INT = INT; TB.fail = fail;

/* ---------- file system ---------- */
let clock = 0;
const stamp = () => Date.now() + (clock++ % 900);
const file = (s, extra) => ({ s, m: stamp(), ...extra });
const dir = (d = {}) => ({ d, m: stamp() });
const isDir = n => !!(n && n.d);
const clone = n => isDir(n)
  ? { ...n, d: Object.fromEntries(Object.entries(n.d).map(([k, v]) => [k, clone(v)])) }
  : { ...n, m: stamp() };
TB.file = file; TB.dir = dir; TB.isDir = isDir;

const PHOTO = '\u00ff\u00d8\u00ff\u00e0 JFIF \u00db\u00c4\u00b7\u0192\u00a4\u00fe\u00e7\u00b1\u00d0\u00ae\u00a7\u00ff\u00d9';
const photo = kb => file(PHOTO, { bin: true, size: kb * 1024 });
const home = () => ({
  Documents: dir({
    'budget.csv': file('item,cost\nrent,900\ngroceries,320\nphone,45\nbus pass,60\n'),
    'letter.txt': file('Dear Grandma,\nI am learning to use a terminal.\nIt is less scary than it looks.\nLove, me\n'),
    recipes: dir({
      'pancakes.txt': file('Pancakes\n2 eggs\n1 cup milk\n1 cup flour\nMix and fry.\n'),
      'soup.txt': file('Tomato soup\n6 tomatoes\n1 onion\n2 cups stock\nSimmer for 20 minutes.\n'),
    }),
  }),
  Downloads: dir({ 'cat.jpg': photo(84), 'manual.pdf': file('%PDF-1.7 \u00e2\u00e3\u00cf\u00d3', { bin: true, size: 512000 }), 'song.mp3': file('ID3 \u00ff\u00fb\u0090', { bin: true, size: 3400000 }) }),
  Photos: dir({ 'beach.jpg': photo(220), 'birthday.jpg': photo(310), 'mountain.jpg': photo(275), 'screenshot.png': photo(96) }),
  'notes.txt': file('Buy milk\nCall the dentist\nWater the plants\nBuy birthday card\n'),
  'todo.txt': file('1. Learn the terminal\n2. Tell everyone about it\n'),
});

/* Shared between both shells */
class Sh {
  constructor() {
    this.hist = []; this.pkgs = new Set(); this.code = 0; this.su = false; this.dirty = 0;
    this.build(); this.boot();
  }
  node(segs) {
    let n = this.root;
    for (const s of segs) {
      if (!isDir(n)) return null;
      const k = this.key(n, s);
      if (k == null) return null;
      n = n.d[k];
    }
    return n;
  }
  key(n, s) {
    if (Object.hasOwn(n.d, s)) return s;
    if (this.win) { const l = s.toLowerCase(); return Object.keys(n.d).find(k => k.toLowerCase() === l) ?? null; }
    return null;
  }
  canon(segs) { // real capitalisation of an existing path
    let n = this.root; const out = [];
    for (const s of segs) { const k = isDir(n) ? this.key(n, s) : null; out.push(k ?? s); n = k == null ? null : n.d[k]; }
    return out;
  }
  at(p) { return this.node(this.resolve(p)); }
  has(p) { return !!this.at(p); }
  text(p) { const n = this.at(p); return n && !isDir(n) ? n.s : null; }
  names(p) { const n = this.at(p); return isDir(n) ? Object.keys(n.d).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1) : []; }
  under(a, b) { return b.every((s, i) => this.win ? (a[i] || '').toLowerCase() === s.toLowerCase() : a[i] === s); }
  canWrite(segs) { return this.su || this.under(segs, this.homeSegs) || (!this.win && segs[0] === 'tmp'); }
  put(segs, node) {
    const p = this.node(segs.slice(0, -1));
    if (!isDir(p)) fail('NOPARENT');
    if (!this.canWrite(segs)) fail('DENIED');
    const name = segs.at(-1);
    p.d[this.key(p, name) ?? name] = node; p.m = stamp();
    return node;
  }
  write(segs, s, append) {
    const n = this.node(segs);
    if (isDir(n)) fail('ISDIR');
    if (n) {
      if (!this.canWrite(segs)) fail('DENIED');
      n.s = append ? n.s + s : s; n.m = stamp(); delete n.bin; delete n.size;
      return n;
    }
    return this.put(segs, file(s));
  }
  del(segs) {
    if (!this.canWrite(segs)) fail('DENIED');
    const p = this.node(segs.slice(0, -1));
    delete p.d[this.key(p, segs.at(-1))];
  }
  mkdirs(segs) {
    for (let i = 1; i <= segs.length; i++) {
      const n = this.node(segs.slice(0, i));
      if (!n) this.put(segs.slice(0, i), dir()); else if (!isDir(n)) fail('EXISTS');
    }
  }
  seed(p, s, extra) { // used by lesson setup
    const segs = this.resolve(p), su = this.su; this.su = true;
    this.mkdirs(segs.slice(0, -1)); this.put(segs, file(s, extra)); this.su = su;
  }
  seedDir(p) { const su = this.su; this.su = true; this.mkdirs(this.resolve(p)); this.su = su; }
  size(n) { return n.size ?? new TextEncoder().encode(n.s).length; }
  glob(pattern) { // pattern uses \uE000 for * and \uE001 for ?
    const sep = this.win ? /[\\/]/ : /\//;
    const segs = pattern.split(sep), joiner = this.win ? '\\' : '/';
    let found = [''];
    segs.forEach((seg, i) => {
      const next = [];
      for (const base of found) {
        const pre = i ? base + (i === 1 && base === '' ? joiner : joiner) : '';
        if (!/[\uE000\uE001]/.test(seg)) { next.push(pre + seg); continue; }
        const d = this.at(pre || '.');
        if (!isDir(d)) continue;
        const re = globRe(seg, this.win);
        for (const n of Object.keys(d.d).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1))
          if (re.test(n) && (this.win || seg[0] === '.' || n[0] !== '.')) next.push(pre + n);
      }
      found = next;
    });
    return found.filter(f => this.has(f));
  }
  /* Run one line the way the screen would. Returns what happened, for the lesson checker. */
  async exec(line, io) {
    const r = { cmd: line.trim(), out: '', err: '', code: 0 };
    if (r.cmd) this.hist.push(r.cmd);
    const wrap = {
      ...io,
      out: s => { r.out += s; io.out?.(s, ''); },
      err: s => { r.err += s; io.err ? io.err(s) : io.out?.(s, 'err'); },
    };
    this.su = false;
    try { this.code = await this.script(line, wrap); }
    catch (e) {
      if (e === INT) { r.int = true; this.code = 130; io.out?.('^C\n', ''); }
      else if (e instanceof ShErr) { wrap.err(e.message + '\n'); this.code = e.code; }
      else throw e;
    }
    this.su = false;
    r.code = this.code; r.quit = this.quit; this.quit = false;
    if (r.code && !r.int) r.hint = this.coach(line.trim(), r);
    return r;
  }
  near(w, list) {
    let best = null, bd = 3;
    for (const c of list) { const d = dist(w.toLowerCase(), c.toLowerCase()); if (d < bd && d < c.length) { bd = d; best = c; } }
    return best;
  }
}
function dist(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
const globRe = (g, ci) => new RegExp('^' + [...g].map(c => c === '\uE000' ? '.*' : c === '\uE001' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$', ci ? 'i' : '');
const unglob = s => s.replace(/\uE000/g, '*').replace(/\uE001/g, '?').replace(/\uE002/g, ',');
const lines = s => { const a = s.split('\n'); if (a.at(-1) === '') a.pop(); return a; };
const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const two = n => String(n).padStart(2, '0');
Object.assign(TB, { Sh, ShErr, globRe, unglob, lines, pad, lpad, MON, DAY, two, home, stamp, clone });

/* ---------- lexer shared by both shells ---------- */
/* Word = list of parts {s, q}; q: 0 bare, 1 single-quoted, 2 double-quoted, 3 escaped literal */
TB.lex = (line, win) => {
  const esc = win ? '`' : '\\', toks = [];
  let w = null, i = 0;
  const add = (s, q) => { w ??= { parts: [] }; const l = w.parts.at(-1); l && l.q === q && q === 0 ? l.s += s : w.parts.push({ s, q }); };
  const end = () => { if (w) toks.push(w); w = null; };
  while (i < line.length) {
    const c = line[i];
    if (c === esc && i + 1 < line.length) { add(line[i + 1], 3); i += 2; continue; }
    if (c === "'") {
      let j = i + 1, s = '';
      for (;; j++) {
        if (j >= line.length) fail('QUOTE');
        if (line[j] === "'") { if (win && line[j + 1] === "'") { s += "'"; j++; continue; } break; }
        s += line[j];
      }
      add(s, 1); i = j + 1; continue;
    }
    if (c === '"') {
      let j = i + 1, s = '', depth = 0; const parts = [];
      for (;; j++) {
        if (j >= line.length) fail('QUOTE');
        if (line[j] === '$' && line[j + 1] === '(') depth++;
        else if (depth && line[j] === ')') depth--;
        if (line[j] === esc && j + 1 < line.length && (win || /["\\$`]/.test(line[j + 1]))) {
          if (s) parts.push({ s, q: 2 }); s = '';
          parts.push({ s: win && line[j + 1] === 'n' ? '\n' : line[j + 1], q: 3 }); j++; continue;
        }
        if (line[j] === '"' && !depth) break;
        s += line[j];
      }
      if (s || !parts.length) parts.push({ s, q: 2 });
      parts.forEach(p => add(p.s, p.q)); i = j + 1; continue;
    }
    if (c === '$' && line[i + 1] === '(') { // command substitution: keep whole
      let d = 0, j = i + 1;
      do { if (line[j] === '(') d++; if (line[j] === ')') d--; j++; } while (d && j < line.length);
      if (d) fail('PAREN');
      add(line.slice(i, j), 0); i = j; continue;
    }
    if (/\s/.test(c)) { end(); i++; if (c === '\n') toks.push({ op: ';' }); continue; }
    if (c === '#' && !w) { while (i < line.length && line[i] !== '\n') i++; continue; }
    const two = line.slice(i, i + 2);
    if (c === '2' && !w && line[i + 1] === '>') {
      if (line.slice(i, i + 4) === '2>&1') { toks.push({ op: '2>&1' }); i += 4; }
      else { toks.push({ op: '2>' }); i += 2; }
      continue;
    }
    if (['&&', '||', '>>'].includes(two)) { end(); toks.push({ op: two }); i += 2; continue; }
    if ('|;><'.includes(c) || (c === '&' && (!win || !toks.length || toks.at(-1).op))) { end(); toks.push({ op: c }); i++; continue; }
    if (win && c === ',') { add('\uE002', 0); i++; continue; }
    add(c, 0); i++;
  }
  end();
  return toks;
};
/* tokens -> [{join, cmds:[{words, redir:[{op,word}]}]}] */
TB.parse = (toks) => {
  const list = []; let pipe = { join: ';', cmds: [] }, cmd = { words: [], redir: [] };
  const endCmd = (op) => {
    if (cmd.words.length || cmd.redir.length || cmd.call) { pipe.cmds.push(cmd); cmd = { words: [], redir: [] }; }
    else if (op === '|' || op === '&&' || op === '||') fail('SYNTAX ' + op);
  };
  const endPipe = j => { if (pipe.cmds.length) list.push(pipe); pipe = { join: j, cmds: [] }; };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!t.op) { cmd.words.push(t); continue; }
    if (['>', '>>', '2>', '<'].includes(t.op)) {
      const n = toks[++i]; if (!n || n.op) fail('SYNTAX newline');
      cmd.redir.push({ op: t.op, word: n });
    } else if (t.op === '2>&1') cmd.redir.push({ op: t.op });
    else if (t.op === '&' && !cmd.words.length) cmd.call = true;
    else if (t.op === '|') { endCmd('|'); pipe.open = true; continue; }
    else { endCmd(t.op); endPipe(t.op === '&' ? ';' : t.op); }
  }
  const last = toks.at(-1)?.op;
  if (['|', '&&', '||'].includes(last)) fail('OPEN ' + last);
  endCmd(); endPipe();
  return list;
};
})();
