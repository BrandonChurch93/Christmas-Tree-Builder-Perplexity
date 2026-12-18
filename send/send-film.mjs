#!/usr/bin/env node
// SEND THE FILM TO THE BUILD CHAT. Written by the builders for the PC, Dec 18, 2026 (NOTE 8 of ANSWERS.md).
//
// What it does, in this order:
//   1. makes a VIEWING COPY of the silent picture with ffmpeg: 1920 by 1080, 60 frames a second, no sound;
//   2. cuts that copy, and then the 4K Share film as it stands, into parts of 40 MiB (bytes only: nothing is
//      packed anew, the parts laid end to end ARE the file);
//   3. pushes each to a ref of its own under refs/film/ of the repository, one part a commit and one push a
//      part, the manifest last. A ref there is no
//      branch: no builder's fetch pulls it, and the build chat's machine fetches it by its name.
//
// What it never does: it writes nothing into the folder of the films and nothing into the checkout; the two
// films are only read; it deletes nothing but its own scratch folders (send-work\repo-...) after their push
// has landed; it never forces a push (every run pushes to refs with a new time in their names).
//
// Words (all optional):
//   --out <folder>      where the films stand            (default ~\ctb-film\2160\out)
//   --work <folder>     this tool's own scratch folder   (default ~\ctb-film\send-work)
//   --repo <folder>     the checkout, read for its remote alone (default C:\ctb)
//   --remote <url>      push here instead of the checkout's origin
//   --part-mib <n>      size of a part in MiB            (default 40)
//   --no-viewing        send the 4K Share film alone
//   --no-4k             send the viewing copy alone
//   --keep              keep the scratch folders after the push
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const word = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i > -1 && argv[i + 1] !== undefined ? argv[i + 1] : dflt; };
const has = (name) => argv.includes(`--${name}`);
const say = (t) => console.log(t);

const HOME = os.homedir();
const OUT = path.resolve(word('out', path.join(HOME, 'ctb-film', '2160', 'out')));
const WORK = path.resolve(word('work', path.join(HOME, 'ctb-film', 'send-work')));
const REPO = word('repo', process.platform === 'win32' ? 'C:\\ctb' : process.cwd());
const PART = Math.round(Number(word('part-mib', '40')) * 1024 * 1024);
const SILENT = path.join(OUT, 'Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4');
const SHARE = path.join(OUT, 'Christmas Tree Builder - Silent Picture 60 fps Share - 3840x2160.mp4');
const VIEW = path.join(WORK, 'Christmas Tree Builder - Silent Picture 60 fps Viewing Copy - 1920x1080.mp4');
const STAMP = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const WHO = ['-c', 'user.name=Brandon Church', '-c', 'user.email=200545962+BrandonChurch93@users.noreply.github.com'];
// A push that would ask for a name or a password ends at once instead of waiting on a window nobody sees.
const QUIET = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
const rows = [];
const row = (t) => { rows.push(t); say(t); };

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { code: r.status === null ? -1 : r.status, out: String(r.stdout || '').trim(), err: String(r.stderr || '').trim(), error: r.error };
}

function remoteUrl() {
  const given = word('remote', '');
  if (given) return given;
  if (fs.existsSync(REPO)) {
    const r = run('git', ['-C', REPO, 'remote', 'get-url', 'origin']);
    if (r.code === 0 && r.out) return r.out;
  }
  return 'https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git';
}

// Cuts a file into parts of PART bytes inside dir. Returns the parts, the file's length and its sha256.
function cut(file, dir) {
  const parts = [];
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
  const whole = crypto.createHash('sha256');
  let total = 0, i = 0, out = null, inPart = 0, h = null, name = '';
  const close = () => { if (out !== null) { fs.closeSync(out); parts.push({ name, bytes: inPart, sha256: h.digest('hex') }); out = null; } };
  try {
    for (;;) {
      const n = fs.readSync(fd, buf, 0, buf.length, null);
      if (n <= 0) break;
      whole.update(buf.subarray(0, n));
      total += n;
      let off = 0;
      while (off < n) {
        if (out === null) { name = `part-${String(i++).padStart(3, '0')}`; out = fs.openSync(path.join(dir, name), 'w'); inPart = 0; h = crypto.createHash('sha256'); }
        const take = Math.min(n - off, PART - inPart);
        fs.writeSync(out, buf, off, take);
        h.update(buf.subarray(off, off + take));
        inPart += take;
        off += take;
        if (inPart >= PART) close();
      }
    }
    close();
  } finally { fs.closeSync(fd); }
  return { parts, bytes: total, sha256: whole.digest('hex') };
}

