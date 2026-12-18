// THE GUARDS OF tools/pc/film.mjs (decision (1040), part 2, a to c), tested without a graphics card.
//   node --test tools/pc/guards.test.mjs
// The stand-in: a small repository of its own in the temp folder, holding a copy of film.mjs, a recorder that
// draws nothing, and an npm that only writes down what it was asked. No browser is opened, nothing is installed,
// and nothing outside the temp folder is touched. Not run on Windows: the long draw there changes the PC's sleep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// What the draw says once the guards have let it begin, and what it says when frames of another commit lie there.
// (After the guards the stand-in's draw ends on its own: too little disk here, or a recorder that draws nothing.)
const PASSED = /the guards: the frames' record in /;
const MIXED = /Frames of two pictures are never joined into one film\./;
const NOBODY = /NOBODY IS ASKED AND NOTHING WAITS/;
const skip = process.platform === 'win32' ? 'not run on Windows' : false;

function standIn(asWindows = false, withSite = false) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ctb-guards-'));
  const repo = path.join(root, 'repo'); const home = path.join(root, 'home'); const bin = path.join(root, 'bin');
  for (const d of [path.join(repo, 'tools', 'pc'), path.join(repo, 'tools', 'mac'), bin]) fs.mkdirSync(d, { recursive: true });
  // asWindows: the copy takes its Windows branches (the shell for npm, powershell, powercfg) on this machine, with
  // a powershell that does nothing and a powercfg that keeps the sleep's seconds in a file and prints them as
  // Windows does. It proves the tool's own lines of those branches, not Windows.
  const source = fs.readFileSync(path.join(here, 'film.mjs'), 'utf8');
  const forced = source.replace("const WIN = process.platform === 'win32';", 'const WIN = true;');
  if (asWindows) assert.notEqual(forced, source);
  fs.writeFileSync(path.join(repo, 'tools', 'pc', 'film.mjs'), asWindows ? forced : source);
  const sleep = path.join(root, 'powercfg-sleep'); const refuse = path.join(root, 'powercfg-refuses');
  fs.writeFileSync(sleep, '1800\n');
  fs.writeFileSync(path.join(bin, 'powershell'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'powercfg'), `#!/bin/sh
case "$1" in
  /query) printf '  Power Setting GUID: 29f6c1db-86da-48c5-9fdb-f2b67b1f44da  (Sleep after)\\n    Current AC Power Setting Index: 0x%08x\\n    Current DC Power Setting Index: 0x00000384\\n' "$(cat "${sleep}")" ;;
  /change) [ -f "${refuse}" ] && exit 1; echo $(( $3 * 60 )) > "${sleep}" ;;
  /setacvalueindex) [ -f "${refuse}" ] && exit 1; echo "$5" > "${sleep}" ;;
esac
exit 0
`, { mode: 0o755 });
  fs.writeFileSync(path.join(repo, 'tools', 'mac', 'render.mjs'), '// the stand-in recorder: it draws no frame\n');
  fs.writeFileSync(path.join(repo, 'package-lock.json'), '{"lock": 1}\n');
  fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules\ndist\n');
  fs.mkdirSync(path.join(repo, 'out', 'status'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'out', 'status', 'a status picture with a long name.jpg'), 'a picture');
  // The stand-in npm and npx: each call is written down; "npm ci" makes node_modules anew; the build fails,
  // so the step stops there, after the part under test.
  const asked = path.join(root, 'npm-asked.txt');
  // withSite: the stand-in can build. Its fonts and type check do nothing; its vite writes a site of three files
  // that carries the commit's short hash and a script with a hashed name, as the true build does, and one file of
  // bytes that no text would keep (a CR, a LF, a 255). With the file site-spoiled beside it, one byte more is built.
  const fakes = path.join(root, 'fakes'); const spoiled = path.join(root, 'site-spoiled'); const counters = path.join(root, 'site-counters');
  if (withSite) {
    fs.mkdirSync(path.join(fakes, 'typescript', 'bin'), { recursive: true }); fs.mkdirSync(path.join(fakes, 'vite', 'bin'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'tools', 'fonts.mjs'), '// the stand-in fonts: nothing to fetch\n');
    fs.writeFileSync(path.join(fakes, 'typescript', 'bin', 'tsc'), '// the stand-in type check: nothing to check\n');
    fs.writeFileSync(path.join(fakes, 'vite', 'package.json'), '{"type": "module"}\n');
    fs.writeFileSync(path.join(fakes, 'vite', 'bin', 'vite.js'), `import fs from 'node:fs';
const c = process.env.VITE_CTB_COMMIT;
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist/assets', { recursive: true });
fs.writeFileSync('dist/index.html', '<script src="assets/app-AbCd1234.js"></script><!-- ' + c + ' -->\\n');
// The script carries the two counters of config/showcase.json and one other number, as the true script does. With
// the file site-counters beside it, its three numbers are built in their place.
const k = fs.existsSync(${JSON.stringify(counters)}) ? JSON.parse(fs.readFileSync(${JSON.stringify(counters)}, 'utf8')) : { preview: 4, shot: 641, size: 3 };
fs.writeFileSync('dist/assets/app-AbCd1234.js', 'console.log("built at ' + c + '");const raw={export:{nextPreview:' + k.preview + ',nextScreenshot:' + k.shot + '},defaults:{size:' + k.size + '}}\\n');
fs.writeFileSync('dist/picture.bin', Buffer.from([0, 1, 2, 255, 13, 10]));
if (fs.existsSync(${JSON.stringify(spoiled)})) fs.appendFileSync('dist/picture.bin', 'x');
`);
  }
  // With the file npm-key beside it, "npm ci" ends as a program does that Ctrl+C reached.
  const key = path.join(root, 'npm-key');
  fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\necho "npm $*" >> "${asked}"\nif [ "$1" = ci ] && [ -f "${key}" ]; then kill -INT $$; sleep 5; fi\nif [ "$1" = ci ]; then rm -rf node_modules; mkdir node_modules; if [ -d "${fakes}" ]; then cp -r "${fakes}/." node_modules/; fi; exit 0; fi\nexit 1\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'npx'), `#!/bin/sh\necho "npx $*" >> "${asked}"\nexit 0\n`, { mode: 0o755 });
  const who = { GIT_AUTHOR_NAME: 'stand-in', GIT_AUTHOR_EMAIL: 'stand-in@example.invalid', GIT_COMMITTER_NAME: 'stand-in', GIT_COMMITTER_EMAIL: 'stand-in@example.invalid' };
  const env = { ...process.env, ...who, PATH: `${bin}${path.delimiter}${process.env.PATH}` };
  const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=stand-in', '-c', 'user.email=stand-in@example.invalid', ...a], { cwd: repo, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'the stand-in');
  // withSite: a place to push to, as GitHub is to the clone.
  if (withSite) { const origin = path.join(root, 'origin.git'); git('init', '-q', '--bare', origin); git('remote', 'add', 'origin', origin); }
  const W = path.join(home, '1080');
  const film = (...a) => { const r = spawnSync(process.execPath, [path.join(repo, 'tools', 'pc', 'film.mjs'), ...a, '--home', home], { cwd: repo, env, encoding: 'utf8' }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  const render = (...more) => film('draw', '--size', '1080', '--rate', '30', ...more);
  /** ready's record as it stands after a pass at the head named (null: a record of before the guards, with no head). */
  const passedAt = (head) => {
    fs.mkdirSync(path.join(home, 'report'), { recursive: true }); fs.mkdirSync(W, { recursive: true });
    const one = head ? { ok: true, head } : { ok: true };
    fs.writeFileSync(path.join(home, 'report', 'state.json'), JSON.stringify({ 'build-1080': one, 'check-1080': one, 'look-1080': one }));
    fs.writeFileSync(path.join(W, 'args.txt'), 'none\n');
  };
  const asks = () => (fs.existsSync(asked) ? fs.readFileSync(asked, 'utf8').split('\n').filter(Boolean) : []);
  return { bin, spoiled, counters, sleep, refuse, key, root, repo, home, W, git, film, render, passedAt, asks, headFile: path.join(W, 'frames-head.txt'), frame: path.join(W, 'frames', 'f00000.png'), end: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test('guard a: the long draw records its head beside the frames; frames of another picture stop it with the word that goes round, and that word, or the walk-away run, moves them aside whole', { skip }, () => {
  const s = standIn();
  try {
    const first = s.git('rev-parse', 'HEAD');
    s.passedAt(first);
    const asides = () => fs.readdirSync(s.W).filter((f) => f.startsWith('aside-')).sort();
    // No frame lies there: the head is written when the draw starts; the stand-in recorder then draws nothing.
    let r = s.render();
    assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), first);
    assert.match(r.out, PASSED); assert.doesNotMatch(r.out, MIXED);
    assert.match(s.film('status', '--size', '1080').out, new RegExp(`head recorded for the frames of this size: ${first}; HEAD here: ${first}; the same`));
    // Frames of the same head: the draw goes on.
    fs.writeFileSync(s.frame, 'a frame');
    r = s.render();
    assert.match(r.out, /1 frames lie there, of this same picture/); assert.doesNotMatch(r.out, MIXED);
    // A head record with a Windows line ending (CR LF) is the same head still.
    fs.writeFileSync(s.headFile, `${first}\r\n`);
    r = s.render();
    assert.match(r.out, /1 frames lie there, of this same picture/); assert.doesNotMatch(r.out, MIXED);
    // Another commit, ready passed anew at it, and no key of a built site in the record: frames of the old head lie
    // there. It stops, names both heads and the word that goes round, and asks nobody.
    s.git('commit', '-q', '--allow-empty', '-m', 'another commit');
    const second = s.git('rev-parse', 'HEAD');
    assert.notEqual(second, first);
    s.passedAt(second);
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, new RegExp(`1 frames lie in .*begun at the commit ${first}, and HEAD here is ${second}\\.`));
    assert.match(r.out, MIXED); assert.match(r.out, /--pass old-frames MOVES THEM ASIDE WHOLE/); assert.match(r.out, NOBODY); assert.doesNotMatch(r.out, PASSED);
    assert.equal(fs.readFileSync(s.frame, 'utf8'), 'a frame'); // nothing is deleted
    assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), first); // and the record is not written over
    assert.deepEqual(asides(), []);
    assert.match(s.film('status', '--size', '1080').out, new RegExp(`${first}; HEAD here: ${second}; NOT THE SAME`));
    // The word: the old frames are moved aside whole, with their record, and the draw begins anew at this head.
    r = s.render('--pass', 'old-frames');
    assert.match(r.out, /MOVED ASIDE WHOLE/); assert.match(r.out, PASSED);
    assert.equal(asides().length, 1); assert.match(asides()[0], new RegExp(`^aside-${first.slice(0, 8)}-\\d+$`));
    assert.equal(fs.readFileSync(path.join(s.W, asides()[0], 'frames', 'f00000.png'), 'utf8'), 'a frame');
    assert.equal(fs.readFileSync(path.join(s.W, asides()[0], 'frames-head.txt'), 'utf8').trim(), first);
    assert.ok(!fs.existsSync(s.frame)); assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), second);
    // Frames with no head record at all: it stops too; the walk-away run moves them aside by itself.
    fs.writeFileSync(s.frame, 'a frame of no record'); fs.rmSync(s.headFile);
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, /1 frames lie in .*no record says which commit drew them/);
    assert.match(r.out, MIXED); assert.doesNotMatch(r.out, PASSED);
    assert.ok(fs.existsSync(s.frame)); assert.ok(!fs.existsSync(s.headFile));
    r = s.render('--walk');
    assert.match(r.out, /MOVED ASIDE WHOLE/); assert.match(r.out, PASSED);
    assert.equal(asides().length, 2); assert.ok(asides().some((a) => /^aside-unknown-\d+$/.test(a)));
    assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), second);
    // THE BUILT SITE'S KEY rules where it is recorded: the same site at a moved HEAD is the same picture (a mend of
    // tools/pc on the PC must not throw hours of frames away); another site is another picture.
    const withKey = (head, key) => fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': { ok: true, head, key }, 'check-1080': { ok: true, head }, 'look-1080': { ok: true, head } }));
    withKey(second, 'aaaaaaaaaaaaaaaa');
    r = s.render();
    assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), `${second} site=aaaaaaaaaaaaaaaa`);
    fs.writeFileSync(s.frame, 'a frame of the site a');
    s.git('commit', '-q', '--allow-empty', '-m', 'a mend of the tool on the PC');
    const third = s.git('rev-parse', 'HEAD');
    withKey(third, 'aaaaaaaaaaaaaaaa');
    r = s.render();
    assert.match(r.out, /HEAD has moved since the frames were begun .*the built site is the same to the byte/); assert.match(r.out, PASSED); assert.doesNotMatch(r.out, MIXED);
    assert.equal(fs.readFileSync(s.frame, 'utf8'), 'a frame of the site a'); assert.equal(asides().length, 2);
    withKey(third, 'bbbbbbbbbbbbbbbb');
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, /drawn from another built site \(its key aaaaaaaaaaaaaaaa; the site here has bbbbbbbbbbbbbbbb\)/); assert.match(r.out, MIXED);
  } finally { s.end(); }
});

