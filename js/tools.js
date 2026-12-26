/* Pretend versions of real-world tools, shared by both shells: git, aws, claude, node, npm. */
(() => {
const TB = globalThis.TB;
const { fail, isDir, lines, pad, file, dir } = TB;
const T = TB.TOOLS = {};

TB.ping = async (host, count, c, win) => {
  if (!host) fail(win ? 'Usage: ping [-t] [-n count] target_name' : 'ping: usage error: Destination address required');
  c.out(win ? `\nPinging ${host} [203.0.113.10] with 32 bytes of data:` : `PING ${host} (203.0.113.10) 56(84) bytes of data.`);
  for (let i = 1; i <= count; i++) {
    const ms = 11 + (i * 7) % 5;
    c.out(win ? `Reply from 203.0.113.10: bytes=32 time=${ms}ms TTL=56` : `64 bytes from 203.0.113.10: icmp_seq=${i} ttl=56 time=${ms}.${i % 10} ms`);
    if (i < count) await c.io.sleep(900);
  }
};

/* ---------- git ---------- */
const flat = (n, pre = '') => Object.entries(n.d).filter(([k]) => k !== '.git').flatMap(([k, v]) => isDir(v) ? flat(v, pre + k + '/') : [[pre + k, v.s]]);
T.git = async function (a, c) {
  const [sub, ...r] = a;
  if (!sub || sub === '--help' || sub === 'help') { c.out('usage: git <command> [<args>]\n\nThese are common Git commands:\n   clone     Copy a project from the internet\n   init      Start tracking this folder\n   status    Show what has changed\n   add       Choose changes for the next snapshot\n   commit    Save a snapshot\n   log       Show past snapshots'); return 0; }
  if (sub === '--version' || sub === 'version') { c.out(this.win ? 'git version 2.47.1.windows.1' : 'git version 2.43.0'); return 0; }
  if (r.includes('--help') || r.includes('-h')) {
    const H = { commit: 'usage: git commit [-m <message>]\n\n    -m, --message <message>   describe this snapshot', log: 'usage: git log [--oneline] [-n <number>]\n\n    --oneline                 one short line per snapshot\n    -n <number>               show only this many', status: 'usage: git status [--short]\n\n    -s, --short               show a compact list' };
    c.out(H[sub] ?? `usage: git ${sub} [<args>]`); return 0;
  }
  if (sub === 'config') { this.gitcfg = r; return 0; }
  if (sub === 'init') {
    if (this.node([...this.cwd, '.git'])) c.out('Reinitialized existing Git repository in ' + this.str([...this.cwd, '.git']));
    else { const g = this.put([...this.cwd, '.git'], dir({ HEAD: file('ref: refs/heads/main\n') })); g.git = { stage: {}, tree: {}, log: [] }; g.hidden = true; c.out('Initialized empty Git repository in ' + this.str([...this.cwd, '.git'])); }
    return 0;
  }
  if (sub === 'clone') {
    if (!r[0]) fail('fatal: You must specify a repository to clone.', 128);
    const n = r[1] || r[0].replace(/\/$/, '').split('/').at(-1).replace(/\.git$/, '');
    if (this.has(n)) fail(`fatal: destination path '${n}' already exists and is not an empty directory.`, 128);
    c.err(`Cloning into '${n}'...`); await c.io.sleep(500);
    const g = dir({ HEAD: file('ref: refs/heads/main\n') }); g.hidden = true;
    const s = { 'README.md': `# ${n}\nA small sample project.\n`, 'app.py': 'print("hello from the sample project")\n' };
    g.git = { stage: { ...s }, tree: { ...s }, log: [{ id: 'a1b2c3d', m: 'First version', d: new Date() }] };
    this.put(this.resolve(n), dir({ '.git': g, ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, file(v)])) }));
    c.err('Receiving objects: 100% (4/4), done.'); return 0;
  }
  let up = [...this.cwd], g; while (up.length && !(g = this.node([...up, '.git'])?.git)) up.pop();
  if (!g) fail('fatal: not a git repository (or any of the parent directories): .git', 128);
  const now = Object.fromEntries(flat(this.node(up))), all = new Set([...Object.keys(now), ...Object.keys(g.stage)]);
  if (sub === 'status') {
    const st = [...new Set([...Object.keys(g.stage), ...Object.keys(g.tree)])].filter(k => g.stage[k] !== g.tree[k]);
    const ch = [...all].filter(k => k in g.stage && now[k] !== g.stage[k]), un = [...all].filter(k => !(k in g.stage));
    const kind = (o, n) => o == null ? 'new file:   ' : n == null ? 'deleted:    ' : 'modified:   ';
    if (r.includes('-s') || r.includes('--short')) { st.forEach(k => c.out('A  ' + k)); ch.forEach(k => c.out(' M ' + k)); un.forEach(k => c.out('?? ' + k)); return 0; }
    c.out('On branch main'); if (!g.log.length) c.out('\nNo commits yet');
    if (st.length) c.out('\nChanges to be committed:\n' + st.map(k => `\t\u0001x${kind(g.tree[k], g.stage[k])}${k}\u0002`).join('\n'));
    if (ch.length) c.out('\nChanges not staged for commit:\n' + ch.map(k => `\t\u0001r${kind(g.stage[k], now[k])}${k}\u0002`).join('\n'));
    if (un.length) c.out('\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + un.map(k => `\t\u0001r${k}\u0002`).join('\n'));
    if (!st.length && !ch.length) c.out(un.length ? '\nnothing added to commit but untracked files present (use "git add" to track)' : 'nothing to commit, working tree clean');
    return 0;
  }
  if (sub === 'add') {
    if (!r.length) fail('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?', 0);
    for (const p of r) {
      if (p === '.' || p === '-A') { for (const k of all) k in now ? g.stage[k] = now[k] : delete g.stage[k]; continue; }
      const rel = this.resolve(p).slice(up.length).join('/'), hit = [...all].filter(k => k === rel || k.startsWith(rel + '/'));
      if (!hit.length) fail(`fatal: pathspec '${p}' did not match any files`, 128);
      hit.forEach(k => k in now ? g.stage[k] = now[k] : delete g.stage[k]);
    }
    return 0;
  }
  if (sub === 'commit') {
    let i = r.findIndex(x => x === '-m' || x === '--message' || x === '-am'); const eq = r.find(x => x.startsWith('--message='));
    const m = eq ? eq.slice(10) : i >= 0 ? r[i + 1] : null;
    if (!m) fail('Aborting commit due to empty commit message. (Add one with -m "your message")');
    const ch = [...new Set([...Object.keys(g.stage), ...Object.keys(g.tree)])].filter(k => g.stage[k] !== g.tree[k]);
    if (!ch.length) { c.out('On branch main\nnothing to commit'); return 1; }
    const id = (0x3f9a1c0 + g.log.length * 0x1b3d7).toString(16); g.log.unshift({ id, m, d: new Date() }); g.tree = { ...g.stage };
    c.out(`[main ${g.log.length === 1 ? '(root-commit) ' : ''}${id}] ${m}\n ${ch.length} file${ch.length > 1 ? 's' : ''} changed`); return 0;
  }
  if (sub === 'log') {
    if (!g.log.length) fail("fatal: your current branch 'main' does not have any commits yet", 128);
    const i = r.indexOf('-n'), l = i >= 0 ? g.log.slice(0, +r[i + 1]) : g.log;
    c.out(l.map(x => r.includes('--oneline') ? `\u0001m${x.id}\u0002 ${x.m}` : `\u0001mcommit ${x.id}\u0002\nAuthor: you <you@example.com>\nDate:   ${x.d.toDateString()}\n\n    ${x.m}\n`).join('\n')); return 0;
  }
  if (['push', 'pull', 'fetch'].includes(sub)) fail('fatal: the practice computer has no internet connection', 128);
  const n = this.near(sub, ['status', 'commit', 'clone', 'init', 'add', 'log', 'help']);
  fail(`git: '${sub}' is not a git command. See 'git --help'.` + (n ? `\n\nThe most similar command is\n\t${n}` : ''));
};

