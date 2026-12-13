// STAND-IN. A room drawn as grey boxes at the right size with the right openings (kit/08-BUILD-ORDER.md, Phase 2).
// No materials, no baked light, no fire, no snow. It is unlit: no light in the scene reaches it. So that its
// corners still read, each face of a box carries a fixed shade by the way it looks (up brightest, down darkest).
// The real sets replace these meshes in Phases 3 and 4.
import * as THREE from 'three';
import { piecesOf, turnGroup } from './pieces';
import { fromTrunk, ROOM_SIZE, WALL_THICKNESS, wallPieces, type RoomPlan } from './plan';
import { buildLivingRoom, NO_ROOM_LIGHT, type RoomLight } from './living';
import { lampsLevel, realRoomOn } from './roomSettings';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'room-glow', 'room-living', 'room-fire', 'window-snow', 'light-layers', 'room-cabin', 'room-studio',
  'colour-wheel', 'room-switches',
] as const;

export interface StandInRoom {
  group: THREE.Group;
  triangles: number;
  /** Shows or hides what the room's two switches control. */
  setSwitches(switches: readonly [boolean, boolean]): void;
  /** How bright the unlit surfaces are drawn: 1 is their own colour, 0 is dark. What glows is left alone. */
  setLevel(level: number): void;
  /** The app clock in seconds. The real room's fire wavers and its snow falls by it; the stand-in has nothing that moves. */
  setTime(seconds: number): void;
  /**
   * The tree's glow on the room. Strength 1 is the tree's whole strand at its steady glow, 0 is no strand lit. The
   * colour is linear; the caller may hand the same object every frame, so it is copied and never kept.
   * The lamps going out do not change it: with the lights out the strand glows on. The stand-in takes no light.
   */
  setTreeGlow(strength: number, colour: THREE.Color): void;
  /** The lamps as the visitor's slider gives them, 0 to 1. The same as setLevel with the level that share stands for. */
  setLamps(share: number): void;
  /**
   * Every piece of the room that carries a name of the plan (a wall, a box, an opening's view): the one piece, a list
   * where a wall cut round an opening is several pieces of one name, or null where the room has no such piece.
   */
  piece(name: string): THREE.Object3D | THREE.Object3D[] | null;
  /**
   * Settles when the room has everything it draws with (the real room's baked light). The stand-in loads nothing
   * and is ready at once. A scene that waits for it draws the same first frame on every load. It resolves with
   * a word on the baked light (RoomLight in ./living.ts: sheets asked for, come, failed) and never rejects; the
   * stand-in asks for none.
   */
  ready(): Promise<RoomLight>;
  dispose(): void;
}

export function buildStandInRoom(plan: RoomPlan): StandInRoom {
  // The real room takes the stand-in's place while its switch is on (?look=room). Off, the default, nothing changes.
  if (plan.id === 'living' && realRoomOn()) return buildLivingRoom(plan);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  // The box's faces come in the order +x, -x, +y, -y, +z, -z, four corners each.
  const shades = [0.8, 0.68, 1, 0.5, 0.9, 0.6];
  const shade = new Float32Array(24 * 3);
  shades.forEach((v, face) => shade.fill(v, face * 12, face * 12 + 12));
  unit.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const materials: THREE.Material[] = [];
  const surfaces: { material: THREE.MeshBasicMaterial; colour: THREE.Color }[] = [];
  const group = new THREE.Group();
  group.name = `room ${plan.id} (stand-in)`;
  group.userData = { standIn: true, part: 'room', room: plan.id };
  turnGroup(group, plan);
  const switched: { mesh: THREE.Mesh; on: 0 | 1 }[] = [];
  let triangles = 0;

  const box = (name: string, size: readonly number[], at: [number, number, number], material: THREE.Material): THREE.Mesh => {
    const mesh = new THREE.Mesh(unit, material);
    mesh.name = `${name} (stand-in)`;
    mesh.scale.set(size[0]!, size[1]!, size[2]!);
    mesh.position.set(...fromTrunk(plan, at));
    group.add(mesh);
    triangles += 12;
    return mesh;
  };
  const lit = (colour: number): THREE.Material => {
    const m = new THREE.MeshBasicMaterial({ color: colour, vertexColors: true });
    materials.push(m);
    surfaces.push({ material: m, colour: new THREE.Color(colour) });
    return m;
  };
  const glowing = (colour: number, times: number): THREE.Material => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(times), vertexColors: true });
    materials.push(m);
    return m;
  };

  const wall = lit(plan.walls);
  const floor = lit(plan.floor);
  const ceiling = lit(plan.ceiling);
  for (const p of wallPieces(plan)) box(p.name, p.size, p.at, p.name === 'floor' ? floor : p.name === 'ceiling' ? ceiling : wall);

  // What is seen through an opening: a plain pane of colour a little way outside the wall.
  const { width } = ROOM_SIZE;
  for (const o of plan.openings) {
    const pane = glowing(o.view, 1);
    const y = (o.sill + o.head) / 2;
    const mid = (o.from + o.to) / 2;
    const out = WALL_THICKNESS + 0.3;
    if (o.wall === 'back') box(`${o.name} view`, [o.to - o.from + 0.6, o.head - o.sill + 0.6, 0.02], [mid, y, -out], pane);
    else box(`${o.name} view`, [0.02, o.head - o.sill + 0.6, o.to - o.from + 0.6], [o.wall === 'left' ? -out : width + out, y, mid], pane);
  }

  for (const b of plan.boxes) {
    const mesh = box(b.name, b.size, b.at, b.glow ? glowing(b.colour, b.glow) : lit(b.colour));
    if (b.onSwitch !== undefined) switched.push({ mesh, on: b.onSwitch });
  }

  const setLevel = (level: number): void => {
    for (const s of surfaces) s.material.color.copy(s.colour).multiplyScalar(level);
  };
  return {
    group,
    triangles,
    setSwitches(switches) {
      for (const s of switched) s.mesh.visible = switches[s.on];
    },
    setLevel,
    setTime() {},
    setTreeGlow() {},
    setLamps(share) {
      setLevel(lampsLevel(share));
    },
    piece(name) {
      return piecesOf(group, name);
    },
    ready() {
      return Promise.resolve(NO_ROOM_LIGHT);
    },
    dispose() {
      unit.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