test('guard b: a pass of ready recorded at another head, or at none, stops the draw with the word that goes round; that word and the walk-away run make it a logged warning', { skip }, () => {
  const s = standIn();
  try {
    const first = s.git('rev-parse', 'HEAD');
    s.passedAt(first);
    s.git('commit', '-q', '--allow-empty', '-m', 'another commit');
    const second = s.git('rev-parse', 'HEAD');
    const warnings = () => (fs.existsSync(path.join(s.home, 'warnings.txt')) ? fs.readFileSync(path.join(s.home, 'warnings.txt'), 'utf8').split('\n').filter(Boolean) : []);
    let r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, new RegExp(`THE BUILD PASSED AT ANOTHER COMMIT \\(${first}; HEAD here is ${second}\\)`));
    assert.match(r.out, /the same command with --pass build-head/); assert.match(r.out, NOBODY);
    assert.ok(!fs.existsSync(s.headFile)); assert.doesNotMatch(r.out, PASSED); assert.equal(warnings().length, 0);
    // A record of before the guards: no head in it.
    s.passedAt(null);
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, new RegExp(`PASSED AT ANOTHER COMMIT \\(no recorded head; HEAD here is ${second}\\)`));
    // The check at this head, the look gate still at the old one: the look gate is named.
    fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': { ok: true, head: second }, 'check-1080': { ok: true, head: second }, 'look-1080': { ok: true, head: first } }));
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, /THE LOOK GATE PASSED AT ANOTHER COMMIT/); assert.match(r.out, /--pass look-head/);
    // The word: a warning in the log and in warnings.txt, and the guards let the draw begin.
    r = s.render('--pass', 'look-head');
    assert.match(r.out, /WARNING \(look-head\): THE LOOK GATE PASSED AT ANOTHER COMMIT.*PASSED by the word --pass look-head/); assert.match(r.out, PASSED);
    assert.equal(warnings().filter((l) => /\| look-head \|/.test(l)).length, 1);
    // A step that has not passed at all: the same, by its own word; the walk-away run passes every such guard itself.
    fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': { ok: true, head: second }, 'check-1080': { ok: true, head: second }, 'look-1080': { ok: false, head: second, why: 'the card\'s pictures were under a floor' } }));
    r = s.render();
    assert.equal(r.code, 1);
    assert.match(r.out, /THE LOOK GATE HAS NOT PASSED at this size on this machine \(its stop: the card's pictures were under a floor\)/); assert.match(r.out, /--pass look-not-passed/);
    r = s.render('--walk');
    assert.match(r.out, /WARNING \(look-not-passed\).*PASSED by the walk-away run/); assert.match(r.out, PASSED);
    // All three at this head: the guards let the draw begin with no warning.
    s.passedAt(second);
    r = s.render();
    assert.match(r.out, PASSED); assert.doesNotMatch(r.out, /WARNING \((build|check|look)-/);
    assert.equal(fs.readFileSync(s.headFile, 'utf8').trim(), second);
    // And every step the tool itself records carries the head it ran at.
    const kept = JSON.parse(fs.readFileSync(path.join(s.home, 'report', 'state.json'), 'utf8'));
    assert.equal(kept['draw-1080'].head, second);
  } finally { s.end(); }
});

test('guard c: npm ci runs again when package-lock.json is not the one node_modules was made from', { skip }, () => {
  const s = standIn();
  try {
    const ci = () => s.asks().filter((l) => l === 'npm ci').length;
    const mark = path.join(s.repo, 'node_modules', '.ctb-package-lock.sha256');
    s.film('build');
    assert.equal(ci(), 1); assert.ok(fs.existsSync(mark)); // no node_modules: npm ci, and the lock's sum is kept
    let r = s.film('build');
    assert.equal(ci(), 1); assert.match(r.out, /npm ci is not run again/); // the same lock: not again
    fs.writeFileSync(path.join(s.repo, 'package-lock.json'), '{"lock": 2}\n');
    r = s.film('build');
    assert.equal(ci(), 2); assert.match(r.out, /package-lock\.json is not the one node_modules was made from/);
    r = s.film('build');
    assert.equal(ci(), 2);
    fs.rmSync(mark); // a node_modules of before the guards: no record of its lock
    r = s.film('build');
    assert.equal(ci(), 3); assert.match(r.out, /no record says which package-lock\.json it was made from/);
  } finally { s.end(); }
});

test('stopped by the key: a child that Ctrl+C ended ends the tool, which starts no further child', { skip }, () => {
  const s = standIn();
  try {
    fs.writeFileSync(s.key, '');
    const r = s.film('build');
    assert.equal(r.code, 130);
    assert.match(r.out, /STOPPED by the key/);
    assert.doesNotMatch(r.out, /npm ci failed/);
    assert.deepEqual(s.asks(), ['npm ci']); // the browser's install and the build were not begun
  } finally { s.end(); }
});