// One file, one commit of its own, one ref under refs/film/. Returns true when the ref stands on the remote.
function send(file, tag, what, url) {
  say(`\n== ${what} ==`);
  if (!fs.existsSync(file)) { row(`NOT SENT (${tag}): the file is not there: ${file}`); return false; }
  const repo = path.join(WORK, `repo-${tag}-${STAMP}`);
  fs.mkdirSync(repo, { recursive: true });
  say(`cutting ${path.basename(file)} (${(fs.statSync(file).size / 1048576).toFixed(1)} MiB) into parts of ${(PART / 1048576).toFixed(0)} MiB ...`);
  const c = cut(file, repo);
  const manifest = {
    what, name: path.basename(file), bytes: c.bytes, sha256: c.sha256, partBytes: PART, parts: c.parts,
    cutAtUtc: new Date().toISOString(), join: 'the parts in the order of their names, laid end to end, are the file',
  };
  fs.writeFileSync(path.join(repo, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(repo, '.gitattributes'), 'part-* -delta -diff -text\n');
  const base = ['-C', repo, '-c', 'core.compression=0', '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', '-c', 'gc.auto=0', '-c', 'commit.gpgsign=false'];
  const fail = (s, r) => { row(`NOT SENT (${tag}): git ${s.find((w) => !w.startsWith('-') && !w.includes('=')) || s[0]} ended ${r.code}: ${(r.err || r.out).slice(0, 300)}. The scratch folder stays: ${repo}`); return false; };
  const ref = `refs/film/dec18-${tag}-${STAMP}`;
  // One part, one commit, one push: no push carries more than one part, so a line that drops loses one part and
  // not the film. The manifest goes last: a ref that holds MANIFEST.json holds every part.
  const loads = [...c.parts.map((p, i) => ({ files: i === 0 ? ['.gitattributes', p.name] : [p.name], text: `The film for the build chat: ${what}, part ${i + 1} of ${c.parts.length}` })),
    { files: ['MANIFEST.json'], text: `The film for the build chat: ${what} (${c.parts.length} parts, ${c.bytes} bytes)\n\nsha256 ${c.sha256}` }];
  const init = run('git', [...base, 'init', '-q']);
  if (init.code !== 0) return fail(['init'], init);
  say(`pushing ${c.parts.length} parts to ${ref}, one push a part ... (git writes its own progress below; ${(c.bytes / 1048576).toFixed(0)} MiB go up the line)`);
  for (let i = 0; i < loads.length; i++) {
    for (const s of [['add', '--', ...loads[i].files], [...WHO, 'commit', '-q', '-m', `${loads[i].text}\n\nCo-authored-by: Perplexity <noreply@perplexity.ai>`]]) {
      const r = run('git', [...base, ...s]);
      if (r.code !== 0) return fail(s, r);
    }
    let status = -1;
    for (let go = 1; go <= 3 && status !== 0; go++) {
      if (go > 1) { say(`push ${i + 1} of ${loads.length} ended ${status}: once more in 10 seconds (try ${go} of 3)`); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10000); }
      const p = spawnSync('git', [...base, '-c', 'pack.compression=0', '-c', 'pack.window=0', 'push', '--progress', url, `HEAD:${ref}`], { stdio: 'inherit', env: QUIET });
      status = p.status === null ? -1 : p.status;
    }
    if (status !== 0) { row(`NOT SENT (${tag}): push ${i + 1} of ${loads.length} ended ${status} three times. The scratch folder stays: ${repo}`); return false; }
    say(`push ${i + 1} of ${loads.length} landed`);
  }
  const head = run('git', [...base, 'rev-parse', 'HEAD']).out;
  const seen = run('git', ['ls-remote', url, ref], { env: QUIET }).out.split(/\s+/)[0];
  if (seen !== head) { row(`NOT PROVEN (${tag}): the remote names ${seen || 'nothing'} at ${ref}, this PC made ${head}. The scratch folder stays: ${repo}`); return false; }
  row(`SENT (${tag}): ${path.basename(file)} | ${c.bytes} bytes | sha256 ${c.sha256} | ${c.parts.length} parts | ${ref} | commit ${head}`);
  // The film is up: a scratch folder that will not go (a file still held by another program) must not end the run.
  if (!has('keep') && path.dirname(repo) === WORK && path.basename(repo).startsWith('repo-')) {
    try { fs.rmSync(repo, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { say(`the scratch folder stays (${String(e && e.code)}): ${repo}`); }
  }
  return true;
}

function viewingCopy() {
  say('\n== THE VIEWING COPY: 1920 by 1080, 60 frames a second, no sound ==');
  if (!fs.existsSync(SILENT)) { row(`NO VIEWING COPY: the silent picture is not there: ${SILENT}`); return false; }
  const args = ['-y', '-loglevel', 'error', '-stats', '-i', SILENT, '-an', '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p', '-r', '60',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '11M', '-bufsize', '22M',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-movflags', '+faststart', VIEW];
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0 || !fs.existsSync(VIEW) || fs.statSync(VIEW).size < 100000) {
    row(`NO VIEWING COPY: ffmpeg ended ${r.status === null ? String(r.error && r.error.message) : r.status}. The 4K Share film is sent all the same; the build chat makes its own viewing copy from it.`);
    return false;
  }
  const probe = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration', '-of', 'csv=p=0', VIEW]);
  row(`THE VIEWING COPY: ${VIEW} | ${fs.statSync(VIEW).size} bytes | ffprobe: ${probe.code === 0 ? probe.out.replace(/\s+/g, ' ') : 'not run'}`);
  return true;
}

// ---- the run ----
say(`SEND THE FILM TO THE BUILD CHAT, ${new Date().toISOString()} (UTC)`);
const git = run('git', ['--version']);
if (git.code !== 0) { say('git is not found: nothing is sent.'); process.exit(2); }
fs.mkdirSync(WORK, { recursive: true });
const url = remoteUrl();
say(`the films: ${OUT}\nthe scratch folder: ${WORK}\nthe remote: ${url.replace(/\/\/[^@/]+@/, '//')}`);
let asked = 0, landed = 0;
// One film that fails, by whatever fault, never stops the other.
const tried = (tag, f) => { try { return f(); } catch (e) { row(`NOT SENT (${tag}): ${String(e && e.message).slice(0, 300)}`); return false; } };
if (!has('no-viewing')) { asked++; if (tried('viewing', () => viewingCopy() && send(VIEW, 'viewing', 'the viewing copy, 1920 by 1080, made on the PC from the silent picture', url))) landed++; }
if (!has('no-4k')) { asked++; if (tried('share4k', () => send(SHARE, 'share4k', 'the 4K Share film as it stands on the PC, byte for byte', url))) landed++; }
const text = [`# THE FILM SENT TO THE BUILD CHAT`, '', `Run of ${new Date().toISOString()} (UTC): ${landed} of ${asked} landed.`, '', ...rows.map((t) => `- ${t}`), ''].join('\n');
try { fs.writeFileSync(path.join(WORK, 'FILM-SENT.md'), text); } catch { /* the console has said it */ }
try { const notes = path.join(HOME, 'ctb-film', 'report', 'notes'); if (fs.existsSync(notes)) fs.writeFileSync(path.join(notes, 'FILM-SENT.md'), text); } catch { /* the notes are a courtesy */ }
say(`\n${landed} of ${asked} landed. The rows above are also in ${path.join(WORK, 'FILM-SENT.md')}`);
process.exit(landed === asked ? 0 : 1);
