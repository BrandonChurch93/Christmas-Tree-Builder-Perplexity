// The ornaments a scene draws. One call for every state of the build: the stand-in ornaments, with each real part
// taking its stand-in's place once its switch is on (./ornamentSettings.ts), as the tree's parts do
// (src/world/tree/build.ts). Today the real part is the glass ball in its mirror and satin finishes, with cap, loop and hook;
// every other ornament keeps its stand-in. With the switch off this is the stand-in itself.
import * as THREE from 'three';
import { rawConfig } from '../../core/config';
import { lookSettings } from '../../core/lookSettings';
import { poolOf } from '../lights/pool';
import { drawnTwigs } from '../tree/fraser';
import { hangPoint, reachAt, TWIG_FLOATS, type GrownTree } from '../tree/grow';
import { buildRealBalls, capWidth, glassHalf, hookRise, isDrop, isQuilted, isRibbed, type BallStats, type Crown, type PlacedBall } from './balls';
import type { DoorCatalogue } from './door';
import { keeper } from './kept';
import { buildGlints } from './glints';
import { ornamentSettings, realOrnamentsOn } from './ornamentSettings';
import type { RoomSpace } from './roomSpace';
import { buildStandInOrnaments, ORNAMENT_HOOK, ornamentCentre, ornamentWidth, type OrnamentSpec, type StandInOrnaments } from './standin';

/** What the scene tells about one ornament: the stand-in's own, its design by name (none: the family's plain ball) and its finish by name. */
export interface OrnamentAsk extends OrnamentSpec {
  design?: string | null;
  finish?: string;
}

/** The ornaments a scene holds: the stand-in's shape, and what the real ones are told besides. */
export interface BuiltOrnaments extends StandInOrnaments {
  /** The scene's clock. */
  setTime(seconds: number): void;
  /** The film's glints for this frame: their strength, the film's seconds, the share of the tree's bulbs that burn. Does nothing while ornamentSettings.glints.on is off (./glints.ts). */
  setGlints(strength: number, time: number, lit: number): void;
  /** True for a film frame or a still, false for a frame of the live app (./balls.ts). */
  setWhole(on: boolean): void;
  /** The quality level the live app draws at. */
  setQuality(level: string): void;
  /** The width of a face of the own picture in the frames drawn whole from now on; null: the settings' own (./balls.ts). */
  setOwnFaces(faces: number | null): void;
  /** The bulbs that are drawn, for the glass to mirror. */
  setBulbs(meshes: readonly THREE.InstancedMesh[]): void;
  /** The scene's word for the length of a ball's picture: what its lens had taken out of the room is put back (./balls.ts). */
  setPictureRoom(around: ((taking: boolean) => void) | null): void;
  /** The room the ornaments hang in, as a mirror reads it. */
  setSpace(space: RoomSpace): void;
  /** Says the room's light has changed. */
  stale(): void;
  /** What the real balls drew last; null while every ornament is a stand-in. */
  stats: BallStats | null;
  /** Over in the frame the real balls are first drawn with every picture the view takes, or when they are let go; null where none is real (./balls.ts). */
  firstDrawn: Promise<void> | null;
}

/**
 * True for an ornament that is drawn real today: its family, design and finish stand in a row of what is built
 * (ornamentSettings.built), the list the door reads too, so the fir draws real exactly what the door draws. An
 * ornament with no design named is the family's plain ball.
 */
export function isReal(o: Pick<OrnamentAsk, 'family' | 'design' | 'finish'>): boolean {
  const design = o.design ?? null;
  return o.finish !== undefined && ornamentSettings.built.some((b) => b.family === o.family && b.design === design && b.finishes.includes(o.finish!));
}

// The twigs a tree is drawn with: the fir's own sprays while its switch is on. Kept for the tree that stands.
const twigsOf = new WeakMap<GrownTree, Float32Array>();
function drawn(tree: GrownTree): Float32Array {
  let twigs = twigsOf.get(tree);
  if (!twigs) {
    twigs = tree.species === 'fraser' && lookSettings.fraser.real ? drawnTwigs(tree) : tree.twigs;
    twigsOf.set(tree, twigs);
  }
  return twigs;
}

/** The place on a drawn twig's middle line nearest to a point, and the way that twig runs. */
export function nearestStem(twigs: Float32Array, p: { x: number; y: number; z: number }): { at: [number, number, number]; dir: [number, number, number]; gap: number } | null {
  let best = Infinity;
  let found: { at: [number, number, number]; dir: [number, number, number]; gap: number } | null = null;
  for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
    const len = twigs[o + 6]!;
    if (!(len > 0)) continue;
    const rx = p.x - twigs[o]!;
    const ry = p.y - twigs[o + 1]!;
    const rz = p.z - twigs[o + 2]!;
    const t = Math.min(len, Math.max(0, rx * twigs[o + 3]! + ry * twigs[o + 4]! + rz * twigs[o + 5]!));
    const at: [number, number, number] = [twigs[o]! + twigs[o + 3]! * t, twigs[o + 1]! + twigs[o + 4]! * t, twigs[o + 2]! + twigs[o + 5]! * t];
    const gap = Math.sqrt((p.x - at[0]) * (p.x - at[0]) + (p.y - at[1]) * (p.y - at[1]) + (p.z - at[2]) * (p.z - at[2]));
    if (gap < best) {
      best = gap;
      found = { at, dir: [twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!], gap };
    }
  }
  return found;
}

