// STAND-IN. Bulbs as plain glowing points on the wound strand (kit/08-BUILD-ORDER.md, Phase 2): one small
// bright ball a bulb, in the colours of its set, with the four motions as plain brightness. No wire, no socket,
// no glass, and the glow lights nothing near it. The real strand and bulbs replace this in Phases 3 and 4.
import * as THREE from 'three';
import { hash01 } from '../../core/random';
import { BULB_FLOATS, type Strand } from './strand';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'micro-strand', 'glow-volume', 'bulb-c9', 'bulb-globe', 'bulb-bubble', 'bulb-icicle', 'bulb-candle',
  'light-colour-sets', 'light-motions',
] as const;

/** How wide a stand-in bulb is drawn, in metres. Not below 12 mm, so a far bulb is still a point. */
export const STANDIN_BULB_WIDTH: Readonly<Record<string, number>> = {
  micro: 0.012,
  c9: 0.028,
  globe: 0.04,
  bubble: 0.02,
  icicle: 0.014,
  candle: 0.02,
};

/** The colours a set repeats along the strand. `custom` is the visitor's own colour. */
export const STANDIN_SET_COLOURS: Readonly<Record<string, readonly number[]>> = {
  warm: [0xffb469],
  cool: [0xdbe8ff],
  multi: [0xff3b30, 0x2ecc71, 0x2f7bff, 0xffcc33, 0xff8a1e],
  candy: [0xff2a2a, 0xfff4ea],
  // Frost's blue is told from cool white on the tree at its own pixels (decision (306), point 3): with the paler
  // 0xbfe3ff the two looks differed in 1 place in 100 of the fir, with this one in 4.5 (Candy Cane: 14.9).
  frost: [0x5ab4ff, 0xffffff],
};

export function setColours(set: string, custom: string): THREE.Color[] {
  if (set === 'custom') return [new THREE.Color(custom)];
  return (STANDIN_SET_COLOURS[set] ?? STANDIN_SET_COLOURS.warm!).map((c) => new THREE.Color(c));
}

/** How bright bulb `i` is at time `t` (seconds) under a motion, from 0 to 1. A function of time only. */
export function motionLevel(motion: string, i: number, along: number, t: number): number {
  if (motion === 'twinkle') {
    const wave = Math.sin(Math.PI * 2 * (t * (0.35 + 0.5 * hash01(i, 12)) + hash01(i, 11)));
    const off = Math.min(1, Math.max(0, (wave - 0.72) / 0.2));
    return 1 - 0.85 * off * off * (3 - 2 * off);
  }
  if (motion === 'fade') return 0.3 + 0.7 * (0.5 + 0.5 * Math.cos((Math.PI * 2 * t) / 4));
  if (motion === 'chase') {
    const head = t / 3 - Math.floor(t / 3);
    const gap = Math.abs(along - head);
    const d = Math.min(gap, 1 - gap) / 0.07;
    return 0.25 + 0.75 * Math.exp(-d * d);
  }
  return 1;
}

export interface StandInBulbs {
  mesh: THREE.InstancedMesh;
  count: number;
  triangles: number;
  /** Sets every bulb's brightness for a time and a motion. `level` scales the whole strand (0 is off). */
  setTime(t: number, motion: string, level?: number): void;
  /** How many bulbs are drawn: all of them until `setShown` says otherwise. */
  readonly shown: number;
  /**
   * Draws only the bulbs from share `from` of the way up the strand up to, but not, share `to`; 0 to 1 is the whole
   * strand. A bulb that is not drawn is not there at all: it is no dark point on the tree.
   */
  setShown(from: number, to: number): void;
  dispose(): void;
}

export function buildStandInBulbs(strand: Strand, bulb: string, colours: readonly THREE.Color[]): StandInBulbs {
  const width = STANDIN_BULB_WIDTH[bulb] ?? STANDIN_BULB_WIDTH.micro!;
  const geometry = new THREE.SphereGeometry(width / 2, 6, 4);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, strand.count));
  mesh.count = strand.count;
  mesh.name = 'bulbs (stand-in)';
  mesh.userData = { standIn: true, part: 'bulbs', bulb };
  mesh.frustumCulled = false;
  // A small bulb is drawn brighter than a large one, so each gives about the same glow.
  const glow = Math.min(9, Math.max(2.5, 9 * (0.012 / width)));
  const set = colours.length ? colours : [new THREE.Color(0xffb469)];
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  for (let i = 0; i < strand.count; i += 1) {
    const o = i * BULB_FLOATS;
    m.makeTranslation(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.copy(set[i % set.length]!).multiplyScalar(glow));
  }
  mesh.instanceMatrix.needsUpdate = true;
  let shown = strand.count;
  let shownFrom = 0;
  let shownTo = 1;
  return {
    mesh,
    count: strand.count,
    get shown() {
      return shown;
    },
    setShown(from, to) {
      if (from === shownFrom && to === shownTo) return;
      shown = 0;
      for (let i = 0; i < strand.count; i += 1) {
        const o = i * BULB_FLOATS;
        const along = strand.bulbs[o + 3]!;
        if (along >= from && along < to) {
          m.makeTranslation(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);
          shown += 1;
        } else m.makeScale(0, 0, 0);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
      shownFrom = from;
      shownTo = to;
    },
    triangles: (geometry.index!.count / 3) * strand.count,
    setTime(t, motion, level = 1) {
      for (let i = 0; i < strand.count; i += 1) {
        const k = glow * level * motionLevel(motion, i, strand.bulbs[i * BULB_FLOATS + 3]!, t);
        mesh.setColorAt(i, c.copy(set[i % set.length]!).multiplyScalar(k));
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
