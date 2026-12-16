// The study of one glass ball alone, to be set beside the studio pictures of the finishes (references/approved O1
// and O1g): the ball with its cap and loop and no hook, in a grey room with one soft lamp upper left and a strip
// to the right, as those pictures are lit. Opened with ?scene=study&study=ball.<colour as RRGGBB>.<size>.
// The lamps are plain bright sheets: the ball shows them because it shows the room (./balls.ts), and nothing else
// is lit by them.
// And the study of one ornament alone, the door of kit/REQUESTS.md row 99 (./door.ts): a studio of its own, of the
// kind O1's and O1g's balls show, which the ball shows and the lens does not see; behind the ornament the lens sees
// the plain ground the address names, in the very colour named (./ground.ts).
import * as THREE from 'three';
import { acos, cos, exp, hypot, sin, tan } from '../../core/exact';
import { rawConfig } from '../../core/config';
import { buildRealBalls, capWidth, glassHalf, isDrop, isQuilted, isRibbed, type RealBalls } from './balls';
import { doorAnswer, doorAsk, doorLean, doorSeed, doorTilt, type DoorAnswer, type DoorCatalogue } from './door';
import { hexDisplay, sceneFor } from './ground';
import { ornamentSettings } from './ornamentSettings';
import { boxSpace } from './roomSpace';
import { ORNAMENT_WIDTH } from './standin';

/** The shape the study scene of src/world/study/scene.ts hands the page. */
export interface BallStudy {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  counts: { triangles: number };
  standIns: readonly string[];
  fixedCamera: { position: [number, number, number]; target: [number, number, number]; fov: number; aperture: number; focus?: number } | null;
  setTime(seconds: number): void;
  lens(): { aperture: number; focus: number };
  /** True where the picture is finished straight: no glow, no vignette, no grain (src/core/renderer.ts). */
  straight?: boolean;
  dispose(): void;
}

/**
 * The studio a ball shows: a wide round of soft tones with the grey paper behind the ball where the lens looks, one
 * soft lamp upper left and a strip to the right. On a layer of its own where one is named, so a lens that looks at
 * the first layer alone does not see it.
 */
