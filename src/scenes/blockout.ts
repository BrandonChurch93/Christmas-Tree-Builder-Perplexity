// The blockout: the scene built from a design, on stand-ins (kit/08-BUILD-ORDER.md, Phase 2).
// Every part it draws is a stand-in from src/world/ and is named in `standIns`. Nothing here is the look.
// So far it draws the tree, the strand's bulbs and the room. Ornaments, garland, topper, base and gifts follow.
import * as THREE from 'three';
import type { Config } from '../core/config';
import type { Design } from '../app/design';
import { verticalFovDeg } from '../film/lens';
import { growTree, type GrownTree } from '../world/tree/grow';
import { buildStandInTree, type StandInTree } from '../world/tree/standin';
import { windStrand } from '../world/lights/strand';
import { buildStandInBulbs, setColours, type StandInBulbs } from '../world/lights/standin';
import { roomPlan } from '../world/rooms/plan';
import { buildStandInRoom, type StandInRoom } from '../world/rooms/standin';
import type { AppScene, StillCamera } from './scene';

export const BLOCKOUT_STANDINS = ['tree', 'bulbs', 'room'] as const;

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
  species: string;
  heightFt: number;
  room: string;
}

export interface BlockoutScene extends AppScene {
  counts: BlockoutCounts;
  design: Design;
  setDesign(design: Design): void;
}

/** How bright the unlit room is drawn for a lamp setting from 0 to 100. Never fully dark. */
export function roomLevel(lamps: number): number {
  const share = Math.min(1, Math.max(0, lamps / 100));
  return 0.12 + 0.88 * Math.pow(share, 1.4);
}

/** Bulbs the scene draws for a design. The Aluminum 1965 tree carries no strand (kit/02-SUBJECT.md): the colour wheel lights it. */
export function bulbsDrawn(design: Design): number {
  return design.species === 'aluminum' ? 0 : design.lights;
}

export function createBlockout(config: Config, first: Design): BlockoutScene {
  const scene = new THREE.Scene();
  scene.name = 'blockout (stand-in)';
  scene.background = new THREE.Color(0x050608);
  const camera = new THREE.PerspectiveCamera(verticalFovDeg(FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT), FIRST_VIEW_ASPECT, 0.05, 60);

  // A tree is grown once for its species and height, then kept.
  const grown = new Map<string, GrownTree>();
  const treeFor = (species: string, heightFt: number): GrownTree => {
    const key = `${species}:${heightFt}`;
    let tree = grown.get(key);
    if (!tree) {
      tree = growTree(species, heightFt, config.seed);
      grown.set(key, tree);
    }
    return tree;
  };

  let design = first;
  let tree: GrownTree = treeFor(design.species, design.heightFt);
  let treeMesh: StandInTree | null = null;
  let bulbs: StandInBulbs | null = null;
  let room: StandInRoom | null = null;
  let treeKey = '';
  let bulbKey = '';
  let roomKey = '';
  let time = 0;
  const target = new THREE.Vector3();
  let focus = 4;

  const counts: BlockoutCounts = { triangles: 0, meshes: 0, limbs: 0, twigs: 0, hangs: 0, bulbs: 0, ornaments: 0, species: '', heightFt: 0, room: '' };

  const light = (): void => {
    const level = roomLevel(design.lamps);
    room?.setLevel(level);
    room?.setSwitches(design.switches);
    // The unlit tree takes the room's level, a little more while its own bulbs are on, and what the room's
    // fire, stove or colour wheel throws on it while that switch is on.
    const lift = roomPlan(design.room).treeLift;
    const thrown = (design.switches[0] ? lift[0] : 0) + (design.switches[1] ? lift[1] : 0);
    treeMesh?.setLevel(Math.min(1, level * 0.9 + (bulbs && bulbs.count > 0 ? 0.22 : 0.04) + thrown));
    bulbs?.setTime(time, design.motion);
  };

  const build = (): void => {
    const nextTree = `${design.species}:${design.heightFt}`;
    if (nextTree !== treeKey) {
      if (treeMesh) {
        scene.remove(treeMesh.group);
        treeMesh.dispose();
      }
      tree = treeFor(design.species, design.heightFt);
      treeMesh = buildStandInTree(tree);
      scene.add(treeMesh.group);
      treeKey = nextTree;
    }
    const drawn = bulbsDrawn(design);
    const nextBulbs = `${treeKey}:${drawn}:${design.bulb}:${design.lightColour}:${design.customLight}`;
    if (nextBulbs !== bulbKey) {
      if (bulbs) {
        scene.remove(bulbs.mesh);
        bulbs.dispose();
        bulbs = null;
      }
      if (drawn > 0) {
        bulbs = buildStandInBulbs(windStrand(tree, drawn, config.seed), design.bulb, setColours(design.lightColour, design.customLight));
        scene.add(bulbs.mesh);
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
    light();
    counts.triangles = (treeMesh?.triangles ?? 0) + (bulbs?.triangles ?? 0) + (room?.triangles ?? 0);
    counts.meshes = 2 + (bulbs ? 1 : 0) + (room?.group.children.length ?? 0);
    counts.limbs = tree.limbCount;
    counts.twigs = tree.twigCount;
    counts.hangs = tree.hangCount;
    counts.bulbs = bulbs?.count ?? 0;
    counts.ornaments = 0;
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
    setTime(t: number) {
      time = t;
      const fc = api.fixedCamera ?? firstViewCamera(tree.height);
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
    },
  };
  build();
  api.setTime(0);
  return api;
}
