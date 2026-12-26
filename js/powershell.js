/* The Windows PowerShell practice shell. Pipes carry items (files, matches or text), like the real one. */
(() => {
const TB = globalThis.TB;
const { Sh, fail, file, dir, isDir, lines, pad, lpad, DAY, two, clone, unglob, INT } = TB;
const PROFILE = 'C:\\Users\\you\\Documents\\PowerShell\\Microsoft.PowerShell_profile.ps1';
const EXES = 'whoami hostname ping notepad winget where'.split(' ');

class Pwsh extends Sh {
  build() {
    this.win = true; this.homeSegs = ['C:', 'Users', 'you'];
    const exe = () => file('MZ\u0090', { bin: true, x: true, size: 73000 });
    this.root = dir({ 'C:': dir({
      'Program Files': dir({ 'Common Files': dir() }),
      Users: dir({ you: dir(TB.home()), Public: dir() }),
      Windows: dir({ System32: dir(Object.fromEntries(EXES.map(n => [n + '.exe', exe()]))), 'system.log': file('boot ok\nnetwork ok\ndisk ok\n') }),
    }) });
    this.policy = 'Restricted'; this.userEnv = {}; this.userPath = null; this.hostname = 'PRACTICE';
  }
  boot() {
    this.cwd = [...this.homeSegs]; this.code = 0; this.ok = true; this.prev = null; this.vars = {};
    this.aliases = { ...ALIAS };
    this.e = { USERNAME: 'you', USERPROFILE: 'C:\\Users\\you', COMPUTERNAME: 'PRACTICE', OS: 'Windows_NT', TEMP: 'C:\\Users\\you\\AppData\\Local\\Temp', Path: 'C:\\Windows\\System32;C:\\Windows', ...this.userEnv };
    if (this.userPath != null) this.e.Path = 'C:\\Windows\\System32;C:\\Windows;' + this.userPath;
  }
  async start(io = {}) {
    this.boot();
    if (this.has(PROFILE)) {
      if (this.policy === 'Restricted') io.err?.(`. : File ${PROFILE} cannot be loaded because running scripts is disabled on this system.\n`);
      else try { await this.runText(this.text(PROFILE), io); } catch (e) { if (e === INT) throw e; io.err?.(this.say(e) + '\n'); }
    }
    this.code = 0; this.ok = true;
  }
  resolve(p) {
    p = p.replace(/\//g, '\\'); if (p === '~' || p.startsWith('~\\')) p = 'C:\\Users\\you' + p.slice(1);
    const out = /^[a-z]:/i.test(p) || p[0] === '\\' ? ['C:'] : [...this.cwd];
    if (/^[a-z]:/i.test(p)) { if (!/^c/i.test(p)) out[0] = p.slice(0, 2); p = p.slice(2); }
    for (const s of p.split('\\')) { if (s === '..') { if (out.length > 1) out.pop(); } else if (s && s !== '.') out.push(s); }
    return out;
  }
  str(segs) { return segs.length < 2 ? segs[0] + '\\' : segs.join('\\'); }
  prompt() { return { who: 'PS', path: this.str(this.cwd), end: '> ' }; }
  envKey(k) { return Object.keys(this.e).find(x => x.toLowerCase() === k.toLowerCase()) ?? k; }
  get(k) { return this.e[this.envKey(k)] ?? ''; }
  env() { return this.e; }
  setEnv(k, v) { this.e[this.envKey(k)] = v; }
  varVal(k) {
    const l = k.toLowerCase();
    return l === 'home' ? 'C:\\Users\\you' : l === 'pwd' ? this.str(this.cwd) : l === 'profile' ? PROFILE : l === '?' ? (this.ok ? 'True' : 'False') : l === 'lastexitcode' ? String(this.code) : l === 'args' ? (this.args || []).join(' ')
      : l === 'true' ? 'True' : l === 'false' ? 'False' : l === 'null' ? '' : l === '_' ? '' : this.vars[l] ?? '';
  }
  say(e) {
    const m = e.message ?? String(e);
    if (m === 'QUOTE') return 'ParserError: The string is missing the terminator: ".';
    if (m === 'PAREN') return "ParserError: Missing closing ')' in expression.";
    if (m.startsWith('OPEN |') && !m.startsWith('OPEN ||') || m === 'SYNTAX |') return 'ParserError: An empty pipe element is not allowed.';
    if (/^(OPEN|SYNTAX)/.test(m)) return 'ParserError: Unexpected token, or something is missing at the end of the line.';
    return m;
  }
  async script(line, io) {
    try { const c = await this.runText(line, io); return c; }
    catch (e) { if (e === INT) throw e; if (e.exit != null) { this.quit = true; return e.exit; } this.ok = false; io.err(this.say(e) + '\n'); return e.code || 1; }
  }
  async runText(text, io) {
    let code = 0;
    for (const raw of text.split('\n')) {
      const line = raw.trim(); if (!line || line[0] === '#') continue;
      const m = line.match(/^\$(env:)?(\w+)\s*(\+?=)\s*(.*)$/i);
      if (m) {
        const v = await this.value(m[4], io), old = m[1] ? this.get(m[2]) : this.varVal(m[2]), n = m[3] === '+=' ? old + v : v;
        if (m[1]) { if (n === '') delete this.e[this.envKey(m[2])]; else this.setEnv(m[2], n); } else this.vars[m[2].toLowerCase()] = n;
        code = 0; this.ok = true; continue;
      }
      const st = line.match(/^\[(?:System\.)?Environment\]::(Set|Get)EnvironmentVariable\((.*)\)\s*;?$/i);
      if (st) {
        const a = await this.args3(st[2], io);
        if (st[1].toLowerCase() === 'get') { const v = /user/i.test(a[1] || '') ? (/^path$/i.test(a[0]) ? this.userPath : this.userEnv[a[0]]) : this.get(a[0]); if (v) io.out?.(v + '\n'); }
        else { if (/machine/i.test(a[2] || '')) fail('Exception calling "SetEnvironmentVariable": "Requested registry access is not allowed."'); if (!/user/i.test(a[2] || '')) this.setEnv(a[0], a[1]); else if (/^path$/i.test(a[0])) this.userPath = a[1]; else if (a[1] === '') delete this.userEnv[a[0]]; else this.userEnv[a[0]] = a[1]; }
        code = 0; this.ok = true; continue;
      }
      if (/^(if|foreach|for|while|function|param)\b\s*[({\w]/i.test(line)) fail('This practice terminal does not support that kind of block. A real one does.');
      if (/^(["'].*["']|\$[\w:?]+|\d+(\s*[-+*/]\s*\d+)*)$/.test(line) && !/[|;>]/.test(line.replace(/"[^"]*"|'[^']*'/g, ''))) { const v = await this.value(line, io); if (v !== '') io.out?.(v + '\n'); this.ok = true; code = 0; continue; }
      for (const p of TB.parse(TB.lex(line, true))) {
        if (p.join === '&&' && code !== 0 || p.join === '||' && code === 0) continue;
        const before = this.code; code = await this.pipe(p.cmds, io); this.ok = code === 0; if (code === 0 && !this.ranExe) this.code = before; else this.code = code; this.lastFail = code;
      }
    }
    return code;
  }
  async args3(s, io) { const out = []; let cur = '', q = null; for (const ch of s) { if (q) { cur += ch; if (ch === q) q = null; } else if (ch === ',') { out.push(cur); cur = ''; } else { if (ch === '"' || ch === "'") q = ch; cur += ch; } } out.push(cur); return Promise.all(out.map(x => this.value(x.trim(), io))); }
  /* right-hand side of an assignment */
  async value(s, io) {
    s = s.trim(); if (!s) return '';
    if (/^\d+(\s*[-+*/]\s*\d+)+$/.test(s)) { return String(Function('return ' + s)()); }
    if (/^["'$\d\[]/.test(s)) {
      const parts = []; let cur = '', q = null;
      for (const ch of s) { if (q) { cur += ch; if (ch === q) q = null; } else if (ch === '+') { parts.push(cur); cur = ''; } else { if (ch === '"' || ch === "'") q = ch; cur += ch; } }
      parts.push(cur); let out = '';
      for (const p of parts) { if (/^\[/.test(p.trim())) { let b = ''; await this.runText(p.trim(), { ...io, out: x => { b += x; } }); out += b.replace(/\n$/, ''); continue; } for (const t of TB.lex(p.trim(), true)) if (!t.op) out += await this.expand(t, io); }
      return unglob(out);
    }
    let b = ''; if (!/^[\w.-]+(\s|$)|^\(/.test(s)) fail(`${s}: The term '${s}' is not recognized as a name of a cmdlet, function, script file, or executable program.`);
    await this.runText(s.replace(/^\((.*)\)$/, '$1'), { ...io, out: x => { b += x; } }); return b.replace(/\n+$/, '');
  }
  async expand(word, io) {
    let out = '';
    for (const { s, q } of word.parts) {
      if (q === 1 || q === 3) { out += s; continue; }
      let rest = s, m; const re = /\$(\(|\{env:(\w+)\}|\{(\w+)\}|env:(\w+)|(\w+|\?))/i;
      while ((m = re.exec(rest))) {
        const b = rest.slice(0, m.index); out += q === 0 ? mark(b) : b;
        if (m[1] === '(') { let d = 0, j = m.index + 1; do { if (rest[j] === '(') d++; if (rest[j] === ')') d--; j++; } while (d && j < rest.length); let x = ''; await this.runText(rest.slice(m.index + 2, j - 1), { ...io, out: y => { x += y; } }); out += x.replace(/\n+$/, '').replace(/\n/g, ' '); rest = rest.slice(j); continue; }
        out += m[2] || m[4] ? this.get(m[2] || m[4]) : this.varVal(m[3] ?? m[5]); rest = rest.slice(m.index + m[0].length);
      }
      out += q === 0 ? mark(rest) : rest;
    }
    return out;
  }
  async pipe(cmds, io) {
    let input = null, code = 0; this.ranExe = false;
    const last = cmds.at(-1), redir = last.redir.find(r => r.op === '>' || r.op === '>>');
    for (let i = 0; i < cmds.length; i++) {
      const end = i === cmds.length - 1, items = []; let out = io.out ?? (() => {});
      let errOut = s => io.err?.(s);
      for (const r of cmds[i].redir) if (r.op === '2>') { const t = unglob(await this.expand(r.word, io)); if (/^\$?null$|^$/i.test(t)) errOut = () => {}; else { this.write(this.resolve(t), ''); errOut = s => this.write(this.resolve(t), s, true); } }
      if (redir && end) { const t = unglob(await this.expand(redir.word, io)); const segs = this.resolve(t); if (t) wrap(t, () => this.write(segs, '', redir.op === '>>')); out = s => { if (t) this.write(segs, s, true); }; }
      const c = { io, sh: this, items: input, tty: end && !redir, live: end };
      c.in = input ? flatText(this, input) : null;
      c.emit = x => { if (end && typeof x === 'string') { flush(); out(x + '\n'); } else items.push(x); };
      const flush = () => { if (items.length && end) { out(format(this, items.splice(0), c.tty)); } };
      c.out = s => { if (end) { flush(); out(s + '\n'); } else lines(s === '' ? '\n' : s + '\n').forEach(l => items.push(l)); };
      c.raw = s => { if (end) out(s); else lines(s).forEach(l => items.push(l)); };
      c.err = s => errOut(s + '\n'); c.rawErr = s => errOut(s);
      const words = []; for (const w of cmds[i].words) words.push([await this.expand(w, io), w.parts[0].q]);
      if (cmds[i].words[0]?.parts[0].s === '%' ) fail('The practice terminal does not support ForEach-Object.');
      try { code = (await this.call(words, c, cmds[i].call)) ?? 0; }
      catch (e) { if (e instanceof TB.ShErr) { flush(); c.err(this.say(e)); code = e.code; } else throw e; }
      flush(); input = items;
    }
    return code;
  }
  findExe(n) {
    if (/[\\/]/.test(n)) return this.has(n) ? this.str(this.canon(this.resolve(n))) : null;
    for (const d of this.get('Path').split(';')) if (d && d[0] !== '.') for (const x of ['', '.exe', '.cmd', '.ps1']) { const p = d.replace(/\\$/, '') + '\\' + n + x; const f = this.at(p); if (f && !isDir(f) && (x || /\.\w+$/.test(n))) return this.str(this.canon(this.resolve(p))); }
    return null;
  }
  async call(words, c, forced) {
    let name = unglob(words[0][0]); const a = words.slice(1), low = name.toLowerCase();
    if (words[0][1] !== 0 && !forced) { c.out(name); return 0; }
    if (this.aliases[low]) name = this.aliases[low];
    const cm = Object.keys(CM).find(k => k.toLowerCase() === name.toLowerCase());
    if (cm) return CM[cm].run.call(this, bind(this, cm, CM[cm], a), c);
    if (low === '.') { const p = unglob(a[0]?.[0] ?? ''); if (!this.has(p)) fail(`The term '${p}' is not recognized as a name of a cmdlet, function, script file, or executable program.`); this.gate(p); return this.runText(this.text(p), { ...c.io, out: c.raw, err: c.rawErr }); }
    if (low === 'exit') throw { exit: +(a[0]?.[0] ?? 0) || 0 };
    const nope = () => fail(`${name}: The term '${name}' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.`);
    const p = this.findExe(name); if (!p) nope();
    const args = a.flatMap(([s]) => { const t = s.replace(/\uE002/g, ','); return [unglob(t)]; }), n = this.at(p), base = p.split('\\').at(-1).replace(/\.\w+$/, '').toLowerCase();
    if (isDir(n)) nope();
    if (/\.ps1$/i.test(p)) { this.gate(p); return this.child(n.s, args, c); }
    if (/\.cmd$|\.bat$/i.test(p)) { this.ranExe = true; for (const l of lines(n.s)) { const m = l.trim().match(/^@?echo\s+(.*)$/i); if (m && !/^off$/i.test(m[1])) c.out(m[1].replace(/%(\w+)%/g, (_, k) => this.get(k)).replace(/%1/g, args[0] ?? '')); } return 0; }
    if (!/\.exe$/i.test(p)) { c.out(`(Windows opens ${p.split('\\').at(-1)} in its usual app.)`); return 0; }
    this.ranExe = true; return (await (EX[base] ?? TB.TOOLS[base] ?? nope).call(this, args, c)) ?? 0;
  }
  gate(p) { if (this.policy === 'Restricted') fail(`${p}: File ${this.str(this.canon(this.resolve(p)))} cannot be loaded because running scripts is disabled on this system.\nFor more information, see about_Execution_Policies at https://go.microsoft.com/fwlink/?LinkID=135170.`); }
  async child(text, args, c) { const keep = [this.vars, this.args]; this.vars = { ...this.vars }; this.args = args; try { return await this.runText(text.replace(/\$args\[(\d)\]/g, (_, i) => args[i] ?? ''), { ...c.io, out: c.raw, err: c.rawErr }); } catch (e) { if (e.exit != null) { this.ranExe = true; return e.exit; } throw e; } finally { [this.vars, this.args] = keep; } }
  read(p) { const n = this.at(p); if (!n) lost(p, this); if (isDir(n)) fail(`Unable to get content because it is a directory: '${this.str(this.resolve(p))}'. Please use 'Get-ChildItem' instead.`); return n.s; }
  install(name) { this.pkgs.add(name); this.seed(`C:\\Program Files\\${name}\\${name}.exe`, 'MZ', { bin: true, x: true, size: 5200000 }); const d = `C:\\Program Files\\${name}`; if (!this.e.Path.includes(d)) { this.e.Path += ';' + d; this.userPath = (this.userPath ? this.userPath + ';' : '') + d; } }

  coach(line, r) {
    const e = r.err, first = line.split(/\s+/)[0];
    if (/^(PS\b.*)?>\s/.test(line)) return 'The > is part of the prompt, not the command. Type only what comes after it.';
    if (/[\u201c\u201d\u2018\u2019]/.test(line)) return 'Those are curly quotes. Use straight ones: " or \'.';
    if (/missing the terminator/.test(e)) return 'A quote was opened but never closed. A real terminal would show >> and wait for the rest. Press Ctrl+C there to get out.';
    if (/scripts is disabled/.test(e)) return 'Windows blocks scripts by default. To allow your own: Set-ExecutionPolicy RemoteSigned -Scope CurrentUser';
    if (/is not recognized/.test(e)) {
      const bad = (e.match(/The term '([^']+)'/) || [])[1] ?? first;
      if (/^cd\.\.?/.test(bad)) return 'Add a space: cd ..';
      const map = { touch: 'New-Item <name>', grep: 'Select-String <words> <file>', export: '$env:NAME = "value"', which: 'Get-Command <name>', head: 'Get-Content <file> -TotalCount 5', tail: 'Get-Content <file> -Tail 5', nano: 'notepad <file>', chmod: 'Set-ExecutionPolicy, or file Properties', apt: 'winget install <name>', brew: 'winget install <name>', wc: 'Measure-Object', find: 'Get-ChildItem -Recurse -Filter <name>', source: '. <file>', env: 'Get-ChildItem Env:', less: 'more <file>', ll: 'ls', sudo: 'a window opened with "Run as administrator"', printenv: 'Get-ChildItem Env:' };
      if (map[bad.toLowerCase()]) return `That is a Linux command. In PowerShell, use: ${map[bad.toLowerCase()]}`;
      if (this.has(bad)) return isDir(this.at(bad)) ? `${bad} is a folder. To go inside it, type: cd ${bad}` : `To run a script from this folder, type: .\\${bad}`;
      if (/^\w+=/.test(bad) || /^\w+$/.test(bad) && /^\w+\s*=/.test(line)) return 'Variables start with a dollar sign here: $name = "value"';
      const n = this.near(bad, [...Object.keys(CM), ...Object.keys(this.aliases), ...EXES, ...this.pkgs]); if (n) return `Did you mean ${n}?`;
      return 'PowerShell does not know a program with that name. Check the spelling, or it may not be installed.';
    }
    if (/parameter cannot be found/.test(e)) {
      const p = e.match(/name '(\w+)'/)?.[1]; if (/^Get-ChildItem/.test(e) && /[al]/.test(p)) return 'Those are Linux options. PowerShell always shows the long list. To see hidden items, use -Force.';
      if (/^Remove-Item/.test(e)) return 'PowerShell spells it out: Remove-Item <folder> -Recurse';
      if (/^(mkdir)/.test(e)) return 'No -p needed. In PowerShell, mkdir makes the parent folders for you.';
      return 'PowerShell options are whole words, like -Recurse or -Force.';
    }
    if (/Cannot find path/.test(e)) { const p = e.match(/path '([^']+)'/)[1].split('\\').at(-1), n = this.near(p, this.names('.')); return n && n.toLowerCase() !== p.toLowerCase() ? `Did you mean ${n}?` : 'Nothing by that name is here. Use pwd to see where you are and ls to see what is around you.'; }
    if (/denied/.test(e)) return 'This belongs to Windows, not to you. Real changes here need a window opened with "Run as administrator".';
    if (/directory.*instead/.test(e)) return 'That is a folder. Use ls to look inside it, or cd to go in.';
    if (/positional parameter/.test(e)) return 'Too many words. If a name contains a space, wrap it in quotes: cd "My Folder"';
    if (/already exists/.test(e)) return 'Something with that name is already here. Pick another name.';
    return '';
  }
  complete(line) {
    const m = line.match(/(?:[^\s"']|"[^"]*"?|'[^']*'?)*$/)[0], head = line.slice(0, line.length - m.length), raw = m.replace(/^["']|["']$/g, '');
    const first = !head.trim() || /[|;]\s*$/.test(head), low = raw.toLowerCase(); let opts;
    if (/^\$env:/i.test(raw)) opts = Object.keys(this.e).map(k => '$env:' + k).filter(k => k.toLowerCase().startsWith(low)).map(k => [k, k]);
    else if (raw[0] === '-' && !first) { const n = head.trim().split(/[|;]/).at(-1).trim().split(/\s+/)[0].toLowerCase(), d = CM[Object.keys(CM).find(k => k.toLowerCase() === (this.aliases[n] ?? n).toLowerCase())]; opts = (d ? [...d.p, ...(d.o || []), ...(d.sw || [])] : []).map(k => '-' + k).filter(k => k.toLowerCase().startsWith(low)).map(k => [k, k + ' ']); }
    else if (first && !/[\\/]/.test(raw)) opts = [...Object.keys(CM), ...EXES, ...this.pkgs].filter(k => raw && k.toLowerCase().startsWith(low)).sort().map(k => [k, k + ' ']);
    else {
      const i = Math.max(raw.lastIndexOf('/'), raw.lastIndexOf('\\')) + 1, base = raw.slice(0, i), part = raw.slice(i).toLowerCase(), d = this.at(base || '.'), only = /^\s*(cd|set-location)\s/i.test(line);
      opts = this.names(base || '.').filter(n => n.toLowerCase().startsWith(part) && !d.d[n].hidden && (!only || isDir(d.d[n]))).map(n => { const p = (base || '.\\') + n; return [n, p.includes(' ') ? `'${p}'` : p]; });
    }
    return TB.finishComplete(head, m, opts);
  }
}
const mark = s => s.replace(/\*/g, '\uE000').replace(/\?/g, '\uE001');
const lost = (p, sh) => fail(`Cannot find path '${sh.str(sh.resolve(p))}' because it does not exist.`);
const wrap = (p, f) => { try { return f(); } catch (e) { const m = { DENIED: `Access to the path '${p}' is denied.`, NOPARENT: `Could not find a part of the path '${p}'.`, ISDIR: `Access to the path '${p}' is denied. It is a folder.`, EXISTS: `An item with the specified name ${p} already exists.` }[e.message]; if (m) fail(m); throw e; } };

/* match -Name value pairs to a command's parameters, allowing shortened names like the real thing */
function bind(sh, cm, d, words) {
  const v = {}, pos = []; const names = [...d.p, ...(d.o || [])], sw = d.sw || [];
  // join comma lists: a, b
  const w = []; for (const [s, q] of words) { const l = w.at(-1); if (l && (l[0].endsWith('\uE002') || s.startsWith('\uE002'))) l[0] += s; else w.push([s, q]); }
  const split = s => { const a = s.split('\uE002').filter(x => x !== ''); return a.length > 1 ? a : a[0] ?? ''; };
  for (let i = 0; i < w.length; i++) {
    const [s, q] = w[i], m = q === 0 && s.match(/^-([A-Za-z]\w*)(?::(.*))?$/);
    if (!m) { pos.push(split(s)); continue; }
    const all = [...names, ...sw], l = m[1].toLowerCase(), k = all.find(x => x.toLowerCase() === l) ?? (all.filter(x => x.toLowerCase().startsWith(l)).length === 1 ? all.find(x => x.toLowerCase().startsWith(l)) : null);
    if (!k) { if (/^(erroraction|confirm|verbose|whatif)$/.test(l)) { if (l === 'erroraction') i++; else v[l] = true; continue; } fail(`${cm}: A parameter cannot be found that matches parameter name '${m[1]}'.`); }
    if (sw.includes(k)) { v[k] = true; continue; }
    if (m[2] == null && i + 1 >= w.length) fail(`${cm}: Missing an argument for parameter '${k}'. Specify a parameter and try again.`);
    v[k] = split(m[2] ?? w[++i][0]);
  }
  if (d.rest) { v[d.p[0]] ??= pos.length > 1 ? pos : pos[0]; return clean(v); }
  for (const k of d.p) if (!(k in v) && pos.length) v[k] = pos.shift();
  if (pos.length) fail(`${cm}: A positional parameter cannot be found that accepts argument '${unglob([].concat(pos[0])[0])}'.`);
  for (const k of ['Path', 'Destination', 'Filter']) if (v[k] != null && !d.keep?.includes(k)) v['g' + k] = v[k];
  return clean(v);
}
const clean = v => { for (const k in v) if (k[0] !== 'g') v[k] = Array.isArray(v[k]) ? v[k].map(unglob) : typeof v[k] === 'string' ? unglob(v[k]) : v[k]; return v; };
/* expand wildcards in -Path */
const paths = (sh, p) => [].concat(p).flatMap(x => /[\uE000\uE001]/.test(x) ? sh.glob(x) : /[*?]/.test(x) ? sh.glob(mark(x)) : [x]);
const arr = x => x == null ? [] : [].concat(x);
const item = (sh, segs) => { const s = sh.canon(segs); return { k: 'f', name: s.at(-1), dir: sh.str(s.slice(0, -1)), path: sh.str(s), node: sh.node(s) }; };
const clockStr = m => { const d = new Date(m), h = d.getHours(); return `${lpad(d.getMonth() + 1, 2)}/${lpad(d.getDate(), 2)}/${d.getFullYear()} ${lpad(h % 12 || 12, 2)}:${two(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`; };
function format(sh, items, tty) {
  let out = '', at = null;
  for (const x of items) {
    if (x.k === 'f') {
      if (at !== x.dir) { at = x.dir; out += `\n    Directory: ${at}\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n`; }
      const d = isDir(x.node); out += `${d ? 'd' : '-'}${d ? '-' : 'a'}-${x.node.hidden ? 'h' : '-'}-  ${pad('', 9)}${clockStr(x.node.m)} ${lpad(d ? '' : sh.size(x.node), 14)} ${d && tty ? `\u0001d${x.name}\u0002` : x.name}\n`; continue;
    }
    if (at) { out += '\n'; at = null; }
    if (x.k === 'm') out += (x.path ? `${tty ? `\u0001m${x.path}\u0002` : x.path}:${x.n}:` : '') + (tty ? x.line.replace(x.re, m => m && `\u0001h${m}\u0002`) : x.line) + '\n';
    else out += x + '\n';
  }
  return out + (at ? '\n' : '');
}
const plain = x => typeof x === 'string' ? x : x.k === 'f' ? x.path : x.line;
const flatText = (sh, it) => it.map(plain).join('\n') + (it.length ? '\n' : '');

const CM = {
  'Get-Location': { d: 'Shows the folder you are in.', p: [], run(v, c) { c.out(c.tty ? `\nPath\n----\n${this.str(this.cwd)}\n` : this.str(this.cwd)); } },
  'Set-Location': { d: 'Moves you to another folder.', p: ['Path'], run(v) {
    let p = v.Path ?? '~'; if (p === '-') { if (!this.prev) return 0; p = this.str(this.prev); }
    if (/^env:/i.test(p)) fail('The practice terminal cannot move into Env:. To list it, use: Get-ChildItem Env:');
    const s = this.resolve(p), n = this.node(s); if (!n || !isDir(n)) lost(p, this); this.prev = this.cwd; this.cwd = this.canon(s); } },
  'Get-ChildItem': { d: 'Lists the files and folders in a place.', p: ['Path', 'Filter'], sw: ['Force', 'Recurse', 'Name', 'File', 'Directory', 'Hidden'], ex: ['Get-ChildItem', 'Get-ChildItem Photos', 'Get-ChildItem *.txt', 'Get-ChildItem -Force'], run(v, c) {
    if (/^env:/i.test(v.Path ?? '')) { const k = v.Path.slice(4).replace(/^\\/, ''); const es = Object.entries(this.e).filter(([n]) => !k || n.toLowerCase() === k.toLowerCase()).sort(([x], [y]) => x < y ? -1 : 1); if (k && !es.length) fail(`Cannot find path '${k}' because it does not exist.`); if (c.tty) c.out('\nName                           Value\n----                           -----'); es.forEach(([n, x]) => c.out(pad(n, 30) + ' ' + x)); if (c.tty) c.out(''); return 0; }
    this.lsWhere = arr(v.Path);
    const re = v.Filter && TB.globRe(mark(v.Filter), true), ok = x => (v.Force || v.Hidden || !x.node.hidden) && (!re || re.test(x.name)) && (!v.File || !isDir(x.node)) && (!v.Directory || isDir(x.node));
    const list = s => { const n = this.node(s), it = this.names(this.str(s)).map(k => item(this, [...s, k])); it.sort((a, b) => isDir(b.node) - isDir(a.node)); it.filter(ok).forEach(x => c.emit(v.Name ? x.name : x)); if (v.Recurse) it.filter(x => isDir(x.node) && (v.Force || !x.node.hidden)).forEach(x => list([...s, x.name])); };
    const g = v.gPath ?? '.', ps = paths(this, g), wild = arr(g).some(x => /[\uE000\uE001]/.test(x));
    for (const p of ps) { const n = this.at(p); if (!n) lost(p, this); if (wild) { const x = item(this, this.resolve(p)); if (ok(x)) c.emit(v.Name ? x.name : x); } else if (isDir(n)) list(this.resolve(p)); else c.emit(item(this, this.resolve(p))); }
  } },
  'New-Item': { d: 'Creates a file or a folder.', p: ['Path'], o: ['ItemType', 'Name', 'Value'], sw: ['Force'], ex: ['New-Item shopping.txt', 'New-Item Trips -ItemType Directory'], run(v, c) {
    const p0 = [v.Path, v.Name].filter(Boolean).join('\\'); if (!p0) fail('New-Item: Give the new item a name, for example: New-Item notes.txt');
    for (const p of v.Name ? [p0] : arr(v.Path)) {
      const s = this.resolve(p), d = /^dir/i.test(v.ItemType ?? '');
      if (/^env:/i.test(p)) { this.setEnv(p.slice(4), v.Value ?? ''); continue; }
      if (this.node(s) && !(v.Force)) fail(`New-Item: ${d ? `An item with the specified name ${this.str(s)} already exists.` : `The file '${this.str(s)}' already exists.`}`);
      wrap(this.str(s), () => { if (d || v.Force) this.mkdirs(d ? s : s.slice(0, -1)); if (!d) this.put(s, file(v.Value ?? '')); }); c.emit(item(this, s));
    } } },
  mkdir: { d: 'Creates a folder.', p: ['Path'], sw: ['Force'], rest: true, run(v, c) { if (!v.Path) fail('mkdir: Give the new folder a name, for example: mkdir Trips'); if (Array.isArray(v.Path) && false) return; for (const p of arr(v.Path)) { const s = this.resolve(p); if (this.node(s) && !v.Force) fail(`mkdir: An item with the specified name ${this.str(s)} already exists.`); wrap(this.str(s), () => this.mkdirs(s)); c.emit(item(this, s)); } } },
  'Get-Content': { d: 'Shows what is inside a file.', p: ['Path'], o: ['TotalCount', 'Tail', 'Head'], sw: ['Raw'], ex: ['Get-Content notes.txt', 'Get-Content notes.txt -TotalCount 2', 'Get-Content notes.txt -Tail 2'], run(v, c) {
    const ps = v.gPath ? paths(this, v.gPath) : arr(c.items).filter(x => x.k === 'f').map(x => x.path); if (!ps.length) fail('Get-Content: Give a file name, for example: Get-Content notes.txt');
    for (const p of ps) { let l = lines(this.read(p)); const n = v.TotalCount ?? v.Head; if (n != null) l = l.slice(0, +n); if (v.Tail != null) l = +v.Tail ? l.slice(-v.Tail) : []; l.forEach(x => c.emit(x)); } } },
  'Set-Content': { d: 'Replaces what is inside a file.', p: ['Path', 'Value'], sw: ['Force'], run(v, c) { if (!v.Path) fail('Set-Content: Give a file name first.'); const s = v.Value != null ? arr(v.Value).join('\n') + '\n' : c.in ?? ''; wrap(v.Path, () => this.write(this.resolve(v.Path), s)); } },
  'Add-Content': { d: 'Adds to the end of a file.', p: ['Path', 'Value'], sw: ['Force'], ex: ['Add-Content notes.txt "Feed the cat"'], run(v, c) { if (!v.Path) fail('Add-Content: Give a file name first.'); const s = v.Value != null ? arr(v.Value).join('\n') + '\n' : c.in ?? ''; wrap(v.Path, () => this.write(this.resolve(v.Path), s, true)); } },
  'Out-File': { d: 'Saves output to a file.', p: ['FilePath'], sw: ['Append'], run(v, c) { wrap(v.FilePath, () => this.write(this.resolve(v.FilePath), format(this, c.items || [], false), v.Append)); } },
  'Write-Output': { d: 'Sends text to the screen, or down the pipe.', p: ['InputObject'], rest: true, ex: ['Write-Output "Hello"'], run(v, c) { arr(v.InputObject).flat().forEach(x => c.emit(x)); } },
  'Write-Host': { d: 'Prints text on the screen.', p: ['Object'], o: ['ForegroundColor'], rest: true, run(v, c) { c.io.out?.(arr(v.Object).flat().join(' ') + '\n'); } },
  'Copy-Item': { d: 'Copies files and folders.', p: ['Path', 'Destination'], sw: ['Recurse', 'Force'], ex: ['Copy-Item notes.txt Documents', 'Copy-Item Photos Backup -Recurse'], run(v) { move(this, 'Copy-Item', v, true); } },
  'Move-Item': { d: 'Moves files and folders. Also renames them.', p: ['Path', 'Destination'], sw: ['Force'], ex: ['Move-Item notes.txt Documents'], run(v) { move(this, 'Move-Item', v, false); } },
  'Rename-Item': { d: 'Renames a file or folder.', p: ['Path', 'NewName'], sw: ['Force'], ex: ['Rename-Item old.txt new.txt'], run(v) { if (!v.NewName) fail('Rename-Item: Give the old name, then the new name.'); if (/[\\/]/.test(v.NewName)) fail('Rename-Item: The new name cannot contain a path. To move it, use Move-Item.'); const s = this.resolve(v.Path), n = this.node(s); if (!n) fail(`Rename-Item: Cannot rename because item at '${v.Path}' does not exist.`); const t = [...s.slice(0, -1), v.NewName]; if (this.node(t)) fail('Rename-Item: Cannot create a file when that file already exists.'); wrap(v.Path, () => { this.put(t, n); this.del(s); }); } },
  'Remove-Item': { d: 'Deletes files and folders, permanently.', p: ['Path'], sw: ['Recurse', 'Force'], ex: ['Remove-Item old.txt', 'Remove-Item OldFolder -Recurse'], async run(v, c) {
    const ps = v.gPath ? paths(this, v.gPath) : arr(c.items).filter(x => x.k === 'f').map(x => x.path); if (!v.gPath && !c.items) fail('Remove-Item: Say what to delete, for example: Remove-Item old.txt');
    for (const p of ps) {
      if (/^env:/i.test(p)) { delete this.e[this.envKey(p.slice(4).replace(/^\\/, ''))]; continue; }
      const s = this.resolve(p), n = this.node(s); if (!n) lost(p, this);
      if (v.whatif) { c.out(`What if: Performing the operation "Remove ${isDir(n) ? 'Directory' : 'File'}" on target "${this.str(s)}".`); continue; }
      if (this.under(this.cwd, s)) fail(`Remove-Item: Cannot remove the item at '${this.str(s)}' because it is in use.`);
      if (isDir(n) && Object.keys(n.d).length && !v.Recurse) { const y = await c.io.ask(`\nConfirm\nThe item at ${this.str(s)} has children and the Recurse parameter was not specified.\nIf you continue, all children will be removed with the item. Are you sure?\n[Y] Yes  [N] No  (default is "Y"): `); if (/^n/i.test(y)) continue; }
      wrap(this.str(s), () => this.del(s));
    } } },
  'Test-Path': { d: 'Answers True or False: does this exist?', p: ['Path'], run(v, c) { c.out(/^env:/i.test(v.Path ?? '') ? (this.get(v.Path.slice(4)) ? 'True' : 'False') : this.has(v.Path) ? 'True' : 'False'); } },
  'Select-String': { d: 'Finds lines that contain some text.', p: ['Pattern', 'Path'], sw: ['CaseSensitive', 'SimpleMatch', 'NotMatch', 'List', 'Quiet'], ex: ['Select-String milk notes.txt', 'Get-ChildItem -Recurse | Select-String milk'], run(v, c) {
    if (!v.Pattern) fail('Select-String: Say what to look for, for example: Select-String milk notes.txt');
    const src = arr(v.Pattern).map(p => v.SimpleMatch ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : p).join('|'); let re; try { re = new RegExp(src, v.CaseSensitive ? '' : 'i'); } catch { fail(`Select-String: The string ${v.Pattern} is not a valid regular expression.`); }
    const scan = (s, path) => { let first = true; lines(s).forEach((line, i) => { if (re.test(line) !== !!v.NotMatch && (first || !v.List)) { first = false; c.emit({ k: 'm', path, n: i + 1, line, re }); } }); };
    const short = p => { const h = this.str(this.cwd) + '\\'; return p.toLowerCase().startsWith(h.toLowerCase()) ? p.slice(h.length) : p; }, file1 = p => { const n = this.at(p); if (n && !isDir(n) && !n.bin) scan(n.s, short(this.str(this.canon(this.resolve(p))))); };
    if (v.gPath) { const ps = paths(this, v.gPath); for (const p of ps) { if (!this.has(p)) lost(p, this); if (isDir(this.at(p))) fail(`Select-String: The file ${p} cannot be read: Access to the path is denied. (It is a folder.)`); file1(p); } }
    else if (c.items) c.items.forEach(x => x.k === 'f' ? file1(x.path) : scan(plain(x), null)); else fail('Select-String: Say which file to search, for example: Select-String milk notes.txt');
  } },
  'Measure-Object': { d: 'Counts things, or adds them up.', p: ['Property'], sw: ['Line', 'Word', 'Character', 'Sum'], run(v, c) {
    const it = c.items ?? [], t = it.map(plain), h = [], r = []; const add = (k, x) => { const w = Math.max(k.length, String(x).length); h.push(lpad(k, w)); r.push(lpad(x, w)); };
    if (v.Line || v.Word || v.Character) { if (v.Line) add('Lines', t.length); if (v.Word) add('Words', t.join(' ').split(/\s+/).filter(Boolean).length); if (v.Character) add('Characters', t.join('').length); c.out(`\n${h.join(' ')}\n${h.map(x => '-'.repeat(x.trim().length).padStart(x.length)).join(' ')}\n${r.join(' ')}\n`); return 0; }
    const sum = v.Sum ? it.reduce((s, x) => s + (x.k === 'f' ? (isDir(x.node) ? 0 : this.size(x.node)) : parseFloat(x) || 0), 0) : ''; c.out(`\nCount    : ${it.length}\nSum      : ${sum}\n`);
  } },
  'Sort-Object': { d: 'Puts things in order.', p: ['Property'], sw: ['Descending', 'Unique'], run(v, c) {
    const k = (v.Property ?? '').toLowerCase(), f = x => x.k === 'f' ? k === 'length' ? (isDir(x.node) ? -1 : this.size(x.node)) : k === 'lastwritetime' ? x.node.m : x.name.toLowerCase() : /^\d+$/.test(plain(x)) && false ? +plain(x) : plain(x).toLowerCase();
    let it = [...(c.items ?? [])].sort((a, b) => f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : 0); if (v.Descending) it.reverse(); if (v.Unique) it = it.filter((x, i) => !i || f(x) !== f(it[i - 1])); it.forEach(x => c.emit(x)); } },
  'Select-Object': { d: 'Keeps only some of the items.', p: ['Property'], o: ['First', 'Last', 'Skip', 'ExpandProperty'], sw: ['Unique'], run(v, c) {
    let it = [...(c.items ?? [])]; if (v.Skip) it = it.slice(+v.Skip); if (v.First != null) it = it.slice(0, +v.First); if (v.Last != null) it = it.slice(-v.Last); if (v.Unique) it = it.filter((x, i) => it.findIndex(y => plain(y) === plain(x)) === i);
    const p = v.ExpandProperty ?? v.Property; if (p && it[0]?.k === 'f') { const P = arr(p), val = (x, k) => ({ name: x.name, length: isDir(x.node) ? '' : this.size(x.node), fullname: x.path, lastwritetime: clockStr(x.node.m) })[k.toLowerCase()] ?? ''; if (!v.ExpandProperty) c.out('\n' + P.map(k => pad(k, 20)).join(' ') + '\n' + P.map(k => pad('-'.repeat(k.length), 20)).join(' ')); it.forEach(x => c.out(P.map(k => pad(val(x, k), v.ExpandProperty ? 0 : 20)).join(' ').trimEnd())); if (!v.ExpandProperty) c.out(''); return 0; }
    it.forEach(x => c.emit(x)); } },
  'Get-Help': { d: 'Explains how a command works.', p: ['Name'], o: ['Parameter'], sw: ['Examples', 'Full', 'Online', 'Detailed'], ex: ['Get-Help Get-ChildItem', 'Get-Help Get-ChildItem -Examples'], run(v, c) {
    if (!v.Name) { c.out('\nTOPIC\n    PowerShell Help System\n\n    Get-Help <command>            what a command does and its options\n    Get-Help <command> -Examples  ready-made examples\n    Get-Command *word*            find commands by name\n'); return 0; }
    const q = this.aliases[v.Name.toLowerCase()] ?? v.Name, k = Object.keys(CM).find(x => x.toLowerCase() === q.toLowerCase()); if (!k) fail(`Get-Help: Get-Help could not find ${v.Name} in a help file in this session.`);
    const d = CM[k], ex = () => `EXAMPLES\n${(d.ex ?? [k]).map(x => '    PS> ' + x).join('\n')}\n`; if (v.Examples) { c.out(`\nNAME\n    ${k}\n\nSYNOPSIS\n    ${d.d}\n\n${ex()}`); return 0; }
    c.out(`\nNAME\n    ${k}\n\nSYNOPSIS\n    ${d.d}\n\nSYNTAX\n    ${k} ${[...d.p.map(x => `[[-${x}] <value>]`), ...(d.o || []).map(x => `[-${x} <value>]`), ...(d.sw || []).map(x => `[-${x}]`)].join(' ')}\n\nALIASES\n    ${Object.keys(ALIAS).filter(a => ALIAS[a] === k).join(', ') || 'none'}\n${v.Full || v.Detailed ? '\n' + ex() : `\nREMARKS\n    To see examples, type: Get-Help ${k} -Examples\n`}`); } },
  'Get-Command': { d: 'Finds commands and shows where they live.', p: ['Name'], o: ['Verb', 'Noun'], ex: ['Get-Command git', 'Get-Command *Item*'], run(v, c) {
    const n = v.Name, row = (t, k, s) => c.out(`${pad(t, 15)} ${pad(k, 46)} ${s}`), head = () => c.out('\nCommandType     Name                                           Source\n-----------     ----                                           ------'), src = 'Microsoft.PowerShell';
    if (n && !/[*?]/.test(n)) { const al = this.aliases[n.toLowerCase()], k = Object.keys(CM).find(x => x.toLowerCase() === n.toLowerCase()), p = this.findExe(n); if (!al && !k && !p) fail(`Get-Command: The term '${n}' is not recognized as a name of a cmdlet, function, script file, or executable program.`); head(); al ? row('Alias', `${n} -> ${al}`, '') : k ? row('Cmdlet', k, src) : row(/ps1$/i.test(p) ? 'ExternalScript' : 'Application', p.split('\\').at(-1), p); c.out(''); return 0; }
    const re = TB.globRe(mark(n ?? '*'), true); head(); Object.keys(CM).filter(k => re.test(k) && (!v.Verb || k.toLowerCase().startsWith(v.Verb.toLowerCase() + '-')) && (!v.Noun || k.toLowerCase().endsWith('-' + v.Noun.toLowerCase()))).sort().forEach(k => row('Cmdlet', k, src)); c.out(''); } },
  'Get-Alias': { d: 'Lists the short names for commands.', p: ['Name'], o: ['Definition'], run(v, c) { const l = Object.entries(this.aliases).filter(([k, x]) => (!v.Name || k === v.Name.toLowerCase()) && (!v.Definition || x.toLowerCase() === v.Definition.toLowerCase())); if (!l.length) fail(`Get-Alias: This command cannot find a matching alias because an alias with the name '${v.Name}' does not exist.`); c.out('\nCommandType     Name\n-----------     ----'); l.forEach(([k, x]) => c.out(`Alias           ${k} -> ${x}`)); c.out(''); } },
  'Set-Alias': { d: 'Makes a short name for a command.', p: ['Name', 'Value'], sw: ['Force'], ex: ['Set-Alias np notepad'], run(v) { if (!v.Value) fail('Set-Alias: Give the new short name, then the command it stands for.'); this.aliases[v.Name.toLowerCase()] = v.Value; } },
  'Get-Date': { d: 'Shows the date and time.', p: ['Date'], o: ['Format'], run(v, c) { const d = new Date(), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], h = d.getHours(); if (v.Format) { c.out(v.Format.replace(/yyyy|MM|dddd|dd|HH|mm|ss/g, k => ({ yyyy: d.getFullYear(), MM: two(d.getMonth() + 1), dddd: D[d.getDay()], dd: two(d.getDate()), HH: two(h), mm: two(d.getMinutes()), ss: two(d.getSeconds()) })[k])); return 0; } const s = `${D[d.getDay()]}, ${M[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${h % 12 || 12}:${two(d.getMinutes())}:${two(d.getSeconds())} ${h < 12 ? 'AM' : 'PM'}`; c.out(c.tty ? `\n${s}\n` : s); } },
  'Get-History': { d: 'Lists the commands you have typed.', p: ['Id'], run(v, c) { c.out('\n  Id CommandLine\n  -- -----------'); this.hist.forEach((h, i) => c.out(`${lpad(i + 1, 4)} ${h}`)); c.out(''); } },
  'Clear-Host': { d: 'Clears the screen.', p: [], run(v, c) { c.io.clear?.(); } },
  'Start-Sleep': { d: 'Waits for some seconds.', p: ['Seconds'], async run(v, c) { for (let t = 0; t < (+v.Seconds || 0); t++) await c.io.sleep(1000); } },
  'Get-ExecutionPolicy': { d: 'Shows whether scripts may run.', p: [], o: ['Scope'], sw: ['List'], run(v, c) { c.out(this.policy); } },
  'Set-ExecutionPolicy': { d: 'Chooses whether scripts may run.', p: ['ExecutionPolicy', 'Scope'], sw: ['Force'], ex: ['Set-ExecutionPolicy RemoteSigned -Scope CurrentUser'], run(v) { const P = ['Restricted', 'AllSigned', 'RemoteSigned', 'Unrestricted', 'Bypass'].find(x => x.toLowerCase() === (v.ExecutionPolicy ?? '').toLowerCase()); if (!P) fail(`Set-ExecutionPolicy: Cannot match the name "${v.ExecutionPolicy ?? ''}" to a valid policy. Try RemoteSigned.`); if (!/^(currentuser|process)$/i.test(v.Scope ?? '')) fail("Set-ExecutionPolicy: Access to the registry key is denied. To change the policy just for you, add: -Scope CurrentUser"); this.policy = P; } },
  'Invoke-RestMethod': { d: 'Downloads something from the internet.', p: ['Uri'], run(v, c) { if (/claude\.ai\/install\.ps1$/.test(v.Uri ?? '')) { c.emit('__install claude'); return 0; } fail('Invoke-RestMethod: No such host is known. (The practice computer has no internet.)'); } },
  'Invoke-Expression': { d: 'Runs text as if you had typed it.', p: ['Command'], async run(v, c) { const s = v.Command ?? c.in ?? ''; if (/^__install claude/.test(s)) return TB.installClaude.call(this, c); return this.runText(s, { ...c.io, out: c.raw, err: c.rawErr }); } },
  more: { d: 'Shows a file one page at a time.', p: ['Path'], async run(v, c) { c.raw(v.Path ? this.read(v.Path) : c.in ?? ''); if (c.tty) await c.io.ask('-- More --  press q to leave ', { key: 'q' }); } },
  tree: { d: 'Draws a folder and everything in it.', p: ['Path'], run(v, c) { const p = v.Path ?? '.'; if (!this.has(p)) lost(p, this); c.out(this.str(this.resolve(p))); const go = (q, pre) => { const k = this.names(q).filter(x => !this.at(q + '\\' + x).hidden); k.forEach((x, i) => { const l = i === k.length - 1, n = this.at(q + '\\' + x); c.out(pre + (l ? '└───' : '├───') + x); if (isDir(n)) go(q + '\\' + x, pre + (l ? '    ' : '│   ')); }); }; go(p, ''); } },
};
function move(sh, cm, v, copy) {
  if (!v.gPath || !v.Destination) fail(`${cm}: Give two names: what to ${copy ? 'copy' : 'move'}, then where it should go.`);
  const ps = paths(sh, v.gPath), to = v.Destination, into = isDir(sh.at(to));
  for (const p of ps) {
    const s = sh.resolve(p), n = sh.node(s); if (!n) lost(p, sh);
    const t = into ? [...sh.resolve(to), sh.canon(s).at(-1)] : sh.resolve(to);
    if (sh.str(t).toLowerCase() === sh.str(s).toLowerCase()) fail(`${cm}: Cannot overwrite the item ${sh.str(s)} with itself.`);
    if (isDir(n) && sh.under(t, s)) fail(`${cm}: The destination cannot be inside the folder itself.`);
    if (!copy && sh.node(t)) fail(`${cm}: Cannot create a file when that file already exists.`);
    if (ps.length > 1 && !into) fail(`${cm}: The destination folder '${to}' does not exist.`);
    wrap(sh.str(copy ? t : s), () => { if (copy) sh.put(t, isDir(n) && !v.Recurse ? dir() : clone(n)); else { sh.put(t, n); sh.del(s); } });
  }
}
const EX = {
  whoami(a, c) { c.out('practice\\you'); }, hostname(a, c) { c.out('PRACTICE'); },
  where(a, c) { const p = this.findExe(a[0] ?? ''); if (!p) fail('INFO: Could not find files for the given pattern(s).'); c.out(p); },
  ping(a, c) { return TB.ping(a.filter((x, i) => !/^[-/]/.test(x) && a[i - 1] !== '-n')[0], a.some(x => /^[-/]t$/i.test(x)) ? Infinity : a.includes('-n') ? +a[a.indexOf('-n') + 1] : 4, c, true); },
  async notepad(a, c) { const p = a[0] ?? 'Untitled.txt'; await TB.edit(this, p, c, 'notepad'); },
  async winget(a, c) {
    const K = { 'Git.Git': ['git', 'Git', '2.47.1'], 'Amazon.AWSCLI': ['aws', 'AWS Command Line Interface', '2.31.0'], 'Anthropic.ClaudeCode': ['claude', 'Claude Code', '2.1.0'], 'OpenJS.NodeJS.LTS': ['node', 'Node.js (LTS)', '22.12.0'], 'Microsoft.PowerShell': ['pwsh', 'PowerShell', '7.5.0'], 'jqlang.jq': ['jq', 'jq', '1.7.1'] };
    const [sub, ...r] = a; let q = null; for (let i = 0; i < r.length; i++) { if (/^(--id|--name|-q)$/.test(r[i])) q = r[++i]; else if (r[i][0] !== '-') q ??= r[i]; }
    if (!sub || sub === '--help') { c.out('Windows Package Manager\nusage: winget [<command>] [<options>]\n\n  install    Installs the given package\n  search     Find packages\n  list       Display installed packages\n  upgrade    Shows and performs available upgrades\n  uninstall  Removes the given package'); return 0; }
    if (sub === '--version') { c.out('v1.9.25200'); return 0; }
    const hits = Object.entries(K).filter(([id, [x, n]]) => !q || [id, x, n].some(s => s.toLowerCase().includes(q.toLowerCase())));
    if (sub === 'search') { if (!hits.length) fail('No package found matching input criteria.'); c.out(`${pad('Name', 30)}${pad('Id', 24)}Version\n${'-'.repeat(62)}`); hits.forEach(([id, [, n, ver]]) => c.out(pad(n, 30) + pad(id, 24) + ver)); return 0; }
    if (sub === 'list') { c.out(`${pad('Name', 30)}${pad('Id', 24)}Version\n${'-'.repeat(62)}`); Object.entries(K).filter(([, [x]]) => this.pkgs.has(x)).forEach(([id, [, n, ver]]) => c.out(pad(n, 30) + pad(id, 24) + ver)); return 0; }
    if (sub === 'install') { const h = Object.entries(K).find(([id, [x, n]]) => q && [id, x, n].some(s => s.toLowerCase() === q.toLowerCase())); if (!h) fail('No package found matching input criteria.'); const [id, [x, n, ver]] = h; if (this.pkgs.has(x)) { c.out('Found an existing package already installed. No newer version is available.'); return 0; } c.out(`Found ${n} [${id}] Version ${ver}\nDownloading...`); await c.io.sleep(500); c.out('  ██████████████████████████████  100%\nSuccessfully verified installer hash\nStarting package install...'); await c.io.sleep(400); this.install(x); c.out('Successfully installed'); return 0; }
    if (sub === 'uninstall') { const h = hits[0]; if (!h || !this.pkgs.has(h[1][0])) fail('No installed package found matching input criteria.'); const x = h[1][0]; this.pkgs.delete(x); this.su = true; this.del(['C:', 'Program Files', x]); this.su = false; c.out('Successfully uninstalled'); return 0; }
    if (sub === 'upgrade') { c.out('No installed package found matching input criteria. Everything is up to date.'); return 0; }
    fail(`Unrecognized command: '${sub}'`);
  },
};
const ALIAS = { ls: 'Get-ChildItem', dir: 'Get-ChildItem', gci: 'Get-ChildItem', cd: 'Set-Location', sl: 'Set-Location', chdir: 'Set-Location', pwd: 'Get-Location', gl: 'Get-Location', cat: 'Get-Content', gc: 'Get-Content', type: 'Get-Content', echo: 'Write-Output', write: 'Write-Output', cp: 'Copy-Item', copy: 'Copy-Item', cpi: 'Copy-Item', mv: 'Move-Item', move: 'Move-Item', mi: 'Move-Item', ren: 'Rename-Item', rni: 'Rename-Item', rm: 'Remove-Item', del: 'Remove-Item', erase: 'Remove-Item', rd: 'Remove-Item', rmdir: 'Remove-Item', ri: 'Remove-Item', ni: 'New-Item', md: 'mkdir', cls: 'Clear-Host', clear: 'Clear-Host', h: 'Get-History', history: 'Get-History', man: 'Get-Help', help: 'Get-Help', sls: 'Select-String', sort: 'Sort-Object', select: 'Select-Object', measure: 'Measure-Object', gcm: 'Get-Command', gal: 'Get-Alias', sal: 'Set-Alias', sleep: 'Start-Sleep', irm: 'Invoke-RestMethod', iex: 'Invoke-Expression' };
TB.installClaude = async function (c) { c.out('Setting up Claude Code...'); await c.io.sleep(700); this.install('claude'); c.out('\n✔ Claude Code successfully installed!\n\n  Next: go to a project folder and run claude'); return 0; };
TB.Pwsh = Pwsh; TB.PROFILE = PROFILE;
})();
