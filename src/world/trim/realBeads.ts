// The crystal beads as they are built: one mesh, a link an instance (./beadShape.ts), in glass made by rule
// (./beadGlass.ts), on the pieces the stand-in lays, in their order and their count. The group stands at the
// tree's foot and turns with the tree, as the stand-in's does.
import * as THREE from 'three';
import type { LevelName } from '../../core/config';
import { restsAhead } from './beadAhead';
import { beadGlass } from './beadGlass';
import { laidAsked, restedBeads } from './beadRest';
import { beadLinks, drawnRange, type DrawnFrom, linkShape } from './beadShape';
import { nearestShape, pickShape, trimLight } from './light';
import { garlandPiece, layNamedGarland, type StandInPart } from './standin';
import { trimSettings } from './trimSettings';

export interface RealBeads extends StandInPart {
  /** The laid pieces, a bead on each: the number the stand-in counts. */
  count: number;
  /** How many of them are big beads and how many small. */
  big: number;
  small: number;
  /** The links drawn: an instance each. */
  links: number;
  /**
   * How the beads rest off the laid pieces (./beadRest.ts): the most a bead stands off, in metres, how many stand
   * off, the big beads a shoot's middle line ran inside on the laid pieces and those it still runs inside.
   */
  rest: { most: number; moved: number; were: number; inside: number; rests: number; held: number; sag: number };
  /** The triangles of the whole garland at each of the three shapes, and which is drawn now. */
  shapes: readonly [number, number, number];
  readonly drawn: 0 | 1 | 2;
  /** The tree's turn as drawn now, in radians about the up axis (row 106). Once told, the scene is not searched for it. */
  setTurn(turn: number): void;
  /**
   * The share of the garland's length that is drawn, 0 to 1, and the end it is drawn from: 'top' (the garland's
   * shot draws it from the top down) where none is named, or 'foot'. Never called, the garland is whole. The share
   * is one number for every draw of a frame, the mirror pictures among them.
   */
  setDrawn(share: number, from?: DrawnFrom): void;
  /** The share and the end last told: 1 and 'top' until setDrawn is called. */
  readonly share: number;
  readonly from: DrawnFrom;
  /** The room's light apart from the tree's (row 106): the fire's lamp is kept up while the fire burns. */
  setRoomLight(light: { lamps: number; fire: number }): void;
  /** The quality level, as the room is told it (row 106): the finest shape drawn follows it, whole inside the call. */
  setQuality(level: LevelName): void;
}

const LEVELS = [0, 1, 2] as const;

/** Builds the crystal beads for a tree. `tree` is the tree as the scene grew it, whose bulbs light the glass. */
export function buildRealBeads(tree: Parameters<typeof layNamedGarland>[0], garland: string, drape: string, rows: number): RealBeads {
  const B = trimSettings.beads;
  const group = new THREE.Group();
  group.name = 'garland';
  group.userData = { part: 'garland', garland, drape, rows, real: true };

  const piece = garlandPiece(garland);
  const step = piece.size[0] + piece.gap;
  // The beads rest off the tree's shoots where a laid piece lies on one; an outline alone has no shoots. Swag's
  // beads stand on a string of their own (restedBeads), so the pieces are read from the answer, not from the laying.
  const { rest, run } = restedBeads(tree, laidAsked(tree, garland, drape, rows), step);
  // The rests a next change of the drape or the rows would ask for are made ahead from here (./beadAhead.ts).
  restsAhead(tree, garland, drape, rows);
  const links = beadLinks(run, step, drape, rest.moved > 0 ? rest.places : null);

  // The three shapes in one geometry: the same corners' lists end to end, a range of the index each.
  const made = LEVELS.map((level) => linkShape(level));
  const corners = made.reduce((n, s) => n + s.positions.length / 3, 0);
  const geometry = new THREE.InstancedBufferGeometry();
  const lay = (name: string, size: number, pick: (s: (typeof made)[number]) => Float32Array): void => {
    const all = new Float32Array(corners * size);
    let at = 0;
    for (const s of made) {
      all.set(pick(s), at);
      at += pick(s).length;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(all, size));
  };
  lay('position', 3, (s) => s.positions);
  lay('normal', 3, (s) => s.normals);
  lay('part', 1, (s) => s.part);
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
  geometry.setAttribute('link', new THREE.InstancedBufferAttribute(links.link, 4));
  geometry.setAttribute('bead', new THREE.InstancedBufferAttribute(links.bead, 2));
  geometry.instanceCount = links.count;

  const light = trimLight(tree);
  const glass = beadGlass(light);
  const mesh = new THREE.InstancedMesh(geometry, glass.material, links.count);
  mesh.name = `garland ${garland}`;
  mesh.userData = { part: 'garland', real: true };
  mesh.instanceMatrix.array.set(links.matrices);
  mesh.instanceMatrix.needsUpdate = true;
  // The garland goes all round the tree: it is in every picture the tree is in.
  mesh.frustumCulled = false;
  // The glass is laid over the picture: after everything else that is laid over it (the bulbs' glow), so that what
  // stands behind a bead is in the picture before the bead is.
  mesh.renderOrder = 1;
  let drawn: 0 | 1 | 2 = 0;
  let nearest: 0 | 1 | 2 = 0;
  let share = 1;
  let from: DrawnFrom = 'top';
  const centre = new THREE.Vector3();
  const middle = tree.height / 2;
  mesh.onBeforeRender = (r, scene, camera) => {
    light.before(scene);
    // The shape by a big bead's width in this picture, read at the middle of the tree.
    centre.setFromMatrixPosition(mesh.matrixWorld);
    centre.y += middle;
    drawn = pickShape(r as THREE.WebGLRenderer, camera, centre, B.big, B.shapeFrom, nearest);
    geometry.setDrawRange(ranges[drawn]![0], ranges[drawn]![1]);
    glass.setShape(drawn);
    // The far view's rule goes by a bead's size on the screen: a picture a glass ball mirrors is not the screen.
    glass.setOwn(!((r as THREE.WebGLRenderer).getRenderTarget() as { isWebGLCubeRenderTarget?: boolean } | null)?.isWebGLCubeRenderTarget);
  };
  geometry.setDrawRange(ranges[0]![0], ranges[0]![1]);
  group.add(mesh);

  const shapes = made.map((s) => s.triangles * links.count) as [number, number, number];
  return {
    group,
    meshes: 1,
    count: run.count,
    big: links.big,
    small: links.small,
    links: links.count,
    rest: { most: rest.most, moved: rest.moved, were: rest.were, inside: rest.inside, rests: rest.rests, held: rest.held, sag: rest.sag },
    shapes,
    get triangles() {
      return shapes[drawn]!;
    },
    get drawn() {
      return drawn;
    },
    setLevel(level) {
      light.setLevel(level);
    },
    setTurn(turn) {
      light.setTurn(turn);
    },
    setRoomLight(room) {
      light.setRoomLight(room);
    },
    setDrawn(to, end = 'top') {
      share = Number.isFinite(to) ? Math.min(1, Math.max(0, to)) : 1;
      from = end === 'foot' ? 'foot' : 'top';
      const range = drawnRange(share, from);
      glass.drawn.set(range[0], range[1]);
    },
    get share() {
      return share;
    },
    get from() {
      return from;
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
      glass.free();
      light.dispose();
    },
  };
}