/* ---------- node / npm ---------- */
T.node = function (a, c) { if (a[0] === '--version' || a[0] === '-v') { c.out('v22.12.0'); return 0; } fail('node: this practice version only supports --version'); };
T.npm = function (a, c) { if (a[0] === '--version' || a[0] === '-v') { c.out('10.9.0'); return 0; } fail('npm: this practice version only supports --version'); };
T.jq = function (a, c) { if (a[0] === '--version') { c.out('jq-1.7.1'); return 0; } try { const v = JSON.parse(c.in ?? ''), p = (a.find(x => x[0] !== '-') || '.').split('.').filter(Boolean); const o = p.reduce((x, k) => x?.[k], v); c.out(a.includes('-r') && typeof o === 'string' ? o : JSON.stringify(o ?? null, null, 2)); } catch { fail('jq: error: the input is not valid JSON', 2); } };
T.cowsay = (a, c) => { const m = a.join(' ') || 'moo'; c.out(` _${'_'.repeat(m.length)}_\n< ${m} >\n -${'-'.repeat(m.length)}-\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`); };

/* ---------- aws ---------- */
const ini = s => { const o = {}; let k; for (const l of lines(s ?? '')) { const m = l.match(/^\s*\[(?:profile )?(.+)\]/); if (m) o[k = m[1]] ??= {}; else if (k && l.includes('=')) { const i = l.indexOf('='); o[k][l.slice(0, i).trim()] = l.slice(i + 1).trim(); } } return o; };
const unini = (o, conf) => Object.entries(o).map(([k, v]) => `[${conf && k !== 'default' ? 'profile ' : ''}${k}]\n${Object.entries(v).map(([a, b]) => `${a} = ${b}\n`).join('')}`).join('\n');
const REG = /^[a-z]{2}(-[a-z]+)+-\d$/;
T.aws = async function (a, c) {
  if (a[0] === '--version') { c.out(`aws-cli/2.31.0 Python/3.13.7 ${this.win ? 'Windows/11 exe/AMD64' : 'Linux/6.8.0 exe/x86_64'}`); return 0; }
  const flags = {}, r = [];
  for (let i = 0; i < a.length; i++) { const m = a[i].match(/^--([\w-]+)(?:=(.*))?$/); if (!m) r.push(a[i]); else if (['recursive', 'dryrun', 'help', 'no-cli-pager', 'human-readable'].includes(m[1])) flags[m[1]] = true; else flags[m[1]] = m[2] ?? a[++i]; }
  const [svc, op, ...rest] = r, usage = 'usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nTo see help text, you can run:\n\n  aws help\n  aws <command> help\n  aws <command> <subcommand> help\n';
  if (!svc) fail(usage + '\naws: error: the following arguments are required: command', 252);
  if (svc === 'help' || op === 'help' || rest[0] === 'help' || flags.help) {
    const t = svc === 'help' ? 'aws\n\nThe AWS Command Line Interface manages your AWS services.\n\nCOMMANDS (a few of hundreds)\n   configure   set up your keys and region\n   sts         who am I signed in as?\n   s3          store files in the cloud\n   ec2         virtual computers\n\nGLOBAL OPTIONS\n   --profile   use a named set of credentials\n   --region    choose a data centre region\n   --output    json, text or table'
      : svc === 's3' ? 'aws s3\n\nCOMMANDS\n   ls    list buckets, or files in a bucket\n   cp    copy files to or from a bucket\n   mb    make a bucket\n   rm    delete a file from a bucket' : `aws ${svc}\n\nSee the online reference for every ${svc} command.`;
    c.out(t); if (c.tty) await c.io.ask('(END)  press q to leave ', { key: 'q' }); return 0;
  }
  const P = this.win ? '~\\.aws\\' : '~/.aws/', E = this.env(), prof = flags.profile ?? E.AWS_PROFILE ?? 'default';
  const cred = ini(this.text(P + 'credentials')), conf = ini(this.text(P + 'config'));
  if (svc === 'login') { c.out('(In real life, this opens your browser to sign in. The practice computer has no browser, so use aws configure here.)'); return 0; }
  if (svc === 'configure') {
    if (op === 'list') { const show = (n, v, f) => c.out(`${n.padStart(10)}  ${pad(v || '<not set>', 22)} ${pad(v ? f : 'None', 24)}`), hide = v => v && '*'.repeat(16) + v.slice(-4); c.out('      Name  Value                  Type'); show('profile', prof === 'default' ? '' : prof, 'manual'); show('access_key', hide(E.AWS_ACCESS_KEY_ID ?? cred[prof]?.aws_access_key_id), E.AWS_ACCESS_KEY_ID ? 'env' : 'shared-credentials-file'); show('secret_key', hide(E.AWS_SECRET_ACCESS_KEY ?? cred[prof]?.aws_secret_access_key), E.AWS_ACCESS_KEY_ID ? 'env' : 'shared-credentials-file'); show('region', E.AWS_REGION ?? E.AWS_DEFAULT_REGION ?? conf[prof]?.region, E.AWS_REGION ? 'env' : 'config-file'); return 0; }
    if (op === 'list-profiles') { [...new Set([...Object.keys(cred), ...Object.keys(conf)])].forEach(k => c.out(k)); return 0; }
    if (op === 'get') { const v = conf[prof]?.[rest[0]] ?? cred[prof]?.[rest[0]]; if (!v) return 1; c.out(v); return 0; }
    const save = () => { this.mkdirs(this.resolve(P.slice(0, -1))); this.write(this.resolve(P + 'credentials'), unini(cred)); this.write(this.resolve(P + 'config'), unini(conf, true)); };
    if (op === 'set') { (/^aws_/.test(rest[0]) ? (cred[prof] ??= {}) : (conf[prof] ??= {}))[rest[0]] = rest[1]; save(); return 0; }
    if (op === 'sso') { c.out('(In real life, this opens your browser to sign in. The practice computer has no browser, so use aws configure here.)'); return 0; }
    if (op) fail(usage + `\naws: error: argument subcommand: Invalid choice '${op}'`, 252);
    const cr = cred[prof] ??= {}, cf = conf[prof] ??= {}, old = v => v ? '*'.repeat(16) + v.slice(-4) : 'None';
    const q = async (o, k, label, shown) => { const v = (await c.io.ask(`${label} [${shown}]: `)).trim(); if (v) o[k] = v; };
    await q(cr, 'aws_access_key_id', 'AWS Access Key ID', old(cr.aws_access_key_id));
    await q(cr, 'aws_secret_access_key', 'AWS Secret Access Key', old(cr.aws_secret_access_key));
    await q(cf, 'region', 'Default region name', cf.region ?? 'None');
    await q(cf, 'output', 'Default output format', cf.output ?? 'None');
    save(); return 0;
  }
  if (flags.profile || E.AWS_PROFILE) if (!cred[prof] && !conf[prof]) fail(`The config profile (${prof}) could not be found`, 255);
  const key = E.AWS_ACCESS_KEY_ID ?? cred[prof]?.aws_access_key_id;
  if (!['sts', 's3', 'ec2', 'iam'].includes(svc)) fail(usage + `\naws: error: argument command: Found invalid choice '${svc}'` + (this.near(svc, ['s3', 'sts', 'ec2', 'configure']) ? `\n\nMaybe you meant:\n\n  * ${this.near(svc, ['s3', 'sts', 'ec2', 'configure'])}` : ''), 252);
  if (!op) fail(usage + '\naws: error: the following arguments are required: subcommand', 252);
  if (!key) fail('Unable to locate credentials. You can configure credentials by running "aws configure".', 253);
  const region = flags.region ?? E.AWS_REGION ?? E.AWS_DEFAULT_REGION ?? conf[prof]?.region;
  const S = this.s3 ??= { 'practice-photos': { 'beach.jpg': 225280, 'mountain.jpg': 281600 }, 'practice-backups': { 'notes-old.txt': 48 } };
  const print = v => {
    let o = v; if (flags.query) o = flags.query.split('.').reduce((x, k) => { const m = k.match(/^(\w+)\[\*?\]$/), i = k.match(/^(\w+)\[(\d+)\]$/); return m ? (x?.[m[1]]) : i ? x?.[i[1]]?.[+i[2]] : Array.isArray(x) ? x.map(y => y[k]) : x?.[k]; }, v) ?? null;
    const f = flags.output ?? E.AWS_DEFAULT_OUTPUT ?? conf[prof]?.output ?? 'json';
    const rows = o && typeof o === 'object' ? (Array.isArray(o) ? o : [o]) : null;
    if (f === 'text') c.out(rows ? rows.map(x => typeof x === 'object' ? Object.values(x).map(y => typeof y === 'object' ? JSON.stringify(y) : y).join('\t') : x).join('\t') : String(o));
    else if (f === 'table') { const e = rows ? rows.flatMap(x => typeof x === 'object' ? Object.entries(x) : [['', x]]) : [['', o]], s = e.map(([k, x]) => `|  ${pad(k, 10)}|  ${pad(typeof x === 'object' ? JSON.stringify(x) : x, 38)}|`), w = Math.max(...s.map(x => x.length)); c.out('-'.repeat(w) + '\n' + s.join('\n') + '\n' + '-'.repeat(w)); }
    else if (f === 'json') c.out(JSON.stringify(o, null, 4)); else fail(`Unknown output type: ${f}`, 252);
  };
  if (svc === 'sts' && op === 'get-caller-identity') { print({ UserId: 'AIDACKCEVSQ6C2EXAMPLE', Account: '123456789012', Arn: `arn:aws:iam::123456789012:user/${prof === 'default' ? 'you' : prof}` }); return 0; }
  if (svc === 'ec2') { if (!region) fail('You must specify a region. You can also configure your region by running "aws configure".', 253); if (op === 'describe-instances') { print({ Reservations: [] }); return 0; } if (op === 'describe-regions') { print({ Regions: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-2'].map(x => ({ RegionName: x })) }); return 0; } }
  if (svc === 's3') {
    const u = x => { const m = x?.match(/^s3:\/\/([^/]+)\/?(.*)$/); return m && { b: m[1], k: m[2] }; }, bucket = x => S[x.b] ?? fail(`An error occurred (NoSuchBucket) when calling the operation: The specified bucket does not exist: ${x.b}`, 254);
    if (op === 'ls') { if (!rest[0]) Object.keys(S).forEach(b => c.out('2026-01-15 09:30:12 ' + b)); else { const x = u(rest[0].startsWith('s3://') ? rest[0] : 's3://' + rest[0]); Object.entries(bucket(x)).filter(([k]) => k.startsWith(x.k)).forEach(([k, n]) => c.out(`2026-01-15 09:31:40 ${String(n).padStart(10)} ${k}`)); } return 0; }
    if (op === 'mb') { const x = u(rest[0]); if (!x) fail('Error: Invalid argument type. Bucket names look like s3://my-bucket', 252); if (S[x.b]) fail(`make_bucket failed: ${rest[0]} BucketAlreadyOwnedByYou`); S[x.b] = {}; c.out('make_bucket: ' + x.b); return 0; }
    if (op === 'rm') { const x = u(rest[0]); if (!x) fail('Error: Invalid argument type', 252); delete bucket(x)[x.k]; c.out(`delete: ${rest[0]}`); return 0; }
    if (op === 'cp') {
      const [f, t] = rest, uf = u(f), ut = u(t); if (!f || !t || !uf && !ut) fail('usage: aws s3 cp <LocalPath> <S3Uri> or <S3Uri> <LocalPath>\nError: Invalid argument type', 252);
      if (ut) { const n = this.at(f); if (!uf && !n) fail(`The user-provided path ${f} does not exist.`, 255); if (isDir(n)) fail(`upload failed: ${f} is a folder. Add --recursive in real life.`); const nm = f.split(/[\\/]/).at(-1), k = !ut.k || ut.k.endsWith('/') ? ut.k + nm : ut.k; bucket(ut)[k] = uf ? bucket(uf)[uf.k] : this.size(n); (this.s3text ??= {})[ut.b + '/' + k] = n?.s; c.out(`${uf ? 'copy' : 'upload'}: ${uf ? f : './' + f.replace(/^\.\//, '')} to s3://${ut.b}/${k}`); return 0; }
      if (!(uf.k in bucket(uf))) fail('fatal error: An error occurred (404) when calling the HeadObject operation: Key "' + uf.k + '" does not exist');
      const nm = uf.k.split('/').at(-1), d = isDir(this.at(t)) ? [...this.resolve(t), nm] : this.resolve(t); this.write(d, this.s3text?.[uf.b + '/' + uf.k] ?? '(file from the cloud)\n'); c.out(`download: ${f} to ./${d.at(-1)}`); return 0;
    }
  }
  fail(usage + `\naws: error: argument operation: Found invalid choice '${op}'`, 252);
};

/* ---------- Claude Code (canned replies, no AI and no network) ---------- */
T.claude = async function (a, c) {
  if (a[0] === '--version' || a[0] === '-v') { c.out('2.1.0 (Claude Code)'); return 0; }
  if (a[0] === '--help' || a[0] === '-h') { c.out('Usage: claude [options] [command] [prompt]\n\nClaude Code - starts an interactive session by default, use -p for non-interactive output\n\nOptions:\n  -p, --print      Print the response and exit\n  -c, --continue   Continue the most recent conversation in this folder\n  -r, --resume     Pick an earlier conversation\n  --model <model>  Model for this session\n  -v, --version    Show the version number\n\nCommands:\n  doctor           Check the health of your installation\n  update           Install the newest version'); return 0; }
  if (a[0] === 'doctor') { c.out('Installation looks healthy. (practice)'); return 0; }
  const files = () => this.names('.').filter(n => n[0] !== '.'), here = () => files().map(n => n + (isDir(this.at(n)) ? '/' : '')).join(', ') || 'nothing yet';
  const reply = async (q, inter) => {
    const l = q.toLowerCase(), named = files().find(f => l.includes(f.toLowerCase()) && !isDir(this.at(f)));
    const wants = l.match(/\b(create|make|write|add|generate)\b/), target = q.match(/[\w-]+\.(md|txt|py|js|html|sh|ps1|csv)\b/i)?.[0] ?? (/readme/i.test(q) ? 'README.md' : null);
    if (wants && target) {
      const body = /\.md$/i.test(target) ? `# ${this.cwd.at(-1)}\n\nThis folder contains: ${here()}\n` : /\.py$/.test(target) ? 'print("hello")\n' : 'Created by the practice version of Claude Code.\n';
      c.out(`\n● I'll create ${target}.\n\n  Create file ${target}\n${lines(body).map(x => '  \u0001x+ ' + x + '\u0002').join('\n')}\n`);
      if (inter) { const y = (await c.io.ask(`Do you want to create ${target}?  1. Yes   2. No  > `)).trim(); if (!/^(1|y)/i.test(y)) { c.out('\n● Okay, I have not changed anything.'); return; } }
      else { c.out('This needs your permission, and -p cannot stop to ask, so nothing was changed.'); return; }
      this.write(this.resolve(target), body); c.out(`\n● Done. ${target} is saved in this folder.`); return;
    }
    if (named || c.in != null) { const s = c.in ?? this.at(named).s; c.out(`${inter ? `\n● Read ${named}\n\n● ` : ''}${named ?? 'That text'} has ${lines(s).length} lines. It starts with: "${lines(s)[0] ?? ''}"`); return; }
    if (/what|which|list|explain|describe|summar|folder|project|files|here/.test(l)) { c.out(`${inter ? '\n● ' : ''}You are in ${this.str(this.cwd)}. I can see: ${here()}`); return; }
    c.out(`${inter ? '\n● ' : ''}I'm a practice stand-in with a few canned replies. Ask what is in this folder, or ask me to create a README.md file.`);
  };
  const pi = a.findIndex(x => x === '-p' || x === '--print');
  if (pi >= 0) { const q = a.filter((x, i) => i !== pi && x[0] !== '-').join(' '); if (!q && c.in == null) fail('Error: Input must be provided either through stdin or as a prompt argument when using --print'); await c.io.sleep(400); await reply(q, false); return 0; }
  c.out(`╭──────────────────────────────────────╮\n│ ✻ Claude Code (practice stand-in)    │\n│   /help for help, /exit to leave     │\n╰──────────────────────────────────────╯\n  folder: ${this.str(this.cwd)}`);
  this.claudeRan = this.str(this.cwd);
  let q = a.filter(x => x[0] !== '-').join(' ');
  for (;;) {
    if (!q) q = (await c.io.ask('\n> ')).trim();
    if (/^(\/?exit|\/?quit)$/i.test(q)) { c.out('Goodbye!'); return 0; }
    if (q === '/help') c.out('  Type what you want in plain English.\n  /help   show this\n  /login  switch account\n  /clear  start a new conversation\n  /exit   leave Claude Code and return to your shell');
    else if (q === '/clear') c.out('  (conversation cleared)'); else if (q === '/login') c.out('  (real Claude Code opens your browser to sign in)');
    else if (q[0] === '/') c.out(`  Unknown command: ${q}`);
    else if (/^(ls|dir|cd|pwd|cat)\b/.test(q)) c.out("\n● You are talking to Claude now, not the shell. Type /exit to get back to your prompt.");
    else if (q) { await c.io.sleep(500); await reply(q, true); }
    q = '';
  }
};
})();
