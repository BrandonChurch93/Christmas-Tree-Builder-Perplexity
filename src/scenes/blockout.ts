// The blockout: the scene built from a design, on stand-ins (kit/08-BUILD-ORDER.md, Phase 2).
// Every part it draws is a stand-in from src/world/ and is named in `standIns`. Nothing here is the look.
// It draws the tree, the strand's bulbs, the room, the ornaments a design carries, the garland, the topper, the base
// and the gifts. Each is rebuilt only when what it is made from changes.
import * as THREE from 'three';
import type { Config } from '../core/config';
import { colourHex, familyOf, type Design } from '../app/design';
import { openingView, type View } from '../app/view';
import { verticalFovDeg } from '../film/lens';
import type { GrownTree } from '../world/tree/grow';
import { buildStandInTree, type StandInTree } from '../world/tree/standin';
import { buildStandInBulbs, setColours, type StandInBulbs } from '../world/lights/standin';
import { roomPlan } from '../world/rooms/plan';
import { buildStandInRoom, type StandInRoom } from '../world/rooms/standin';
import { buildStandInOrnaments, type StandInOrnaments } from '../world/ornaments/standin';
import { baseEdge, baseProfile, buildStandInBase, buildStandInGarland, buildStandInGifts, buildStandInTopper, packGifts, type StandInPart } from '../world/trim/standin';
import type { AppScene, StillCamera } from './scene';
import { strandBulbs, strandOf, treeOf } from './trees';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['room-lamps'] as const;

export const BLOCKOUT_STANDINS = ['tree', 'bulbs', 'room', 'ornaments', 'garland', 'topper', 'base', 'gifts'] as const;

/** The first view's lens: a 28 mm, the hero wide of the cut (cut/shots.json). */
export const FIRST_VIEW_FOCAL_MM = 28;
/** The first view is framed for this shape of picture. */
export const FIRST_VIEW_ASPECT = 16 / 9;
/** The tree fills this share of the frame height, and its trunk stands this far across the frame (kit/02-SUBJECT.md, Framing checks). */
export const FIRST_VIEW_TREE_SHARE = 0.7;
export const FIRST_VIEW_TRUNK_AT = 0.6;
/** The camera stands this far above the middle of the tree, so the tree sits a little low and a topper has room above it. */
export const FIRST_VIEW_ABOVE_MIDDLE = 0.107;

/** Where the first view's camera stands for a tree of a height: level, square to the back wall, the trunk right of centre. */
export function firstViewCamera(treeHeight: number): StillCamera {
  const fov = verticalFovDeg(FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT);
  const half = Math.tan((fov * Math.PI) / 360);
  const back = treeHeight / FIRST_VIEW_TREE_SHARE / (2 * half);
  const across = (FIRST_VIEW_TRUNK_AT - 0.5) * 2 * back * half * FIRST_VIEW_ASPECT;
  const eye = treeHeight / 2 + FIRST_VIEW_ABOVE_MIDDLE;
  return { position: [-across, eye, back], target: [-across, eye, 0], fov, aperture: 0, focus: back };
}

/** The nearest the camera comes to the trunk line, in metres. A first number: the camera's limits are settled with the camera (item 7). */
export const VIEW_NEAREST = 0.9;

/**
 * Where the camera stands for a view: the first view's camera, lifted on an arc by the view's tilt and brought closer.
 * Coming closer it also turns from the first view's framing (the trunk right of centre) to the trunk itself, so the
 * closest view looks at the tree and not past it. The view's turn does not move the camera: it turns the tree.
 */
export function viewCamera(treeHeight: number, view: Pick<View, 'tilt' | 'closer'>): StillCamera {
  const first = firstViewCamera(treeHeight);
  if (view.tilt === 0 && view.closer === 0) return first;
  const back = first.position[2];
  const across = first.target[0] * (1 - view.closer);
  const eye = first.target[1];
  const dist = back + (VIEW_NEAREST - back) * view.closer;
  const tilt = (view.tilt * Math.PI) / 180;
  return { position: [across, eye + dist * Math.sin(tilt), dist * Math.cos(tilt)], target: [across, eye, 0], fov: first.fov, aperture: 0, focus: dist };
}

/** The tree's turn for a view, in radians about the up axis: above 0 the near side of the tree goes to the right. */
export function viewTurn(view: Pick<View, 'turn'>): number {
  return (view.turn * Math.PI) / 180;
}

/** Where a point of the world lands in a camera's frame, as shares of its width and height from the top left. */
export function inFrame(camera: StillCamera, aspect: number, point: readonly [number, number, number]): { x: number; y: number } {
  const cam = new THREE.PerspectiveCamera(camera.fov, aspect, 0.05, 60);
  cam.position.set(...camera.position);
  cam.lookAt(new THREE.Vector3(...camera.target));
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const p = new THREE.Vector3(...point).project(cam);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}

