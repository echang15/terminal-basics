/* The Linux / macOS practice shell. */
(() => {
const TB = globalThis.TB;
const { Sh, fail, file, dir, isDir, lines, pad, lpad, MON, DAY, two, clone, unglob, INT } = TB;

const EXT = 'ls cat head tail less more cp mv rm rmdir mkdir touch grep wc sort uniq find man which env printenv chmod sudo date whoami hostname uname tree clear sleep bash ping curl nano apt tee cut id df'.split(' ');
const BUILTIN = 'cd pwd echo export unset alias unalias source . history exit type help true false jobs'.split(' ');

class Bash extends Sh {
  build() {
    this.win = false; this.homeSegs = ['home', 'you'];
    const bin = Object.fromEntries(EXT.map(n => [n, file('\u007fELF', { bin: true, x: true, size: 98000 })]));
    this.root = dir({
      bin: dir(), etc: dir({ hostname: file('practice\n'), 'os-release': file('PRETTY_NAME="Practice Linux"\nID=ubuntu\n') }),
      home: dir({ you: dir(TB.home()) }), opt: dir(), tmp: dir(),
      usr: dir({ bin: dir(bin), local: dir({ bin: dir() }) }),
      var: dir({ log: dir({ 'system.log': file('boot ok\nnetwork ok\ndisk ok\n'), 'secure.log': file('login: you, accepted\nlogin: stranger, refused\n', { secret: true }) }) }),
    });
    this.node(this.homeSegs).d['.bashrc'] = file('# Settings that load every time a terminal window opens\nalias ll=\'ls -l\'\n');
    this.hostname = 'practice';
  }
  boot() {
    this.cwd = [...this.homeSegs]; this.prev = null; this.sudoOk = false; this.code = 0;
    this.vars = {}; this.aliases = {};
    const env = { HOME: '/home/you', USER: 'you', SHELL: '/bin/bash', LANG: 'en_US.UTF-8', PATH: '/usr/local/bin:/usr/bin:/bin' };
    for (const k in env) this.vars[k] = { v: env[k], x: true };
  }
  async start(io = {}) { // what a new window does
    this.boot();
    if (this.has('/home/you/.bashrc')) { try { await this.runText(this.text('/home/you/.bashrc'), io); } catch (e) { if (e === INT) throw e; io.err?.('.bashrc: ' + this.say(e) + '\n'); } }
    this.code = 0;
  }
  resolve(p) {
    if (p === '~' || p.startsWith('~/')) p = '/home/you' + p.slice(1);
    const out = p.startsWith('/') ? [] : [...this.cwd];
    for (const s of p.split('/')) { if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); }
    return out;
  }
  str(segs) { return '/' + segs.join('/'); }
  prompt() {
    const p = this.str(this.cwd), h = '/home/you';
    return { who: 'you@practice', path: p === h ? '~' : p.startsWith(h + '/') ? '~' + p.slice(h.length) : p, end: '$ ' };
  }
  get(k) { return this.vars[k]?.v ?? ''; }
  env() { return Object.fromEntries(Object.entries(this.vars).filter(([, v]) => v.x).map(([k, v]) => [k, v.v])); }
  setEnv(k, v) { this.vars[k] = { v, x: true }; }
  say(e) {
    const m = e.message ?? String(e);
    if (m === 'QUOTE') return 'bash: unexpected EOF while looking for matching quote';
    if (m === 'PAREN') return "bash: unexpected EOF while looking for matching `)'";
    if (m.startsWith('SYNTAX')) return `bash: syntax error near unexpected token \`${m.slice(7)}'`;
    if (m.startsWith('OPEN')) return 'bash: syntax error: unexpected end of file';
    return m;
  }

  /* ----- running ----- */
  async script(line, io) {
    try { return await this.runText(line, io, true); }
    catch (e) { if (e === INT || e.exit != null) { if (e === INT) throw e; this.quit = true; return e.exit; } io.err(this.say(e) + '\n'); return e.code === 1 && /^(QUOTE|PAREN|SYNTAX|OPEN)/.test(e.message) ? 2 : e.code || 1; }
  }
  async runText(text, io) {
    let code = 0;
    for (const p of TB.parse(TB.lex(text))) {
      if (p.join === '&&' && code !== 0) continue;
      if (p.join === '||' && code === 0) continue;
      code = await this.pipe(p.cmds, io); this.code = code;
    }
    return code;
  }
  async pipe(cmds, io) {
    let input = null, code = 0;
    for (let i = 0; i < cmds.length; i++) {
      const last = i === cmds.length - 1; let buf = '';
      const c = { io, sh: this, in: input, tty: last, raw: last ? s => io.out?.(s) : s => { buf += s; }, rawErr: s => io.err?.(s) };
      code = await this.one(cmds[i], c);
      input = buf;
    }
    return code;
  }
  async expand(word, io, assign) {
    const { parts } = word; let fields = [''], glob = false, any = false;
    for (let i = 0; i < parts.length; i++) {
      const { q } = parts[i]; let { s } = parts[i];
      if (q === 1 || q === 3) { fields[fields.length - 1] += s; any = true; continue; }
      if (q === 0 && i === 0 && /^~(\/|$)/.test(s)) s = this.get('HOME') + s.slice(1);
      else if (q === 0 && assign) s = s.replace(/(^|[=:])~(?=\/|$|:)/g, (_, a) => a + this.get('HOME'));
      if (q === 2) any = true;
      let rest = s, m;
      const re = /\$(\(|\{(\w+)\}|(\w+|\?|#|@|\$))/;
      while ((m = re.exec(rest))) {
        const before = rest.slice(0, m.index);
        fields[fields.length - 1] += q === 0 ? mark(before) : before; if (q === 0 && /[*?]/.test(before)) glob = true;
        let val;
        if (m[1] === '(') {
          let d = 0, j = m.index + 1; do { if (rest[j] === '(') d++; if (rest[j] === ')') d--; j++; } while (d && j < rest.length);
          let out = ''; await this.runText(rest.slice(m.index + 2, j - 1), { ...io, out: x => { out += x; } });
          val = out.replace(/\n+$/, ''); rest = rest.slice(j);
        } else {
          const k = m[2] ?? m[3];
          val = k === '?' ? String(this.code) : k === '#' ? String((this.args || []).length) : k === '@' ? (this.args || []).join(' ') : k === '$' ? '4242'
            : /^\d/.test(k) ? (k === '0' ? this.arg0 || 'bash' : (this.args || [])[k - 1] ?? '') : this.get(k);
          rest = rest.slice(m.index + m[0].length);
        }
        if (q === 2 || assign) { fields[fields.length - 1] += val; any = true; }
        else {
          const w = val.split(/\s+/);
          fields[fields.length - 1] += w[0]; fields.push(...w.slice(1));
          if (val) any = true;
        }
      }
      if (rest) any = true;
      fields[fields.length - 1] += q === 0 && !assign ? mark(rest) : rest;
      if (q === 0 && !assign && /[*?]/.test(rest)) glob = true;
    }
    if (!any && fields.length === 1 && fields[0] === '') return [];
    if (!glob) return fields.map(unglob);
    return fields.flatMap(f => { if (!/[\uE000\uE001]/.test(f)) return [f]; const g = this.glob(f); return g.length ? g : [unglob(f)]; });
  }
  async one(cmd, c) {
    let words = [...cmd.words];
    // redirections
    for (const r of cmd.redir) {
      if (r.op === '2>&1') { c.rawErr = s => c.raw(s); continue; }
      const [t] = await this.expand(r.word, c.io);
      if (r.op === '<') { c.in = this.read('bash', t); continue; }
      if (t === '/dev/null') { if (r.op === '2>') c.rawErr = () => {}; else c.raw = () => {}; c.tty = r.op === '2>' ? c.tty : false; continue; }
      const segs = this.resolve(t);
      try { this.write(segs, '', r.op === '>>'); } catch (e) { fail(`bash: ${t}: ${why(e)}`); }
      const add = s => { this.write(segs, s, true); };
      if (r.op === '2>') c.rawErr = add; else { c.raw = add; c.tty = false; }
    }
    c.out = s => c.raw(s + '\n'); c.err = s => c.rawErr(s + '\n');
    // NAME=value
    const sets = [];
    while (words.length && words[0].parts[0].q === 0 && /^[A-Za-z_]\w*=/.test(words[0].parts[0].s)) {
      const v = (await this.expand(words.shift(), c.io, true)).join(' '); const i = v.indexOf('='); sets.push([v.slice(0, i), v.slice(i + 1)]);
    }
    // alias on the bare first word
    let guard = new Set();
    while (words[0]?.parts.length === 1 && words[0].parts[0].q === 0 && Object.hasOwn(this.aliases, words[0].parts[0].s) && !guard.has(words[0].parts[0].s)) {
      const k = words[0].parts[0].s; guard.add(k); words = [...TB.lex(this.aliases[k]).filter(t => !t.op), ...words.slice(1)];
    }
    let args = [];
    for (const w of words) args.push(...await this.expand(w, c.io, args[0] === 'export' || args[0] === 'alias'));
    if (!args.length) { for (const [k, v] of sets) this.vars[k] = { v, x: this.vars[k]?.x }; return 0; }
    const old = sets.map(([k]) => [k, this.vars[k]]);
    for (const [k, v] of sets) this.vars[k] = { v, x: true };
    try { return await this.call(args, c); }
    catch (e) { if (e instanceof TB.ShErr) { c.err(this.say(e)); return e.code; } throw e; }
    finally { for (const [k, v] of old) if (v) this.vars[k] = v; else delete this.vars[k]; }
  }
  which(n) {
    if (n.includes('/')) return this.has(n) ? n : null;
    for (const d of this.get('PATH').split(':')) if (d && this.has(d + '/' + n) && !isDir(this.at(d + '/' + n))) return d.replace(/\/$/, '') + '/' + n;
    return null;
  }
  async call([name, ...a], c) {
    if (['if', 'for', 'while', 'case', 'function'].includes(name)) fail(`${name}: this practice terminal does not support ${name} blocks. A real one does.`, 2);
    if (BUILTIN.includes(name)) return (await CMD[name].call(this, a, c)) ?? 0;
    const path = this.which(name);
    if (!path) { if (name.includes('/')) fail(`bash: ${name}: No such file or directory`, 127); fail(`${name}: command not found`, 127); }
    const n = this.at(path);
    if (isDir(n)) fail(`bash: ${name}: Is a directory`, 126);
    if (!n.x) fail(`bash: ${name}: Permission denied`, 126);
    const base = path.split('/').at(-1);
    if (n.bin && CMD[base]) {
      if (a.includes('--help') && HELP[base]) { c.out(helpText(base)); return 0; }
      return (await CMD[base].call(this, a, c)) ?? 0;
    }
    if (n.bin && TB.TOOLS[base]) return (await TB.TOOLS[base].call(this, a, c)) ?? 0;
    return this.child(n.s, name, a, c);
  }
  /* A script runs in a copy of the shell: it sees exported variables only and cannot change ours. */
  async child(text, arg0, args, c) {
    const keep = [this.vars, this.cwd, this.args, this.arg0, this.aliases, this.prev];
    this.vars = Object.fromEntries(Object.entries(this.vars).filter(([, v]) => v.x).map(([k, v]) => [k, { ...v }]));
    this.args = args; this.arg0 = arg0; this.aliases = {}; this.cwd = [...this.cwd];
    try { return await this.runText(text, { ...c.io, out: c.raw, err: c.rawErr }); }
    catch (e) { if (e.exit != null) return e.exit; throw e; }
    finally { [this.vars, this.cwd, this.args, this.arg0, this.aliases, this.prev] = keep; }
  }
  read(who, p) {
    const n = this.at(p);
    if (!n) fail(`${who}: ${p}: No such file or directory`);
    if (isDir(n)) fail(`${who}: ${p}: Is a directory`);
    if (n.secret && !this.su) fail(`${who}: ${p}: Permission denied`);
    return n.s;
  }
  install(name) { this.pkgs.add(name); this.root.d.usr.d.bin.d[name] = file('\u007fELF', { bin: true, x: true, size: 5200000 }); }
  configPath(p) { return '~/' + p; }

  /* ----- friendly nudges after an error ----- */
  coach(line, r) {
    const e = r.err, first = line.split(/\s+/)[0];
    if (/^\$\s/.test(line)) return 'The $ is the prompt, not part of the command. Type only what comes after it.';
    if (/[\u201c\u201d\u2018\u2019]/.test(line)) return 'Those are curly quotes. The terminal needs straight ones: " or \'.';
    if (/unexpected EOF.*quote/.test(e)) return 'A quote was opened but never closed. A real terminal would show > and wait for the rest. Press Ctrl+C there to get out.';
    if (/command not found/.test(e)) {
      const bad = e.match(/(\S+): command not found/)[1];
      if (/^cd\.\.?/.test(bad)) return 'Add a space: cd ..';
      const map = { dir: 'ls', cls: 'clear', copy: 'cp', move: 'mv', del: 'rm', ipconfig: 'ip addr', 'Get-ChildItem': 'ls', notepad: 'nano', where: 'which', md: 'mkdir', open: 'cat' };
      if (map[bad]) return `That is not a Linux command. Here you would use: ${map[bad]}`;
      if (bad !== bad.toLowerCase() && [...EXT, ...BUILTIN].includes(bad.toLowerCase())) return `Capitals matter here. Try ${bad.toLowerCase()} in lowercase.`;
      if (bad === 'brew') return 'brew is for macOS. On this practice computer, use: sudo apt install <name>';
      if (!this.which('ls')) return 'PATH no longer includes /usr/bin, so the shell cannot find its own tools. Click "New window" to get a fresh PATH.';
      if (this.has(bad)) return this.at(bad).d ? `${bad} is a folder. To go inside it, type: cd ${bad}` : `${bad} is a file in this folder. To run a script here, type: ./${bad}`;
      const n = this.near(bad, [...EXT, ...BUILTIN, ...this.pkgs]);
      if (n) return `Did you mean ${n}?`;
      return 'The shell does not know a program with that name. Check the spelling, or it may not be installed.';
    }
    if (/Permission denied/.test(e)) {
      const run = e.match(/^bash: (\S*\/\S+): Permission denied/); if (run && isDir(this.at(run[1])) === false && this.has(run[1])) return `The file is not marked as runnable yet. Try: chmod +x ${run[1]}`;
      return 'This belongs to the system, not to you. If you are sure, put sudo in front.';
    }
    if (/No such file or directory/.test(e)) {
      const p = e.match(/['‘]?([^'‘’:]+)['’]?: No such file/)?.[1]?.trim();
      if (p && !p.includes('/')) {
        const ci = this.names('.').find(k => k.toLowerCase() === p.toLowerCase());
        if (ci) return `Capitals matter. The real name is ${ci}`;
        const n = this.near(p, this.names('.')); if (n) return `Did you mean ${n}?`;
      }
      return 'Nothing by that name is here. Use pwd to see where you are and ls to see what is around you.';
    }
    if (/omitting directory/.test(e)) return 'To copy a folder and everything in it, add -r: cp -r';
    if (/too many arguments/.test(e)) return 'Spaces separate arguments. If a name contains a space, wrap it in quotes: cd "My Folder"';
    if (/Is a directory/.test(e) && first === 'rm') return 'To delete a folder and everything in it, add -r. There is no undo.';
    if (/Is a directory/.test(e)) return 'That is a folder. Use ls to look inside it, or cd to go in.';
    if (/missing.*operand/.test(e)) return 'This command needs to know what to act on. Add a name after it.';
    if (/Not a directory/.test(e)) return 'That is a file, and you can only cd into folders. To read it, use cat.';
    return '';
  }
  complete(line) {
    const m = line.match(/(?:[^\s"']|"[^"]*"?|'[^']*'?|\\ )*$/)[0], head = line.slice(0, line.length - m.length);
    const raw = m.replace(/^["']|["']$/g, '').replace(/\\ /g, ' ');
    const first = !head.trim() || /[|;&]\s*$/.test(head);
    let opts;
    if (raw.startsWith('$')) opts = Object.keys(this.vars).map(k => '$' + k).filter(k => k.startsWith(raw)).map(k => [k, k + ' ']);
    else if (first && !raw.includes('/')) {
      const cmds = new Set([...BUILTIN, ...Object.keys(this.aliases)]);
      for (const d of this.get('PATH').split(':')) this.names(d || '.').forEach(n => cmds.add(n));
      opts = [...cmds].filter(k => raw && k.startsWith(raw)).sort().map(k => [k, k + ' ']);
    } else {
      const i = raw.lastIndexOf('/') + 1, base = raw.slice(0, i), part = raw.slice(i), onlyDir = /^\s*cd\s/.test(line);
      const d = this.at(base || '.');
      opts = this.names(base || '.').filter(n => n.startsWith(part) && (part[0] === '.' || n[0] !== '.') && (!onlyDir || isDir(d.d[n])))
        .map(n => [n + (isDir(d.d[n]) ? '/' : ''), (base + n).replace(/ /g, '\\ ') + (isDir(d.d[n]) ? '/' : ' ')]);
    }
    return finish(head, m, opts);
  }
}
function finish(head, m, opts) {
  if (!opts.length) return { line: head + m, opts: [] };
  if (opts.length === 1) return { line: head + opts[0][1], opts: [] };
  let p = opts[0][1].trimEnd(); for (const o of opts) while (!o[1].startsWith(p)) p = p.slice(0, -1);
  return { line: head + (p.length > m.length ? p : m), opts: opts.map(o => o[0]) };
}
TB.finishComplete = finish;
const mark = s => s.replace(/\*/g, '\uE000').replace(/\?/g, '\uE001');
const why = e => ({ DENIED: 'Permission denied', NOPARENT: 'No such file or directory', ISDIR: 'Is a directory', EXISTS: 'Not a directory' })[e.message] ?? e.message;

/* options: spec 'lan:' (letters; ':' means takes a value), long names map to letters */
function opt(cmd, a, spec, long = {}) {
  const o = {}, r = []; let stop = false;
  for (let i = 0; i < a.length; i++) {
    const s = a[i];
    if (stop || s === '-' || s[0] !== '-') { r.push(s); continue; }
    if (s === '--') { stop = true; continue; }
    if (s.startsWith('--')) {
      const [k, v] = s.slice(2).split('='); const L = long[k];
      if (!L) fail(`${cmd}: unrecognized option '--${k}'\nTry '${cmd} --help' for more information.`, 2);
      o[L] = v ?? true; continue;
    }
    if (/^-\d+$/.test(s) && spec.includes('n:')) { o.n = s.slice(1); continue; }
    for (let j = 1; j < s.length; j++) {
      const L = s[j], k = spec.indexOf(L);
      if (k < 0 || L === ':') fail(`${cmd}: invalid option -- '${L}'\nTry '${cmd} --help' for more information.`, 2);
      if (spec[k + 1] === ':') { o[L] = s.slice(j + 1) || a[++i]; if (o[L] == null) fail(`${cmd}: option requires an argument -- '${L}'`, 2); break; }
      o[L] = true;
    }
  }
  return { o, r };
}
const need = (cmd, r, n = 1) => { if (r.length < n) fail(`${cmd}: missing ${n > 1 && r.length ? `destination file operand after '${r[0]}'` : cmd === 'mkdir' || cmd === 'rm' || cmd === 'rmdir' ? 'operand' : 'file operand'}\nTry '${cmd} --help' for more information.`); };
const when = m => { const d = new Date(m); return `${MON[d.getMonth()]} ${lpad(d.getDate(), 2)} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const human = n => n < 1024 ? String(n) : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + 'K' : (n / 1048576).toFixed(1) + 'M';
const mode = n => (isDir(n) ? 'drwxr-xr-x' : n.secret ? '-rw-------' : n.x ? '-rwxr-xr-x' : '-rw-r--r--');
const paint = (name, n, tty) => tty ? (isDir(n) ? `\u0001d${name}\u0002` : n.x ? `\u0001x${name}\u0002` : name) : name;
const inputs = (sh, who, r, c) => r.length ? r.map(p => [p, sh.read(who, p)]) : c.in != null ? [['', c.in]] : fail(`${who}: this practice terminal needs a file name here. (A real one would wait for you to type.)`);

const CMD = {
  pwd(a, c) { c.out(this.str(this.cwd)); },
  echo(a, c) { let nl = true; while (/^-[ne]$/.test(a[0])) { if (a[0] === '-n') nl = false; a = a.slice(1); } c.raw(a.join(' ') + (nl ? '\n' : '')); },
  cd(a, c) {
    if (a.length > 1) fail('bash: cd: too many arguments');
    let p = a[0] ?? '~', show = false;
    if (p === '-') { if (!this.prev) fail('bash: cd: OLDPWD not set'); p = this.str(this.prev); show = true; }
    if (p === '') return 0;
    const segs = this.resolve(p), n = this.node(segs);
    if (!n) fail(`bash: cd: ${p}: No such file or directory`);
    if (!isDir(n)) fail(`bash: cd: ${p}: Not a directory`);
    this.prev = this.cwd; this.cwd = segs; if (show) c.out(this.str(segs));
  },
  ls(a, c) {
    const { o, r } = opt('ls', a, 'laAhtrRS1F', { all: 'a', human: 'h', 'human-readable': 'h', recursive: 'R', reverse: 'r' });
    let code = 0; const files = [], dirs = [];
    for (const p of r.length ? r : ['.']) {
      const n = this.at(p);
      if (!n) { c.err(`ls: cannot access '${p}': No such file or directory`); code = 2; continue; }
      isDir(n) ? dirs.push([p, n]) : files.push([p, n]);
    }
    const show = (items) => {
      items.sort((x, y) => o.t ? y[1].m - x[1].m : o.S ? size(y[1]) - size(x[1]) : 0); if (o.r) items.reverse();
      if (o.l) items.forEach(([k, n]) => c.out(`${mode(n)} ${isDir(n) ? 2 : 1} ${this.mine(n) ? 'you  you ' : 'root root'} ${lpad(o.h ? human(size(n)) : size(n), o.h ? 5 : 7)} ${when(n.m)} ${paint(k, n, c.tty)}`));
      else if (items.length) c.tty && !o['1'] ? c.out(items.map(([k, n]) => paint(k.includes(' ') ? `'${k}'` : k, n, true)).join('  ')) : items.forEach(([k, n]) => c.out(paint(k, n, c.tty)));
    };
    const size = n => isDir(n) ? 4096 : this.size(n);
    const list = (p, n, head) => {
      let it = this.names(p).filter(k => o.a || o.A || k[0] !== '.').map(k => [k, n.d[k]]);
      if (o.a) it.unshift(['.', n], ['..', this.at(p + '/..') || n]);
      if (head) c.out(p + ':'); if (o.l) c.out('total ' + it.length * 4); show(it);
      if (o.R) for (const [k, s] of it) if (isDir(s) && k !== '.' && k !== '..') { c.out(''); list((p === '/' ? '' : p) + '/' + k, s, true); }
    };
    this.lsWhere = r;
    if (files.length) show(files);
    dirs.forEach(([p, n], i) => { if (i || files.length) c.out(''); list(p, n, dirs.length + files.length > 1 || o.R); });
    return code;
  },
  mkdir(a, c) {
    const { o, r } = opt('mkdir', a, 'pv', { parents: 'p', verbose: 'v' }); need('mkdir', r);
    for (const p of r) {
      const s = this.resolve(p);
      try { if (o.p) this.mkdirs(s); else { if (this.node(s)) fail(`mkdir: cannot create directory '${p}': File exists`); this.put(s, dir()); } }
      catch (e) { fail(/^mkdir/.test(e.message) ? e.message : `mkdir: cannot create directory '${p}': ${why(e)}`); }
      if (o.v) c.out(`mkdir: created directory '${p}'`);
    }
  },
  rmdir(a) {
    need('rmdir', a);
    for (const p of a) { const n = this.at(p); if (!n) fail(`rmdir: failed to remove '${p}': No such file or directory`); if (!isDir(n)) fail(`rmdir: failed to remove '${p}': Not a directory`); if (Object.keys(n.d).length) fail(`rmdir: failed to remove '${p}': Directory not empty`); this.del(this.resolve(p)); }
  },
  touch(a) {
    const { r } = opt('touch', a, 'ac'); need('touch', r);
    for (const p of r) { const n = this.at(p); if (n) { n.m = TB.stamp(); continue; } try { this.put(this.resolve(p), file('')); } catch (e) { fail(`touch: cannot touch '${p}': ${why(e)}`); } }
  },
  cat(a, c) {
    const { o, r } = opt('cat', a, 'n', { number: 'n' });
    for (const [, s] of inputs(this, 'cat', r, c)) o.n ? lines(s).forEach((l, i) => c.out(lpad(i + 1, 6) + '  ' + l)) : c.raw(s.endsWith('\n') || !s || !c.tty ? s : s + '\n');
  },
  head(a, c) { return ends(this, 'head', a, c); },
  tail(a, c) { return ends(this, 'tail', a, c); },
  async less(a, c) {
    for (const [p, s] of inputs(this, 'less', opt('less', a, 'NSR').r, c)) { c.raw(s); if (c.tty) await c.io.ask(`${p || 'text'} (END)  press q to leave `, { key: 'q' }); }
  },
  cp(a, c) {
    const { o, r } = opt('cp', a, 'rRvifa', { recursive: 'r', verbose: 'v' }); need('cp', r, 2);
    const to = r.pop(), into = isDir(this.at(to));
    if (r.length > 1 && !into) fail(`cp: target '${to}' is not a directory`);
    for (const p of r) {
      const n = this.at(p); if (!n) fail(`cp: cannot stat '${p}': No such file or directory`);
      if (isDir(n) && !(o.r || o.R || o.a)) fail(`cp: -r not specified; omitting directory '${p}'`);
      const src = this.resolve(p), t = into ? [...this.resolve(to), src.at(-1)] : this.resolve(to);
      if (t.join('/') === src.join('/')) fail(`cp: '${p}' and '${to}' are the same file`);
      if (isDir(n) && this.under(t, src)) fail(`cp: cannot copy a directory, '${p}', into itself, '${to}'`);
      try { this.put(t, clone(n)); } catch (e) { fail(`cp: cannot create '${to}': ${why(e)}`); }
      if (o.v) c.out(`'${p}' -> '${this.str(t)}'`);
    }
  },
  mv(a, c) {
    const { o, r } = opt('mv', a, 'vifn', { verbose: 'v' }); need('mv', r, 2);
    const to = r.pop(), into = isDir(this.at(to));
    if (r.length > 1 && !into) fail(`mv: target '${to}' is not a directory`);
    for (const p of r) {
      const n = this.at(p); if (!n) fail(`mv: cannot stat '${p}': No such file or directory`);
      const src = this.resolve(p), t = into ? [...this.resolve(to), src.at(-1)] : this.resolve(to);
      if (t.join('/') === src.join('/')) fail(`mv: '${p}' and '${to}' are the same file`);
      if (isDir(n) && this.under(t, src)) fail(`mv: cannot move '${p}' to a subdirectory of itself, '${to}'`);
      if (!this.canWrite(src)) fail(`mv: cannot move '${p}' to '${to}': Permission denied`);
      try { this.put(t, n); } catch (e) { fail(`mv: cannot move '${p}' to '${to}': ${why(e)}`); }
      this.del(src); if (o.v) c.out(`renamed '${p}' -> '${this.str(t)}'`);
    }
  },
  async rm(a, c) {
    const { o, r } = opt('rm', a, 'rRfiv', { recursive: 'r', force: 'f', verbose: 'v' }); if (o.f && !r.length) return 0; need('rm', r);
    for (const p of r) {
      const n = this.at(p), s = this.resolve(p);
      if (!n) { if (o.f) continue; fail(`rm: cannot remove '${p}': No such file or directory`); }
      if (isDir(n) && !(o.r || o.R)) fail(`rm: cannot remove '${p}': Is a directory`);
      if (this.under(this.cwd, s)) fail(`rm: refusing to remove '${p}': you are standing inside it`);
      if (!this.canWrite(s) || !s.length || s.length < 3 && s[0] === 'home') fail(`rm: cannot remove '${p}': Permission denied`);
      if (o.i && !/^y/i.test(await c.io.ask(`rm: remove '${p}'? `))) continue;
      this.del(s); if (o.v) c.out(`removed '${p}'`);
    }
  },
  grep(a, c) {
    const { o, r } = opt('grep', a, 'invrRclEFwo', { 'ignore-case': 'i', recursive: 'r', count: 'c', 'line-number': 'n', color: 'z' });
    if (!r.length) fail("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.", 2);
    const pat = r.shift(); let re;
    try { let src = o.F ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : o.E ? pat : pat.replace(/[+?|(){}]/g, '\\$&'); if (o.w) src = `\\b(?:${src})\\b`; re = new RegExp(src, o.i ? 'gi' : 'g'); } catch { fail('grep: Invalid regular expression', 2); }
    let src = [], hit = false, code = 0;
    const walk = p => { const n = this.at(p); if (isDir(n)) this.names(p).forEach(k => walk(p === '/' ? '/' + k : p.replace(/\/$/, '') + '/' + k)); else src.push([p, n.s, n.bin]); };
    if (o.r || o.R) { (r.length ? r : ['.']).forEach(p => { if (!this.has(p)) fail(`grep: ${p}: No such file or directory`, 2); walk(p); }); if (!r.length) src = src.map(([p, s, b]) => [p.replace(/^\.\//, ''), s, b]); }
    else if (r.length) for (const p of r) { if (isDir(this.at(p))) { c.err(`grep: ${p}: Is a directory`); code = 2; continue; } try { src.push([p, this.read('grep', p), this.at(p).bin]); } catch (e) { c.err(e.message); code = 2; } }
    else src = inputs(this, 'grep', r, c);
    const named = o.r || o.R || r.length > 1;
    for (const [p, s, bin] of src) {
      if (bin) continue;
      const hits = lines(s).map((l, i) => [l, i + 1]).filter(([l]) => { re.lastIndex = 0; return re.test(l) !== !!o.v; });
      if (hits.length) hit = true;
      if (o.l) { if (hits.length) c.out(p); continue; }
      if (o.c) { c.out((named ? p + ':' : '') + hits.length); continue; }
      for (const [l, i] of hits) c.out((named ? (c.tty ? `\u0001m${p}\u0002` : p) + ':' : '') + (o.n ? i + ':' : '') + (c.tty && !o.v ? l.replace(re, m => m && `\u0001h${m}\u0002`) : l));
    }
    return code || (hit ? 0 : 1);
  },
  wc(a, c) {
    const { o, r } = opt('wc', a, 'lwc', { lines: 'l', words: 'w', bytes: 'c' }), all = !o.l && !o.w && !o.c, sum = [0, 0, 0], src = inputs(this, 'wc', r, c);
    const row = (v, p) => c.out(v.filter((_, i) => all || [o.l, o.w, o.c][i]).map(x => all ? lpad(x, 3) : x).join(' ') + (p ? ' ' + p : ''));
    for (const [p, s] of src) { const v = [(s.match(/\n/g) || []).length, (s.match(/\S+/g) || []).length, new TextEncoder().encode(s).length]; v.forEach((x, i) => { sum[i] += x; }); row(v, p); }
    if (src.length > 1) row(sum, 'total');
  },
  sort(a, c) {
    const { o, r } = opt('sort', a, 'rnuk:t:', { reverse: 'r', 'numeric-sort': 'n', unique: 'u' });
    let l = inputs(this, 'sort', r, c).flatMap(([, s]) => lines(s)); const k = +(o.k || 0);
    const f = x => k ? (o.t ? x.split(o.t) : x.trim().split(/\s+/))[parseInt(k) - 1] ?? '' : x;
    l.sort((x, y) => o.n ? (parseFloat(f(x)) || 0) - (parseFloat(f(y)) || 0) : f(x).toLowerCase() < f(y).toLowerCase() ? -1 : f(x).toLowerCase() > f(y).toLowerCase() ? 1 : 0);
    if (o.r) l.reverse(); if (o.u) l = [...new Set(l)]; l.forEach(x => c.out(x));
  },
  uniq(a, c) { const { o, r } = opt('uniq', a, 'cd'); const out = []; for (const [, s] of inputs(this, 'uniq', r, c)) for (const l of lines(s)) out.at(-1)?.[0] === l ? out.at(-1)[1]++ : out.push([l, 1]); out.filter(x => !o.d || x[1] > 1).forEach(([l, n]) => c.out(o.c ? lpad(n, 7) + ' ' + l : l)); },
  cut(a, c) { const { o, r } = opt('cut', a, 'd:f:'); if (!o.f) fail('cut: you must specify a list of fields', 1); const f = o.f.split(',').map(Number); for (const [, s] of inputs(this, 'cut', r, c)) lines(s).forEach(l => c.out(l.split(o.d || '\t').filter((_, i) => f.includes(i + 1)).join(o.d || '\t'))); },
  tee(a, c) { const { o, r } = opt('tee', a, 'a'); for (const p of r) { try { this.write(this.resolve(p), c.in ?? '', o.a); } catch (e) { fail(`tee: ${p}: ${why(e)}`); } } c.raw(c.in ?? ''); },
  find(a, c) {
    const starts = []; while (a.length && a[0][0] !== '-') starts.push(a.shift());
    let name, type, ci;
    while (a.length) { const f = a.shift(); if (f === '-name' || f === '-iname') { name = a.shift(); ci = f === '-iname'; } else if (f === '-type') type = a.shift(); else fail(`find: unknown predicate '${f}'`); }
    const re = name && TB.globRe(name.replace(/\*/g, '\uE000').replace(/\?/g, '\uE001'), ci);
    const go = (p, base) => { const n = this.at(p); if ((!re || re.test(base)) && (!type || (type === 'd') === isDir(n))) c.out(p); if (isDir(n)) this.names(p).forEach(k => go((p === '/' ? '' : p) + '/' + k, k)); };
    for (const p of starts.length ? starts : ['.']) { if (!this.has(p)) fail(`find: '${p}': No such file or directory`); go(p, p.split('/').at(-1)); }
  },
  tree(a, c) {
    if (!this.pkgs.has('tree')) this.pkgs.add('tree');
    const { o, r } = opt('tree', a, 'aL:'), p = r[0] || '.'; let d = 0, f = 0;
    if (!isDir(this.at(p))) fail(`${p}  [error opening dir]`);
    c.out(paint(p, this.at(p), c.tty));
    const go = (q, pre, lv) => { if (o.L && lv > +o.L) return; const ks = this.names(q).filter(k => o.a || k[0] !== '.'); ks.forEach((k, i) => { const n = this.at(q + '/' + k), last = i === ks.length - 1; isDir(n) ? d++ : f++; c.out(pre + (last ? '└── ' : '├── ') + paint(k, n, c.tty)); if (isDir(n)) go(q + '/' + k, pre + (last ? '    ' : '│   '), lv + 1); }); };
    go(p, '', 1); c.out(`\n${d} directories, ${f} files`);
  },
  async man(a, c) {
    if (!a.length) fail('What manual page do you want?\nFor example, try \'man ls\'.');
    const n = a.at(-1); if (!HELP[n]) fail(`No manual entry for ${n}`, 16);
    c.out(`${n.toUpperCase()}(1)              User Commands              ${n.toUpperCase()}(1)\n\nNAME\n       ${n} - ${HELP[n][0]}\n\nSYNOPSIS\n       ${HELP[n][1]}\n\nOPTIONS\n${HELP[n][2].map(([k, d]) => `       ${k}\n              ${d}`).join('\n') || '       none'}\n`);
    if (c.tty) await c.io.ask(`Manual page ${n}(1) (END)  press q to leave `, { key: 'q' });
  },
  help(a, c) { c.out('These shell commands are built in: cd, pwd, echo, export, alias, source, history, type, exit.\nOther programs worth knowing: ls, cat, mkdir, cp, mv, rm, grep, find, nano, man.\nAdd --help to most commands to learn more, for example: ls --help'); },
  which(a, c) { let code = 0; if (!a.length) return 1; for (const n of a) { const p = this.which(n); if (p && this.at(p).x) c.out(p); else code = 1; } return code; },
  type(a, c) { for (const n of a) { if (this.aliases[n]) c.out(`${n} is aliased to \`${this.aliases[n]}'`); else if (BUILTIN.includes(n)) c.out(`${n} is a shell builtin`); else { const p = this.which(n); if (!p) fail(`bash: type: ${n}: not found`); c.out(`${n} is ${p}`); } } },
  env(a, c) { for (const [k, v] of Object.entries(this.env())) c.out(`${k}=${v}`); },
  printenv(a, c) { if (!a.length) return CMD.env.call(this, a, c); const v = this.env()[a[0]]; if (v == null) return 1; c.out(v); },
  export(a, c) {
    if (!a.length || a[0] === '-p') { for (const [k, v] of Object.entries(this.env())) c.out(`declare -x ${k}="${v}"`); return 0; }
    for (const x of a) { const i = x.indexOf('='), k = i < 0 ? x : x.slice(0, i); if (!/^[A-Za-z_]\w*$/.test(k)) fail(`bash: export: \`${x}': not a valid identifier`); if (i < 0) { if (this.vars[k]) this.vars[k].x = true; } else this.vars[k] = { v: x.slice(i + 1), x: true }; }
  },
  unset(a) { a.forEach(k => delete this.vars[k]); },
  alias(a, c) { if (!a.length) { Object.entries(this.aliases).forEach(([k, v]) => c.out(`alias ${k}='${v}'`)); return 0; } for (const x of a) { const i = x.indexOf('='); if (i < 0) { if (!this.aliases[x]) fail(`bash: alias: ${x}: not found`); c.out(`alias ${x}='${this.aliases[x]}'`); } else this.aliases[x.slice(0, i)] = x.slice(i + 1); } },
  unalias(a) { a.forEach(k => delete this.aliases[k]); },
  async source(a, c) { if (!a.length) fail('bash: source: filename argument required', 2); return this.runText(this.read('bash', a[0]), { ...c.io, out: c.raw, err: c.rawErr }); },
  async bash(a, c) {
    if (a[0] === '--version') { c.out('GNU bash, version 5.2.21(1)-release (practice)'); return 0; }
    if (a[0] === '-c') return this.child(a[1] ?? '', 'bash', a.slice(2), c);
    if (c.in?.startsWith('__install claude')) return TB.installClaude.call(this, c);
    if (!a.length && c.in != null) return this.child(c.in, 'bash', [], c);
    if (!a.length) { c.out('(You are already in bash. To start fresh, click "New window".)'); return 0; }
    return this.child(this.read('bash', a[0]), a[0], a.slice(1), c);
  },
  chmod(a) {
    if (a.length < 2) fail("chmod: missing operand\nTry 'chmod --help' for more information.");
    const [m, ...r] = a;
    for (const p of r) {
      const n = this.at(p); if (!n) fail(`chmod: cannot access '${p}': No such file or directory`);
      if (!this.canWrite(this.resolve(p))) fail(`chmod: changing permissions of '${p}': Operation not permitted`);
      const s = m.match(/^[ugoa]*([+-])([rwx]+)$/);
      if (s) { if (s[2].includes('x') && !isDir(n)) n.x = s[1] === '+'; } else if (/^[0-7]{3,4}$/.test(m)) { if (!isDir(n)) { n.x = !!(+m.at(-3) & 1); n.secret = false; } } else fail(`chmod: invalid mode: '${m}'`);
    }
  },
  async sudo(a, c) {
    if (!a.length) fail('usage: sudo command');
    if (!this.sudoOk) { await c.io.ask('[sudo] password for you: ', { hidden: true }); this.sudoOk = true; }
    this.su = true; try { return await this.call(a, c); } finally { this.su = false; }
  },
  async apt(a, c) {
    const [sub, ...rest] = a, names = rest.filter(x => x[0] !== '-');
    if (!sub) { c.out('apt is a package manager.\nUsage: apt install <name>, apt update, apt remove <name>, apt search <word>'); return 0; }
    const KNOWN = { git: '2.43.0', tree: '2.1.1', jq: '1.7.1', nodejs: '20.11', npm: '9.2.0', python3: '3.12.3', cowsay: '3.03' };
    if (sub === 'search') { Object.entries(KNOWN).filter(([k]) => k.includes(names[0] || '')).forEach(([k, v]) => c.out(`${k}/stable ${v} amd64`)); return 0; }
    if (sub === 'list') { [...this.pkgs].forEach(k => c.out(`${k}/now [installed]`)); return 0; }
    if (!this.su) fail('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', 100);
    if (sub === 'update') { for (const s of ['Hit:1 http://archive.ubuntu.com/ubuntu stable InRelease', 'Reading package lists... Done', 'All packages are up to date.']) { c.out(s); await c.io.sleep(250); } this.aptUpdated = true; return 0; }
    if (sub === 'install') {
      if (!names.length) return 0;
      for (const n of names) if (!KNOWN[n]) fail(`E: Unable to locate package ${n}`, 100);
      const fresh = names.filter(n => !this.pkgs.has(n));
      if (!fresh.length) { c.out(`${names.join(', ')} is already the newest version.`); return 0; }
      c.out(`Reading package lists... Done\nThe following NEW packages will be installed:\n  ${fresh.join(' ')}`);
      if (!rest.includes('-y') && !/^(y|yes|)$/i.test((await c.io.ask('Do you want to continue? [Y/n] ')).trim())) { c.out('Abort.'); return 1; }
      for (const n of fresh) { c.out(`Unpacking ${n} (${KNOWN[n]}) ...`); await c.io.sleep(400); c.out(`Setting up ${n} (${KNOWN[n]}) ...`); this.install(n); if (n === 'nodejs') this.install('node'); }
      return 0;
    }
    if (sub === 'remove') { names.forEach(n => { this.pkgs.delete(n); delete this.root.d.usr.d.bin.d[n]; c.out(`Removing ${n} ...`); }); return 0; }
    fail(`E: Invalid operation ${sub}`, 100);
  },
  curl(a, c) {
    const u = a.find(x => x[0] !== '-'); if (!u) fail("curl: try 'curl --help' for more information", 2);
    if (/claude\.ai\/install\.sh$/.test(u)) { c.raw('__install claude\n'); return 0; }
    fail(`curl: (6) Could not resolve host: ${u.replace(/^\w+:\/\//, '').split('/')[0]} (the practice computer has no internet)`, 6);
  },
  async nano(a, c) { if (!a.length) fail('nano: give a file name, for example: nano notes.txt'); await edit(this, a[0], c, 'nano'); },
  clear(a, c) { c.io.clear?.(); },
  history(a, c) { this.hist.forEach((h, i) => c.out(`${lpad(i + 1, 5)}  ${h}`)); },
  exit(a) { throw { exit: +(a[0] ?? this.code) || 0 }; },
  true() { return 0; }, false() { return 1; }, jobs() {},
  date(a, c) { const d = new Date(); if (a[0]?.[0] === '+') { c.out(a[0].slice(1).replace(/%(.)/g, (_, k) => ({ Y: d.getFullYear(), m: two(d.getMonth() + 1), d: two(d.getDate()), H: two(d.getHours()), M: two(d.getMinutes()), S: two(d.getSeconds()), A: DAY[d.getDay()], F: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` })[k] ?? k)); return 0; } c.out(`${DAY[d.getDay()]} ${MON[d.getMonth()]} ${lpad(d.getDate(), 2)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())} ${d.getFullYear()}`); },
  whoami(a, c) { c.out(this.su ? 'root' : 'you'); },
  id(a, c) { c.out('uid=1000(you) gid=1000(you) groups=1000(you),27(sudo)'); },
  hostname(a, c) { c.out('practice'); },
  uname(a, c) { c.out(a.length ? 'Linux practice 6.8.0 x86_64 GNU/Linux' : 'Linux'); },
  df(a, c) { c.out('Filesystem      Size  Used Avail Use% Mounted on\n/dev/disk1       64G   21G   43G  33% /'); },
  async sleep(a, c) { const n = parseFloat(a[0]); if (isNaN(n)) fail('sleep: missing operand'); for (let t = 0; t < n; t++) await c.io.sleep(1000); },
  ping(a, c) { return TB.ping(a.filter((x, i) => x[0] !== '-' && a[i - 1] !== '-c')[0], a.includes('-c') ? +a[a.indexOf('-c') + 1] : Infinity, c, false); },
};
CMD['.'] = CMD.source; CMD.more = CMD.less;
Bash.prototype.mine = function (n) { if (n.secret) return false; const h = this.node(this.homeSegs); const seen = x => x === n || isDir(x) && Object.values(x.d).some(seen); return seen(h) || n === this.root.d.tmp; };

function ends(sh, w, a, c) {
  const { o, r } = opt(w, a, 'n:', { lines: 'n' }), n = +(o.n ?? 10), src = inputs(sh, w, r, c);
  if (isNaN(n)) fail(`${w}: invalid number of lines: '${o.n}'`);
  src.forEach(([p, s], i) => { if (src.length > 1) c.out((i ? '\n' : '') + `==> ${p} <==`); const l = lines(s); (w === 'head' ? l.slice(0, n) : n ? l.slice(-n) : []).forEach(x => c.out(x)); });
}
async function edit(sh, p, c, name) {
  const n = sh.at(p); if (isDir(n)) fail(`${name}: ${p} is a directory`);
  if (n?.secret && !sh.su) fail(`${name}: ${p}: Permission denied`);
  const s = await c.io.edit(p, n?.s ?? '', name);
  if (s == null) return; try { sh.write(sh.resolve(p), s && !s.endsWith('\n') ? s + '\n' : s); } catch (e) { fail(`${name}: ${p}: ${why(e)}`); }
}
TB.edit = edit;

const helpText = n => `Usage: ${HELP[n][1]}\n${HELP[n][0][0].toUpperCase() + HELP[n][0].slice(1)}.\n${HELP[n][2].length ? '\n' + HELP[n][2].map(([k, d]) => '  ' + pad(k, 24) + d).join('\n') : ''}`;
const HELP = {
  ls: ['list directory contents', 'ls [OPTION]... [FILE]...', [['-a, --all', 'do not hide names starting with .'], ['-l', 'use a long, detailed listing'], ['-h, --human-readable', 'with -l, print sizes like 1K 234M 2G'], ['-t', 'sort by time, newest first'], ['-r, --reverse', 'reverse the order while sorting'], ['-S', 'sort by file size, largest first'], ['-R, --recursive', 'list subdirectories too']]],
  cat: ['print files on the screen', 'cat [OPTION]... [FILE]...', [['-n, --number', 'number all output lines']]],
  head: ['print the first part of files', 'head [OPTION]... [FILE]...', [['-n, --lines=NUM', 'print the first NUM lines instead of the first 10']]],
  tail: ['print the last part of files', 'tail [OPTION]... [FILE]...', [['-n, --lines=NUM', 'print the last NUM lines instead of the last 10']]],
  less: ['view a file one page at a time', 'less [FILE]...', [['q', 'quit'], ['space', 'next page']]],
  cp: ['copy files and directories', 'cp [OPTION]... SOURCE... DEST', [['-r, --recursive', 'copy directories and everything in them'], ['-v, --verbose', 'explain what is being done']]],
  mv: ['move or rename files', 'mv [OPTION]... SOURCE... DEST', [['-v, --verbose', 'explain what is being done']]],
  rm: ['remove files or directories, permanently', 'rm [OPTION]... [FILE]...', [['-r, --recursive', 'remove directories and their contents'], ['-i', 'ask before every removal'], ['-f, --force', 'never ask, ignore missing files'], ['-v, --verbose', 'explain what is being done']]],
  rmdir: ['remove empty directories', 'rmdir DIRECTORY...', []],
  mkdir: ['make directories', 'mkdir [OPTION]... DIRECTORY...', [['-p, --parents', 'make parent directories as needed'], ['-v, --verbose', 'print a message for each directory']]],
  touch: ['create empty files, or update their time', 'touch FILE...', []],
  grep: ['print lines that match a pattern', 'grep [OPTION]... PATTERN [FILE]...', [['-i, --ignore-case', 'ignore capital letters'], ['-n, --line-number', 'show line numbers'], ['-r, --recursive', 'search every file in a folder'], ['-c, --count', 'print only how many lines match'], ['-v', 'print the lines that do NOT match'], ['-l', 'print only file names']]],
  wc: ['count lines, words and bytes', 'wc [OPTION]... [FILE]...', [['-l, --lines', 'count lines'], ['-w, --words', 'count words'], ['-c, --bytes', 'count bytes']]],
  sort: ['sort lines of text', 'sort [OPTION]... [FILE]...', [['-r, --reverse', 'reverse the result'], ['-n, --numeric-sort', 'compare as numbers'], ['-u, --unique', 'drop repeated lines']]],
  uniq: ['drop repeated neighbouring lines', 'uniq [OPTION]... [FILE]', [['-c', 'show how many times each line occurred']]],
  find: ['search for files in a directory tree', 'find [PATH]... [EXPRESSION]', [['-name PATTERN', 'match a file name, like "*.txt"'], ['-type d', 'only directories (f for files)']]],
  chmod: ['change file permissions', 'chmod MODE FILE...', [['+x', 'make a file runnable'], ['-x', 'make it not runnable']]],
  which: ['show the full path of a command', 'which COMMAND...', []],
  date: ['print the date and time', 'date [+FORMAT]', [['+%F', 'date like 2030-01-31'], ['+%A', 'name of the day']]],
  man: ['read the manual', 'man COMMAND', []],
  sudo: ['run a command as the administrator', 'sudo COMMAND', []],
  env: ['print the environment variables', 'env', []], echo: ['print text', 'echo [-n] [TEXT]...', [['-n', 'do not go to a new line']]],
  apt: ['package manager', 'apt install NAME', [['update', 'refresh the list of packages'], ['install', 'install a package'], ['-y', 'answer yes to questions']]],
  ping: ['check whether another computer answers', 'ping [-c COUNT] HOST', [['-c COUNT', 'stop after COUNT replies']]],
};
TB.Bash = Bash;
})();