test('a stop while the PC is kept awake says that its sleep stays at never, and how to put it back', { skip }, () => {
  const s = standIn();
  try {
    s.passedAt(null); // the draw will stop at guard b
    let r = s.render();
    assert.doesNotMatch(r.out, /SLEEP ON MAINS STAYS SET TO NEVER/); // this tool changed no sleep: nothing is said
    fs.writeFileSync(path.join(s.home, 'sleep-before.txt'), '1800\n'); // as the draw leaves it on Windows
    r = s.render();
    assert.match(r.out, /THE PC'S SLEEP ON MAINS STAYS SET TO NEVER \(its old value, 1800 s, .*put it back: node tools\/pc\/film\.mjs asleep/);
  } finally { s.end(); }
});

test('preflight: tracked files that are only missing get the long-path line; an edited file does not', { skip }, () => {
  const s = standIn();
  try {
    fs.rmSync(path.join(s.repo, 'out', 'status', 'a status picture with a long name.jpg'));
    let r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.equal(r.code, 1);
    assert.match(r.out, /1 tracked files are missing from the folder .*Discard nothing here: clone anew into a second folder/); // restated Dec 18, decision (1311) 4a: the stop names no git command that discards
    s.git('restore', 'out');
    fs.writeFileSync(path.join(s.repo, 'package-lock.json'), '{"lock": "edited"}\n');
    r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.equal(r.code, 1);
    assert.match(r.out, /TRACKED FILES ARE CHANGED ON THIS PC \(.*package-lock\.json\)/); assert.match(r.out, /--pass changed-files/); assert.match(r.out, NOBODY);
    assert.doesNotMatch(r.out, /clone anew into a second folder/);
    // The word, and the walk-away run: a logged warning, and the preflight goes on.
    r = s.film('preflight', '--size', '1080', '--rate', '30', '--pass', 'changed-files');
    assert.match(r.out, /WARNING \(changed-files\): TRACKED FILES ARE CHANGED ON THIS PC/); assert.doesNotMatch(r.out, /STOPPED: TRACKED FILES/);
    // A clone whose checkout failed: git knows no file in the folder. Its own line, with the new clone (the reset below is the stand-in's own way back).
    s.git('restore', '.');
    s.git('rm', '-r', '-q', '--cached', '.');
    r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.equal(r.code, 1);
    assert.match(r.out, /git knows no file in this folder .*Discard nothing here: clone anew into a second folder/); assert.doesNotMatch(r.out, /reset --hard|git restore/); // restated Dec 18, decision (1311) 4a
    s.git('reset', '-q', '--hard', 'HEAD');
    assert.equal(s.git('status', '--porcelain', '--untracked-files=no'), '');
    // The tool itself, mended on the PC as the prompt allows: said, and no stop for it.
    fs.appendFileSync(path.join(s.repo, 'tools', 'pc', 'film.mjs'), '\n// a mend of a Windows fault\n');
    r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.match(r.out, /tools\/pc\/film\.mjs IS CHANGED ON THIS PC/);
    assert.match(r.out, /tracked files changed: 0;/);
    assert.doesNotMatch(r.out, /TRACKED FILES ARE CHANGED/);
  } finally { s.end(); }
});

test('preflight (decision (1052), A): a sparse checkout without out/status is said in one line and is no stop; an old git is said', { skip }, () => {
  const s = standIn();
  try {
    // A sparse checkout as the fallback of PC-RENDER.md leaves it (the stand-in's folders; it gets there by a reset of its own, in one folder).
    s.git('rm', '-r', '-q', '--cached', '.');
    fs.rmSync(path.join(s.repo, 'out'), { recursive: true });
    assert.equal(s.git('ls-files'), '');
    s.git('config', 'core.longpaths', 'true');
    s.git('sparse-checkout', 'set', '--cone', 'tools');
    s.git('reset', '-q', '--hard', 'HEAD');
    assert.equal(s.git('status', '--porcelain', '--untracked-files=no'), '');
    assert.ok(!fs.existsSync(path.join(s.repo, 'out'))); // the long name is not written
    let r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.match(r.out, /the checkout is sparse: 1 tracked files are left out of the folder, 1 of them in out\/status, which no step needs\n/);
    assert.match(r.out, /tracked files changed: 0;/);
    assert.doesNotMatch(r.out, /git knows no file|tracked files are missing|tracked files are changed|LIE ELSEWHERE|OLDER THAN 2\.35/);
    assert.match(r.out, /the film's folder: .*home \(--home, given as /);
    // A sparse checkout that leaves out more than out/status: said in capitals.
    s.git('sparse-checkout', 'set', '--cone', 'tools/pc', 'out/status');
    r = s.film('preflight', '--size', '1080', '--rate', '30');
    assert.match(r.out, /the checkout is sparse: 1 tracked files are left out of the folder, 0 of them in out\/status, which no step needs; 1 LIE ELSEWHERE \(the first: tools\/mac\/render\.mjs\)/);
  } finally { s.end(); }
  // A git older than 2.35: a stand-in that names itself so and hands every other word to the true git.
  const o = standIn();
  try {
    fs.writeFileSync(path.join(o.bin, 'git'), `#!/bin/sh\nif [ "$1" = --version ]; then echo "git version 2.34.1.windows.1"; exit 0; fi\nexec "${spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()}" "$@"\n`, { mode: 0o755 });
    const r = o.film('preflight', '--size', '1080', '--rate', '30');
    assert.match(r.out, /THIS GIT IS OLDER THAN 2\.35 \(git version 2\.34\.1\.windows\.1\): the fallback of PC-RENDER\.md, section 6/); // restated Dec 17: PC-RENDER.md is a reference now and Windows is its section 6
  } finally { o.end(); }
});

test('--home (decision (1053), 3): a folder whose typing lost a backslash or ate the words after it is stopped before any folder is made', { skip }, () => {
  const s = standIn();
  try {
    let r = s.film('preflight', '--home', 'D:\\films" --size 1080 --rate 30');
    assert.equal(r.code, 1); assert.match(r.out, /STOPPED: --home was read as D:\\films" --size 1080 --rate 30: a backslash stood before the closing quote/);
    r = s.film('preflight', '--size', '1080', '--rate', '30', '--home', 'D:films');
    assert.equal(r.code, 1); assert.match(r.out, /STOPPED: --home was read as D:films: a backslash was lost on the way/);
    assert.ok(!fs.existsSync(s.home)); assert.ok(!fs.existsSync(path.join(s.repo, 'D:films')));
    // What Windows makes of the two ways that are right (Node's own path for Windows, on this machine).
    assert.equal(path.win32.resolve('D:/my films/ctb'), 'D:\\my films\\ctb');
    assert.equal(path.win32.resolve('D:\\my films\\ctb'), 'D:\\my films\\ctb');
  } finally { s.end(); }
});

test('the sparse line of PC-RENDER.md names every tracked folder of this repository but out/status (decision (1053), 2b)', { skip }, () => {
  const top = path.resolve(here, '..', '..');
  const tree = (name) => { const r = spawnSync('git', ['ls-tree', '-d', '--name-only', name], { cwd: top, encoding: 'utf8' }); return r.status === 0 ? r.stdout.split('\n').filter(Boolean) : null; };
  const folders = tree('HEAD'); const under = tree('HEAD:out');
  if (!folders || !under) return; // not in the repository (a copy of tools/pc alone): nothing to hold the line against
  assert.ok(under.includes('status'));
  const want = [...folders.filter((f) => f !== 'out'), ...under.filter((f) => f !== 'status').map((f) => `out/${f}`)].sort();
  const text = fs.readFileSync(path.join(here, 'PC-RENDER.md'), 'utf8') + fs.readFileSync(path.join(here, 'PROMPT.md'), 'utf8');
  const lines = [...text.matchAll(/git sparse-checkout set --cone ([^\n`|]+)/g)].map((m) => m[1].trim());
  assert.equal(lines.length, 2, 'the line stands once in PC-RENDER.md (section 6) and once in PROMPT.md'); // restated Dec 18: the two PASTE files are gone, the prompt carries the line
  for (const line of lines) {
    assert.deepEqual(line.split(' ').sort(), want, 'a tracked folder the line does not name would be missing on the PC');
    assert.doesNotMatch(line, /^\/| \/|[*'"!\\]/); // no word begins with a slash, no star, no quote: the same in Git Bash and PowerShell
  }
});

test('the Windows branches, by a stand-in: the sleep on mains is kept, set to never, read back, and put back', { skip }, () => {
  const s = standIn(true);
  try {
    const kept = path.join(s.home, 'sleep-before.txt');
    const seconds = () => fs.readFileSync(s.sleep, 'utf8').trim();
    s.passedAt(s.git('rev-parse', 'HEAD'));
    let r = s.render(); // the draw begins, keeps the PC awake, and then ends on this machine's disk or its recorder
    assert.match(r.out, PASSED);
    assert.match(r.out, /keeping awake: the sleep on mains was 1800 s .*it is set to never until the film is joined/);
    assert.equal(seconds(), '0'); assert.equal(fs.readFileSync(kept, 'utf8').trim(), '1800');
    assert.match(r.out, /THE PC'S SLEEP ON MAINS STAYS SET TO NEVER \(its old value, 1800 s/);
    r = s.render(); // once more: the old value is not written over by the never it reads now
    assert.equal(fs.readFileSync(kept, 'utf8').trim(), '1800');
    r = s.film('asleep');
    assert.match(r.out, /the sleep on mains is put back to 1800 s/);
    assert.equal(seconds(), '1800'); assert.ok(!fs.existsSync(kept));
    // A PC that refuses the change: said in capitals, and the draw goes on.
    fs.writeFileSync(s.refuse, '');
    r = s.render();
    assert.match(r.out, /THE SLEEP ON MAINS COULD NOT BE SET TO NEVER \(it reads 1800 s after the change/);
    assert.equal(seconds(), '1800');
    r = s.film('asleep'); // nothing was changed, so the old value reads back: the record goes
    assert.match(r.out, /put back to 1800 s/); assert.ok(!fs.existsSync(kept));
  } finally { s.end(); }
});

test('the Windows branches, by a stand-in: npm goes through the shell as one line', { skip }, () => {
  const s = standIn(true);
  try {
    const r = s.film('build');
    assert.deepEqual(s.asks().slice(0, 2), ['npm ci', 'npx playwright install chromium']);
    assert.doesNotMatch(r.out, /npm ci failed|THE TOOL ITSELF FAILED/);
  } finally { s.end(); }
});

test('the site by the second way (decision (1052), B): a built site that differs stops as before and names the way; --site remote takes the list\'s own files', { skip }, () => {
  const s = standIn(false, true);
  try {
    const state = () => JSON.parse(fs.readFileSync(path.join(s.home, 'report', 'state.json'), 'utf8')).build;
    const dist = (f) => fs.readFileSync(path.join(s.repo, 'dist', f));
    // The remote team's part: a build, its list of sums, the site's commit pushed, and the commit named in site.json.
    let r = s.film('build');
    assert.match(r.out, /not compared/); assert.match(r.out, /THE SITE: BUILT ON THIS PC/);
    r = s.film('sums', '--write', path.join(s.repo, 'tools', 'pc', 'dist-sums.json'));
    assert.match(r.out, /3 files' sums written/);
    // In a sparse checkout (the fallback of section 6) the commit beside the clone is made all the same.
    s.git('sparse-checkout', 'set', '--cone', 'tools');
    assert.ok(!fs.existsSync(path.join(s.repo, 'out')));
    r = s.film('site', '--push');
    assert.equal(r.code, 0, r.out); assert.match(r.out, /the first of its branch/); assert.match(r.out, /pushed to the branch agent\/film-pc-site/);
    const pin = JSON.parse(fs.readFileSync(path.join(s.repo, 'tools', 'pc', 'site.json'), 'utf8'));
    assert.match(pin.commit, /^[0-9a-f]{40}$/);
    assert.equal(s.git('ls-remote', 'origin', 'agent/film-pc-site').slice(0, 40), pin.commit);
    assert.equal(s.git('branch', '--list', 'agent/*'), ''); // no branch is made in the clone
    s.git('add', 'tools/pc/dist-sums.json', 'tools/pc/site.json'); s.git('commit', '-q', '-m', 'the list and the site named');
    // The first way at the new head: another short hash in the pages, the same sums.
    r = s.film('build');
    assert.equal(r.code, 0, r.out); assert.match(r.out, /3 files here, 3 there, 0 differ/); assert.equal(state().way, 'BUILT ON THIS PC');
    // One byte spoiled in the built site: the stop as before, the names, and the one line of the second way.
    fs.writeFileSync(s.spoiled, '');
    r = s.film('build');
    assert.equal(r.code, 1);
    assert.match(r.out, /3 files here, 3 there, 1 differ/); assert.match(r.out, /the first that differ: picture\.bin/);
    assert.match(r.out, /THE SITE BUILT ON THIS PC IS NOT THE LIST'S \(1 names differ/);
    assert.match(r.out, /--site remote takes the kept site out of git byte for byte/); assert.match(r.out, /so the tool does not pass it by itself/); assert.match(r.out, NOBODY);
    assert.equal(state().ok, false); assert.deepEqual(state().differ, ['picture.bin']);
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'build-differ.txt'), 'utf8'), /picture\.bin\n {2}here {2}[0-9a-f]{64}\n {2}list {2}[0-9a-f]{64}/);
    // A spoiled site is never committed as the list's.
    r = s.film('site');
    assert.equal(r.code, 1); assert.match(r.out, /dist\/ is not the list's \(1 names differ, the first: picture\.bin/);
    // The second way, in a clone that does not hold the site's commit yet: it is fetched, taken out, and checked.
    s.git('update-ref', '-d', 'refs/remotes/origin/agent/film-pc-site'); s.git('reflog', 'expire', '--expire=now', '--all'); s.git('gc', '-q', '--prune=now');
    assert.notEqual(spawnSync('git', ['cat-file', '-e', pin.commit], { cwd: s.repo }).status, 0);
    r = s.film('build', '--site', 'remote');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /git fetch origin agent\/film-pc-site/);
    assert.match(r.out, /the site by the second way: 3 files/);
    assert.match(r.out, /3 files here, 3 there, 0 differ/);
    assert.match(r.out, /THE SITE: FETCHED: THE REMOTE BUILD'S OWN FILES \(commit [0-9a-f]{40} of the branch agent\/film-pc-site\)\. BUILT ON THIS PC IT DIFFERED: picture\.bin/);
    assert.deepEqual([...dist('picture.bin')], [0, 1, 2, 255, 13, 10]); // byte for byte: no line ending is changed
    assert.equal(state().ok, true); assert.equal(state().way, 'FETCHED: THE REMOTE BUILD\'S OWN FILES'); assert.equal(state().site, pin.commit);
    assert.deepEqual(state().hereDiffer, ['picture.bin']);
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'REPORT.md'), 'utf8'), /THE SITE \(build\): FETCHED: THE REMOTE BUILD'S OWN FILES, commit [0-9a-f]{40}\. BUILT ON THIS PC IT DIFFERED, the first names: picture\.bin/);
    assert.ok(!s.asks().slice(-1)[0].startsWith('npm run')); // the second way builds nothing
    // The walk-away run takes the kept site FIRST and builds nothing, though the build of this PC would differ.
    r = s.film('build', '--walk');
    assert.equal(r.code, 0, r.out); assert.match(r.out, /THE SITE: FETCHED: THE REMOTE BUILD'S OWN FILES/); assert.match(r.out, /0 differ/);
    // A site.json that names a commit which is nowhere: a stop in the tool's words, and no site is left to draw from.
    fs.writeFileSync(path.join(s.repo, 'tools', 'pc', 'site.json'), JSON.stringify({ ...pin, commit: 'f'.repeat(40) }));
    r = s.film('build', '--site', 'remote');
    assert.equal(r.code, 1); assert.match(r.out, /the site's commit f{40} is not in this clone and could not be fetched/);
    assert.equal(state().ok, false);
    // No site.json at all: the first way's stop names no second way.
    fs.rmSync(path.join(s.repo, 'tools', 'pc', 'site.json'));
    r = s.film('build');
    assert.equal(r.code, 1); assert.match(r.out, /THE SITE BUILT ON THIS PC IS NOT THE LIST'S/);
    // The walk-away run takes the kept site first; with none to take it builds here, and the picture's guard still stops it.
    r = s.film('build', '--walk');
    assert.equal(r.code, 1); assert.match(r.out, /WARNING \(site-kept\): THE KEPT SITE COULD NOT BE TAKEN OUT OF GIT/); assert.match(r.out, /THE SITE BUILT ON THIS PC IS NOT THE LIST'S/);
    r = s.film('build', '--site', 'remote');
    assert.match(r.out, /the second way is not open/);
  } finally { s.end(); }
});

test('the built site\'s sums are blind to the two counters (decision (1147), 6): a build that differs only in nextScreenshot and nextPreview is the list\'s; another number of the same script is not', { skip }, () => {
  const s = standIn(false, true);
  try {
    const app = path.join(s.repo, 'dist', 'assets', 'app-AbCd1234.js');
    let r = s.film('build');
    assert.match(r.out, /not compared/);
    assert.match(fs.readFileSync(app, 'utf8'), /nextPreview:4,nextScreenshot:641\},defaults:\{size:3\}/);
    r = s.film('sums', '--write', path.join(s.repo, 'tools', 'pc', 'dist-sums.json'));
    assert.match(r.out, /3 files' sums written/);
    s.git('add', 'tools/pc/dist-sums.json'); s.git('commit', '-q', '-m', 'the list');
    // Pictures were kept since the list was made: both counters rose, nothing else. The build is the list's.
    fs.writeFileSync(s.counters, JSON.stringify({ preview: 5, shot: 643, size: 3 }));
    r = s.film('build');
    assert.equal(r.code, 0, r.out); assert.match(r.out, /3 files here, 3 there, 0 differ/);
    assert.match(fs.readFileSync(app, 'utf8'), /nextPreview:5,nextScreenshot:643\}/); // the build did carry the new numbers
    // Another number of the same script: the stop as before, by the script's name.
    fs.writeFileSync(s.counters, JSON.stringify({ preview: 5, shot: 643, size: 4 }));
    r = s.film('build');
    assert.equal(r.code, 1); assert.match(r.out, /3 files here, 3 there, 1 differ/); assert.match(r.out, /the first that differ: assets\/app\.js/);
    assert.match(r.out, /STOPPED: THE SITE BUILT ON THIS PC IS NOT THE LIST'S \(1 names differ; all of them with both sums: report\/build-differ\.txt\)/); // the same stop in the walk-away handoff's words (restated Dec 17: the old words sent the reader to wait)
    assert.match(r.out, NOBODY);
  } finally { s.end(); }
});

// THE WORD --own-picture (decision (1061), 4), by a stand-in of the look gate: three rows of the film's pins, a
// recorder that hands out the "card's" pictures, a film-pins that hands out "this PC's own software pictures", and
// the pictures "drawn remotely" in tools/pc/look with their sums. The pictures are 64 by 36, made here by ffmpeg:
// GREY; PATCH, grey with a white square of 16 (far under both floors beside GREY); NEAR, PATCH with one pixel four
// levels off (far over both floors beside PATCH); SOFT, the same pixel off in GREY (far over both floors beside GREY).
// Rows: f599-all-preview, f990-preview, f1100-preview.
const noFfmpeg = spawnSync('ffmpeg', ['-version']).status !== 0 || spawnSync('ffprobe', ['-version']).status !== 0;
// The look gate's stop: rows under a floor (its word: --pass look), or a card's picture plainly broken (--pass look-broken).
const LOOK_STOP = /STOPPED: (THE LOOK'S NUMBERS: \d+ of \d+ rows are under a floor or were not judged|THE CARD'S PICTURE IS PLAINLY BROKEN in \d+ of \d+ rows)/;
const skipLook = skip || (noFfmpeg ? 'ffmpeg and ffprobe are not on the PATH here' : false);
function lookStandIn(card, own) {
  const s = standIn();
  const dirs = { card: path.join(s.root, 'card'), own: path.join(s.root, 'own'), remote: path.join(s.repo, 'tools', 'pc', 'look') };
  for (const d of [...Object.values(dirs), path.join(s.repo, 'cut')]) fs.mkdirSync(d, { recursive: true });
  const W = 64; const H = 36;
  const grey = () => Buffer.alloc(W * H * 3, 128);
  const patch = () => { const b = grey(); for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) b.fill(255, (y * W + x) * 3, (y * W + x) * 3 + 3); return b; };
  const near = () => { const b = patch(); b[(20 * W + 40) * 3] += 4; return b; };
  const soft = () => { const b = grey(); b[(20 * W + 40) * 3] += 4; return b; };
  const kinds = { GREY: grey(), SOFT: soft(), PATCH: patch(), NEAR: near() };
  const png = (file, kind) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', file], { input: kinds[kind] }); assert.equal(r.status, 0, String(r.stderr)); };
  const rows = [{ frame: 599, look: 'all', tag: 'f599-all-preview' }, { frame: 990, look: '', tag: 'f990-preview' }, { frame: 1100, look: '', tag: 'f1100-preview' }];
  fs.writeFileSync(path.join(s.repo, 'cut', 'pins.json'), JSON.stringify({ pins: rows.map((r) => ({ frame: r.frame, look: r.look, tier: 'preview', hash: 'stand-in', head: 'stand-in' })) }));
  const sums = {};
  for (const r of rows) {
    const name = `pin-${r.tag}.png`;
    png(path.join(dirs.remote, name), 'GREY');
    sums[name] = createSum(path.join(dirs.remote, name));
    if (card[r.tag]) png(path.join(dirs.card, `${r.frame}${r.look ? '-' + r.look : ''}.png`), card[r.tag]);
    if (own[r.tag]) png(path.join(dirs.own, name), own[r.tag]);
  }
  fs.writeFileSync(path.join(dirs.remote, 'look-sums.json'), JSON.stringify({ commit: 'stand-in', files: sums }));
  const ran = path.join(s.root, 'recorder-ran.txt');
  fs.writeFileSync(path.join(s.repo, 'tools', 'mac', 'render.mjs'), `import fs from 'node:fs'; import path from 'node:path';
const e = process.env; const n = Number(e.CTB_FROM); const look = /look=(\\w+)/.exec(e.CTB_QUERY || '')?.[1];
fs.appendFileSync(${JSON.stringify(ran)}, n + '\\n');
const card = path.join(${JSON.stringify(dirs.card)}, n + (look ? '-' + look : '') + '.png'); const rows = [];
if (fs.existsSync(card)) { fs.mkdirSync(e.CTB_OUT, { recursive: true }); fs.copyFileSync(card, path.join(e.CTB_OUT, 'f' + String(n).padStart(5, '0') + '.png')); rows.push({ drawMs: 1, saveMs: 1, samples: 1 }); }
fs.writeFileSync(e.CTB_REC, JSON.stringify({ renderer: 'stand-in', rows }));
`);
  fs.writeFileSync(path.join(s.repo, 'tools', 'film-pins.mjs'), `import fs from 'node:fs'; import path from 'node:path';
const out = path.join(${JSON.stringify(s.repo)}, 'out', 'work', 'pins'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(${JSON.stringify(dirs.own)})) { fs.copyFileSync(path.join(${JSON.stringify(dirs.own)}, f), path.join(out, f)); console.log('SAME  ' + f); }
`);
  s.git('add', '-A'); s.git('commit', '-q', '-m', 'the stand-in of the look gate');
  s.passedAt(s.git('rev-parse', 'HEAD'));
  const state = () => JSON.parse(fs.readFileSync(path.join(s.home, 'report', 'state.json'), 'utf8'))['look-1080'];
  const lookDir = path.join(s.home, 'report', 'look');
  return { ...s, state, lookDir, ran: () => (fs.existsSync(ran) ? fs.readFileSync(ran, 'utf8').split('\n').filter(Boolean).length : 0), look: (...a) => s.film('look', '--size', '1080', ...a) };
}
function createSum(file) { return createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
const ALL_GREY = { 'f599-all-preview': 'GREY', 'f990-preview': 'GREY', 'f1100-preview': 'GREY' };
const ALL_SOFT = { 'f599-all-preview': 'SOFT', 'f990-preview': 'SOFT', 'f1100-preview': 'SOFT' };

test('the look gate WITHOUT the word --own-picture (decision (1061), 4a and 4e): judged beside the remote pictures as before; a stop names where each failing row\'s pictures lie', { skip: skipLook }, () => {
  const s = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR' });
  try {
    const r = s.look();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /f599-all-preview: whole [\d.]+ dB, worst square of 16 px [\d.]+ dB at 0,0: UNDER A FLOOR/);
    assert.match(r.out, /f990-preview: whole .*over the floors/);
    assert.match(r.out, LOOK_STOP);
    // 4e: the card's picture and the remote picture of the failing row, by their places on this machine.
    const line = r.out.split('\n').find((l) => /^\s+f599-all-preview: the card's picture: /.test(l));
    assert.ok(line, r.out);
    const card = /the card's picture: (\S+);/.exec(line)[1]; const remote = /the picture drawn remotely: (\S+);/.exec(line)[1];
    assert.ok(fs.existsSync(card) && fs.existsSync(remote), line);
    assert.doesNotMatch(r.out.split('\n').filter((l) => /the card's picture: /.test(l)).join('\n'), /f990-preview|f1100-preview/);
    // Nothing of the word acted: no row was set beside this PC's own picture, and the record names no word.
    assert.doesNotMatch(r.out, /BY THE WORD|WAS TYPED/);
    assert.equal(s.state().ok, false);
    assert.equal(s.state().ownPicture, undefined);
    // The record of a stopped gate still holds every row with its numbers, and the report shows them (decision (1109), 2).
    const kept = s.state().rows;
    assert.deepEqual(kept.map((x) => [x.tag, x.ok]), [['f599-all-preview', false], ['f990-preview', true], ['f1100-preview', true]]);
    assert.ok(kept.every((x) => typeof x.whole === 'number' && typeof x.square === 'number'));
    assert.match(s.state().why, /THE LOOK'S NUMBERS: \d+ of \d+ rows|PLAINLY BROKEN/);
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'REPORT.md'), 'utf8'), /## look-1080: the frames\n\n- f599-all-preview: UNDER A FLOOR OR NOT DRAWN /);
  } finally { s.end(); }
  // A gate that passes without the word: its record holds what it always held, and no trace of the word.
  const p = lookStandIn(ALL_SOFT, ALL_GREY);
  try {
    const before = p.look();
    assert.equal(before.code, 0, before.out);
    assert.match(before.out, /THE LOOK'S NUMBERS PASSED/);
    assert.doesNotMatch(before.out, /own-picture/);
    const st = p.state();
    assert.deepEqual(Object.keys(st).sort(), ['at', 'broken', 'head', 'ok', 'remoteFrames', 'rows', 'softwareAsItWas', 'softwareLines']);
    for (const row of st.rows) { assert.deepEqual(Object.keys(row).sort(), ['at', 'beside', 'ok', 'square', 'tag', 'whole']); assert.equal(row.beside, 'drawn remotely'); }
    assert.deepEqual(fs.readdirSync(p.lookDir).filter((f) => /own/.test(f)), []);
  } finally { p.end(); }
});

test('--own-picture: a named row passes by this PC\'s own software picture under the same floors; its line and the record say both pairs of numbers and that the word was typed; a row not named is judged as before', { skip: skipLook }, () => {
  const s = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR' });
  try {
    const r = s.look('--own-picture', 'f599-all-preview');
    assert.equal(r.code, 0, r.out);
    const line = r.out.split('\n').find((l) => /^\s+f599-all-preview: BY THE WORD --own-picture, typed on this command/.test(l));
    assert.ok(line, r.out);
    assert.match(line, /Beside the picture drawn remotely: whole [\d.]+ dB, worst square [\d.]+ dB \(UNDER A FLOOR\)/);
    assert.match(line, /Beside this PC's own software picture: whole [\d.]+ dB, worst square of 16 px [\d.]+ dB at [\d,]+: over the floors/);
    assert.match(r.out, /PASSED BY THE WORD --own-picture: 1 rows \(f599-all-preview\)/);
    // The record of the run: the step's log, the state, the report.
    assert.ok(fs.readFileSync(path.join(s.home, 'report', 'logs', 'look-1080.txt'), 'utf8').includes(line.trim()));
    const st = s.state();
    assert.equal(st.ok, true);
    assert.deepEqual(st.ownPicture, ['f599-all-preview']);
    const row = st.rows.find((x) => x.tag === 'f599-all-preview');
    assert.equal(row.word, true);
    assert.ok(row.remoteWhole < 30 && row.remoteSquare < 20 && row.whole >= 30 && row.square >= 20, JSON.stringify(row));
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'REPORT.md'), 'utf8'), /f599-all-preview: whole [\d.]+ dB.*BY THE WORD --own-picture, typed on the command; beside the picture drawn remotely: whole [\d.]+ dB/);
    for (const f of ['f599-all-preview-remote-left-card-right.jpg', 'f599-all-preview-own-left-card-right.jpg']) assert.ok(fs.existsSync(path.join(s.lookDir, f)), f);
    // The rows not named: beside the remote picture, as before, with no mark of the word.
    for (const tag of ['f990-preview', 'f1100-preview']) {
      const other = st.rows.find((x) => x.tag === tag);
      assert.equal(other.beside, 'drawn remotely'); assert.equal(other.word, undefined);
    }
  } finally { s.end(); }
  // Named one row, and another row not named is under a floor beside its remote picture: it fails as before.
  const t = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH', 'f1100-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR', 'f1100-preview': 'NEAR' });
  try {
    const r = t.look('--own-picture', 'f599-all-preview');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /f1100-preview: whole [\d.]+ dB, worst square of 16 px [\d.]+ dB at 0,0: UNDER A FLOOR/);
    assert.match(r.out, LOOK_STOP);
    assert.doesNotMatch(r.out, /PASSED BY THE WORD/);
  } finally { t.end(); }
});

test('--own-picture is never a skipped check: a named row whose own picture is under a floor fails, and so does one whose own picture could not be drawn', { skip: skipLook }, () => {
  const s = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH', 'f1100-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR' });
  try {
    const r = s.look('--own-picture', 'f599-all-preview,f1100-preview');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /f599-all-preview: BY THE WORD.*Beside this PC's own software picture: .*: over the floors/);
    assert.match(r.out, /f1100-preview: BY THE WORD.*Beside this PC's own software picture: .*: UNDER A FLOOR/);
    assert.match(r.out, LOOK_STOP);
    assert.equal(s.state().ok, false);
  } finally { s.end(); }
  const own = { ...ALL_GREY }; delete own['f599-all-preview'];
  const t = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH' }, own);
  try {
    const r = t.look('--own-picture', 'f599-all-preview');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /f599-all-preview: NAMED BY --own-picture, BUT THIS PC'S OWN SOFTWARE PICTURE COULD NOT BE DRAWN/);
    assert.match(r.out, LOOK_STOP);
  } finally { t.end(); }
});

test('--own-picture is refused, before anything is drawn, with no row, with a row that is not one of the gate\'s, with a word for all, and on a step that is not the look gate', { skip: skipLook }, () => {
  const s = lookStandIn(ALL_SOFT, ALL_GREY);
  try {
    for (const [words, said] of [
      [['--own-picture'], /it was given none\. There is no word for all rows/],
      [['--own-picture', 'f599-preview'], /--own-picture names f599-preview: none of the 3 rows of the look gate \(f599-all-preview, f990-preview, f1100-preview\)/],
      [['--own-picture', 'f599-all-preview,all'], /--own-picture names all: none of the 3 rows/],
      [['--own-picture', '599'], /--own-picture names 599: none of the 3 rows/],
    ]) {
      const r = s.look(...words);
      assert.equal(r.code, 1, r.out); assert.match(r.out, said); assert.match(r.out, /^STOPPED: /m);
    }
    const d = s.film('draw', '--size', '1080', '--rate', '30', '--own-picture', 'f599-all-preview');
    assert.equal(d.code, 1, d.out); assert.match(d.out, /read by the look gate alone .* the step draw does not read it/);
    assert.equal(s.ran(), 0, 'the recorder was started');
  } finally { s.end(); }
});

// Decision (1071), 3 and 4: the repository's tools/film-pins.mjs --keep, when a still fails, prints FAIL and removes
// nothing, so a picture left in out/work/pins by an EARLIER run (the afternoon's trial, at another commit) stays.
// The own picture of a named row counts only if it was drawn in THIS run of the gate.
test('--own-picture: an older own picture lying there, with a failed software still in this run, does not pass a named row (decision (1071), 4)', { skip: skipLook }, () => {
  const stale = (lockTheFolder) => {
    const s = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR' });
    const pins = path.join(s.repo, 'out', 'work', 'pins');
    try {
      // The older picture: over both floors beside the card's, so it WOULD pass the row if it were taken.
      const name = 'pin-f599-all-preview.png'; const drawnBefore = path.join(s.root, 'own', name);
      fs.mkdirSync(pins, { recursive: true });
      fs.copyFileSync(drawnBefore, path.join(pins, name)); fs.rmSync(drawnBefore);
      const anHourAgo = new Date(Date.now() - 3600e3); fs.utimesSync(path.join(pins, name), anHourAgo, anHourAgo);
      // The stand-in of the software step, as the repository's tool behaves: it removes nothing, and a still that
      // fails is one line FAIL and exit code 1.
      fs.writeFileSync(path.join(s.repo, 'tools', 'film-pins.mjs'), `import fs from 'node:fs'; import path from 'node:path';
const out = ${JSON.stringify(pins)}; const own = ${JSON.stringify(path.join(s.root, 'own'))};
for (const f of ['pin-f599-all-preview.png', 'pin-f990-preview.png', 'pin-f1100-preview.png']) {
  try { fs.mkdirSync(out, { recursive: true }); fs.copyFileSync(path.join(own, f), path.join(out, f)); console.log('SAME  ' + f); } catch { console.log('FAIL  ' + f + '  the still failed (stand-in)'); }
}
process.exit(1);
`);
      s.git('add', '-A'); s.git('commit', '-q', '-m', 'the software step as the repository\'s tool: removes nothing, FAIL on a failed still');
      s.passedAt(s.git('rev-parse', 'HEAD'));
      if (lockTheFolder) fs.chmodSync(pins, 0o555);
      const r = s.look('--own-picture', 'f599-all-preview');
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, /FAIL {2}pin-f599-all-preview\.png/);
      assert.match(r.out, /f599-all-preview: NAMED BY --own-picture, BUT THIS PC'S OWN SOFTWARE PICTURE COULD NOT BE DRAWN/);
      assert.doesNotMatch(r.out, /f599-all-preview: BY THE WORD/);
      assert.match(r.out, LOOK_STOP);
      assert.doesNotMatch(r.out, /PASSED BY THE WORD/);
      const st = s.state(); assert.equal(st.ok, false);
      return r.out;
    } finally { if (fs.existsSync(pins)) fs.chmodSync(pins, 0o755); s.end(); }
  };
  // The older picture is removed before the software step; the failed still leaves none.
  assert.match(stale(false), /older software picture.* removed/);
  // The older picture cannot be removed (a folder that may not be written; on Windows, a picture held open): it is
  // known by its unchanged time and does not count.
  if (process.platform !== 'win32' && process.getuid?.() !== 0) assert.match(stale(true), /an older picture lies there that this run did not draw anew/);
});

test('--own-picture: a named row whose software line in this run is FAIL fails as could not be drawn, though a picture drawn anew lies there (decision (1072), 2)', { skip: skipLook }, () => {
  // The own picture of 599 is over both floors beside the card's: the row WOULD pass if it were taken.
  const s = lookStandIn({ ...ALL_SOFT, 'f599-all-preview': 'PATCH' }, { ...ALL_GREY, 'f599-all-preview': 'NEAR' });
  try {
    // The stand-in of the software step, as the repository's tool behaves when the page of a still says an error:
    // the picture IS written anew, the row's line is FAIL in the tool's own words, and the exit code is 1.
    const pins = path.join(s.repo, 'out', 'work', 'pins');
    fs.writeFileSync(path.join(s.repo, 'tools', 'film-pins.mjs'), `import fs from 'node:fs'; import path from 'node:path';
const out = ${JSON.stringify(pins)}; const own = ${JSON.stringify(path.join(s.root, 'own'))};
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(own)) fs.copyFileSync(path.join(own, f), path.join(out, f));
console.log('FAIL  frame 599, look all, preview: the page said: a shader did not compile (stand-in)');
console.log('SAME  frame 990, preview: as it was');
console.log('SAME  frame 1100, preview: as it was');
process.exit(1);
`);
    s.git('add', '-A'); s.git('commit', '-q', '-m', 'the software step: a still whose page said an error, its picture written all the same');
    s.passedAt(s.git('rev-parse', 'HEAD'));
    const r = s.look('--own-picture', 'f599-all-preview');
    assert.equal(r.code, 1, r.out);
    assert.ok(fs.existsSync(path.join(pins, 'pin-f599-all-preview.png')), 'the picture drawn anew lies there');
    assert.match(r.out, /f599-all-preview: NAMED BY --own-picture, BUT THIS PC'S OWN SOFTWARE PICTURE COULD NOT BE DRAWN \(the software step's own line in this run: FAIL frame 599, look all, preview: the page said/);
    assert.doesNotMatch(r.out, /f599-all-preview: BY THE WORD/);
    assert.doesNotMatch(r.out, /PASSED BY THE WORD/);
    assert.match(r.out, LOOK_STOP);
    // The record of a stopped gate keeps the stop, the word typed, and the rows (decision (1109), 2).
    const st = s.state(); assert.equal(st.ok, false);
    assert.deepEqual(st.ownPicture, ['f599-all-preview']);
    assert.match(st.why, /THE LOOK'S NUMBERS: \d+ of \d+ rows|PLAINLY BROKEN/);
    const row = st.rows.find((x) => x.tag === 'f599-all-preview');
    assert.equal(row.ok, false); assert.equal(row.word, true); assert.match(row.why, /FAIL frame 599, look all, preview/);
    assert.equal(st.rows.find((x) => x.tag === 'f990-preview').ok, true);
    // A row that is not named is judged beside the picture drawn remotely, as before.
    assert.match(r.out, /f990-preview: whole .*over the floors/);
  } finally { s.end(); }
});

// THE DRAW BY SHOTS (decision (1100)), against a stand-in recorder that "draws" a small file for each frame it is
// asked, passes by a frame whose file is there as the true recorder does, and keeps the true one's record. Each
// file says which unit's pass wrote it and which frame that pass drew first. Faults, by files beside it: lose-<label>
// (so many passes of that unit lose a context at their third frame) and killtool-<label> (the pass ends the tool
// itself, as a closed terminal does, at its fourth frame). The film's shots are typed here as cut/shots.json has them.
const SHOTS_30 = 'S01:0:120 S02:120:240 S03:240:360 S04:360:420 S05:420:480 S06:480:600 S07:600:720 S08:720:780 S09:780:840 S10:840:960 S11:960:1080 S12:1080:1200 S13:1200:1320 S14:1320:1440 S15:1440:1500 S16:1500:1560 S17:1560:1620 S18:1620:1680 S19:1680:1800 S20:1800:1920 S21:1920:2040'.split(' ').map((t) => t.split(':')).map(([code, a, b]) => ({ code, f0: Number(a), f1: Number(b) }));
const SHOTS_60 = SHOTS_30.map((x) => ({ code: x.code, a: x.f0 * 2, b: x.f1 * 2 }));
const shotOf60 = (k) => SHOTS_60.find((x) => k >= x.a && k < x.b);
function unitsStandIn(change = (text) => text) {
  const s = standIn();
  const tool = path.join(s.repo, 'tools', 'pc', 'film.mjs');
  // The stand-in's disk is small: the floor of 10 GB free is taken off in the copy, and nothing else.
  const source = fs.readFileSync(tool, 'utf8');
  const low = source.replace("const LEAST_GB = Number(word('least-gb', 10));", 'const LEAST_GB = 0;');
  assert.notEqual(low, source);
  fs.writeFileSync(tool, change(low));
  const ctl = path.join(s.root, 'recorder'); fs.mkdirSync(ctl);
  fs.mkdirSync(path.join(s.repo, 'cut'), { recursive: true });
  fs.writeFileSync(path.join(s.repo, 'cut', 'shots.json'), JSON.stringify({ fps: 30, frames: 2040, shots: SHOTS_30 }));
  fs.writeFileSync(path.join(s.repo, 'tools', 'mac', 'render.mjs'), `import fs from 'node:fs'; import path from 'node:path';
const E = process.env; const ctl = ${JSON.stringify(ctl)};
const from = Number(E.CTB_FROM); const to = Number(E.CTB_TO); const step = Number(E.CTB_STEP); const label = E.CTB_LABEL;
const name = (n) => path.join(E.CTB_OUT, 'f' + String(n).padStart(5, '0') + '.png');
fs.mkdirSync(E.CTB_OUT, { recursive: true });
const todo = []; for (let n = from; n < to; n += step) if (!fs.existsSync(name(n))) todo.push(n);
fs.appendFileSync(path.join(ctl, 'calls.txt'), JSON.stringify({ label, from, to, step, out: path.basename(E.CTB_OUT), first: todo[0] ?? null, count: todo.length, query: E.CTB_QUERY || '', bound: E.CTB_CALL_MS ?? null, tries: E.CTB_FRAME_TRIES ?? null }) + '\\n');
const loseFile = path.join(ctl, 'lose-' + label); let lose = 0;
if (fs.existsSync(loseFile)) { lose = Number(fs.readFileSync(loseFile, 'utf8')); if (lose > 1) fs.writeFileSync(loseFile, String(lose - 1)); else fs.rmSync(loseFile); }
const killFile = path.join(ctl, 'killtool-' + label);
const rec = { renderer: 'a stand-in card', rows: [], errors: [], reopened: 0, lostContexts: 0 };
const counts = fs.existsSync(path.join(ctl, 'counts')) ? JSON.parse(fs.readFileSync(path.join(ctl, 'counts'), 'utf8')) : null;
todo.forEach((n, i) => {
  if (i === 3 && fs.existsSync(killFile)) { fs.rmSync(killFile); process.kill(process.ppid, 'SIGKILL'); process.exit(9); }
  const slow = path.join(ctl, 'slow-' + n);
  if (fs.existsSync(slow) && Number(E.CTB_CALL_MS) < Number(fs.readFileSync(slow, 'utf8'))) { rec.reopened += 1; rec.errors.push('worker 0, frame ' + n + ', attempt 1: Error: frame ' + n + ' did not end in ' + E.CTB_CALL_MS + ' ms'); return; }
  fs.writeFileSync(name(n), label + '|' + todo[0]);
  fs.appendFileSync(path.join(ctl, 'drawn.txt'), label + ' ' + n + '\\n');
  rec.rows.push(counts ? { n, drawMs: counts[Math.floor(n / 2)] * 10, saveMs: 0, samples: counts[Math.floor(n / 2)] } : { n, drawMs: 10, saveMs: 5, samples: 1 });
  if (lose > 0 && i === 2) { rec.lostContexts = 1; rec.reopened = 1; rec.errors.push('the drawing context was lost at frame ' + n); }
});
fs.writeFileSync(E.CTB_REC, JSON.stringify(rec));
`);
  // The stand-in ffmpeg and ffprobe: the film is one small file, so the even frames' film can be "joined".
  fs.writeFileSync(path.join(s.bin, 'ffmpeg'), '#!/bin/sh\nfor a in "$@"; do last="$a"; done\necho film > "$last"\nexit 0\n', { mode: 0o755 });
  fs.writeFileSync(path.join(s.bin, 'ffprobe'), '#!/bin/sh\necho stand-in\nexit 0\n', { mode: 0o755 });
  s.git('add', '-A'); s.git('commit', '-q', '-m', 'the stand-in recorder that draws, and the shots');
  s.passedAt(s.git('rev-parse', 'HEAD'));
  const frames = path.join(s.W, 'frames');
  const calls = () => (fs.existsSync(path.join(ctl, 'calls.txt')) ? fs.readFileSync(path.join(ctl, 'calls.txt'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const drawn = () => (fs.existsSync(path.join(ctl, 'drawn.txt')) ? fs.readFileSync(path.join(ctl, 'drawn.txt'), 'utf8').split('\n').filter(Boolean).map((l) => { const [label, n] = l.split(' '); return { label, n: Number(n) }; }) : []);
  const saved = () => (fs.existsSync(frames) ? fs.readdirSync(frames).filter((f) => /^f\d{5}\.png$/.test(f)).sort() : []);
  const frameOf = (k) => { const [label, first] = fs.readFileSync(path.join(frames, `f${String(k).padStart(5, '0')}.png`), 'utf8').split('|'); return { label, first: Number(first) }; };
  const draw = (rate, ...more) => s.film('draw', '--size', '1080', '--rate', String(rate), ...more);
  const fault = (name, text = '') => fs.writeFileSync(path.join(ctl, name), text);
  /** Every frame of the film at this rate lies in the frames folder, written by its own unit in a pass begun at its shot's first frame. */
  const wholeFilm = (rate, both = []) => {
    const want = []; for (let k = 0; k < 4080; k += rate === 60 ? 1 : 2) want.push(`f${String(k).padStart(5, '0')}.png`);
    assert.deepEqual(saved(), want);
    for (let k = 0; k < 4080; k += rate === 60 ? 1 : 2) {
      const x = shotOf60(k); const f = frameOf(k);
      assert.equal(f.label, `${both.includes(x.code) ? 'both' : k % 2 ? 'odd' : 'even'}-${x.code}`, `frame ${k}`);
      assert.equal(f.first, x.a, `frame ${k}: its pass began at the shot's first frame`);
    }
  };
  return { ...s, ctl, frames, scratch: path.join(s.W, 'run'), calls, drawn, saved, frameOf, draw, fault, wholeFilm };
}

test('the draw by shots: 42 units cover each of the 4,080 frames exactly once, the even units first; each a pass begun at its shot\'s first frame; a frame thrown away or drawn alone never lands in the frames folder', { skip }, () => {
  const s = unitsStandIn();
  try {
    // A frame of the check, drawn alone, lies in SIZE/check: the draw takes nothing from there.
    fs.mkdirSync(path.join(s.W, 'check'), { recursive: true }); fs.writeFileSync(path.join(s.W, 'check', 'f02664.png'), 'drawn alone');
    const r = s.draw(60, '--by-shots');
    // The film's words hold farfresh (decision (1103), point 4 (i)): in the tool's one line and in every pass's address.
    assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), /^const LOOK = 'all,nearneedle,quietbud,twigbrown,farfresh';$/m);
    assert.ok(s.calls().length > 0 && s.calls().every((c) => /(^|&)look=all,nearneedle,quietbud,twigbrown,farfresh(&|$)/.test(c.query)), 'every pass is drawn with the word farfresh');
    assert.equal(r.code, 0, r.out);
    const calls = s.calls();
    assert.deepEqual(calls.map((c) => c.label), [...SHOTS_60.map((x) => `even-${x.code}`), ...SHOTS_60.map((x) => `odd-${x.code}`)]);
    for (const c of calls) {
      const x = SHOTS_60.find((y) => c.label.endsWith(y.code)); const n = (x.b - x.a) / 2;
      assert.equal(c.out, 'run'); assert.equal(c.from, x.a); assert.equal(c.to, x.b); assert.equal(c.first, x.a, `${c.label} draws its shot's first frame first`);
      assert.equal(c.step, c.label.startsWith('even') ? 2 : 1); assert.equal(c.count, c.label.startsWith('even') ? n : n + 1);
    }
    // Each frame is drawn once for the film; a shot's first frame once more, by its odd unit, and that one is thrown away.
    const times = new Map(); for (const d of s.drawn()) times.set(d.n, [...(times.get(d.n) || []), d.label]);
    for (let k = 0; k < 4080; k += 1) { const x = shotOf60(k); assert.deepEqual(times.get(k), k === x.a ? [`even-${x.code}`, `odd-${x.code}`] : [`${k % 2 ? 'odd' : 'even'}-${x.code}`], `frame ${k}`); }
    assert.equal(s.drawn().length, 4080 + 21);
    s.wholeFilm(60);
    assert.equal(s.frameOf(2664).label, 'even-S14');
    assert.ok(!fs.existsSync(s.scratch), 'the scratch folder is gone at the end');
    // One line a unit with its seconds; the film at 30 a second stands before any odd unit begins.
    assert.equal((r.out.match(/^(even|odd)-S\d\d \(\d+ to \d+\): \d+ frames in \d+ s, \d+\.\d\d s a frame/gm) || []).length, 42);
    assert.match(r.out, /odd-S01 \(0 to 240\): 120 frames in .*; frame 0 drawn first and thrown away; try 1;/);
    assert.ok(r.out.indexOf('THE EVEN FRAMES ARE WHOLE') > r.out.indexOf('even-S21 (3840 to 4080)') && r.out.indexOf('THE EVEN FRAMES ARE WHOLE') < r.out.indexOf('odd-S01 (0 to 240)'));
    // The same command once more draws nothing.
    const again = s.draw(60, '--by-shots');
    assert.equal(again.code, 0, again.out); assert.equal(s.calls().length, 42);
    assert.equal((again.out.match(/: whole already$/gm) || []).length, 42);
    // The trial's seven frames of fine detail hold the three of decision (1099).
    assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), /const DETAIL = \[780, 1198, 1884, 2280, 2684, 2850, 3394\];/);
  } finally { s.end(); }
});

test('the draw by shots: a unit with one lost frame is not kept and is drawn again from its shot\'s first frame', { skip }, () => {
  const s = unitsStandIn();
  try {
    s.fault('lose-even-S03', '1');
    const r = s.draw(30, '--by-shots');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /even-S03 \(480 to 720\): NOT WHOLE at try 1 of 3, .* drawn 120 of 120 \| saved 120 of 120 \| lost 1 \| reopened 1 \| errors 1 .*None of its frames is kept; it is drawn again from its shot's first frame/);
    assert.match(r.out, /even-S03 \(480 to 720\): 120 frames in .* try 2;/);
    const mine = s.calls().filter((c) => c.label === 'even-S03');
    assert.deepEqual(mine.map((c) => [c.from, c.first, c.count]), [[480, 480, 120], [480, 480, 120]]);
    assert.equal(s.calls().length, 22);
    s.wholeFilm(30);
  } finally { s.end(); }
});

test('the draw by shots: after 3 draws that were not whole a unit is set aside, the draw goes on, the stop names every unit set aside, no film is joined; the same command draws them alone', { skip }, () => {
  const s = unitsStandIn();
  try {
    s.fault('lose-even-S02', '3'); s.fault('lose-odd-S14', '3');
    let r = s.draw(60, '--by-shots');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /even-S02: SET ASIDE after 3 draws that were not whole/); assert.match(r.out, /odd-S14: SET ASIDE after 3 draws that were not whole/);
    assert.match(r.out, /the film at 30 a second is NOT joined: 120 even frames are not saved/);
    assert.doesNotMatch(r.out, /THE EVEN FRAMES ARE WHOLE/);
    // The draw went on to the last unit; the stop is the draw's last line (the tool's line of where the report lies follows it).
    assert.equal(s.calls().filter((c) => c.label === 'even-S02').length, 3); assert.equal(s.calls().filter((c) => c.label === 'odd-S14').length, 3);
    assert.equal(s.calls().at(-1).label, 'odd-S21');
    const lines = r.out.split('\n').filter(Boolean);
    const stop = lines.findIndex((l) => /^STOPPED: 2 UNITS WERE SET ASIDE AND ARE NOT DRAWN: even-S02, odd-S14\. What stands can be joined as it is, under a name that says INCOMPLETE/.test(l));
    assert.ok(stop > 0, r.out.slice(-600));
    assert.ok(lines.slice(stop + 1).every((l) => !/^(even|odd|both)-S\d\d/.test(l)), 'no unit is told after the stop');
    assert.match(lines.at(-1), /^the report: /);
    // None of their frames stands in the frames folder, and the frame an odd unit throws away is the even unit's.
    assert.equal(s.saved().length, 4080 - 120 - 120);
    for (let k = 240; k < 480; k += 2) assert.ok(!s.saved().includes(`f${String(k).padStart(5, '0')}.png`));
    for (let k = 2641; k < 2880; k += 2) assert.ok(!s.saved().includes(`f${String(k).padStart(5, '0')}.png`));
    assert.equal(s.frameOf(2640).label, 'even-S14');
    const j = s.film('join', '--size', '1080', '--rate', '60');
    // A film with gaps is joined all the same, never under the final name (decision (1175), 6c).
    assert.equal(j.code, 0, j.out); assert.match(j.out, /THE JOIN OF A FILM WITH GAPS, .*: 240 of 4080 frames are not saved; the nearest drawn frame is held in each gap\. It does NOT get the final name\./);
    const films = fs.readdirSync(path.join(s.W, 'out'));
    assert.ok(films.some((f) => /INCOMPLETE 240 of 4080 frames missing\.mp4$/.test(f)), films.join(' | ')); assert.ok(!films.some((f) => /Silent Picture 60 fps - 1920x1080\.mp4$/.test(f)), films.join(' | '));
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'GAPS-1080.txt'), 'utf8'), /240/);
    // The same command once more: only the two units, each from its shot's first frame.
    const before = s.calls().length;
    r = s.draw(60, '--by-shots');
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(s.calls().slice(before).map((c) => [c.label, c.from, c.first]), [['even-S02', 240, 240], ['odd-S14', 2640, 2640]]);
    assert.match(r.out, /THE EVEN FRAMES ARE WHOLE/);
    s.wholeFilm(60);
  } finally { s.end(); }
});

