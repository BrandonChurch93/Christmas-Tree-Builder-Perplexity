import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom, lampsAtEvening } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The chimney's stones with their edge rounded (stone.rounded, Decisions (362) and (364)): a wall stone's front
// keeps its planes and falls only over its last centimetres to the rim, the mortar is lighter and the measured
// face's fine relief is stronger. The word off gives the mesh and the light as they stood at c9f4a25.
describe('the stones\' rounded edge', () => {
  const plan = roomPlan('living');
  const word = roomSettings.living.stone.rounded as { on: boolean };
  const read = (on: boolean): { high: number[]; low: number[]; box: THREE.Box3; bed: number; look: number[]; unit: number; triangles: number; draws: number } => {
    const was = word.on;
    word.on = on;
    try {
      const room = buildLivingRoom(plan);
      let stones: THREE.Mesh | undefined;
      room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
      let unit = 0;
      const sums = (): number[] => {
        const at = stones!.geometry.getAttribute('position'), nm = stones!.geometry.getAttribute('normal');
        let a = 0, n = 0;
        for (let i = 0; i < at.count * 3; i++) { a += (at.array[i] as number) * ((i % 7) + 1); n += (nm.array[i] as number) * ((i % 5) + 1); }
        for (let i = 0; i < nm.count; i++) {
          const l = Math.sqrt(nm.getX(i) * nm.getX(i) + nm.getY(i) * nm.getY(i) + nm.getZ(i) * nm.getZ(i));
          if (!(Math.abs(l - 1) < 1e-4)) unit += 1;
        }
        return [at.count, a, n];
      };
      const high = sums();
      stones!.geometry.computeBoundingBox();
      const box = stones!.geometry.boundingBox!.clone();
      const triangles = room.triangles, draws = room.drawCalls;
      room.setQuality('low');
      const low = sums();
      const u = (stones!.material as THREE.ShaderMaterial).uniforms;
      const look = u.uStoneLook!.value as THREE.Vector4;
      const out = { high, low, box, bed: u.uBedLight!.value as number, look: [look.x, look.y, look.z, look.w], unit, triangles, draws };
      room.dispose();
      return out;
    } finally {
      word.on = was;
    }
  };

  it('stands on, with its measures as they were drawn and opened', () => {
    // Decision (549) moved this pin: the mortar's share of the room's light went from 0.7 to 0.8, and the word
    // got a bed and a mortar's colour of its own. Decision (722) 5 moved it again: the shade at a stone's foot
    // went from 0.4 to 0.2 by the approved's own shade line. Decision (729) 5 moved it once more: a shade of
    // its own at a stone's foot (shade) and with it the mortar a fifth paler. Decision (738) eased that shade
    // with the lamps out (shade.out). Decision (744) 3 moved relief from 2 to 1, the material's own, with the
    // fronts lit round (front.dome, below). The edge's shape (in, drop) is not moved.
    expect(roomSettings.living.stone.rounded).toEqual({ on: true, in: [0.012, 0.018], drop: [0.003, 0.006], foot: 0.2, bedLight: 0.8, relief: 1, bed: 0.026, mortar: [0.348, 0.3, 0.258], shade: { deep: 0.22, over: 0.016, out: 0.85 } });
    expect(roomSettings.living.stone.bed).toBe(0.012);
    expect(roomSettings.living.stone.mortar).toEqual([0.196, 0.177, 0.156]);
    // What the word off goes back to is not moved.
    expect(roomSettings.living.stone.bedLight).toBe(0.45);
    expect(roomSettings.living.stone.map.relief).toBe(1);
    expect(roomSettings.living.stone.front.foot).toBe(0.3);
  });

  it('off, is the mesh and the light as they stood: the same corners, places and normals at both forms', () => {
    const off = read(false);
    expect(off.high[0]).toBe(56844);
    expect(off.high[1]).toBeCloseTo(-181751.08066536952, 6);
    expect(off.high[2]).toBeCloseTo(77534.65667817791, 6);
    expect(off.low[0]).toBe(39246);
    expect(off.low[1]).toBeCloseTo(-142555.75400312664, 6);
    expect(off.low[2]).toBeCloseTo(66717.17054054092, 6);
    expect(off.bed).toBe(0.45);
    expect(off.look).toEqual([0.65, 1, 1, 4]);
  });

  it('on, adds one arc to each piece of a wall stone\'s rim in the same draws, and gives the mortar its own', () => {
    const on = read(true), off = read(false);
    expect(on.high[0]).toBe(67419);
    expect(on.high[1]).toBeCloseTo(-194848.71095187264, 6);
    expect(on.high[2]).toBeCloseTo(102158.18654512119, 6);
    expect(on.low[0]).toBe(49809);
    expect(on.low[1]).toBeCloseTo(-155515.08503011707, 6);
    expect(on.low[2]).toBeCloseTo(90064.24318664125, 6);
    expect(on.draws).toBe(off.draws);
    // The room's count grows by what the mesh does, and by no more than an eighth of the room.
    expect(on.triangles - off.triangles).toBe((on.high[0]! - off.high[0]!) / 3);
    expect(on.triangles - off.triangles).toBe(3525);
    // Moved by Decision (549) with the pin above: it stood at 0.7.
    expect(on.bed).toBe(0.8);
    // Moved by Decision (744) 3 with the pin above: the relief stood at 2, and the two sums of the normals
    // stood at 102647.26752359595 and 90511.4411583152 with every front lit flat.
    expect(on.look).toEqual([0.65, 1, 1, 4]);
    expect(on.unit).toBe(0);
    expect(off.unit).toBe(0);
  });

  it('with the word on fills the joints further up and makes the mortar lighter, and off leaves both as they stood (Decision (549))', () => {
    const hearth = plan.boxes.find((b) => b.name === 'hearth')!;
    const mortar = (on: boolean): { size: THREE.Vector3; colour: number[]; meshes: number } => {
      const was = word.on;
      word.on = on;
      try {
        const room = buildLivingRoom(plan);
        let meshes = 0;
        let colour: number[] = [];
        const all = new THREE.Box3();
        room.group.traverse((o) => {
          const m = o as THREE.Mesh;
          const u = (m.material as THREE.ShaderMaterial | undefined)?.uniforms;
          if (!m.isMesh || !u || u.uKind?.value !== 19) return;
          meshes += 1;
          m.geometry.computeBoundingBox();
          all.union(m.geometry.boundingBox!);
          const c = u.uBase!.value as THREE.Vector3;
          colour = [c.x, c.y, c.z];
        });
        room.dispose();
        return { size: all.getSize(new THREE.Vector3()), colour, meshes };
      } finally {
        word.on = was;
      }
    };
    const set = roomSettings.living.stone;
    const on = mortar(true), off = mortar(false);
    expect(on.meshes).toBeGreaterThan(0);
    expect(on.meshes).toBe(off.meshes);
    // The mortar's body is the breast's own box and the bed over it: at its front once, on its two cheeks twice.
    expect(on.size.z - hearth.size[2]).toBeCloseTo(set.rounded.bed, 5);
    expect(off.size.z - hearth.size[2]).toBeCloseTo(set.bed, 5);
    expect(on.size.x - hearth.size[0]).toBeCloseTo(2 * set.rounded.bed, 5);
    expect(off.size.x - hearth.size[0]).toBeCloseTo(2 * set.bed, 5);
    expect(on.size.y).toBeCloseTo(off.size.y, 5);
    for (let k = 0; k < 3; k++) {
      expect(on.colour[k]).toBeCloseTo(set.rounded.mortar[k]!, 6);
      expect(off.colour[k]).toBeCloseTo(set.mortar[k]!, 6);
    }
    // The mortar comes forward and stays behind every stone's front: the lowest front stands relief times the
    // least share off the wall, and its edge falls by drop at the most.
    expect(set.rounded.bed).toBeGreaterThan(set.bed);
    expect(set.rounded.bed + 0.004).toBeLessThan(set.relief * set.proud[0] - set.rounded.drop[1]);
    // Lighter, and no lighter than a lime mortar: each part lighter than it stood and under a half.
    for (let k = 0; k < 3; k++) {
      expect(set.rounded.mortar[k]!).toBeGreaterThan(set.mortar[k]!);
      expect(set.rounded.mortar[k]!).toBeLessThan(0.5);
    }
    // The mortar keeps less of any light than a stone's front does, the room's and a candle's.
    expect(set.rounded.bedLight).toBeGreaterThan(set.bedLight);
    expect(set.rounded.bedLight).toBeLessThan(1);
    expect(roomSettings.living.candles.onStone.bed).toBe(0.45);
  });

  it('gives the wall stones a family of tones of their own, each as light as the tone that stood in its place (Decision (722) 5)', () => {
    const set = roomSettings.living.stone;
    const light = (t: readonly number[]): number => 0.2126 * t[0]! + 0.7152 * t[1]! + 0.0722 * t[2]!;
    const spread = (of: number[]): number => {
      const logs = of.map((v) => Math.log(v)), mean = logs.reduce((a, b) => a + b, 0) / logs.length;
      return Math.sqrt(logs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / logs.length);
    };
    expect(set.family.tones.length).toBe(set.tones.length);
    set.family.tones.forEach((t, i) => expect(Math.abs(light(t) / light(set.tones[i]!) - 1)).toBeLessThan(0.005));
    // The family is not drawn together, and its hues spread as the approved's stones do, less the light's part:
    // red over green by 0.075, green over blue by an eighth, every stone warm (red over green over blue).
    expect(set.family.draw).toBe(0);
    expect(spread(set.family.tones.map((t) => t[0] / t[1]))).toBeGreaterThan(0.07);
    expect(spread(set.family.tones.map((t) => t[0] / t[1]))).toBeLessThan(0.08);
    expect(spread(set.family.tones.map((t) => t[1] / t[2]))).toBeGreaterThan(0.12);
    expect(spread(set.family.tones.map((t) => t[1] / t[2]))).toBeLessThan(0.14);
    for (const t of set.family.tones) { expect(t[0]).toBeGreaterThan(t[1]); expect(t[1]).toBeGreaterThan(t[2]); }
    // The flags' and the kerb's tones are not moved.
    expect(set.tones[0]).toEqual([0.238, 0.184, 0.118]);
    expect(set.tones[7]).toEqual([0.132, 0.102, 0.07]);
  });

  it('shades a wall stone\'s side down by the mortar by a constant of the room\'s text, and not with the word off (Decision (729) 5)', () => {
    const set = roomSettings.living.stone;
    const told = (on: boolean): { words: string; ease: string; text: string } => {
      const was = word.on;
      word.on = on;
      try {
        const room = buildLivingRoom(plan);
        let material: THREE.ShaderMaterial | undefined;
        room.group.traverse((o) => { if (o.name === 'fieldstones') material = (o as THREE.Mesh).material as THREE.ShaderMaterial; });
        const out = { words: String(material!.defines!.JOINT_SHADE), ease: String(material!.defines!.JOINT_EASE), text: material!.fragmentShader };
        room.dispose();
        return out;
      } finally { word.on = was; }
    };
    const fixed = (v: number): string => v.toFixed(4);
    const on = told(true), off = told(false);
    expect(on.words).toBe(`vec3(${fixed(set.rounded.bed)}, ${fixed(set.rounded.shade.over)}, ${fixed(set.rounded.shade.deep)})`);
    expect(off.words).toBe(`vec3(${fixed(set.bed)}, ${fixed(set.rounded.shade.over)}, ${fixed(1)})`);
    expect(on.text).toContain('float hollow = mix(atFoot, 1.0, smoothstep(JOINT_SHADE.x, JOINT_SHADE.x + JOINT_SHADE.y, proud));');
    // With the lamps out the share eases (Decision (738)): by the lamps' level the room holds already, on the
    // straight line from the lamps out to the evening setting, with no step, and by no new uniform. At the
    // evening setting and above the share is the lit one, whole.
    expect(on.text).toContain('float atFoot = mix(JOINT_EASE.x, JOINT_SHADE.z, clamp(uLamps / JOINT_EASE.y, 0.0, 1.0));');
    expect(on.ease).toBe(`vec2(${fixed(set.rounded.shade.out)}, ${fixed(lampsAtEvening())})`);
    expect(off.ease).toBe(`vec2(${fixed(1)}, ${fixed(lampsAtEvening())})`);
    expect(on.text).not.toMatch(/uniform [a-z0-9]+ JOINT_EASE/);
    expect(set.rounded.shade.out).toBeGreaterThan(set.rounded.shade.deep);
    expect(set.rounded.shade.out).toBeLessThan(1);
    expect(on.text).toContain('lit *= hollow; spec *= hollow;');
    expect(on.text).not.toMatch(/uniform [a-z0-9]+ JOINT_SHADE/);
    // Deep, and no black line: a share between a tenth and four tenths at the mortar's level.
    expect(set.rounded.shade.deep).toBeGreaterThan(0.1);
    expect(set.rounded.shade.deep).toBeLessThan(0.4);
    // Narrow: the shade is a stone's side's. At the height the lowest stone's front is laid at it keeps 95 in
    // 100 of its light, and at the middle stone's all of it. A front's own planes lean and step down from that
    // height, so a front's low end does take some of it (read at the hero lens, one stone's front lost 7 to 22
    // in 100).
    const kept = (high: number): number => {
      const t = Math.min(1, Math.max(0, (high - set.rounded.bed) / set.rounded.shade.over));
      return set.rounded.shade.deep + (1 - set.rounded.shade.deep) * t * t * (3 - 2 * t);
    };
    expect(kept(set.relief * set.proud[0])).toBeGreaterThan(0.95);
    expect(kept(set.relief * (set.proud[0] + set.proud[1] / 2))).toBe(1);
    // The pale mortar stands only with the shade beside it.
    expect(set.rounded.mortar[1] / 0.25).toBeGreaterThan(1.1);
    expect(set.rounded.shade.deep).toBeLessThan(0.3);
  });

  it('only lets the edge fall: no stone stands further out of the wall or wider than it did', () => {
    const on = read(true), off = read(false);
    for (const k of ['x', 'y', 'z'] as const) {
      expect(on.box.min[k]).toBeGreaterThanOrEqual(off.box.min[k] - 1e-6);
      expect(on.box.max[k]).toBeLessThanOrEqual(off.box.max[k] + 1e-6);
      // And the mesh covers the same ground to the millimetre.
      expect(Math.abs(on.box.min[k] - off.box.min[k])).toBeLessThan(0.001);
      expect(Math.abs(on.box.max[k] - off.box.max[k])).toBeLessThan(0.001);
    }
  });

  it('lights a wall stone\'s front round and moves no point of it (front.dome, Decision (744) 3)', () => {
    const front = roomSettings.living.stone.front as { dome: number };
    expect(front.dome).toBe(0.18);
    const take = (dome: number, on: boolean): { at: Float32Array; nm: Float32Array; triangles: number; draws: number } => {
      const was = front.dome, stood = word.on;
      front.dome = dome;
      word.on = on;
      try {
        const room = buildLivingRoom(plan);
        let stones: THREE.Mesh | undefined;
        room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
        const out = {
          at: Float32Array.from(stones!.geometry.getAttribute('position').array as Float32Array),
          nm: Float32Array.from(stones!.geometry.getAttribute('normal').array as Float32Array),
          triangles: room.triangles, draws: room.drawCalls,
        };
        room.dispose();
        return out;
      } finally {
        front.dome = was;
        word.on = stood;
      }
    };
    const round = take(front.dome, true), flat = take(0, true);
    // The same points in the same places, the same triangles in the same draws: only the light's side moves.
    expect(round.at.length).toBe(flat.at.length);
    expect(round.triangles).toBe(flat.triangles);
    expect(round.draws).toBe(flat.draws);
    let moved = 0, turned = 0, long = 0, least = 1;
    for (let i = 0; i < round.at.length; i++) if (round.at[i] !== flat.at[i]) moved += 1;
    for (let i = 0; i < round.nm.length; i += 3) {
      const a = [round.nm[i]!, round.nm[i + 1]!, round.nm[i + 2]!], b = [flat.nm[i]!, flat.nm[i + 1]!, flat.nm[i + 2]!];
      if (!(Math.abs(Math.sqrt(a[0]! * a[0]! + a[1]! * a[1]! + a[2]! * a[2]!) - 1) < 1e-4)) long += 1;
      const dot = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
      if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) turned += 1;
      if (dot < least) least = dot;
    }
    expect(moved).toBe(0);
    expect(long).toBe(0);
    // The corners of a front and of the ring where it ends turn. The roundness fades out over the shoulder
    // (Decision (753) 3), so the rim and the whole fall under it are lit as they stood flat (with the fall
    // turned too the count stood at 22566); a side, a corner stone and a flag do not turn either.
    expect(round.nm.length / 3).toBe(67419);
    expect(turned).toBe(11994);
    // A gentle roundness: no normal turns further than the lean at one and a half times half the breadth,
    // 0.27 to the metre, about 15 degrees.
    expect(least).toBeGreaterThan(0.965);
    expect(front.dome * 1.5).toBeLessThan(0.3);
    // With the edge not rounded the fronts are lit flat as they stood, whatever this number is.
    const offRound = take(front.dome, false), offFlat = take(0, false);
    expect(Array.from(offRound.nm)).toEqual(Array.from(offFlat.nm));
    expect(Array.from(offRound.at)).toEqual(Array.from(offFlat.at));
  });
});