/** The crown as a cone: its point at the tree's top, as wide as a share of the tree's outline at three heights. */
export function crownOf(tree: GrownTree): Crown {
  let slope = 0;
  for (const share of [0.3, 0.5, 0.7]) slope += reachAt(tree, tree.height * share) / (tree.height * (1 - share)) / 3;
  return { height: tree.height, slope: slope * ornamentSettings.crown.share, low: tree.lowest };
}

/**
 * A glass ornament of the design as the drawing needs it: the cap of its size, its stem, and its place. Its top
 * under the cap is where its stand-in's top was (a ball's middle is then its stand-in's; a drop is shorter than
 * its stand-in and hangs by its top), raised until the hook's wire is as short as M1's (hookRise). The stand-in
 * keeps its own place.
 */
export function placeBall(tree: GrownTree, o: OrnamentAsk): PlacedBall {
  const C = ornamentSettings.cap;
  const colour = new THREE.Color(o.colour);
  const at = hangPoint(tree, o.at);
  const stem = nearestStem(drawn(tree), at);
  const half = glassHalf(o.design, ornamentWidth(o.size));
  const ball: PlacedBall = {
    centre: [at.x, at.y - ORNAMENT_HOOK - half, at.z],
    radius: half,
    capRadius: capWidth(o.design, o.size) / 2,
    plainCap: (C.style[o.size] ?? 'crown') === 'plain',
    colour: [colour.r, colour.g, colour.b],
    stem: stem ? { at: stem.at, dir: stem.dir } : null,
    ...(o.finish !== undefined ? { finish: o.finish } : {}),
    ...(isRibbed(o.design) ? { ribbed: true } : {}),
    ...(isQuilted(o.design) ? { quilted: true } : {}),
    ...(isDrop(o.design) ? { drop: true } : {}),
    seed: o.at,
  };
  ball.centre = [ball.centre[0], ball.centre[1] + hookRise(ball), ball.centre[2]];
  return ball;
}

/**
 * Where an ornament's middle is drawn: the real ball's own place while the ornaments' switch is on and it is one
 * (placeBall), the stand-in's for every other. What aims at an ornament (the film's lens) reads this.
 */
export function drawnCentre(tree: GrownTree, o: Pick<OrnamentAsk, 'at' | 'family' | 'design' | 'size' | 'finish'>): [number, number, number] {
  if (!(realOrnamentsOn() && isReal(o))) return ornamentCentre(tree, o);
  // The place does not hang on the colour: any stands in for it here.
  const c = placeBall(tree, { ...o, colour: '#000000' }).centre;
  return [c[0], c[1], c[2]];
}

/** What tells one plain material from another: all it is made of but its name of the moment. */
function madeOf(material: THREE.Material): string {
  const { uuid: _, ...rest } = material.toJSON() as unknown as Record<string, unknown>;
  return JSON.stringify(rest);
}

// Row 127: the stand-ins' plain material, kept from one list of ornaments to the next (./kept.ts). The kept one is a
// copy of the stand-ins' own as they were just built, so it is whatever ./standin.ts makes; where their own differs
// from what the kept copy was made of, a new copy is kept in its place.
let keptMadeOf = '';
// Whether a stand-in has been drawn with a plain material since one was last made: its program stands.
let plainDrawn = false;
const keptPlain = keeper<THREE.MeshBasicMaterial, THREE.MeshBasicMaterial>({
  make(own) {
    keptMadeOf = madeOf(own);
    plainDrawn = false;
    return own.clone();
  },
  fits: (_, own) => keptMadeOf === madeOf(own),
  set: (kept, own) => void kept.color.copy(own.color),
});

/**
 * The stand-in ornaments (./standin.ts) drawn with the kept material in place of their own. Their own is let go
 * with them, never drawn: it has no program to take with it.
 */
function standInKept(tree: GrownTree, ornaments: readonly OrnamentSpec[]): StandInOrnaments {
  const made = buildStandInOrnaments(tree, ornaments);
  const meshes = made.group.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh === true);
  const own = meshes[0]?.material;
  if (!(own instanceof THREE.MeshBasicMaterial) || meshes.some((m) => m.material !== own)) return made;
  const lent = keptPlain(own);
  for (const m of meshes) m.material = lent.material;
  meshes[0]!.onAfterRender = () => {
    plainDrawn = true;
  };
  return {
    ...made,
    setLevel(level) {
      // The level is the stand-ins' own rule: the kept material takes the tone their own was just given.
      made.setLevel(level);
      lent.material.color.copy(own.color);
    },
    dispose() {
      made.dispose();
      lent.free();
    },
  };
}