test('the draw by shots: a draw killed inside a unit begins again at that unit\'s shot\'s first frame, and nothing of the killed pass is in the film', { skip }, () => {
  const s = unitsStandIn();
  try {
    s.fault('killtool-even-S05');
    let r = s.draw(30, '--by-shots');
    assert.notEqual(r.code, 0);
    // The units before it stand whole; of the unit that was being drawn, three frames lie in the scratch folder and none in the frames folder.
    assert.equal(s.saved().length, 420);
    assert.deepEqual(fs.readdirSync(s.scratch).sort(), ['f00840.png', 'f00842.png', 'f00844.png']);
    const before = s.calls().length;
    r = s.draw(30, '--by-shots');
    assert.equal(r.code, 0, r.out);
    assert.equal((r.out.match(/: whole already$/gm) || []).length, 4);
    const next = s.calls()[before];
    assert.deepEqual([next.label, next.from, next.first, next.count], ['even-S05', 840, 840, 60]);
    s.wholeFilm(30);
    // A unit half moved into the frames folder (a stop between two of its frames) is not whole: it is drawn again whole.
    for (let k = 2700; k < 2880; k += 2) fs.rmSync(path.join(s.frames, `f${String(k).padStart(5, '0')}.png`));
    fs.writeFileSync(path.join(s.frames, 'f02640.png'), 'of a pass begun elsewhere|2660');
    const at = s.calls().length;
    r = s.draw(30, '--by-shots');
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(s.calls().slice(at).map((c) => [c.label, c.from, c.first, c.count]), [['even-S14', 2640, 2640, 120]]);
    s.wholeFilm(30);
  } finally { s.end(); }
});

