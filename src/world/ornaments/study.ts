// The study of one glass ball alone, to be set beside the studio pictures of the finishes (references/approved O1
// and O1g): the ball with its cap and loop and no hook, in a grey room with one soft lamp upper left and a strip
// to the right, as those pictures are lit. Opened with ?scene=study&study=ball.<colour as RRGGBB>.<size>.
// The lamps are plain bright sheets: the ball shows them because it shows the room (./balls.ts), and nothing else
// is lit by them.
// And the study of one ornament alone, the door of kit/REQUESTS.md row 99 (./door.ts): the same studio, which the
// ball shows and the lens does not see; behind the ornament the lens sees the plain ground the address names.
import * as THREE from 'three';
import { acos, tan } from '../../core/exact';
import { rawConfig } from '../../core/config';
import { buildRealBalls, type RealBalls } from './balls';
import { doorAnswer, doorAsk, type DoorAnswer, type DoorCatalogue } from './door';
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
  buildStudio(scene, disposables, D.studio);
  let balls: RealBalls | null = null;
  let seconds = 0;
  // The box round what is drawn: from the ball's foot to the top of the loop on its cap.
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
    door: { built: false, word: 'design', why: '' },
    setDoor(words) {
      const answer = doorAnswer(doorAsk(words), cat);
      api.door = answer;
      const before = balls;
      balls = null;
      api.counts = { triangles: 0 };
      if (answer.built) {
        const { drew } = answer;
        ground.set(`#${drew.ground}`);
        const colour = new THREE.Color(drew.hex);
        const radius = ORNAMENT_WIDTH[drew.size]! / 2;
        const capRadius = (S.cap.width[drew.size] ?? S.cap.width.Medium!) / 2;
        box = { low: -radius, high: radius + capRadius * (S.cap.tall + S.loop.over + S.loop.ring + S.loop.wire) };
        balls = buildRealBalls(
          [{ centre: [0, 0, 0], radius, capRadius, plainCap: (S.cap.style[drew.size] ?? 'crown') === 'plain', colour: [colour.r, colour.g, colour.b], stem: null, noHook: true, finish: drew.finish, seed: 7 }],
          { crown: null, pictureAt: [0, 0, 0], space: boxSpace('study', [-4, -4, -4], [4, 4, 4]), studio: D.studio },
        );
        // A picture of the door is a still: the ball's pictures of the studio are taken whole.
        balls.setWhole(true);
        scene.add(balls.group);
        api.counts = { triangles: balls.stats.perBall[0] };
      } else {
        // Refused: the ground alone, the one asked for where it is a ground, the door's own where it is not.
        const asked = doorAsk(words).ground;
        ground.set(`#${asked !== null && /^[0-9A-Fa-f]{6}$/.test(asked) ? asked : D.ground}`);
      }
      // The ornament of before goes after the new one stands, so what the two share is not made twice.
      if (before) {
        scene.remove(before.group);
        before.dispose();
      }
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