export interface BlockoutCounts {
  triangles: number;
  meshes: number;
  limbs: number;
  twigs: number;
  hangs: number;
  bulbs: number;
  ornaments: number;
  /** Pieces of garland drawn: beads, or lengths of ribbon or tinsel. */
  garland: number;
  gifts: number;
  species: string;
  heightFt: number;
  room: string;
}

export interface BlockoutScene extends AppScene {
  counts: BlockoutCounts;
  design: Design;
  setDesign(design: Design): void;
  view: View;
  setView(view: View): void;
}

/** What hangs on the tree is drawn this much brighter than the twigs; a topper with its glow on is drawn at least this bright. Blockout tuning. */
export const DRESSED_LIFT = 0.12;
export const TOPPER_GLOW_LEVEL = 0.95;

/** The lamp setting the room is drawn at: the design's own, or 0 while the view has the lights out. The design keeps its setting. */
export function lampsShown(design: Pick<Design, 'lamps'>, view: Pick<View, 'lightsOut'>): number {
  return view.lightsOut ? 0 : design.lamps;
}

/** How bright the unlit room is drawn for a lamp setting from 0 to 100. Never fully dark. */
export function roomLevel(lamps: number): number {
  const share = Math.min(1, Math.max(0, lamps / 100));
  return 0.12 + 0.88 * Math.pow(share, 1.4);
}

