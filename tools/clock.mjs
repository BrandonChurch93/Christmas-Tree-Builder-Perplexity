#!/usr/bin/env node
// The quality clock. Keeps kit/CLOCK.json by kit/shared/quality-bar.md, rules 6 to 10 and 24 to 25.
// It measures and reports. It decides nothing.
//
//   npm run clock                      tick: add the time since the last tick, print the state
//   npm run clock -- --start           a task or wake-up has started: reset the tick mark, add no time
//   npm run clock -- --phase 2         the build is now in phase 2
//   npm run clock -- --quality on|off  quality work is running or not (rule 7)
//   npm run clock -- --status          a status was delivered now
//   npm run clock -- --pick 24 --on 2026-12-10   Brandon picked the hours
//   npm run clock -- --add 12          Brandon said "Keep working on quality" (rules 24, 25)
//   npm run clock -- --reading 6 --lowest "look"  the project's reading and its lowest unit
//   npm run clock -- --build-done      the build side has finished (rule 9)
//   npm run clock -- --check waiting|answered|"not reached"
//   npm run clock -- --print           print only
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'kit', 'CLOCK.json');
const MAX_GAP_H = 4; // a longer gap than this is a restart: it adds no time

export function mt(iso) {
  if (!iso) return 'never';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Boise', weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(iso)) + ' MT';
}
const r2 = (n) => Math.round(n * 100) / 100;

export function tick(c, now, { restart = false } = {}) {
  const last = c.lastTickAt ? Date.parse(c.lastTickAt) : null;
  let dh = 0;
  if (!restart && last !== null) {
    dh = (now - last) / 3600000;
    if (dh < 0 || dh > MAX_GAP_H) { c.log.push({ at: new Date(now).toISOString(), note: `gap of ${r2(dh)} h ignored` }); dh = 0; }
  }
  const p = String(c.build.phase);
  c.build.phaseHours[p] = r2((c.build.phaseHours[p] || 0) + dh);
  if (c.quality.running) c.quality.usedHours = r2(c.quality.usedHours + dh);
  c.lastTickAt = new Date(now).toISOString();
  return dh;
}

export function limit(c) {
  if (typeof c.quality.hours !== 'number') return null;
  return c.quality.hours + c.quality.added.reduce((a, x) => a + x.hours, 0);
}

export function report(c) {
  const lim = limit(c);
  const used = c.quality.usedHours;
  const lines = [];
  lines.push(`Clock at ${mt(c.lastTickAt)}`);
  lines.push(`Build phase: ${c.build.phase}. Build time so far (a measurement, not a limit): ` +
    `${r2(Object.values(c.build.phaseHours).reduce((a, b) => a + b, 0))} h` +
    ` (${Object.entries(c.build.phaseHours).map(([k, v]) => `phase ${k}: ${v} h`).join(', ') || 'none'})`);
  if (lim === null) {
    lines.push(`Quality hours: ${used} used. The limit is not picked yet (Brandon picks 12, 24 or 36).`);
  } else {
    lines.push(`Quality hours: ${used} used of ${lim}, ${r2(Math.max(0, lim - used))} left.`);
    if (!c.quality.buildTeamDone) {
      const half = lim / 2;
      lines.push(used >= half
        ? `Half of the quality hours are used. The rest is held for the finished film (rule 9).`
        : `Before the build is finished, ${r2(half - used)} h more may be used; the other half is held for the finished film (rule 9).`);
    }
    if (used >= lim) lines.push(`The quality hours are used up. Rules 13 to 15 apply.`);
  }
  lines.push(`Quality work running: ${c.quality.running ? 'yes' : 'no'}${c.quality.startedAt ? ` (started ${mt(c.quality.startedAt)})` : ' (not started: a placeholder is still in every unit)'}`);
  lines.push(`Project reading: ${c.reading.score ?? 'none yet'}${c.reading.lowest ? `, lowest unit: ${c.reading.lowest}` : ''}${c.reading.note ? ` (${c.reading.note})` : ''}`);
  lines.push(`Quality check: ${c.quality.check}. Last status: ${mt(c.lastStatusAt)}.`);
  return lines.join('\n');
}

function main() {
  const a = process.argv.slice(2);
  const has = (f) => a.includes(f);
  const val = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : undefined; };
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const now = Date.now();
  const iso = new Date(now).toISOString();
  if (has('--print')) { console.log(report(c)); return; }
  if (!c.build.startedAt) c.build.startedAt = iso;
  tick(c, now, { restart: has('--start') });
  if (has('--start')) c.log.push({ at: iso, note: 'task start' });
  if (has('--phase')) { c.build.phase = Number(val('--phase')); c.log.push({ at: iso, note: `phase ${c.build.phase}` }); }
  if (has('--quality')) {
    const on = val('--quality') === 'on';
    if (on && !c.quality.startedAt) c.quality.startedAt = iso;
    c.quality.running = on; c.log.push({ at: iso, note: `quality ${on ? 'on' : 'off'}` });
  }
  if (has('--pick')) {
    const h = Number(val('--pick'));
    if (![12, 24, 36].includes(h)) throw new Error('quality hours are 12, 24 or 36');
    c.quality.hours = h; c.quality.pickedOn = val('--on') || iso.slice(0, 10);
    c.log.push({ at: iso, note: `Brandon picked ${h} h` });
  }
  if (has('--add')) { const h = Number(val('--add')); c.quality.added.push({ hours: h, at: iso }); c.log.push({ at: iso, note: `added ${h} h` }); }
  if (has('--reading')) { c.reading.score = Number(val('--reading')); c.reading.lowest = val('--lowest') || c.reading.lowest; c.reading.note = val('--note') || c.reading.note; }
  if (has('--build-done')) { c.quality.buildTeamDone = true; c.log.push({ at: iso, note: 'build side finished' }); }
  if (has('--check')) c.quality.check = val('--check');
  if (has('--status')) c.lastStatusAt = iso;
  if (c.log.length > 400) c.log = c.log.slice(-400);
  writeFileSync(file, JSON.stringify(c, null, 2) + '\n');
  console.log(report(c));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