function buildStudio(scene: THREE.Scene, disposables: { dispose(): void }[], layer = 0): void {
  const U = ornamentSettings.study;
  const sheet = (name: string, size: readonly [number, number], at: readonly [number, number, number], light: readonly [number, number, number]): void => {
    const geometry = new THREE.PlaneGeometry(size[0], size[1]);
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.setRGB(light[0], light[1], light[2]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(at[0], at[1], at[2]);
    mesh.lookAt(0, 0, 0);
    mesh.layers.set(layer);
    scene.add(mesh);
    disposables.push(geometry, material);
  };
  // The studio the ball shows: a wide round of soft tones, and the grey paper behind the ball where the lens looks.
  {
    const R = U.room;
    const geometry = new THREE.SphereGeometry(R.far, 96, 48);
    const at = geometry.getAttribute('position');
    const tones = new Float32Array(at.count * 3);
    const soft = (a: number, b: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const deg = Math.PI / 180;
    for (let i = 0; i < at.count; i += 1) {
      const y = at.getY(i) / R.far;
      const z = at.getZ(i) / R.far;
      const up = soft(0.05, 0.85, y);
      const down = soft(0.05, 0.85, -y);
      // Degrees off the lens's own line (the lens stands at +z) and off the line behind the ball (-z).
      const offLens = acos(Math.min(1, Math.max(-1, z))) / deg;
      const dark = 1 - (1 - R.lensKeeps) * (1 - soft(R.lensWide * 0.5, R.lensWide, offLens));
      const paper = 1 - soft(R.paperFrom * 0.6, R.paperFrom, 180 - offLens);
      for (let k = 0; k < 3; k += 1) {
        const tone = (R.level[k]! + (R.over[k]! - R.level[k]!) * up + (R.under[k]! - R.level[k]!) * down) * dark;
        tones[i * 3 + k] = U.grey[k]! + (tone - U.grey[k]!) * (1 - paper);
      }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    const material = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true });
    const round = new THREE.Mesh(geometry, material);
    round.name = 'study round';
    round.layers.set(layer);
    scene.add(round);
    disposables.push(geometry, material);
  }
  sheet('study lamp', U.lamp.size, U.lamp.at, U.lamp.light);
  sheet('study strip', U.strip.size, U.strip.at, U.strip.light);
}

/** The door's studio as it stands in a scene: its parts, and the two things of it that follow the door's words. */
interface DoorStudio {
  /** The paper behind the ball takes the ground's colour, as the scene holds it. */
  setPaper(colour: THREE.Color): void;
  /** The lens's stand goes where the lens stands. */
  setLens(at: readonly [number, number, number]): void;
}

/**
 * The door's studio (ornamentSettings.doorStudio): a dark room, three large soft lamps about the ball, a floor lit
 * most under the ball, the lens on its stand before a dark wall with a darker doorway, and the ground's paper
 * behind the ball. Plain bright sheets with their tones at their corners: the ball shows them because it shows
 * the room (./balls.ts), nothing is lit by them, and on the studio's layer the lens does not see them.
 */
function buildDoorStudio(scene: THREE.Scene, disposables: { dispose(): void }[], layer: number): DoorStudio {
  const U = ornamentSettings.doorStudio;
  type V = readonly [number, number, number];
  const soft = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.layers.set(layer);
    scene.add(mesh);
    disposables.push(geometry, material);
    return mesh;
  };
  /** A flat sheet about `at`, half its width along `across` and half its height along `up`, its tone told at every corner of its squares by where that corner stands (-1 to 1 each way, and in the room). */
  const sheet = (name: string, at: V, across: V, up: V, squares: readonly [number, number], tone: (u: number, v: number, x: number, y: number, z: number) => V): THREE.Mesh => {
    const [nu, nv] = squares;
    const places = new Float32Array((nu + 1) * (nv + 1) * 3);
    const tones = new Float32Array((nu + 1) * (nv + 1) * 3);
    const index: number[] = [];
    for (let j = 0; j <= nv; j += 1) {
      for (let i = 0; i <= nu; i += 1) {
        const u = (i / nu) * 2 - 1;
        const v = (j / nv) * 2 - 1;
        const k = (j * (nu + 1) + i) * 3;
        for (let c = 0; c < 3; c += 1) places[k + c] = at[c]! + across[c]! * u + up[c]! * v;
        const t = tone(u, v, places[k]!, places[k + 1]!, places[k + 2]!);
        for (let c = 0; c < 3; c += 1) tones[k + c] = t[c]!;
        if (i < nu && j < nv) {
          const a = j * (nu + 1) + i;
          index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    geometry.setIndex(index);
    return add(name, geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true }));
  };
  const [x0, y0, z0] = U.box.low;
  const [x1, y1, z1] = U.box.high;
  const mid: V = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const half: V = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  // The walls lighten upward, where the overhead lamp spills.
  const wall = (y: number): [number, number, number] => {
    const up = soft(0, 1, (y - y0) / (y1 - y0));
    return [0, 1, 2].map((k) => U.wall.low[k]! + (U.wall.high[k]! - U.wall.low[k]!) * up) as [number, number, number];
  };
  sheet('door wall left', [x0, mid[1], mid[2]], [0, 0, half[2]], [0, half[1], 0], [8, 24], (_u, _v, _x, y) => wall(y));
  sheet('door wall right', [x1, mid[1], mid[2]], [0, 0, half[2]], [0, half[1], 0], [8, 24], (_u, _v, _x, y) => wall(y));
  sheet('door ceiling', [mid[0], y1, mid[2]], [half[0], 0, 0], [0, 0, half[2]], [2, 2], () => U.ceiling);
  // The floor: the lamps light it most under the ball.
  sheet('door floor', [mid[0], y0, mid[2]], [half[0], 0, 0], [0, 0, half[2]], [96, 96], (_u, _v, x, _y, z) => {
    const lit = exp(-hypot(x, z) / U.floor.reach);
    return [0, 1, 2].map((k) => U.floor.far[k]! + U.floor.near[k]! * lit) as [number, number, number];
  });
  // The wall behind the lens, with its darker doorway.
  sheet('door wall behind the lens', [mid[0], mid[1], z1], [half[0], 0, 0], [0, half[1], 0], [160, 96], (_u, _v, x, y) => {
    const aside = Math.abs(x - U.door.at[0]) - U.door.size[0] / 2;
    const foot = y0 + U.door.at[1];
    const over = Math.max(foot - y, y - (foot + U.door.size[1]));
    const inDoor = 1 - soft(-U.door.soft, U.door.soft, Math.max(aside, over));
    const keeps = 1 - (1 - U.door.keeps) * inDoor;
    const t = wall(y);
    return [t[0] * keeps, t[1] * keeps, t[2] * keeps];
  });
  // The paper behind the ball, in the ground's own colour.
  const paperStuff = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  add('door paper', new THREE.PlaneGeometry(half[0] * 2, half[1] * 2).translate(mid[0], mid[1], z0), paperStuff);
  // The lamps: the overhead one lies level, the others are turned to the ball; each has a hot middle that falls
  // to its edge, and runs out softly there.
  for (const lamp of U.lamps) {
    const at = lamp.at;
    let across: V = [lamp.size[0] / 2, 0, 0];
    let up: V = [0, 0, -lamp.size[1] / 2];
    if (!lamp.flat) {
      const far = hypot(at[0], at[1], at[2]);
      const to: V = [-at[0] / far, -at[1] / far, -at[2] / far];
      // Square to the line to the ball: across is level, up is square to both.
      const level = hypot(to[2], to[0]);
      const side: V = [-to[2] / level, 0, to[0] / level];
      const high: V = [side[1] * to[2] - side[2] * to[1], side[2] * to[0] - side[0] * to[2], side[0] * to[1] - side[1] * to[0]];
      across = [side[0] * lamp.size[0] / 2, 0, side[2] * lamp.size[0] / 2];
      up = [high[0] * lamp.size[1] / 2, high[1] * lamp.size[1] / 2, high[2] * lamp.size[1] / 2];
    }
    sheet(`door lamp ${lamp.name}`, at, across, up, [48, 32], (u, v) => {
      const edge = U.soft.keeps + (1 - U.soft.keeps) * soft(0, U.soft.edge, 1 - Math.abs(u)) * soft(0, U.soft.edge, 1 - Math.abs(v));
      // The hot middle: a bell about it, down to the share the sheet keeps far from it.
      const du = (u - lamp.hot[0]) / lamp.falls[0];
      const dv = (v - lamp.hot[1]) / lamp.falls[1];
      const share = (lamp.low + (1 - lamp.low) * exp(-0.5 * (du * du + dv * dv))) * edge;
      return [lamp.light[0] * share, lamp.light[1] * share, lamp.light[2] * share];
    });
  }
  // The lens's stand: a body about the lens's line, a column down to the floor, three feet.
  const stand = new THREE.Object3D();
  stand.name = 'door stand';
  scene.add(stand);
  const standStuff = new THREE.MeshBasicMaterial();
  standStuff.color.setRGB(U.stand.tone[0], U.stand.tone[1], U.stand.tone[2]);
  disposables.push(standStuff);
  const body = new THREE.BoxGeometry(U.stand.body[0], U.stand.body[1], U.stand.body[0]);
  const column = new THREE.CylinderGeometry(U.stand.column / 2, U.stand.column / 2, 1, 8).translate(0, -0.5, 0);
  disposables.push(body, column);
  const part = (name: string, geometry: THREE.BufferGeometry): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, standStuff);
    mesh.name = name;
    mesh.layers.set(layer);
    stand.add(mesh);
    return mesh;
  };
  part('door stand body', body);
  const post = part('door stand column', column);
  const feet = [0, 1, 2].map((i) => part(`door stand foot ${i}`, column));
  return {
    setPaper(colour) {
      paperStuff.color.copy(colour);
    },
    setLens(at) {
      stand.position.set(at[0], at[1], at[2]);
      // The column from the body to half way down, the feet from there out to the floor.
      const down = at[1] - y0;
      post.scale.set(1, down / 2, 1);
      const from = new THREE.Vector3(0, -down / 2, 0);
      feet.forEach((foot, i) => {
        const turn = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const to = new THREE.Vector3(cos(turn) * U.stand.feet, -down, sin(turn) * U.stand.feet);
        foot.position.copy(from);
        foot.scale.set(0.7, from.distanceTo(to), 0.7);
        // The column's own line runs down: turned to run from the knee to the foot's place.
        foot.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize());
      });
      stand.updateMatrixWorld(true);
    },
  };
}