export function createBlockout(config: Config, first: Design): BlockoutScene {
  const scene = new THREE.Scene();
  scene.name = 'blockout (stand-in)';
  scene.background = new THREE.Color(0x050608);
  const camera = new THREE.PerspectiveCamera(verticalFovDeg(FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT), FIRST_VIEW_ASPECT, 0.05, 60);

  // A tree is grown once for its species and height, then kept: the same tree the placing rule hangs ornaments on.
  const treeFor = (species: string, heightFt: number): GrownTree => treeOf(species, heightFt, config.seed);

  let design = first;
  let view: View = openingView(config.catalogue);
  // The tree and everything that hangs on it turn together on the stand. The room, the base and the gifts stay.
  const turned = new THREE.Group();
  turned.name = 'turned with the tree';
  scene.add(turned);
  let tree: GrownTree = treeFor(design.species, design.heightFt);
  let treeMesh: StandInTree | null = null;
  let bulbs: StandInBulbs | null = null;
  let room: StandInRoom | null = null;
  // A part that hangs on the tree or stands by it: what it was made from, and the stand-in drawn for it.
  interface Slot<T extends StandInPart> {
    key: string;
    part: T | null;
    /** What the part is drawn under: the group that turns with the tree, or the scene, which does not. */
    on: THREE.Object3D;
  }
  const slot = <T extends StandInPart>(on: THREE.Object3D): Slot<T> => ({ key: '', part: null, on });
  const ornaments = slot<StandInOrnaments>(turned);
  const garland = slot<StandInPart & { count: number }>(turned);
  const topper = slot<StandInPart>(turned);
  const base = slot<StandInPart>(scene);
  const gifts = slot<StandInPart & { count: number }>(scene);
  const swap = <T extends StandInPart>(s: Slot<T>, key: string, make: () => T | null): void => {
    if (s.key === key) return;
    if (s.part) {
      s.on.remove(s.part.group);
      s.part.dispose();
    }
    s.part = make();
    if (s.part) s.on.add(s.part.group);
    s.key = key;
  };
  let treeKey = '';
  let bulbKey = '';
  let roomKey = '';
  let time = 0;
  const target = new THREE.Vector3();
  let focus = 4;

  const counts: BlockoutCounts = { triangles: 0, meshes: 0, limbs: 0, twigs: 0, hangs: 0, bulbs: 0, ornaments: 0, garland: 0, gifts: 0, species: '', heightFt: 0, room: '' };

  const light = (): void => {
    const level = roomLevel(lampsShown(design, view));
    room?.setLevel(level);
    room?.setSwitches(design.switches);
    // The unlit tree takes the room's level, a little more while its own bulbs are on, and what the room's
    // fire, stove or colour wheel throws on it while that switch is on.
    const lift = roomPlan(design.room).treeLift;
    const thrown = (design.switches[0] ? lift[0] : 0) + (design.switches[1] ? lift[1] : 0);
    const lit = bulbs !== null && bulbs.count > 0;
    const treeLevel = Math.min(1, level * 0.9 + (lit ? 0.22 : 0.04) + thrown);
    treeMesh?.setLevel(treeLevel);
    // What hangs on the tree is drawn a little brighter than the twigs, so it reads against them.
    const dressed = Math.min(1, treeLevel + DRESSED_LIFT);
    ornaments.part?.setLevel(dressed);
    garland.part?.setLevel(dressed);
    topper.part?.setLevel(design.topperGlow ? Math.max(dressed, TOPPER_GLOW_LEVEL) : dressed);
    // What stands on the floor takes the room's level, and a little from the tree while its bulbs are on.
    const floor = Math.min(1, level + (lit ? 0.1 : 0) + thrown);
    base.part?.setLevel(floor);
    gifts.part?.setLevel(floor);
    bulbs?.setTime(time, design.motion);
  };

  const build = (): void => {
    const nextTree = `${design.species}:${design.heightFt}`;
    if (nextTree !== treeKey) {
      if (treeMesh) {
        turned.remove(treeMesh.group);
        treeMesh.dispose();
      }
      tree = treeFor(design.species, design.heightFt);
      treeMesh = buildStandInTree(tree);
      turned.add(treeMesh.group);
      treeKey = nextTree;
    }
    // The bulbs of the strand the design carries: the same kept strand the placing rule keeps ornaments clear of.
    const drawn = strandBulbs(design);
    const nextBulbs = `${treeKey}:${drawn}:${design.bulb}:${design.lightColour}:${design.customLight}`;
    if (nextBulbs !== bulbKey) {
      if (bulbs) {
        turned.remove(bulbs.mesh);
        bulbs.dispose();
        bulbs = null;
      }
      if (drawn > 0) {
        bulbs = buildStandInBulbs(strandOf(design.species, design.heightFt, drawn, config.seed), design.bulb, setColours(design.lightColour, design.customLight));
        turned.add(bulbs.mesh);
      }
      bulbKey = nextBulbs;
    }
    if (design.room !== roomKey) {
      if (room) {
        scene.remove(room.group);
        room.dispose();
      }
      room = buildStandInRoom(roomPlan(design.room));
      scene.add(room.group);
      roomKey = design.room;
    }
    const cat = config.catalogue;
    swap(ornaments, `${treeKey}|${design.ornaments.map((o) => `${o.at}:${o.design}:${o.colour}:${o.size}`).join(',')}`, () =>
      design.ornaments.length === 0
        ? null
        : buildStandInOrnaments(
            tree,
            design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, colour: colourHex(o.colour, cat) })),
          ),
    );
    swap(garland, `${treeKey}|${design.garland ?? ''}|${design.drape}|${design.rows}`, () =>
      design.garland === null ? null : buildStandInGarland(tree, design.garland, design.drape, design.rows),
    );
    swap(topper, `${treeKey}|${design.topper}|${design.topperSize}`, () => buildStandInTopper(tree, design.topper, design.topperSize));
    swap(base, `${treeKey}|${design.base}`, () => buildStandInBase(tree, design.base));
    swap(gifts, `${treeKey}|${design.base}|${design.gifts}|${design.paper}`, () => {
      if (design.gifts <= 0) return null;
      const paper = cat.papers.find((p) => p[0] === design.paper) ?? cat.papers[0]!;
      return buildStandInGifts(packGifts(tree, baseEdge(baseProfile(design.base, tree)), design.gifts, config.seed), [paper[1], paper[2]]);
    });
    light();
    const dressing = [ornaments.part, garland.part, topper.part, base.part, gifts.part];
    counts.triangles = (treeMesh?.triangles ?? 0) + (bulbs?.triangles ?? 0) + (room?.triangles ?? 0) + dressing.reduce((sum, p) => sum + (p?.triangles ?? 0), 0);
    counts.meshes = 2 + (bulbs ? 1 : 0) + (room?.group.children.length ?? 0) + dressing.reduce((sum, p) => sum + (p?.meshes ?? 0), 0);
    counts.limbs = tree.limbCount;
    counts.twigs = tree.twigCount;
    counts.hangs = tree.hangCount;
    counts.bulbs = bulbs?.count ?? 0;
    counts.ornaments = ornaments.part?.count ?? 0;
    counts.garland = garland.part?.count ?? 0;
    counts.gifts = gifts.part?.count ?? 0;
    counts.species = design.species;
    counts.heightFt = design.heightFt;
    counts.room = design.room;
  };

  const api: BlockoutScene = {
    scene,
    camera,
    counts,
    standIns: BLOCKOUT_STANDINS,
    fixedCamera: null,
    get design() {
      return design;
    },
    setDesign(next: Design) {
      design = next;
      build();
    },
    get view() {
      return view;
    },
    setView(next: View) {
      view = next;
      turned.rotation.y = viewTurn(view);
      light();
    },
    setTime(t: number) {
      time = t;
      const fc = api.fixedCamera ?? viewCamera(tree.height, view);
      camera.position.set(...fc.position);
      target.set(...fc.target);
      camera.fov = fc.fov;
      camera.lookAt(target);
      focus = fc.focus ?? Math.max(0.2, camera.position.distanceTo(target));
      bulbs?.setTime(t, design.motion);
    },
    lens() {
      return { aperture: api.fixedCamera ? api.fixedCamera.aperture : 0, focus };
    },
    dispose() {
      treeMesh?.dispose();
      bulbs?.dispose();
      room?.dispose();
      for (const s of [ornaments, garland, topper, base, gifts]) s.part?.dispose();
    },
  };
  build();
  api.setTime(0);
  return api;
}
