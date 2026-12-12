// Writes the words of cut/SHOTS.md from cut/shots.json, so the shot sheet and the cut never disagree.
// The lens arithmetic comes from the app's own src/film/lens.ts (passed in as `lens`).

const kind = (s) => (s.ui ? 'interface' : 'clean');
const room = (s) => (!s.room || s.room === 'None' ? 'none' : s.room);
const oneDecimal = (n) => (Math.round(n * 10) / 10).toFixed(1);
const stop = (n) => (Number.isInteger(n) ? String(n) : String(n));

/** @param {object} shots the parsed cut/shots.json  @param {object} film config.film  @param {object} lens src/film/lens.ts */
export function renderShotsMd(shots, film, lens) {
  const aspect = 16 / 9;
  const lines = [];
  lines.push('# Shots');
  lines.push('');
  lines.push('Lens, move, framing and focus for every shot of the film. This file is written by `npm run cut` from `cut/shots.json`; change the plan there, not here. `npm run measure -- --cut` fails when the two differ.');
  lines.push('');
  lines.push(`The cut is ${shots.draft}, which Brandon saw as Preview 02: ${shots.shots.length} shots, ${film.bars} bars at ${film.bpm} beats a minute, ${film.frames} frames at ${film.fps} frames a second, ${film.seconds} seconds. Positions are bar.beat. Shot order, positions, the landmarks and the end title are fixed. Camera numbers are a starting plan and open to tuning; each change is logged in \`kit/PROGRESS.md\`.`);
  lines.push('');
  lines.push('How to read the lens column: focal lengths are for a 36 mm wide sensor. The angle is the vertical field of view at 16:9. A wide shot has no distance written down: the camera stands where the framing rule puts it.');
  lines.push('');
  lines.push('Rules that hold in every shot (`kit/01-BRIEF.md`, The camera; `kit/02-SUBJECT.md`, Framing checks):');
  lines.push('');
  lines.push('- The camera moves like a real one on real grip: a slider, a crane, a dolly, a slow orbit. It eases in and out. The two whip pans (S15, S17) are the only fast moves.');
  lines.push('- Near things pass in front of far things in every moving shot.');
  lines.push('- Every orbit travels the same way: the camera moves to its right. The orbit keeps its direction from S07 into S08.');
  lines.push('- Clean shots show no interface. Interface shots show the real panel at the wide layout with the tree right of centre. No pointer is drawn.');
  lines.push('- S19 and S20 are one continuous pull back. The ornaments placed in S07 are the ones on the tree in S11.');
  lines.push('');
  lines.push('## At a glance');
  lines.push('');
  lines.push('| Shot | Bars | Frames | Kind | Room | Lens | Move |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const s of shots.shots) {
    const l = s.lens;
    const fov = oneDecimal(lens.verticalFovDeg(l.focalMm, aspect));
    lines.push(`| ${s.code} ${s.name} | ${s.start} to ${s.end} | ${s.f0} to ${s.f1} | ${kind(s)} | ${room(s)} | ${l.focalMm} mm, f/${stop(l.fStop)}, ${fov} degrees | ${l.rig} |`);
  }
  lines.push('');
  for (const s of shots.shots) {
    const l = s.lens;
    const fov = oneDecimal(lens.verticalFovDeg(l.focalMm, aspect));
    const open = oneDecimal(lens.apertureDiameterMm(l.focalMm, l.fStop));
    lines.push(`## ${s.code} · ${s.name}`);
    lines.push('');
    lines.push(`- Bars ${s.start} to ${s.end}, frames ${s.f0} to ${s.f1} (${s.f1 - s.f0} frames, ${s.t1 - s.t0} s). ${kind(s) === 'interface' ? 'Interface shot' : 'Clean shot'}. Room: ${room(s)}. Approved pictures: ${s.look.length ? s.look.join(', ') : 'none'}.`);
    lines.push(`- Way in: ${s.transition}.`);
    lines.push(`- Lens: ${l.focalMm} mm at f/${stop(l.fStop)} (${fov} degrees tall, lens opening ${open} mm).`);
    lines.push(`- Move: ${l.move}`);
    lines.push(`- Framing: ${l.framing}`);
    lines.push(`- Focus: ${l.focus}`);
    lines.push(`- Shows: ${s.shows}`);
    if (s.card?.subLine) lines.push(`- Line under the title: ${s.card.subLine}`);
    lines.push(`- Light: ${s.light}`);
    if (s.ui) lines.push(`- Interface: ${s.ui}.`);
    lines.push('- Cues:');
    for (const c of s.cues) lines.push(`  - ${c.at} (${c.expect}): ${c.do}`);
    lines.push('');
  }
  return `${lines.join('\n').replace(/\n+$/, '')}\n`;
}
