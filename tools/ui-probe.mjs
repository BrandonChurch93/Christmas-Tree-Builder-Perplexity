#!/usr/bin/env node
// npm run probe. Opens the probe page of the built site on this machine: a small server on dist/ and the page's
// address, opened in the machine's own browser. The page times the tree at each quality level and ends with a block
// of text to copy (src/app/probe.ts). Run after npm run build.
//   node tools/ui-probe.mjs            the real fir (look=fraser)
//   node tools/ui-probe.mjs standin    the stand-in shapes
//   node tools/ui-probe.mjs --no-open  prints the address and opens nothing
// Any other word with an equals sign is added to the address as written, for example level=medium.
// The server stays up until Ctrl C.
// The probe page is a review page: a release build closes mode=probe and opens a visitor's page in its place
// (src/app/doors.ts). So the build is read first (tools/ui-review.mjs), and a build that is not a review build stops
// the tool with one line.
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dist, serveDist } from './lib/browser.mjs';
import { wordNotKept } from './ui-review-lib.mjs';

const args = process.argv.slice(2);
const kind = spawnSync(process.execPath, [fileURLToPath(new URL('./ui-review.mjs', import.meta.url)), dist, '--want', 'review'], { encoding: 'utf8' });
if (kind.status !== 0) {
  console.error(`${(kind.stdout || kind.stderr || '').trim().split('\n')[0]}`);
  console.error(`probe: ${wordNotKept(['mode=probe'])}`);
  process.exit(1);
}
const switches = ['mode=probe', ...(args.includes('standin') ? [] : ['look=fraser']), ...args.filter((a) => /^[a-z]+=[\w,.-]+$/i.test(a) && !a.startsWith('mode='))];
const site = await serveDist();
const address = `${site.url}?${switches.join('&')}`;
console.log(`probe: ${address}`);
console.log('probe: the page ends by itself with a block of text and a Copy button. Ctrl C stops this server.');
if (!args.includes('--no-open')) {
  const opener = process.platform === 'darwin' ? ['open', [address]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', address]] : ['xdg-open', [address]];
  try {
    const child = spawn(opener[0], opener[1], { stdio: 'ignore', detached: true });
    child.on('error', () => console.log('probe: no browser could be opened from here. Open the address above by hand.'));
    child.unref();
  } catch {
    console.log('probe: no browser could be opened from here. Open the address above by hand.');
  }
}
const stop = async () => {
  await site.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
