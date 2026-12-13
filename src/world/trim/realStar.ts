// The gold star as it is built: one mesh of brass (./starShape.ts, ./starMetal.ts) seated on the fir's leader by
// its cone sleeve. The group stands at the tree's foot, as the stand-in's does, so the scene moves it the same way.
import * as THREE from 'three';
import { topperSeat } from '../tree/build';
import type { LevelName } from '../../core/config';
import { nearestShape, pickShape, trimLight } from './light';
import { starMetal } from './starMetal';
import { starOf, starShape } from './starShape';
import type { StandInPart } from './standin';
import { trimSettings } from './trimSettings';

export interface RealStar extends StandInPart {
  /** The triangles of each of the three shapes, and which is drawn now. */
  shapes: readonly [number, number, number];
  readonly drawn: 0 | 1 | 2;
  /** The glow's share (row 106's fifth name): 0 off, 1 on the page, 1 x (1 + burst) in the film. */
  setGlow(share: number): void;
  /** The tree's turn as drawn now, in radians about the up axis (row 106). Once told, the scene is not searched for it. */
  setTurn(turn: number): void;
  /** The quality level, as the room is told it (row 106): the finest shape drawn follows it, whole inside the call. */
  setQuality(level: LevelName): void;
}

/** The tree a star is seated on: its height, and what the tree's door reads of it when the scene grew it. */
export type StarTree = { height: number; species?: string; highest?: number };

/**
 * How high the star's own zero stands on a tree (row 118). On the real fir the sleeve's foot stands at the height
 * the tree's door hands (topperSeat of src/world/tree/build.ts: over the strand's last turn and its last bulb).
 * On every other tree, and on one of which only the height is known, the door hands nothing and the star keeps
 * its own seat: the sleeve's foot `sleeve.seat` of the star's height under the leader's tip.
 */
function starLift(tree: StarTree, sleeveFoot: number): number {
  const { species, highest } = tree;
  const seat = species === undefined || highest === undefined ? null : topperSeat({ species: species as Parameters<typeof topperSeat>[0]['species'], height: tree.height, highest });
  return seat === null ? tree.height : seat - sleeveFoot;
}

/** Where the real star stands on a tree: the sleeve's foot, the top tip, across the side tips and front to back. */
export function realStarBox(tree: StarTree, size: string): { bottom: number; top: number; width: number; depth: number } {
  const m = starOf(size);
  const lift = starLift(tree, m.sleeveFoot);
  return { bottom: lift + m.sleeveFoot, top: lift + m.top, width: m.width, depth: m.depth };
}

const LEVELS = [0, 1, 2] as const;
const NAMES = ['ridge', 'valley', 'rim'] as const;

/** Builds the gold star for a tree. `tree` is the tree as the scene grew it, whose bulbs light the brass. */
export function buildRealStar(tree: StarTree, topper: string, size: string): RealStar {
  const S = trimSettings.star;
  const m = starOf(size);
  const group = new THREE.Group();
  group.name = 'topper';
  group.userData = { part: 'topper', topper, size, real: true };

  // The three shapes in one geometry: the same corners' lists end to end, a range of the index each.
  const made = LEVELS.map((level) => starShape(size, level));
  const corners = made.reduce((n, s) => n + s.positions.length / 3, 0);
  const geometry = new THREE.BufferGeometry();
  const lay = (name: string, size_: number, pick: (s: (typeof made)[number]) => Float32Array): void => {
    const all = new Float32Array(corners * size_);
    let at = 0;
    for (const s of made) {
      all.set(pick(s), at);
      at += pick(s).length;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(all, size_));
  };
  lay('position', 3, (s) => s.positions);
  lay('normal', 3, (s) => s.normals);
  for (const name of NAMES) lay(name, 4, (s) => s[name]);
  lay('brush', 3, (s) => s.brush);
  lay('piece', 1, (s) => s.piece);
  const index = new Uint32Array(made.reduce((n, s) => n + s.index.length, 0));
  const ranges: [number, number][] = [];
  let at = 0;
  let first = 0;
  for (const s of made) {
    for (let k = 0; k < s.index.length; k += 1) index[at + k] = s.index[k]! + first;
    ranges.push([at, s.index.length]);
    at += s.index.length;
    first += s.positions.length / 3;
  }
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();

  const light = trimLight(tree);
  const metal = starMetal(light, m.tall, m.centre);
  const mesh = new THREE.Mesh(geometry, metal.material);
  mesh.name = `topper ${topper}`;
  mesh.userData = { part: 'topper', real: true };
  mesh.position.y = starLift(tree, m.sleeveFoot);
  let drawn: 0 | 1 | 2 = 0;
  let nearest: 0 | 1 | 2 = 0;
  const centre = new THREE.Vector3();
  mesh.onBeforeRender = (r, scene, camera) => {
    light.before(scene);
    // The shape by the star's height in this picture.
    centre.setFromMatrixPosition(mesh.matrixWorld);
    centre.y += m.centre;
    drawn = pickShape(r as THREE.WebGLRenderer, camera, centre, m.tall, S.shapeFrom, nearest);
    geometry.setDrawRange(ranges[drawn]![0], ranges[drawn]![1]);
  };
  geometry.setDrawRange(ranges[0]![0], ranges[0]![1]);
  group.add(mesh);

  const shapes = made.map((s) => s.triangles) as [number, number, number];
  return {
    group,
    meshes: 1,
    shapes,
    get triangles() {
      return shapes[drawn]!;
    },
    get drawn() {
      return drawn;
    },
    setLevel(level) {
      metal.setLevel(level);
    },
    setGlow(share) {
      metal.setGlow(share);
    },
    setTurn(turn) {
      light.setTurn(turn);
    },
    setQuality(level) {
      nearest = nearestShape(level);
      if (drawn < nearest) {
        drawn = nearest;
        geometry.setDrawRange(ranges[drawn]![0], ranges[drawn]![1]);
      }
    },
    dispose() {
      geometry.dispose();
      metal.material.dispose();
      light.dispose();
    },
  };
}