export function createBallStudy(words: readonly string[]): BallStudy {
  const S = ornamentSettings;
  const U = S.study;
  const size = words[2] && ORNAMENT_WIDTH[words[2]] ? words[2] : 'Medium';
  const colour = new THREE.Color(/^[0-9A-Fa-f]{6}$/.test(words[1] ?? '') ? `#${words[1]}` : '#C9A24B');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(U.grey[0], U.grey[1], U.grey[2]);
  const camera = new THREE.PerspectiveCamera(U.lens.fov, 16 / 9, 0.02, 60);
  const disposables: { dispose(): void }[] = [];
  buildStudio(scene, disposables);
  const balls = buildRealBalls(
    [{
      centre: [0, 0, 0],
      radius: ORNAMENT_WIDTH[size]! / 2,
      capRadius: (S.cap.width[size] ?? S.cap.width.Medium!) / 2,
      plainCap: (S.cap.style[size] ?? 'crown') === 'plain',
      colour: [colour.r, colour.g, colour.b],
      // With the word 'hook' the ball wears its hook, lying over a stem that runs across the picture.
      stem: words.includes('hook') ? { at: [0, ORNAMENT_WIDTH[size]! / 2 + 0.024, 0], dir: [1, 0, 0] } : null,
      noHook: !words.includes('hook'),
      // The number its marks are laid by: 7, or the one a word like seed4 names.
      seed: Number(words.find((w) => /^seed\d+$/.test(w))?.slice(4) ?? 7),
    }],
    { crown: null, pictureAt: [0, 0, 0], space: boxSpace('study', [-4, -4, -4], [4, 4, 4]) },
  );
  // A study picture is a still: the ball's pictures of the studio are taken whole.
  balls.setWhole(true);
  scene.add(balls.group);
  disposables.push(balls);

  const target = new THREE.Vector3();
  let focus = 1;
  const own: NonNullable<BallStudy['fixedCamera']> = { position: [0, U.lens.over, U.lens.distance], target: [0, U.lens.over, 0], fov: U.lens.fov, aperture: 0 };
  const api: BallStudy = {
    scene,
    camera,
    counts: { triangles: balls.stats.perBall[0] },
    standIns: [],
    fixedCamera: null,
    setTime(seconds) {
      balls.setTime(seconds);
      const c = api.fixedCamera ?? own;
      camera.position.set(...c.position);
      target.set(...c.target);
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.updateMatrixWorld();
      focus = c.focus ?? camera.position.distanceTo(target);
    },
    lens() {
      return { aperture: (api.fixedCamera ?? own).aperture, focus };
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  api.setTime(0);
  return api;
}

/** The study of one ornament alone: a ball study that also says what the door answered, and takes new words. */
export interface OneStudy extends BallStudy {
  /** What the door answered to the words it was last given: what it drew, or the word it refuses and why. */
  door: DoorAnswer;
  /** New words in the page that stands, written as an address is (`design=..&finish=..`): the answer, drawn at once. */
  setDoor(search: string): DoorAnswer;
}

/**
 * One ornament alone on a plain ground, by the words of the page's address (./door.ts). The lens stands straight
 * on, level with the middle of the box round ball, cap and loop, as far off as puts the box's longer side at the
 * settings' share of the frame's shorter side: every size and design fills the frame alike. A word the door
 * refuses draws the ground alone.
 */
export function createOneStudy(search: string = typeof location !== 'undefined' ? location.search : ''): OneStudy {
  const S = ornamentSettings;
  const D = S.door;
  const cat = (rawConfig as { catalogue: DoorCatalogue }).catalogue;
  const scene = new THREE.Scene();
  const ground = new THREE.Color();
  scene.background = ground;
  const camera = new THREE.PerspectiveCamera(D.fov, 1, 0.02, 60);
  const disposables: { dispose(): void }[] = [];
  const studio = buildDoorStudio(scene, disposables, D.studio);
  // The ground as the picture is to hold it: the scene's colour that the straight finish turns into the one asked.
  const setGround = (hex: string): void => {
    const [r, g, b] = sceneFor(hexDisplay(hex));
    ground.setRGB(r, g, b);
    studio.setPaper(ground);
  };
  let balls: RealBalls | null = null;
  let seconds = 0;
  // The box round what is drawn: from the glass's foot to the top of the loop on its cap.
  let box = { low: -0.5, high: 0.5 };
  const target = new THREE.Vector3();
  let focus = 1;
  const own = (): NonNullable<BallStudy['fixedCamera']> => {
    const tall = box.high - box.low;
    const middle = (box.high + box.low) / 2;
    // The frame's shorter side holds the box's longer side, its height, at the settings' share.
    const side = (tall / D.fill) * Math.max(1, 1 / camera.aspect);
    const away = side / (2 * tan((D.fov * Math.PI) / 360));
    return { position: [0, middle, away], target: [0, middle, 0], fov: D.fov, aperture: 0 };
  };
  const api: OneStudy = {
    scene,
    camera,
    counts: { triangles: 0 },
    standIns: [],
    fixedCamera: null,
    // The ground is to come out the colour asked: the finish is the straight one, which ./ground.ts turns back.
    straight: true,
    door: { built: false, word: 'design', why: '' },
    setDoor(words) {
      const answer = doorAnswer(doorAsk(words), cat);
      api.door = answer;
      const before = balls;
      balls = null;
      api.counts = { triangles: 0 };
      if (answer.built) {
        const { drew } = answer;
        setGround(drew.ground);
        const colour = new THREE.Color(drew.hex);
        const radius = glassHalf(drew.design, ORNAMENT_WIDTH[drew.size]!);
        const capRadius = capWidth(drew.design, drew.size) / 2;
        box = { low: -radius, high: radius + capRadius * (S.cap.tall + S.loop.over + S.loop.ring + S.loop.wire) };
        balls = buildRealBalls(
          [{ centre: [0, 0, 0], radius, capRadius, plainCap: (S.cap.style[drew.size] ?? 'crown') === 'plain', colour: [colour.r, colour.g, colour.b], stem: null, noHook: true, finish: drew.finish, ...(isRibbed(drew.design) ? { ribbed: true } : {}), ...(isQuilted(drew.design) ? { quilted: true } : {}), ...(isDrop(drew.design) ? { drop: true } : {}), seed: doorSeed(drew) }],
          { crown: null, pictureAt: [0, 0, 0], space: boxSpace('study', [-4, -4, -4], [4, 4, 4]), studio: D.studio, ...(doorTilt() === undefined ? {} : { glitterTilt: doorTilt() }), ...doorLean() },
        );
        // A picture of the door is a still: the ball's pictures of the studio are taken whole.
        balls.setWhole(true);
        scene.add(balls.group);
        api.counts = { triangles: balls.stats.perBall[0] };
      } else {
        // Refused: the ground alone, the one asked for where it is a ground, the door's own where it is not.
        const asked = doorAsk(words).ground;
        setGround(asked !== null && /^[0-9A-Fa-f]{6}$/.test(asked) ? asked : D.ground);
      }
      // The ornament of before goes after the new one stands, so what the two share is not made twice.
      if (before) {
        scene.remove(before.group);
        before.dispose();
      }
      // The stand goes where the door's own lens stands for this ornament.
      studio.setLens(own().position);
      api.setTime(seconds);
      return answer;
    },
    setTime(at) {
      seconds = at;
      balls?.setTime(at);
      const c = api.fixedCamera ?? own();
      camera.position.set(...c.position);
      target.set(...c.target);
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.updateMatrixWorld();
      focus = c.focus ?? camera.position.distanceTo(target);
    },
    lens() {
      return { aperture: (api.fixedCamera ?? own()).aperture, focus };
    },
    dispose() {
      if (balls) balls.dispose();
      for (const d of disposables) d.dispose();
    },
  };
  api.setDoor(search);
  return api;
}
