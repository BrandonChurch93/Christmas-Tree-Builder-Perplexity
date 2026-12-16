// The real gifts (B1, S1e) as the scene holds them: the boxes in their paper in one call, the ribbons and bows in
// another, each at one of three shapes picked by how wide a gift is in the picture, lit by the room's lamps and the
// tree's bulbs (./light.ts). They stand where the packing rule put them (packGifts in ./standin.ts); when a real
// skirt lies under the same tree they stand on its cloth and tell it their footprints, so it lies flat under them
// and takes their shade, and lays the shade of any that stands past it on the room's floor; where no real cloth
// lies they lay it there themselves, on a sheet of their own (./floorShade.ts). They stand behind the gifts' builder (buildGifts in ./build.ts).
import * as THREE from 'three';
import { floorShadeGeometry, floorShadeLent, floorShadeShape } from './floorShade';
import { boxShape } from './giftBox';
import { bowShape } from './giftBow';
import { paperLent, paperOf, paperSheet } from './giftPaper';
import { ribbonLent, ribbonShape } from './giftRibbon';
import type { LevelName } from '../../core/config';
import { contactUniforms, nearestShape, pickShape, trimLight } from './light';
import { skirtUnder } from './realSkirt';
import type { PackedGift } from './packing';
import type { Gift, StandInPart } from './standin';
import { boxWarm, trimSettings } from './trimSettings';

/** The real gifts: a part of the scene as their stand-in is. */
export interface RealGifts extends StandInPart {
  count: number;
  /** Triangles of each of the three shapes, the nearest first. */
  readonly shapes: readonly [number, number, number];
  /** Which shape the last picture drew: 0 the nearest. */
  readonly drawn: number;
  /** The tree's turn as drawn now, in radians about the up axis (row 106). Once told, the scene is not searched for it. */
  setTurn?(turn: number): void;
  /** The quality level, as the room is told it (row 106): the finest shape drawn follows it, whole inside the call. */
  setQuality?(level: LevelName): void;
  /** The room's lamps and its fire apart (row 106): the fire's side stays lit while the lamps are low. */
  setRoomLight?(light: { lamps: number; fire: number }): void;
}

/** One list of corners with a number of values each, to be joined with others. */
type Lists = Record<string, { size: number; parts: Float32Array[] }>;

interface Joined {
  geometry: THREE.BufferGeometry;
  ranges: [number, number][];
}

