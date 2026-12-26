// Plays every lesson on both systems: node --test tests/
const test = require('node:test'), assert = require('node:assert');
for (const f of ['shell', 'bash', 'tools', 'powershell', 'lessons-1', 'lessons-2']) require('../js/' + f + '.js');
const { TB } = globalThis;
const plain = s => s.replace(/\u0001./g, '').replace(/\u0002/g, '');

async function play(sh, step) {
  const st = typeof step === 'string' ? { type: step } : step;
  if (st.act === 'new') { await sh.start(); return { act: 'new', cmd: '', out: '', err: '', code: 0 }; }
  const feed = [...(st.in ?? [])]; let ticks = 0, starved = false;
  const next = () => { if (!feed.length) { starved = true; throw TB.INT; } return feed.shift(); };
  const r = await sh.exec(st.type, { ask: async () => next(), edit: async () => next(), sleep: async () => { if (st.stop && ++ticks >= st.stop) throw TB.INT; if (ticks > 1000) throw new Error('runaway: ' + st.type); } });
  assert.ok(!starved, `"${st.type}" asked for more input than the lesson provides`);
  assert.equal(feed.length, 0, `"${st.type}" left unused input`);
  r.out = plain(r.out); return r;
}
const fresh = async (os, l) => { const sh = new (os === 'b' ? TB.Bash : TB.Pwsh)(); l.setup?.(sh); await sh.start(); return sh; };
// commands in demos that are meant to fail
const EXPECT = /^(ls-l|lsPhotos|whoamii|cat \/var\/log\/secure\.log|\.\/hello\.sh|\.\\hello\.ps1|New-Item C:\\Windows|cat missing|party|git --version|aws s3 ls)/;

for (const os of ['b', 'p']) for (const raw of TB.LESSONS) {
  const l = TB.pick(raw, os);
  test(`${os === 'b' ? 'bash' : 'powershell'}: ${l.id}`, async () => {
    assert.ok(l.learn.length >= 3 && l.quiz.length >= 2 && l.keys.length && l.real && l.sum);
    for (const q of l.quiz) assert.ok(q.a.length === 3 && new Set(q.a).size === 3 && q.why);
    let sh = await fresh(os, l);
    for (const s of l.watch) { const r = await play(sh, s); if (r.code && !s.stop) assert.match(s.type, EXPECT, `demo failed: ${s.type}\n${r.err}`); }
    sh = await fresh(os, l);
    for (const t of l.tasks) {
      const idle = { cmd: 'echo zz', out: 'zz\n', err: '', code: 0 };
      if (!/name|word/i.test(t.do)) assert.ok(!t.ok({ ...idle, cmd: '' }, sh), `already done before trying: ${t.do}`);
      let r; for (const [i, s] of t.sol.entries()) { r = await play(sh, s); if (i < t.sol.length - 1) assert.ok(!t.ok(r, sh), `finished early: ${t.do}`); }
      assert.ok(t.ok(r, sh), `solution not accepted: ${t.do}\n${JSON.stringify(r)}`);
    }
  });
}
test('every mistake a beginner is likely to make gets a hint', async () => {
  for (const [C, list] of [[TB.Bash, ['LS', 'cd..', 'cd photos', 'dir', '$ ls', 'sl', 'cat Photos', 'rm Photos', 'cp Photos X', 'cat nots.txt', 'echo "hi', 'mkdir', 'touch /etc/x', 'Photos', 'cd My Folder', 'cd notes.txt']],
    [TB.Pwsh, ['ls -la', 'cd..', 'touch a', 'grep a b', 'export A=1', 'gti', 'cat Photos', 'cat nots.txt', 'echo "hi', 'New-Item C:\\Windows\\x', 'Photos', 'cd My Folder', '> ls']]])
    for (const c of list) { const sh = new C(); await sh.start(); const r = await sh.exec(c, { ask: async () => 'n', sleep: async () => {} }); assert.ok(r.code, c + ' should fail'); assert.ok(r.hint, `${c} has no hint: ${r.err}`); }
});
test('tab completion', () => {
  const b = new TB.Bash(), p = new TB.Pwsh();
  assert.equal(b.complete('cd Pho').line, 'cd Photos/'); assert.equal(b.complete('cat no').line, 'cat notes.txt '); assert.equal(b.complete('ls Do').opts.length, 2);
  assert.equal(p.complete('cd pho').line, 'cd .\\Photos'); assert.equal(p.complete('Get-Exec').line, 'Get-ExecutionPolicy ');
});