test('the word --by-spans: the draw as it was, by the 13 spans straight into the frames folder, with its risk said; it stands without a word (ruled Dec 17), and the draw by shots is one word typed, or one word in the tool', { skip }, () => {
  const s = unitsStandIn();
  try {
    const r = s.draw(30, '--by-spans');
    assert.match(r.out, /THE DRAW BY SPANS \(the old way: the word --by-spans, or DRAW_BY in this tool\)\. A draw begun again by it begins at the first missing frame, in the middle of a shot/);
    assert.doesNotMatch(r.out, /THE DRAW BY SHOTS/);
    assert.deepEqual(s.calls().map((c) => [c.label, c.from, c.to, c.step, c.out]), [[0, 240], [240, 720], [720, 840], [840, 960], [960, 1200], [1200, 1680], [1680, 1920], [1920, 2880], [2880, 3120], [3120, 3360], [3360, 3428], [3428, 3885], [3885, 4080]].map(([a, b], i) => [`even-${String(i + 1).padStart(2, '0')}`, a % 2 ? a + 1 : a, b, 2, 'frames']));
    assert.equal(r.code, 0, r.out); assert.equal(s.saved().length, 2040);
    assert.ok(!fs.existsSync(s.scratch));
    const t = unitsStandIn();
    try { const q = t.draw(30, '--by-shots'); assert.equal(q.code, 0, q.out); assert.match(q.out, /THE DRAW BY SHOTS: 21 units/); assert.ok(t.calls().every((c) => /^even-S\d\d$/.test(c.label) && c.out === 'run')); } finally { t.end(); }
    // Which draw stands without a word is one word in the tool (decision (1103), point 4 (iii)); the other is one word typed.
    assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), /^const DRAW_BY = 'spans';$/m);
    const flip = (text) => { const o = text.replace("const DRAW_BY = 'spans';", "const DRAW_BY = 'shots';"); assert.notEqual(o, text); return o; };
    const u = unitsStandIn();
    try { const q = u.draw(30); assert.equal(q.code, 0, q.out); assert.match(q.out, /THE DRAW BY SPANS/); assert.doesNotMatch(q.out, /THE DRAW BY SHOTS/); assert.equal(u.calls().length, 13); } finally { u.end(); }
    const v = unitsStandIn();
    try {
      const q = v.draw(30, '--by-shots'); assert.equal(q.code, 0, q.out); assert.match(q.out, /THE DRAW BY SHOTS: 21 units/); assert.equal(v.calls().length, 21);
      const both = v.draw(30, '--by-shots', '--by-spans'); assert.notEqual(both.code, 0); assert.match(both.out, /--by-spans and --by-shots are both given/); assert.equal(v.calls().length, 21);
    } finally { v.end(); }
    // The one word in the tool turned to 'shots': the draw by shots stands without a word.
    const w = unitsStandIn(flip);
    try { const q = w.draw(30); assert.equal(q.code, 0, q.out); assert.match(q.out, /THE DRAW BY SHOTS: 21 units/); assert.doesNotMatch(q.out, /THE DRAW BY SPANS/); assert.equal(w.calls().length, 21); } finally { w.end(); }
  } finally { s.end(); }
});

