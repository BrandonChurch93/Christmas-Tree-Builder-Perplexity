import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom, speckMean } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// The hearth close to (Decision (680) point 3): the firebrick's grains, the heap's sawn ends and bark, the fire's
// logs' blocks and sawn ends, and the beam's knot. All by rule, and every number a constant of the room's text
// set from the settings where the material is made, so no row of uniforms is added. Since Decision (706) point 5
// the heap's bark and its sawn ends are read from a measured wood where its files have come, and stay by rule
// where they have not; the two switches that say so are single numbers and take no row of their own.
describe('the hearth close to', () => {
  const set = roomSettings.living;
  const fixed = (v: number): string => v.toFixed(4);
  const room = buildLivingRoom(roomPlan('living'));
  const ofKind = (kind: number): THREE.Mesh[] => {
    const found: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.ShaderMaterial | undefined)?.uniforms?.uKind?.value === kind) found.push(m);
    });
    return found;
  };
  const wordsOf = (kind: number): Record<string, unknown> => (ofKind(kind)[0]!.material as THREE.ShaderMaterial).defines!;

  it("draws the firebrick's specks as single round grains, most of them small, told about their own mean", () => {
    const g = set.surfaces.brickFace.specks;
    const [strong, toTheMetre] = set.surfaces.brickFace.speckle;
    expect(g).toEqual({ share: 0.5, small: 0.13, large: 0.33, soft: 0.1, drift: 0.045, dark: 0.25 });
    expect([strong, toTheMetre]).toEqual([0.5, 250]);
    const words = wordsOf(3);
    expect(words.BRICK_SPECKS).toBe(`vec4(${fixed(g.share)}, ${fixed(g.small)}, ${fixed(g.large)}, ${fixed(g.soft)})`);
    expect(words.BRICK_SPECK_MEAN).toBe(speckMean(g).toFixed(5));
    expect(words.BRICK_SPECK_DRIFT).toBe(fixed(g.drift));
    expect(words.BRICK_SPECK_DARK).toBe(fixed(g.dark));
    expect(livingText).not.toMatch(/uniform [a-z0-9]+ BRICK_SPECK/);
    // The rule: one grain to a cell at the most, anywhere in its cell, searched in the 3 by 3 cells about a
    // place; the radius by the square of the grain's own number; thick here and thin there by a noise whose
    // mean is a half; two of three pale and the third dark and weaker (Decision (698) point 5 (b): at a half
    // as strong the dark grains read as single black dots, so their strength is a setting and is eased).
    expect(livingText).toContain('vec2 speckAt = uv * uBrickLay.z + 50.0 * own;');
    expect(livingText).toContain('float radius = mix(BRICK_SPECKS.y, BRICK_SPECKS.z, what.x * what.x);');
    expect(livingText).toContain('specks += step(h21(cell + 61.3), BRICK_SPECKS.x * 2.0 * vnoise(cell * BRICK_SPECK_DRIFT + 3.0)) * (what.y < 0.6667 ? 1.0 : -BRICK_SPECK_DARK) * (1.0 - smoothstep(radius - BRICK_SPECKS.w, radius + BRICK_SPECKS.w, from));');
    expect(livingText).toContain('float speck = specks - BRICK_SPECK_MEAN;');
    // The old rule, a noise's high and low places, is gone.
    expect(livingText).not.toContain('float specks = vnoise(uv * uBrickLay.z + 50.0 * own);');
    // Twice the share times a noise of 0 to 1 is still a share. A grain with its soft edge stays inside the
    // cells searched. Its edge does not reach its own middle.
    expect(g.share).toBeGreaterThan(0);
    expect(g.share).toBeLessThanOrEqual(0.5);
    expect(g.large + g.soft).toBeLessThan(1);
    expect(g.small).toBeGreaterThan(g.soft);
    expect(g.large).toBeGreaterThan(g.small);
    // A grain is 1 to 3 mm broad: the approved's are a dot or two of its picture, which through our nearer lens
    // is 1.5 to 2.5 mm.
    expect((2 * g.small) / toTheMetre).toBeGreaterThanOrEqual(0.001);
    expect((2 * g.large) / toTheMetre).toBeLessThanOrEqual(0.003);
    // The mean, reckoned here a second way: the rule itself summed over a fine net of places and of grains.
    const smooth = (a: number, b: number, x: number): number => {
      const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
      return t * t * (3 - 2 * t);
    };
    let area = 0;
    const grains = 400, rings = 4000, reach = g.large + g.soft;
    for (let k = 0; k < grains; k++) {
      const own = (k + 0.5) / grains;
      const radius = g.small + (g.large - g.small) * own * own;
      for (let i = 0; i < rings; i++) {
        const from = ((i + 0.5) / rings) * reach;
        area += 2 * Math.PI * from * (1 - smooth(radius - g.soft, radius + g.soft, from)) * (reach / rings);
      }
    }
    const summed = g.share * (0.6667 - g.dark * (1 - 0.6667)) * (area / grains);
    expect(speckMean(g)).toBeCloseTo(summed, 5);
    expect(speckMean(g)).toBeGreaterThan(0.02);
    expect(speckMean(g)).toBeLessThan(0.06);
    // At its strongest a pale grain does not double a dot, and a dark one does not black it out.
    expect(strong * (1 - speckMean(g))).toBeLessThan(0.5);
    expect(strong * (0.5 + speckMean(g))).toBeLessThan(0.5);
    // A dark grain is weaker than a pale one, at the most half as strong, and it is still there.
    expect(g.dark).toBeGreaterThan(0);
    expect(g.dark).toBeLessThanOrEqual(0.5);
    // Eased, it takes under a sixth of the face's tone where it lies (at a half as strong it took over a quarter).
    expect(strong * (g.dark + speckMean(g))).toBeLessThan(1 / 6);
    expect(strong * (0.5 + speckMean({ ...g, dark: 0.5 }))).toBeGreaterThan(1 / 4);
  });

  it("gives the heap's sawn ends drying checks from the pith and the saw's marks, and its bark long ragged plates", () => {
    const w = set.woodStack;
    expect(w.sawn).toEqual({ lane: 0.42, share: 0.3, marks: 380, deep: 0.16, rings: [0.15, 0.4, 1.5] });
    expect(w.plates).toEqual({ round: 120, along: 7, furrow: 0.13, relief: 0.008, dark: 0.7, tones: 0.4, ragged: 1.1, rough: 0.6 });
    const words = wordsOf(22);
    expect(words.CORD_END).toBe(`vec4(${fixed(w.sawn.lane)}, ${fixed(w.sawn.share)}, ${fixed(w.sawn.marks)}, ${fixed(w.sawn.deep)})`);
    expect(words.CORD_BARK).toBe(`vec4(${fixed(w.plates.round)}, ${fixed(w.plates.along)}, ${fixed(w.plates.furrow)}, ${fixed(w.plates.relief)})`);
    expect(words.CORD_BARK_LOOK).toBe(`vec4(${fixed(w.plates.dark)}, ${fixed(w.plates.tones)}, ${fixed(w.plates.ragged)}, ${fixed(w.plates.rough)})`);
    expect(words.CORD_RINGS).toBe(`vec3(${fixed(w.sawn.rings[0]!)}, ${fixed(w.sawn.rings[1]!)}, ${fixed(w.sawn.rings[2]!)})`);
    expect(livingText).not.toMatch(/uniform [a-z0-9]+ CORD_/);
    // An end: lanes round the pith, a share of them with a check that is widest at the pith and runs out to
    // nothing at its own reach; the saw's marks all one way; rings and marks too fine for the lens go out to
    // the wood's mean.
    expect(livingText).toContain('float about = atan(vUv.y, vUv.x) / CORD_END.x + own * 7.0;');
    expect(livingText).toContain('float crack = step(h21(vec2(lane, 11.0 + floor(own * 91.0))), CORD_END.y) * (1.0 - smoothstep(0.0, uCord.z * max(1.0 - r / reach, 0.0) + 0.0001, abs(fract(about) - 0.5) * CORD_END.x * r));');
    expect(livingText).toContain('float saw = (vnoise(vec2(sawAt, own * 13.0)) - 0.5) * (1.0 - smoothstep(0.5, 1.5, fwidth(sawAt)));');
    expect(livingText).toContain('float ringSeen = 1.0 - smoothstep(0.25, 0.5, fwidth(r) / uCord.x);');
    expect(livingText).toContain('(1.0 - uCordLook.x * mix(0.5, ring, ringSeen))');
    // The rings are not all alike (Decision (698) point 5 (c)): each stands by a share of its own, ring by ring
    // and round it, so they are no even fan about the corner where the pith sits. A ring goes out about the
    // wood's mean (the 0.5 above), so the end's light does not move with it. The rings wander by more than one
    // ring's breadth.
    expect(livingText).toContain('ringSeen *= mix(CORD_RINGS.x, 1.0, vnoise(vec2(r / uCord.x * CORD_RINGS.y + own * 40.0, about * CORD_RINGS.z)));');
    expect(w.sawn.rings[0]!).toBeGreaterThanOrEqual(0);
    expect(w.sawn.rings[0]!).toBeLessThan(0.5);
    expect(w.sawn.rings[1]!).toBeLessThan(1);
    expect(w.wander).toBeGreaterThan(1);
    // The sawn end is the palest wood of the heap, and its rings are fine: more than eight across the least log.
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(light(w.end)).toBeGreaterThan(light(w.wood));
    expect(Math.min(...w.logs.map((l) => l.radius)) / w.ring).toBeGreaterThan(8);
    expect(w.sawn.share).toBeGreaterThan(0);
    expect(w.sawn.share).toBeLessThan(1);
    // Some lanes fall in the narrowest log's span, so every end can hold a check.
    expect((Math.min(...w.logs.map((l) => l.span)) * Math.PI) / 180).toBeGreaterThan(2 * w.sawn.lane);
    // The bark: a net of cells drawn out along the log, its edges the furrows; no level lines of a noise.
    expect(livingText).toContain('vec3 plates = stones(vec2(vUv.y * CORD_BARK.x, vUv.x * CORD_BARK.y) + own * 17.0 + CORD_BARK_LOOK.z * (vec2(vnoise(q * 1.3), vnoise(q * 1.3 + 9.0)) - 0.5));');
    expect(livingText).toContain('float furrow = 1.0 - smoothstep(0.0, CORD_BARK.z, plates.x);');
    expect(livingText).not.toContain('float furrow = 1.0 - smoothstep(0.0, 0.25, abs(vnoise(q * vec2(1.0, 0.6) + 3.0) - 0.5) * 2.0);');
    // A plate is at the least ten times as long as it is broad, and under a centimetre broad.
    expect(w.plates.round / w.plates.along).toBeGreaterThanOrEqual(10);
    expect(1 / w.plates.round).toBeLessThan(0.01);
    expect(w.plates.dark).toBeLessThan(1);
    // The bark is grey brown and dark (Decision (698) point 5 (a)): its red under one and a half times its blue
    // (it stood at two and a half), and darker than a third of the split wood.
    expect(w.bark).toEqual([0.08, 0.066, 0.055]);
    expect(w.bark[0]! / w.bark[2]!).toBeLessThan(1.5);
    expect(light(w.bark)).toBeLessThan(light(w.wood) / 3);
    // Rough: a plate's own fine roughness is part of the relief.
    expect(livingText).toContain('height = CORD_BARK_LOOK.w * plate + smoothstep(0.0, 2.5 * CORD_BARK.z, plates.x); bump = CORD_BARK.w;');
    expect(w.plates.rough).toBeGreaterThan(0);
  });

  it("reads the heap's bark and its sawn ends from a measured wood, each about its own mean, and lends the bark's light to the fire's logs", () => {
    const w = set.woodStack;
    // What was measured stands as it was measured: the bark's metre and its mean colour and roughness, the
    // end's pith, its round and its mean colour (assets-src/rooms/RECIPE.md, The heap's wood).
    expect(w.barkMap.across).toBe(1);
    expect(w.barkMap.mean).toEqual([0.0564, 0.0378, 0.0247]);
    expect(w.barkMap.rough).toBe(0.7616);
    expect(w.endMap.mid).toEqual([0.5014, 0.5083]);
    expect(w.endMap.round).toBe(0.415);
    expect(w.endMap.mean).toEqual([0.6149, 0.4305, 0.1898]);
    // The scan's round is laid to a round no smaller than the heap's largest log, so no end reads past the wood.
    expect(w.endMap.reach).toBeGreaterThanOrEqual(Math.max(...w.logs.map((l) => l.radius)) * (1 + w.form.taper[1] / 2));
    // Neither scan is made lighter or darker than it is, and each keeps its own hue.
    expect([w.barkMap.light, w.barkMap.hue, w.barkMap.relief]).toEqual([1, 1, 1]);
    expect([w.endMap.light, w.endMap.hue]).toEqual([1, 1]);
    expect(w.endMap.edge[0]!).toBeGreaterThanOrEqual(0);
    expect(w.endMap.edge[0]!).toBeLessThan(0.5);
    // The bark as the saw cut through it is thinner than the rule's rind, darker than the end's wood and lighter
    // than the bark's weathered face.
    expect(w.endMap.rind[0]!).toBeGreaterThan(0);
    expect(w.endMap.rind[0]!).toBeLessThan(1);
    expect(w.endMap.rind[1]!).toBeLessThan(1);
    expect(w.endMap.rind[1]! * (0.2126 * w.end[0]! + 0.7152 * w.end[1]! + 0.0722 * w.end[2]!)).toBeGreaterThan(0.2126 * w.bark[0]! + 0.7152 * w.bark[1]! + 0.0722 * w.bark[2]!);
    for (const kind of [22, 10]) {
      const words = wordsOf(kind);
      expect(words.BARK_MAP).toBe(`vec4(${fixed(w.barkMap.across)}, ${fixed(w.barkMap.light)}, ${fixed(w.barkMap.hue)}, ${fixed(w.barkMap.relief)})`);
      expect(words.BARK_MEAN).toBe('vec3(0.05640, 0.03780, 0.02470)');
      expect(words.END_MAP).toBe(`vec4(${fixed(w.endMap.mid[0]!)}, ${fixed(w.endMap.mid[1]!)}, ${fixed(w.endMap.round / w.endMap.reach)}, ${fixed(w.endMap.light)})`);
      expect(words.END_MEAN).toBe(`vec4(0.61490, 0.43050, 0.18980, ${fixed(w.endMap.hue)})`);
      expect(words.END_EDGE).toBe(`vec4(${fixed(w.endMap.edge[0]!)}, ${fixed(w.endMap.edge[1]!)}, ${fixed(w.endMap.rind[0]!)}, ${fixed(w.endMap.rind[1]!)})`);
      expect(words.LOG_SKIN).toBe(fixed(w.barkMap.fire));
      expect(words.LOG_GREY).toBe(fixed(set.grate.char.grey));
      expect(words.LOG_PALE).toBe(fixed(set.grate.char.pale));
      expect(String(words.CHEEK_DEEP)).toMatch(new RegExp(`^vec4\\([0-9.]+, [0-9.]+, ${fixed(set.fireboxSoot.deep.from)}, ${fixed(set.fireboxSoot.deep.tone)}\\)$`));
    }
    // The files are read only where they have come: until then, and where one fails, the rule draws.
    expect(livingText).toContain('uniform sampler2D uBarkColour, uBarkForm, uEndColour;');
    expect(livingText).toContain('uniform float uBarkOn, uEndOn;');
    expect(livingText).toContain('if (uEndOn > 0.5) {');
    expect(livingText).toContain('if (uBarkOn > 0.5) {');
    const u = (ofKind(22)[0]!.material as THREE.ShaderMaterial).uniforms;
    expect(u.uBarkOn!.value).toBe(0);
    expect(u.uEndOn!.value).toBe(0);
    // The end is read about its pith and toned on the heap's own end colour: the scan divided by its own mean.
    expect(livingText).toContain('vec3 wood = texture2D(uEndColour, END_MAP.xy + lay * END_MAP.z).rgb / END_MEAN.rgb;');
    // The bark is read by the log's own metres, each log from its own place, and divided by its own mean.
    expect(livingText).toContain('vec2 lies = (vUv + own * vec2(3.7, 6.1)) / BARK_MAP.x;');
    expect(livingText).toContain('vec3 skin = texture2D(uBarkColour, lies).rgb / BARK_MEAN.rgb;');
    // The fire's logs take the bark's light as the scan has it, about a mean of one, so their tone as a whole
    // stays; and the char gives up its own hue (whole since Decision (722) point 4) and keeps its light.
    expect(livingText).toContain('bark = mix(bark, dot(skin, vec3(0.2126, 0.7152, 0.0722)) / dot(BARK_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722)) - 0.5, LOG_SKIN);');
    expect(livingText).toContain('albedo = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), LOG_GREY);');
    expect(w.barkMap.fire).toBeGreaterThan(0);
    expect(w.barkMap.fire).toBeLessThanOrEqual(1);
    expect(set.grate.char.grey).toBeGreaterThan(0.5);
    expect(set.grate.char.grey).toBeLessThanOrEqual(1);
    // Fifteen pictures are named in the one text; sixteen is the least a browser must give a program.
    const samplers = [...livingText.matchAll(/^uniform sampler2D ([^;]+);/gm)].flatMap((m) => m[1]!.split(',').map((n) => n.trim()));
    expect(new Set(samplers).size).toBe(samplers.length);
    expect(samplers.length).toBeLessThanOrEqual(16);
    expect(samplers).toContain('uBarkColour');
    expect(samplers).toContain('uEndColour');
    // The six files are there, the larger of each under 700 kB.
    for (const name of ['bark-colour', 'bark-form', 'logend-colour']) {
      for (const size of [1024, 512]) {
        const file = join(process.cwd(), 'public', 'assets', 'rooms', `living-${name}-${size}.webp`);
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size).toBeLessThan(700 * 1024);
      }
    }
  });

  it("splits the heap's logs unevenly: none a straight prism, each tapered, its ends sawn askew and no longer than its length", () => {
    const w = set.woodStack;
    expect(w.form.stations).toBeGreaterThanOrEqual(4);
    expect(w.form.taper[0]).toBeGreaterThan(0.05);
    expect(w.form.taper[1]).toBeGreaterThan(w.form.taper[0]);
    expect(w.form.lean).toBeGreaterThan(0.1);
    for (const share of [w.form.swell, w.form.wander, w.form.knots, w.form.tear]) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThan(0.2);
    }
    const mesh = ofKind(22)[0]!;
    const at = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal'), tint = mesh.geometry.getAttribute('color');
    // Each log says its own number on every corner (the tint's first number less its face); gather its
    // triangles by face.
    type Tri = { n: THREE.Vector3; area: number; look: THREE.Vector3 };
    const logs = new Map<number, { ends: Tri[]; faces: Tri[] }>();
    for (let i = 0; i < at.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(at, i), b = new THREE.Vector3().fromBufferAttribute(at, i + 1), c = new THREE.Vector3().fromBufferAttribute(at, i + 2);
      const cross = b.clone().sub(a).cross(c.clone().sub(a));
      const area = cross.length() / 2;
      if (area < 1e-9) continue;
      const face = Math.floor(tint.getX(i) + 0.25);
      const own = Math.round((tint.getX(i) - face) * 1e5);
      const log = logs.get(own) ?? { ends: [], faces: [] };
      logs.set(own, log);
      (face === 2 ? log.ends : face === 1 ? log.faces : []).push({ n: cross.normalize(), area, look: new THREE.Vector3().fromBufferAttribute(normal, i) });
    }
    expect(logs.size).toBe(w.logs.length);
    let tapered = 0;
    for (const log of logs.values()) {
      // The two ends: told apart by which way they look.
      const first = log.ends[0]!.n;
      const ends = [log.ends.filter((t) => t.n.dot(first) > 0), log.ends.filter((t) => t.n.dot(first) <= 0)];
      expect(ends[0]!.length).toBeGreaterThan(0);
      expect(ends[1]!.length).toBeGreaterThan(0);
      const areas = ends.map((e) => e.reduce((sum, t) => sum + t.area, 0));
      // A taper: one end is smaller than the other. (A log's own unevenness at its two ends can hide its
      // taper in the ends' areas, so it is counted over the heap below.)
      if (Math.min(...areas) / Math.max(...areas) < 0.9) tapered += 1;
      // Each end is one flat cut, and the two cuts are not parallel: neither is square to the log.
      for (const e of ends) for (const t of e) expect(Math.abs(t.n.dot(e[0]!.n))).toBeGreaterThan(0.9999);
      expect(Math.abs(ends[0]![0]!.n.dot(ends[1]![0]!.n))).toBeLessThan(0.9995);
      // A split face is not flat: the triangles of one face (those that look within half a radian of its
      // first) do not all look one way.
      const one = log.faces[0]!.n;
      const same = log.faces.filter((t) => t.n.dot(one) > 0.88);
      expect(same.length).toBeGreaterThan(2);
      expect(Math.min(...same.map((t) => t.n.dot(one)))).toBeLessThan(0.9999);
    }
    // Three logs in four at the least show their taper in their ends: the smaller under nine tenths of the larger.
    expect(tapered).toBeGreaterThanOrEqual(0.75 * w.logs.length);
  });

  it("checks the fire's logs into uneven blocks, deep here and all but gone there, and gives each a sawn end at both caps", () => {
    const char = set.grate.char;
    expect(char.warp).toEqual([1.1, 30]);
    expect(char.patches).toBe(14);
    expect([char.long, char.rough, char.grit]).toEqual([0.5, 1.4, 0.5]);
    expect(char.relief).toEqual([0.004, 0.5]);
    expect(char.end).toEqual({ colour: [0.32, 0.185, 0.095], rings: 13, deep: 0.16, char: [0.3, 0.95], checks: [0.5, 0.5, 0.05] });
    const words = wordsOf(10);
    expect(words.LOG_BLOCKS).toBe(`vec3(${fixed(char.warp[0])}, ${fixed(char.warp[1])}, ${fixed(char.patches)})`);
    expect(words.LOG_CHAR).toBe(`vec3(${fixed(char.long)}, ${fixed(char.rough)}, ${fixed(char.grit)})`);
    expect(words.LOG_RELIEF).toBe(`vec2(${fixed(char.relief[0]!)}, ${fixed(char.relief[1]!)})`);
    expect(words.LOG_END).toBe(`vec3(${fixed(char.end.colour[0])}, ${fixed(char.end.colour[1])}, ${fixed(char.end.colour[2])})`);
    expect(words.LOG_END_LOOK).toBe(`vec4(${fixed(char.end.rings)}, ${fixed(char.end.deep)}, ${fixed(char.end.char[0])}, ${fixed(char.end.char[1])})`);
    expect(words.LOG_END_CHECKS).toBe(`vec3(${fixed(char.end.checks[0])}, ${fixed(char.end.checks[1])}, ${fixed(char.end.checks[2])})`);
    expect(livingText).not.toMatch(/uniform [a-z0-9]+ LOG_(BLOCKS|END|CHAR|RELIEF)/);
    // The cracks: the net pushed about, and deep in patches by a noise whose mean is a half (twice the noise is 1
    // in the mean), so the log's tone as a whole stays where it was fitted.
    expect(livingText).toContain('float edge = stones(uv * uChar.x * vec2(LOG_CHAR.x, 1.0) + LOG_BLOCKS.x * (vec2(vnoise(uv * LOG_BLOCKS.y), vnoise(uv * LOG_BLOCKS.y + 5.0)) - 0.5)).x;');
    expect(livingText).toContain('float crack = 1.0 - smoothstep(0.0, 0.14, edge);');
    // Toward rough char (Decision (698) point 5 (d)): a block is longer along the log than round it; the bark's
    // tone stands farther from its mean with a fine grain over it, both about that mean; and the blocks stand up
    // between their cracks, so the log takes its light by that relief. An end has no such relief.
    expect(livingText).toContain('bark = 0.5 + LOG_CHAR.y * (bark - 0.5) + LOG_CHAR.z * (fbm(uv * 150.0 + 4.0) - 0.5);');
    expect(livingText).toContain('height = smoothstep(0.0, 0.35, edge) + LOG_RELIEF.y * fbm(uv * 150.0 + 4.0); bump = LOG_RELIEF.x;');
    expect(char.long).toBeLessThan(1);
    expect(char.long).toBeGreaterThan(0.25);
    // The tone never goes under nothing: a noise of 0 to 1 pushed out by rough and grit keeps 0.5 + bark over 0.
    expect(0.5 + 0.5 - char.rough * 0.5 - char.grit * 0.5).toBeGreaterThan(0);
    expect(livingText).toContain('crack *= 2.0 * vnoise(uv * LOG_BLOCKS.z + 17.0);');
    // At its deepest a crack does not black the bark out.
    expect(2 * char.crack).toBeLessThan(1);
    // The end is wood, paler than the char by far, charred from the bark inward, and it does not glow.
    expect(livingText).toContain('if (vUv.x > 5.0) {');
    expect(livingText).toContain('float charred = smoothstep(LOG_END_LOOK.z, LOG_END_LOOK.w, r + 0.6 * (fbm(e * 3.0 + 7.0) - 0.5));');
    expect(livingText).toContain('glow *= charred;');
    expect(Math.min(...char.end.colour)).toBeGreaterThan(0.05 * 1.5);
    expect(char.end.char[0]).toBeLessThan(char.end.char[1]);
    // Each log's two caps say they are ends by their own measure, and nothing else of the log does. The log's
    // triangles are as they stood: 6 bands of 12 faces round it and 12 to a cap.
    const logs = ofKind(10);
    expect(logs.length).toBe(set.grate.logs.length);
    for (const log of logs) {
      const at = log.geometry.getAttribute('position'), normal = log.geometry.getAttribute('normal'), own = log.geometry.getAttribute('uv');
      expect(at.count).toBe(6 * 12 * 6 + 2 * 12 * 3);
      let ends = 0;
      for (let k = 0; k < at.count; k++) {
        const cap = Math.abs(normal.getY(k)) > 0.5;
        if (cap) {
          ends++;
          expect(own.getX(k)).toBeCloseTo(10 + at.getX(k), 6);
          expect(own.getY(k)).toBeCloseTo(at.getZ(k), 6);
          expect(own.getX(k)).toBeGreaterThan(5);
        } else {
          expect(own.getX(k)).toBe(0);
          expect(own.getY(k)).toBe(0);
        }
      }
      expect(ends).toBe(2 * 12 * 3);
    }
  });

  it("splits the beam's knots by a dry crack along the grain and gives their hearts an uneven outline", () => {
    const hewn = set.mantel.hewn;
    expect(hewn.knotSplit).toEqual({ wide: 0.16, reach: 4, tone: 0.8 });
    // The ground tone stands 3.8 in 100 over what it was, for the darker lines (Decision (698) point 5).
    expect(set.mantel.colour).toEqual([0.2855, 0.1298, 0.0415]);
    expect(hewn.knotEdge).toEqual({ rim: 0.7, rough: 0.22 });
    const words = wordsOf(20);
    expect(words.BEAM_KNOT_SPLIT).toBe(`vec3(${fixed(hewn.knotSplit.wide)}, ${fixed(hewn.knotSplit.reach)}, ${fixed(hewn.knotSplit.tone)})`);
    expect(words.BEAM_KNOT_EDGE).toBe(`vec2(${fixed(hewn.knotEdge.rim)}, ${fixed(hewn.knotEdge.rough)})`);
    expect(livingText).toContain('float r = sqrt(r2) * (1.0 + BEAM_KNOT_EDGE.y * (2.0 * vnoise(q * 2.3 + knot.x * 7.0) - 1.0));');
    expect(livingText).toContain('knots *= 1.0 - BEAM_KNOT_SPLIT.z * (1.0 - smoothstep(0.0, BEAM_KNOT_SPLIT.x * max(1.0 - abs(q.x) / BEAM_KNOT_SPLIT.y, 0.0) + 0.0001, abs(q.y)));');
    // The crack is thinner than the heart and longer than it; the heart keeps a dark middle.
    expect(hewn.knotSplit.wide).toBeLessThan(0.5);
    expect(hewn.knotSplit.reach).toBeGreaterThan(1);
    expect(hewn.knotEdge.rim).toBeLessThan(1);
    expect(hewn.knotEdge.rim * (1 - hewn.knotEdge.rough)).toBeGreaterThan(0.3);
    // The checks are hairlines: under 4 mm broad, and longer than the beam is tall.
    expect(2 * hewn.checks.wide).toBeLessThan(0.004);
    expect(hewn.checks.every).toBeGreaterThan(roomPlan('living').boxes.find((b) => b.name === 'mantel')!.size[1]);
  });
});