/**
 * True while the catalogue still holds a kind that is drawn as a stand-in: a design in a finish that stands in no
 * row of what is built.
 */
export function standInLeft(cat: DoorCatalogue = (rawConfig as { catalogue: DoorCatalogue }).catalogue): boolean {
  return cat.ornamentFamilies.some((f) => f.designs.some((design) => cat.finishes.some((finish) => !isReal({ family: f.id, design, finish }))));
}

/** The stand-ins' plain program made before a stand-in hangs: see `warmPlain`. */
interface WarmPlain {
  group: THREE.Group;
  /** Told before each frame: once a frame has drawn it, it is taken out and let go. */
  frame(): void;
  dispose(): void;
}

/**
 * Decision (159), point 2. Where every ornament hung is real, the first stand-in hung later waits in its first
 * frame while the plain program is made (MEASURED: one program, a frame of 5.87 s). So with the first real balls
 * one stand-in is built as ./standin.ts builds it, on the kept material and with no copy to draw: the renderer
 * makes its program in the frame that makes the balls' own, in the very pass and scene the stand-ins are drawn in,
 * and sends no draw (a mesh of no copies is given its program and then left out). After that frame it is gone.
 * Not made once a stand-in has been drawn, nor when the catalogue holds no kind drawn as a stand-in any more.
 */
function warmPlain(tree: GrownTree, like: OrnamentSpec | undefined): WarmPlain | null {
  if (plainDrawn || !like || !standInLeft()) return null;
  const made = standInKept(tree, [like]);
  const meshes = made.group.children.filter((o): o is THREE.InstancedMesh => (o as THREE.InstancedMesh).isInstancedMesh === true);
  for (const m of meshes) m.count = 0;
  made.group.name = 'ornaments (stand-in, none: their program made)';
  let gone = meshes.length === 0;
  if (gone) made.dispose();
  const letGo = (): void => {
    if (gone) return;
    gone = true;
    made.group.removeFromParent();
    made.dispose();
  };
  return {
    group: made.group,
    frame() {
      if (plainDrawn) letGo();
    },
    dispose: letGo,
  };
}

/**
 * The ornaments of a design on a tree. With the switch off, the stand-in and nothing else. With it on, the glass
 * balls in a real finish are drawn real, each where its stand-in hung, and the rest keep their stand-ins.
 */
export function buildOrnaments(tree: GrownTree, ornaments: readonly OrnamentAsk[], space: RoomSpace): BuiltOrnaments {
  if (!realOrnamentsOn()) return Object.assign(standInKept(tree, ornaments), { setTime() {}, setGlints() {}, setWhole() {}, setQuality() {}, setOwnFaces() {}, setBulbs() {}, setPictureRoom() {}, setSpace() {}, stale() {}, stats: null, firstDrawn: null });
  const hung = ornaments.filter((o) => Number.isInteger(o.at) && o.at >= 0 && o.at < tree.hangCount);
  const standIn = standInKept(tree, hung.filter((o) => !isReal(o)));
  const placed = hung.filter(isReal).map((o) => placeBall(tree, o));
  const real = buildRealBalls(placed, { crown: crownOf(tree), pictureAt: [0, tree.height * ornamentSettings.picture.at, 0], space, pool: poolOf(tree) });
  const group = new THREE.Group();
  group.name = 'ornaments';
  group.userData = { part: 'ornaments' };
  group.add(standIn.group, real.group);
  // The film's glints: built only while their setting is on (./glints.ts). Off, nothing is added here.
  const glints = ornamentSettings.glints.on && placed.length > 0 ? buildGlints(placed) : null;
  if (glints) group.add(glints.group);
  const warm = standIn.count === 0 ? warmPlain(tree, hung[0]) : null;
  if (warm) group.add(warm.group);
  return {
    group,
    count: standIn.count + real.count,
    triangles: standIn.triangles + real.triangles,
    meshes: standIn.meshes + real.meshes,
    setLevel(level) {
      standIn.setLevel(level);
      real.setLevel(level);
    },
    setTime(seconds) {
      warm?.frame();
      real.setTime(seconds);
    },
    setGlints(strength, time, lit) {
      glints?.set(strength, time, lit);
    },
    setWhole: real.setWhole,
    setQuality: real.setQuality,
    setOwnFaces: real.setOwnFaces,
    setBulbs: real.setBulbs,
    setPictureRoom: real.setPictureRoom,
    setSpace: real.setSpace,
    stale: real.stale,
    stats: real.stats,
    firstDrawn: real.firstDrawn,
    dispose() {
      warm?.dispose();
      glints?.dispose();
      standIn.dispose();
      real.dispose();
    },
  };
}