// THE BOUND OF ONE FRAME (decisions (1244), (1248), (1249), Dec 18, 2026). The stand-in recorder takes a file
// slow-<frame> holding the least bound, in ms, under which that frame ends: under a shorter bound the frame is not
// drawn and the record carries the true recorder's own error. Each pass writes down the bound and the tries it was given.
test('the bound of one frame: 4 minutes at a span\'s first try, 12 at the second, 36 at the third and in the sweep, with one try at the long bounds; a frame past its bound is named with its shot and its bound; a slow frame is drawn in the end; every frame\'s seconds are logged and the pace is said once', { skip }, () => {
  const s = unitsStandIn();
  try {
    // Frame 100 (S01) needs 30 minutes: it fails at 4 and at 12 and is drawn at 36. Frame 1000 (S06) never ends.
    s.fault('slow-100', String(30 * 60000)); s.fault('slow-1000', String(1e12));
    const r = s.draw(30);
    const of = (label) => s.calls().filter((c) => c.label === label).map((c) => [c.bound, c.tries, c.count]);
    assert.deepEqual(of('even-01'), [['240000', null, 120], ['720000', '1', 1], ['2160000', '1', 1]], 'the span of frame 100: its three tries, the second and third for the one missing frame alone');
    assert.deepEqual(of('even-05'), [['240000', null, 120], ['720000', '1', 1], ['2160000', '1', 1]], 'the span of frame 1000');
    assert.deepEqual(of('sweep-even-05'), [['2160000', '1', 1]], 'the sweep: 36 minutes, one try');
    assert.ok(s.calls().filter((c) => !/^(even-01|even-05|sweep-even-05)$/.test(c.label)).every((c) => c.bound === '240000' && c.tries === null), 'every other pass: 4 minutes, and the word of the tries is left out');
    // The slow frame stands; the one that never ends is the film's one gap, and the film is not called whole.
    assert.ok(fs.existsSync(path.join(s.frames, 'f00100.png'))); assert.ok(!fs.existsSync(path.join(s.frames, 'f01000.png')));
    assert.equal(s.saved().length, 2039);
    assert.match(r.out, /THE DRAW ENDED WITH 1 OF 2040 FRAMES MISSING/); assert.doesNotMatch(r.out, /THE DRAW IS WHOLE/);
    // The head of the draw's log: the bounds and the worst case of one frame that never ends.
    assert.match(r.out, /THE BOUND OF ONE FRAME: 4 minutes at a pass's first try \(3 tries and one more in a fresh browser\), 12 at the second and 36 at the third and in the sweep \(one try each\)\. THE WORST CASE of one frame that never ends: 16 \+ 12 \+ 36 \+ 36 = 100 minutes/);
    // A frame past its bound is named: its number, its shot, its bound.
    for (const line of ['FRAME 100 (S01) DID NOT END WITHIN ITS BOUND of 4 minutes, 1 time, in the pass even-01', 'FRAME 100 (S01) DID NOT END WITHIN ITS BOUND of 12 minutes', 'FRAME 1000 (S06) DID NOT END WITHIN ITS BOUND of 4 minutes', 'FRAME 1000 (S06) DID NOT END WITHIN ITS BOUND of 12 minutes', 'FRAME 1000 (S06) DID NOT END WITHIN ITS BOUND of 36 minutes, 1 time, in the pass sweep-even-05']) assert.ok(r.out.includes(line), line);
    assert.doesNotMatch(r.out, /FRAME 100 \(S01\) DID NOT END WITHIN ITS BOUND of 36/);
    // Every frame's seconds, one line a frame; the slow frame's line says the bound it was drawn under.
    const secs = fs.readFileSync(path.join(s.W, 'log', 'frame-seconds.txt'), 'utf8').split('\n').filter((l) => / \| frame \d+ \| /.test(l));
    assert.equal(secs.length, 2039);
    assert.ok(secs.some((l) => / \| even-01 \| frame 100 \| S01 \| draw 0\.0 s \| save 0\.0 s \| bound 36 min$/.test(l)));
    // The pace: one line, after the pass in which the thirtieth frame was drawn, and kept for the status.
    assert.equal(r.out.split('\n').filter((l) => /^THE PACE AFTER THE FIRST/.test(l)).length, 1);
    assert.match(r.out, /THE PACE AFTER THE FIRST 119 FRAMES OF THE DRAW, 1920x1080: the mean 0\.0 s a frame \(draw and save[^)]*\), the slowest 0\.0 s \(frame \d+, S01\); 119 drawings, 0\.015 s a drawing\. These are frames of the film's first shots, which are drawn the most times over: the mean times the film's frames would say far too much, and is not said\. BY WHAT IS STILL TO DRAW: .*; EXPECTED FINISH .* An ESTIMATE\./);
    assert.doesNotMatch(r.out, /at that pace the whole film/);
    assert.match(JSON.parse(fs.readFileSync(path.join(s.W, 'status.json'), 'utf8')).pace, /^THE PACE AFTER THE FIRST 119 FRAMES/);
    // The status counts the frames of the draw ended by their bound and names the newest (decision (1282), 2).
    assert.equal(JSON.parse(fs.readFileSync(path.join(s.W, 'status.json'), 'utf8')).bound, '6 times a frame of the draw was ended by its bound; the newest: frame 1000 (S06), bound 36 minutes, in the pass sweep-even-05; no try has drawn it yet');
  } finally { s.end(); }
  // A bound set by hand stands at every try, and the head of the log says so with its own worst case.
  const t = unitsStandIn();
  try {
    t.fault('slow-1000', String(1e12));
    const r = t.draw(30, '--frame-min', '2');
    assert.ok(t.calls().every((c) => c.bound === '120000'), 'two minutes at every try');
    assert.match(r.out, /THE BOUND OF ONE FRAME \(SET BY HAND, the same at every try\): 2 minutes[^]*8 \+ 2 \+ 2 \+ 2 = 14 minutes/);
  } finally { t.end(); }
});