/** Joins the pieces of the three shapes into one geometry, and says where each shape's corners are named. */
function join(shapes: { lists: Lists; index: Uint32Array[] }[]): Joined {
  const names = Object.keys(shapes[0]!.lists);
  const count = (s: { lists: Lists }): number => s.lists.position!.parts.reduce((sum, p) => sum + p.length / 3, 0);
  const corners = shapes.reduce((sum, s) => sum + count(s), 0);
  const index = new Uint32Array(shapes.reduce((sum, s) => sum + s.index.reduce((n, i) => n + i.length, 0), 0));
  const geometry = new THREE.BufferGeometry();
  for (const name of names) {
    const size = shapes[0]!.lists[name]!.size;
    const all = new Float32Array(corners * size);
    let at = 0;
    for (const s of shapes) {
      for (const p of s.lists[name]!.parts) {
        all.set(p, at);
        at += p.length;
      }
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  const ranges: [number, number][] = [];
  let corner = 0;
  let at = 0;
  for (const s of shapes) {
    const start = at;
    s.index.forEach((list, i) => {
      for (let k = 0; k < list.length; k += 1) index[at + k] = list[k]! + corner;
      at += list.length;
      corner += s.lists.position!.parts[i]!.length / 3;
    });
    ranges.push([start, at - start]);
  }
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  return { geometry, ranges };
}

const LEVELS = [0, 1, 2] as const;

/**
 * Builds the real gifts for a tree. `tree` is the tree as the scene grew it, whose bulbs and shade light them;
 * `paper` is the pair the visitor chose: the paper's colour, then the ribbon's.
 */
export function buildRealGifts(tree: object, gifts: readonly Gift[], paper: readonly [THREE.ColorRepresentation, THREE.ColorRepresentation]): RealGifts {
  const G = trimSettings.gifts;
  const group = new THREE.Group();
  group.name = 'gifts';
  group.userData = { part: 'gifts', gifts: gifts.length, real: true };
  const skirt = skirtUnder(tree);
  const cloth = skirt ? trimSettings.skirt.thick : 0;
  // A gift of the real packing may stand on another (./packing.ts): its foot is that one's top, and the one
  // under it carries no bow. Only the gifts on the floor press the cloth and lay shade on the floor.
  const footOf = (g: PackedGift): number => (g.foot! > 0 ? g.foot! : cloth);
  // With none stacked the list goes on as it came, so that the cloth knows the scene's own list.
  const stacked = gifts.some((g: PackedGift) => g.foot! > 0);
  const standing = stacked ? gifts.filter((g: PackedGift) => !(g.foot! > 0)) : gifts;
  if (gifts.length === 0) {
    return { group, count: 0, meshes: 0, triangles: 0, shapes: [0, 0, 0], drawn: 0, setLevel() {}, dispose() {} };
  }

  const boxes = join(
    LEVELS.map((level) => {
      const lists: Lists = { position: { size: 3, parts: [] }, normal: { size: 3, parts: [] }, sheet: { size: 3, parts: [] }, paper: { size: 4, parts: [] } };
      const index: Uint32Array[] = [];
      gifts.forEach((g, i) => {
        const s = boxShape(g, level, footOf(g));
        lists.position!.parts.push(s.positions);
        lists.normal!.parts.push(s.normals);
        lists.sheet!.parts.push(s.sheet);
        lists.paper!.parts.push(paperSheet(g, i, s));
        index.push(s.index);
      });
      return { lists, index };
    }),
  );
  const bands = join(
    LEVELS.map((level) => {
      const lists: Lists = { position: { size: 3, parts: [] }, normal: { size: 3, parts: [] }, thread: { size: 3, parts: [] }, band: { size: 4, parts: [] } };
      const index: Uint32Array[] = [];
      gifts.forEach((g, i) => {
        for (const s of (g as PackedGift).carries ? [ribbonShape(g, i, level, footOf(g))] : [ribbonShape(g, i, level, footOf(g)), bowShape(g, i, level, footOf(g))]) {
          lists.position!.parts.push(s.positions);
          lists.normal!.parts.push(s.normals);
          lists.thread!.parts.push(s.threads);
          lists.band!.parts.push(s.band);
          index.push(s.index);
        }
      });
      return { lists, index };
    }),
  );

  const light = trimLight(tree);
  // Every gift lays its shade on the faces of the others, the stacked ones too.
  const between = contactUniforms();
  between.set(gifts);
  // The paper and the ribbon are kept from one set of gifts to the next (./kept.ts).
  // The trial of decision (773), point 3 (b), while its word is on: the first gift that carries another wears a
  // warmer paper. With the word off, or where none carries another, the paper is lent as it was.
  const warmAt = boxWarm() ? gifts.findIndex((g: PackedGift) => g.carries === true) : -1;
  const wrap = paperLent(light, paper[0], between.uniforms, warmAt >= 0 ? paperOf(gifts[warmAt]!, warmAt).tone : undefined);
  const satin = ribbonLent(light, paper[1], between.uniforms);
  const made: { mesh: THREE.Mesh; joined: Joined }[] = [
    { mesh: new THREE.Mesh(boxes.geometry, wrap.material), joined: boxes },
    { mesh: new THREE.Mesh(bands.geometry, satin.material), joined: bands },
  ];
  made[0]!.mesh.name = 'gift boxes';
  made[1]!.mesh.name = 'gift ribbons and bows';

  let drawn = 0;
  let nearest: 0 | 1 | 2 = 0;
  const show = (shape: number): void => {
    drawn = shape;
    for (const { joined } of made) joined.geometry.setDrawRange(joined.ranges[shape]![0], joined.ranges[shape]![1]);
  };
  const centre = new THREE.Vector3();
  for (const { mesh, joined } of made) {
    mesh.userData = { part: 'gifts', real: true };
    // The gifts stand in a ring wider than any one of them: the whole ring is in the picture or its sphere says not.
    mesh.onBeforeRender = (r, scene, camera) => {
      light.before(scene);
      // The shape by a gift's width in this picture, read at the foot of the tree the gifts stand round.
      drawn = pickShape(r as THREE.WebGLRenderer, camera, centre.setFromMatrixPosition(mesh.matrixWorld), 0.2, G.shapeFrom, nearest);
      const [start, count] = joined.ranges[drawn]!;
      joined.geometry.setDrawRange(start, count);
    };
    joined.geometry.setDrawRange(joined.ranges[0]![0], joined.ranges[0]![1]);
    group.add(mesh);
  }

  // The shade on the room's floor: the cloth lays it when a real cloth lies there, the gifts themselves when none does.
  const floor = floorShadeShape(skirt ? [] : standing, null);
  const shadeGeometry = floor.triangles > 0 ? floorShadeGeometry(floor) : null;
  const shade = shadeGeometry ? floorShadeLent() : null;
  if (shadeGeometry && shade) {
    const sheet = new THREE.Mesh(shadeGeometry, shade.material);
    sheet.name = 'gift shade on the floor';
    sheet.userData = { part: 'gifts', real: true };
    group.add(sheet);
  }

  const shapes = LEVELS.map((level) => (boxes.ranges[level]![1] + bands.ranges[level]![1]) / 3 + floor.triangles) as [number, number, number];
  skirt?.setGifts(standing);
  return {
    group,
    count: gifts.length,
    meshes: shadeGeometry ? 3 : 2,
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
    setQuality(level) {
      nearest = nearestShape(level);
      if (drawn < nearest) show(nearest);
    },
    dispose() {
      // The cloth forgets these gifts unless others were told to it since.
      if (skirt && skirt.gifts === standing && skirtUnder(tree) === skirt) skirt.setGifts([]);
      boxes.geometry.dispose();
      bands.geometry.dispose();
      wrap.free();
      satin.free();
      shadeGeometry?.dispose();
      shade?.free();
      light.dispose();
    },
  };
}