test('the recorder\'s tries: without the word CTB_FRAME_TRIES a frame has 3 tries and the last round, as it always had; at 1 it has one try and no last round; and the tool pins the recorder as it stands', () => {
  const rec = fs.readFileSync(path.join(here, '..', 'mac', 'render.mjs'), 'utf8');
  assert.match(rec, /^const frameTries = Math\.max\(1, Math\.floor\(Number\(process\.env\.CTB_FRAME_TRIES \|\| '3'\)\) \|\| 3\);$/m);
  assert.match(rec, /for \(let attempt = 1; attempt <= frameTries && !row; attempt \+= 1\) \{/);
  assert.match(rec, /^if \(missing\.length && frameTries > 1\) \{$/m);
  assert.equal(rec.match(/frameTries/g).length, 3, 'the word is read in these three lines and nowhere else');
  const tries = (v) => Math.max(1, Math.floor(Number(v || '3')) || 3); // the recorder's own line
  assert.deepEqual([undefined, '', '3', '1', '0', 'x', '2.9'].map(tries), [3, 3, 3, 1, 3, 3, 2]);
  const sum = createHash('sha256').update(rec.replace(/\r\n/g, '\n')).digest('hex'); // over LF ends, as the tool takes it (a clone with CRLF holds the same file)
  assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), /const got = createHash\('sha256'\)\.update\(fs\.readFileSync\(RECORDER, 'utf8'\)\.replace\(\/\\r\\n\/g, '\\n'\)\)\.digest\('hex'\);/);
  assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), new RegExp(`^const RECORDER_SUM = '${sum}';$`, 'm'));
});

test('the list of shots in steps of 1: a shot named there is one unit, even and odd together, drawn with the even units; a name that is no shot stops the draw', { skip }, () => {
  const named = (list) => (text) => { const out = text.replace('const SHOTS_IN_STEPS_OF_1 = [];', `const SHOTS_IN_STEPS_OF_1 = ${JSON.stringify(list)};`); assert.notEqual(out, text); return out; };
  // Tonight the list is empty.
  assert.match(fs.readFileSync(path.join(here, 'film.mjs'), 'utf8'), /^const SHOTS_IN_STEPS_OF_1 = \[\];$/m);
  const s = unitsStandIn(named(['S14']));
  try {
    const r = s.draw(60, '--by-shots');
    assert.equal(r.code, 0, r.out);
    const labels = s.calls().map((c) => c.label);
    assert.deepEqual(labels, [...SHOTS_60.map((x) => (x.code === 'S14' ? 'both-S14' : `even-${x.code}`)), ...SHOTS_60.filter((x) => x.code !== 'S14').map((x) => `odd-${x.code}`)]);
    const one = s.calls().find((c) => c.label === 'both-S14');
    assert.deepEqual([one.from, one.to, one.step, one.first, one.count, one.out], [2640, 2880, 1, 2640, 240, 'run']);
    assert.match(r.out, /THE DRAW BY SHOTS: 41 units \(20 even, 20 odd, 1 in steps of 1\)/);
    s.wholeFilm(60, ['S14']);
    assert.equal(s.drawn().length, 4080 + 20);
  } finally { s.end(); }
  // At 30 a second the odd frames are not drawn at all, so the shot is an even unit like the others.
  const t = unitsStandIn(named(['S14']));
  try { const r = t.draw(30, '--by-shots'); assert.equal(r.code, 0, r.out); assert.ok(t.calls().some((c) => c.label === 'even-S14')); t.wholeFilm(30); } finally { t.end(); }
  // Under the draw by spans (decision (1117)): the named shot is ONE pass in steps of 1 before any span, and the spans
  // then draw only what is not saved, each frame of the 4,080 once.
  const v = unitsStandIn(named(['S07']));
  try {
    const r = v.draw(60, '--by-spans');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /both-S07 \(1200 to 1440\): 240 frames in ONE pass in steps of 1, before any span/);
    const calls = v.calls();
    assert.deepEqual([calls[0].label, calls[0].from, calls[0].to, calls[0].step, calls[0].first, calls[0].count, calls[0].out], ['both-S07', 1200, 1440, 1, 1200, 240, 'frames']);
    assert.equal(calls.length, 1 + 13 + 13);
    const span = (label) => { const c = calls.find((x) => x.label === label); return [c.from, c.to, c.step, c.first, c.count]; };
    assert.deepEqual(span('even-06'), [1200, 1680, 2, 1440, 120]);
    assert.deepEqual(span('odd-06'), [1201, 1680, 2, 1441, 120]);
    assert.deepEqual(span('even-05'), [960, 1200, 2, 960, 120]);
    assert.equal(v.saved().length, 4080);
    const drawn = v.drawn().map((d) => d.n).sort((x, y) => x - y);
    assert.deepEqual(drawn, Array.from({ length: 4080 }, (_, k) => k), 'each of the 4,080 frames is drawn once');
    for (const k of [1200, 1201, 1320, 1439]) assert.equal(v.frameOf(k).label, 'both-S07', `frame ${k}`);
    assert.equal(v.frameOf(1440).label, 'even-06'); assert.equal(v.frameOf(1441).label, 'odd-06');
    // The same command once more: the shot stands whole and is passed by; nothing is drawn again.
    const again = v.draw(60, '--by-spans');
    assert.equal(again.code, 0, again.out); assert.match(again.out, /both-S07 \(1200 to 1440\): whole already/); assert.equal(v.calls().length, 27);
  } finally { v.end(); }
  const u = unitsStandIn(named(['S99']));
  try { const r = u.draw(60, '--by-shots'); assert.equal(r.code, 1, r.out); assert.match(r.out, /STOPPED: the list of shots in steps of 1 names S99: no shot of cut\/shots\.json\. Yours to mend\./); assert.equal(u.calls().length, 0); } finally { u.end(); }
});

// THE FOCUS (decision (1158)): one number, by the word --focus, for the six shots whose focus blur the cut bounds.
// The stand-in's cut carries the film's own bounds; its recorder writes down the address of every pass.
const BOUNDS = { S01: 0.0167, S04: 0.03, S06: 0.0167, S10: 0.03, S15: 0.03, S16: 0.03 };
const B6 = 'b6bc17803b9d12329aae01bc29da927ecb6cba22';
const AS_IT_WAS = 'format=hd&scene=blockout&look=all,nearneedle,quietbud,twigbrown,farfresh&fps=60';
function focusStandIn(change) {
  const s = unitsStandIn(change);
  fs.writeFileSync(path.join(s.repo, 'cut', 'shots.json'), JSON.stringify({ fps: 30, frames: 2040, shots: SHOTS_30.map((x) => (BOUNDS[x.code] ? { ...x, lens: { blur: BOUNDS[x.code] } } : { ...x, lens: {} })) }));
  fs.mkdirSync(path.join(s.repo, 'dist'), { recursive: true }); fs.writeFileSync(path.join(s.repo, 'dist', 'index.html'), 'a built site');
  s.git('add', '-A'); s.git('commit', '-q', '-m', 'the cut with its bounds');
  const head = s.git('rev-parse', 'HEAD');
  s.passedAt(head);
  const addresses = () => s.calls().map((c) => [c.label, c.from, c.to, c.step, c.query]);
  /** The trial frames, the close frames, the block and the whole draw at 60 a second, each with the same words. */
  const all = (...more) => {
    const out = [];
    for (const step of ['check', 'detail', 'block']) { const r = s.film(step, '--size', '1080', '--rate', '60', ...more); assert.equal(r.code, 0, r.out); out.push(r.out); }
    const r = s.draw(60, ...more); assert.equal(r.code, 0, r.out); out.push(r.out);
    return out.join('\n');
  };
  const state = () => JSON.parse(fs.readFileSync(path.join(s.home, 'report', 'state.json'), 'utf8'));
  return { ...s, head, addresses, all, state };
}
const wordOf = (c) => { const x = shotOf60(c[1]); return BOUNDS[x.code] ? x.code : null; };

test('the focus at 1, or with no word, adds NOTHING (decision (1158), 2a): every address of the trial frames, the close frames and the draw is the one the tool of b6bc1780 gives, character for character; no record names a focus', { skip }, () => {
  const old = spawnSync('git', ['show', `${B6}:tools/pc/film.mjs`], { cwd: here, encoding: 'utf8', maxBuffer: 1 << 26 });
  const lowered = (text) => { const o = text.replace('const LEAST_GB = 10;', 'const LEAST_GB = 0;').replace('if (gb < 10) die(', 'if (gb < 0) die('); assert.notEqual(o, text); return o; };
  const runs = [['no word', undefined, []], ['--focus 1', undefined, ['--focus', '1']]];
  // The tool of b6bc1780 itself, where git has that commit (a clone of this line has it: it is this line's parent).
  if (old.status === 0 && old.stdout.length > 1000) runs.unshift(['the tool of b6bc1780', () => lowered(old.stdout), ['--brandon-said', 'go']]); // the old tool began its draw on that word alone; the tool of today has no such word
  const seen = [];
  for (const [name, change, more] of runs) {
    const s = focusStandIn(change);
    try {
      const out = s.all(...more);
      const a = s.addresses();
      assert.ok(a.length >= 7 + 7 + 13, `${name}: ${a.length} passes`);
      for (const c of a) assert.equal(c[4], AS_IT_WAS, `${name}: ${c[0]}`);
      assert.equal(fs.readFileSync(s.headFile, 'utf8'), `${s.head}\n`, name);
      assert.doesNotMatch(JSON.stringify(s.state()), /focus/, name);
      assert.equal(s.saved().length, 4080, name);
      if (name !== 'the tool of b6bc1780') assert.match(out, /focus 1 \(as the cut has it: no word is added to any address\); the most focus blur each of these shots is drawn with, a share of the frame's width: S01 0\.0167, S04 0\.03, S06 0\.0167, S10 0\.03, S15 0\.03, S16 0\.03; every other shot as it was/);
      seen.push(a);
    } finally { s.end(); }
  }
  for (const a of seen) assert.deepEqual(a, seen[0]);
  // The proof is by the old tool itself here: say so if git could not give it.
  assert.equal(runs.length, 3, 'git could not show tools/pc/film.mjs of b6bc1780, so the addresses were held against the written one alone');
});

test('the focus at 0.5 and at 0: every pass in the six bounded shots carries blur= its own shot\'s bound times the number, no other pass carries a word, and the check, the block and the draw say the number and the six bounds (decision (1158), 2d)', { skip }, () => {
  for (const [f, low, high] of [['0.5', '0.00835', '0.015'], ['0', '0', '0']]) {
    const s = focusStandIn();
    try {
      const out = s.all('--focus', f);
      const a = s.addresses();
      for (const c of a) {
        const code = wordOf(c);
        assert.equal(c[4], `${AS_IT_WAS}${code ? `&blur=${BOUNDS[code] === 0.0167 ? low : high}` : ''}`, `${c[0]} from ${c[1]}`);
        // A pass lies in shots of one bound: the word of its first frame is the word of its last.
        assert.equal(BOUNDS[shotOf60(c[2] - 1).code] ?? null, code ? BOUNDS[code] : null, `${c[0]} to ${c[2]}`);
      }
      const by = Object.fromEntries(a.map((c) => [c[0], c[4]]));
      assert.ok(by['detail-1198'].endsWith(`&blur=${low}`)); assert.ok(by['detail-780'].endsWith(`&blur=${high}`)); assert.ok(by['detail-1884'].endsWith(`&blur=${high}`));
      for (const label of ['detail-3394', 'detail-2280', 'check-S21', 'check-wide']) assert.equal(by[label], AS_IT_WAS, label);
      assert.equal(a.filter((c) => /blur=/.test(c[4])).length, 5 + 3 + 2 * 5, 'five kinds of the check, three close frames, five spans even and odd');
      const line = `focus ${f} (${f === '0' ? 'NO focus blur in these shots' : "the cut's bound times 0.5, by the address's word blur"}); the most focus blur each of these shots is drawn with, a share of the frame's width: S01 ${low}, S04 ${high}, S06 ${low}, S10 ${high}, S15 ${high}, S16 ${high}; every other shot as it was`;
      assert.equal(out.split(line).length - 1, 4, 'said by the check, the close frames, the block and the draw');
      const block = out.slice(out.indexOf('===== CTB PC READY REPORT: BEGIN'), out.indexOf('===== CTB PC READY REPORT: END'));
      assert.ok(block.includes(line)); assert.ok(block.split('\n').length < 60);
      assert.equal(fs.readFileSync(s.headFile, 'utf8'), `${s.head} focus=${Number(f)}\n`);
      assert.equal(s.state()['check-1080'].focus, Number(f)); assert.equal(s.state()['detail-1080'].focus, Number(f));
      assert.equal(s.saved().length, 4080);
    } finally { s.end(); }
  }
});

test('the focus Brandon judged in the trial frames is the focus of the draw: another number stops it before a frame; frames of two focuses are never mixed; a word that is no number from 0 to 1 stops before anything (decision (1158), 2b)', { skip }, () => {
  const s = focusStandIn();
  try {
    const one = { ok: true, head: s.head };
    const judgedAt = (focus) => fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': one, 'check-1080': focus === 1 ? one : { ...one, focus }, 'detail-1080': focus === 1 ? one : { ...one, focus }, 'look-1080': one }));
    // The trial frames were drawn with no word (focus 1); the draw is asked at half.
    let r = s.draw(30, '--focus', '0.5');
    assert.notEqual(r.code, 0); assert.match(r.out, /THE 14 TRIAL FRAMES OF THE CHECK WERE DRAWN AT THE FOCUS 1, and this draw is asked at the focus 0\.5\. The draw's own number rules.*--pass trial-focus/);
    assert.equal(s.calls().length, 0); assert.ok(!fs.existsSync(s.headFile));
    // Judged at half, and the word forgotten on the draw.
    judgedAt(0.5);
    r = s.draw(30);
    assert.notEqual(r.code, 0); assert.match(r.out, /WERE DRAWN AT THE FOCUS 0\.5, and this draw is asked at the focus 1\./); assert.equal(s.calls().length, 0);
    // The close frames alone at another number.
    fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': one, 'check-1080': { ...one, focus: 0.5 }, 'detail-1080': one, 'look-1080': one }));
    r = s.draw(30, '--focus', '0.5');
    assert.notEqual(r.code, 0); assert.match(r.out, /THE 7 CLOSE FRAMES WERE DRAWN AT THE FOCUS 1, and this draw is asked at the focus 0\.5/); assert.equal(s.calls().length, 0);
    // Judged at half and drawn at half: the even frames stand, begun at the focus 0.5.
    judgedAt(0.5);
    r = s.draw(30, '--focus', '0.5');
    assert.equal(r.code, 0, r.out); assert.equal(s.saved().length, 2040); assert.equal(fs.readFileSync(s.headFile, 'utf8'), `${s.head} focus=0.5\n`);
    const passes = s.calls().length;
    // Then ready is run again at another number: the frames lying there stop the draw, and nothing is deleted.
    for (const [focus, more] of [[0, ['--focus', '0']], [1, []]]) {
      judgedAt(focus);
      r = s.draw(60, ...more);
      assert.notEqual(r.code, 0); assert.match(r.out, new RegExp(`2040 frames lie in .*, begun at the focus 0\\.5, and this draw is asked at the focus ${focus}\\. Frames of two pictures are never joined into one film\\.`));
      assert.equal(s.calls().length, passes); assert.equal(s.saved().length, 2040);
    }
    const st = s.film('status', '--size', '1080');
    assert.match(st.out, /\(begun at the focus 0\.5\)/);
    // No number from 0 to 1: a plain sentence, and nothing is done.
    for (const bad of [['--focus', '2'], ['--focus', '-1'], ['--focus', 'half'], ['--focus', '1.5'], ['--focus', '0.55555'], ['--focus', '50%'], ['--focus']]) {
      for (const step of ['ready', 'render', 'draw', 'check']) {
        const q = s.film(step, '--size', '1080', '--rate', '60', ...bad);
        assert.notEqual(q.code, 0, bad.join(' ')); assert.match(q.out, /^STOPPED: --focus takes ONE number from 0 to 1, with at most three places after the point: 1 \(the focus blur of the close shots as it stands, the same as no word\), 0\.5 \(half of it\), 0 \(none\)\. It was given ".*"\. Nothing is done\.\n/, bad.join(' '));
      }
    }
    assert.equal(s.calls().length, passes); assert.equal(s.saved().length, 2040);
    // Any number from 0 to 1 is taken: a quarter is stopped by the frames of half lying there, not by its form.
    judgedAt(0.25);
    r = s.draw(60, '--focus', '0.25');
    assert.match(r.out, /begun at the focus 0\.5, and this draw is asked at the focus 0\.25\./);
    // The word that goes round: the frames of half are moved aside whole, and the film is drawn anew at a quarter.
    r = s.draw(60, '--focus', '0.25', '--pass', 'old-frames');
    assert.equal(r.code, 0, r.out.slice(-1500)); assert.match(r.out, /MOVED ASIDE WHOLE/);
    assert.equal(s.saved().length, 4080); assert.equal(fs.readFileSync(s.headFile, 'utf8'), `${s.head} focus=0.25\n`);
    const aside = fs.readdirSync(s.W).filter((f) => f.startsWith('aside-'));
    assert.equal(aside.length, 1); assert.equal(fs.readdirSync(path.join(s.W, aside[0], 'frames')).length, 2040);
    // The trial frames at another focus than the draw: the word makes it a warning.
    judgedAt(1);
    r = s.draw(60, '--focus', '0.25', '--pass', 'trial-focus');
    assert.equal(r.code, 0, r.out.slice(-1500)); assert.match(r.out, /WARNING \(trial-focus\)/);
  } finally { s.end(); }
});

// (1205) R1: the browsers' trial has no frames of its own in the report; its rows are read as what they are.
test('the report: the rows of the browsers\' trial are written as the trial\'s own lines, and no line reads "undefined"', () => {
  const s = standIn();
  try {
    fs.mkdirSync(path.join(s.home, 'report'), { recursive: true });
    fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'pages-1080': { ok: true, at: '2026-12-18 07:19:00 UTC', chosen: 1, rows: [{ n: 1, wall: 2.7, fine: true, files: 24 }, { n: 2, wall: 2.6, fine: true, differ: 0, files: 24 }, { n: 3, wall: 2.9, fine: false, differ: 0, files: 20 }] } }));
    s.film('status', '--size', '1080');
    const text = fs.readFileSync(path.join(s.home, 'report', 'REPORT.md'), 'utf8');
    assert.doesNotMatch(text, /undefined/);
    assert.doesNotMatch(text, /pages-1080: the frames/);
    assert.match(text, /## pages-1080: the browsers' trial\n\n- 1 at once: 2\.7 s\n- 2 at once: 2\.6 s, the same picture to the bit\n- 3 at once: 2\.9 s, NOT counted \(it failed or its picture differed\)\n- chosen: 1/);
  } finally { s.end(); }
});

// (1205) R3: the proof names the warnings passed on the way, and says so in its first line when one of them asks for an eye.
test('the proof names warnings.txt: a warning of black frames that no list explains stands in the proof\'s first line and in a line of its own', () => {
  const s = standIn();
  try {
    fs.mkdirSync(s.home, { recursive: true });
    fs.writeFileSync(path.join(s.home, 'warnings.txt'), '2026-12-18 07:20:00 UTC | frames-black | the draw: 1 frames are black and no list of ours says the cut makes them so (3000); kept. Look at one: if the film is not black there, the card\'s drawing is at fault.\n2026-12-18 07:20:01 UTC | frames-black | the draw: 1 frames are black and no list of ours says the cut makes them so (3000); kept. Look at one: if the film is not black there, the card\'s drawing is at fault.\n2026-12-18 07:21:00 UTC | disk | a line of another kind\n');
    const ran = s.film('proof', '--size', '1080', '--rate', '60');
    assert.ok(fs.existsSync(path.join(s.home, 'report', 'PROOF-1080.md')), ran.out.slice(-1500));
    const text = fs.readFileSync(path.join(s.home, 'report', 'PROOF-1080.md'), 'utf8');
    assert.match(text, /- warnings passed on the way: 3 lines in .*warnings\.txt; 1 warning among them of black frames that no list of the cut explains, with the words "Look at one"/);
    assert.doesNotMatch(text, /^DONE: every line below is true\.$/m);
  } finally { s.end(); }
});

// THE FINISH BY THE DRAWINGS TO COME (decisions (1259) 3, (1261) 3, (1264) 5). The stand-in recorder, with the file
// `counts` beside it, draws each frame as many times as the table has it, at 10 ms a drawing, and says so in its record.
test('the expected finish goes by the drawings still to come, at the focus in use: the seconds of one drawing from the trial times the table\'s counts; the same film at 1, 0.5 and 0 beside it; a drawn frame of another count, or a focus the table does not know, gives the cruder figure by frames and says why; the pace is said without the mean times the frames', { skip }, () => {
  const table = JSON.parse(fs.readFileSync(path.join(here, 'counts.json'), 'utf8'));
  assert.deepEqual(table.drawingsAt60, { 0: 177820, 1: 417428, 0.5: 301650 });
  const kinds = { shot1: [60, 120], S06: [1050, 1140], L3: [2924, 2940], L4twinkle: [3014, 3016], S10: [1830, 1832], S21: [4000, 4002], wide: [2664, 2666] };
  // The trial as the check keeps it: each kind's two frames, at 0.02 s a drawing, with the counts they drew.
  const trial = (focus) => Object.entries(kinds).map(([name, fr]) => { const c = fr.map((k) => table.counts[String(focus)][Math.floor(k / 2)]); return { name, draw: (0.02 * (c[0] + c[1])) / 2, save: 0, samples: c.join(',') }; });
  const s = unitsStandIn();
  try {
    fs.copyFileSync(path.join(here, 'counts.json'), path.join(s.repo, 'tools', 'pc', 'counts.json'));
    const head = s.git('rev-parse', 'HEAD');
    const state = (focus) => fs.writeFileSync(path.join(s.home, 'report', 'state.json'), JSON.stringify({ 'build-1080': { ok: true, head }, 'check-1080': { ok: true, head, ...(focus === 1 ? {} : { focus }), table: trial(table.counts[String(focus)] ? focus : 1) }, 'look-1080': { ok: true, head } }));
    const status = (...more) => { const r = s.film('status', '--size', '1080', ...more); assert.equal(r.code, 0, r.out); return JSON.parse(fs.readFileSync(path.join(s.W, 'status.json'), 'utf8')); };
    // At the focus 1: 417,428 drawings at 0.02 s, and the joining's 420 s at this size.
    state(1);
    let st = status();
    assert.equal(st.secondsLeft, Math.round(0.02 * 417428 + 420));
    assert.equal(st.drawingsLeft, 417428); assert.equal(st.cruder, null);
    assert.match(st.basis, /^4080 frames to draw, which are 417428 drawings \(a frame is drawn 32 to 256 times over; the table tools\/pc\/counts\.json at the focus 1\): 0 of the drawings by their own span's measured seconds a drawing, 417428 by the trial's seconds a drawing\. It rests on 14 trial frames \(\d+ drawings\) and 0 frames of the draw \(0 drawings\) drawn on this card, and it can still move: the seconds of one drawing differ from shot to shot; the joining 420 s/);
    assert.match(st.otherFocus, /^THE WHOLE FILM DRAWN ANEW, by the same seconds a drawing, each an ESTIMATE of the drawing alone \(the trial, which a restart runs again, is not in it\): at the focus 1: 2\.3 hours \(417428 drawings\), the number in use; at the focus 0\.5: 1\.7 hours \(301650 drawings\); at the focus 0: 1\.0 hours \(177820 drawings\)\./);
    // The even frames alone, a film at 30 a second: half of them.
    assert.equal(status('--rate', '30').secondsLeft, Math.round(0.02 * 208714 + 420));
    // At the focus 0.5 and 0 the table of that number is taken, for the trial's frames and for the frames to come.
    state(0.5); st = status('--focus', '0.5');
    assert.equal(st.secondsLeft, Math.round(0.02 * 301650 + 420)); assert.match(st.otherFocus, /at the focus 0\.5: 1\.7 hours \(301650 drawings\), the number in use/);
    state(0); st = status('--focus', '0');
    assert.equal(st.secondsLeft, Math.round(0.02 * 177820 + 420));
    // A focus the table does not know: the cruder figure, named so, with its reason; nothing is refused.
    state(0.3); st = status('--focus', '0.3');
    assert.match(st.basis, /^4080 frames to draw: 0 of them by their own span's measured passes, 4080 by the trial's seconds\. THE CRUDER FIGURE, by frames alike within a span and not by the drawings to come: the table of counts knows the focus 1, 0\.5 and 0, and this is 0\.3; the joining/);
    assert.equal(st.drawingsLeft, null); assert.equal(st.otherFocus, null); assert.ok(st.secondsLeft > 420);
    // A drawn frame that took another count than the table has: the line says so and falls back.
    state(1);
    fs.writeFileSync(path.join(s.W, 'counts-held.json'), JSON.stringify({ frames: 3, drawings: 712, differ: [{ frame: 60, drew: 200, table: 256 }] }));
    st = status();
    assert.match(st.basis, /THE CRUDER FIGURE, by frames alike within a span and not by the drawings to come: 1 of the 3 frames drawn so far took another count than the table has \(the first: frame 60 drew 200 times, the table has 256\)/);
    assert.equal(st.otherFocus, null); assert.notEqual(st.secondsLeft, Math.round(0.02 * 417428 + 420));
    fs.rmSync(path.join(s.W, 'counts-held.json'));
    // THE DRAW: every drawn frame's own count is held against the table, each pass keeps its drawings, and the pace
    // is said once, with the finish by what is still to draw and without the mean times the frames.
    s.fault('counts', JSON.stringify(table.counts['1']));
    const r = s.draw(30);
    assert.match(r.out, /THE DRAW IS WHOLE/);
    const held = JSON.parse(fs.readFileSync(path.join(s.W, 'counts-held.json'), 'utf8'));
    assert.equal(held.frames, 2040); assert.equal(held.drawings, 208714); assert.deepEqual(held.differ, []);
    const passes = JSON.parse(fs.readFileSync(path.join(s.W, 'passes.json'), 'utf8'));
    assert.equal(passes.reduce((a, p) => a + p.drawings, 0), 208714); assert.equal(passes[0].drawings, 120 * 256);
    const pace = r.out.split('\n').filter((l) => /^THE PACE AFTER THE FIRST/.test(l));
    assert.equal(pace.length, 1);
    assert.match(pace[0], /^THE PACE AFTER THE FIRST 120 FRAMES OF THE DRAW, 1920x1080: the mean 2\.6 s a frame \(draw and save\), the slowest 2\.6 s \(frame \d+, S01\); 30720 drawings, 0\.010 s a drawing\. These are frames of the film's first shots, which are drawn the most times over: the mean times the film's frames would say far too much, and is not said\. BY WHAT IS STILL TO DRAW: \d+\.\d hours of drawing still to come; EXPECTED FINISH .* An ESTIMATE\./);
    assert.doesNotMatch(r.out, /at that pace the whole film/);
    assert.doesNotMatch(r.out, /THE CRUDER FIGURE/);
  } finally { s.end(); }
  // The stand-in's own frames are drawn once each: with the table there, every pass's finish is the cruder figure and says why.
  const t = unitsStandIn();
  try {
    fs.copyFileSync(path.join(here, 'counts.json'), path.join(t.repo, 'tools', 'pc', 'counts.json'));
    const r = t.draw(30);
    assert.match(r.out, /THE DRAW IS WHOLE/);
    assert.match(r.out, /EXPECTED FINISH: .*THE CRUDER FIGURE, by frames alike within a span and not by the drawings to come: \d+ or more of the \d+ frames drawn so far took another count than the table has \(the first: frame 0 drew 1 times, the table has 256\)/);
  } finally { t.end(); }
});
