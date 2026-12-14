// The study scene: a part alone on a dark grey ground, with its camera and its light fixed here, so a picture of it
// can be set beside a studio picture of the real thing (references/approved T1c and T1). Opened with ?scene=study.
//   ?study=spray   one spray of the Fraser fir, seen from above its flat side (beside T1c). The default.
//   ?study=shoot.above.far   one shoot under one lamp (above, side, behind, tip; none measures its cover alone on a
//                  grey ground), drawn as a far shoot (far) or with its real needles (near), or with the lighter
//                  or the thin needles that stand between the two (lighter, thin).
//                  A fourth word, slant, points the shoot at the camera, 30 degrees off the line of sight.
//   ?study=tree    the whole bare Fraser fir at 6 ft, framed as T1 frames its tree (beside T1). It follows the look switch as every scene does.
//   ?study=under   one twig seen from a little under it, under that study's own lamp (beside M1). Its lens, lamp
//                  and twig stand in src/world/study/under.ts.
// A still may bring its own camera; left out, the camera below is used. Nothing here moves with time.
import * as exact from '../../core/exact';
import * as THREE from 'three';
import { createBallStudy, createOneStudy } from '../ornaments/study';
import { lookSettings } from '../../core/lookSettings';
import { buildTwigs, drawnTwigs, FRASER_TERMS, fraserCards, fraserShoots, fraserTerm, LEVEL_MID, LEVEL_THIN, takeWithFarFir } from '../tree/fraser';
import { fraserForks, growTree, TWIG_FLOATS } from '../tree/grow';
import { buildTree, topperSeat } from '../tree/build';
import { buildBulbs } from '../lights/build';
import { bulbFar } from '../lights/pool';
import { setColours } from '../lights/standin';
import { windStrand } from '../lights/strand';
import { standShape } from '../tree/stand';
import { bulbLens } from './bulbLens';
import { UNDER_STUDY } from './under';

export type StudyOf = 'spray' | 'tree' | 'far' | 'shoot' | 'limb';

interface StudyCamera {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  aperture: number;
  focus?: number;
}

/** The camera of each study: where it stands, what it looks at, its lens. */
export const CAMERAS: Record<StudyOf, StudyCamera> = {
  // At the scale of T1c: the picture is about fourteen needle lengths wide, as T1c is by its own needles.
  // At T1c's scale by the needle: a needle is about a tenth of the picture's width there.
  spray: { position: [-0.062, 0.227, 0.053], target: [-0.062, 0, -0.003], fov: 30, aperture: 0 },
  far: { position: [-0.045, 0.17, 0.04], target: [-0.045, 0, -0.002], fov: 30, aperture: 0 },
  // As T1 is framed: the tip of the leader and the lowest needles stand about where T1's do.
  tree: { position: [0, 1.04, 4.35], target: [0, 0.856, 0], fov: 30, aperture: 0 },
  // The limb study sets its own camera on the limb it picks: this one only fills the place.
  limb: { position: [0, 1.04, 4.35], target: [0, 0.856, 0], fov: 30, aperture: 0 },
  shoot: { position: [...lookSettings.shootStudy.camera.position], target: [0, 0, 0], fov: lookSettings.shootStudy.camera.fov, aperture: 0 },
};

/** The ground the part is seen against (linear light). The whole tree stands on lit paper instead. */
const GROUND = new THREE.Color(0.028, 0.03, 0.034);

/** The lamps of the whole tree study and the limb study: the study's own, with the key broad and where T1's stands. */
function treeStudyLamps(): typeof lookSettings.roomLight.study {
  const room = lookSettings.roomLight.study;
  const key = room.lights[0];
  const times = lookSettings.studyTreeKey.times;
  const half = [(key.colour[0] * times) / 2, (key.colour[1] * times) / 2, (key.colour[2] * times) / 2];
  // The two halves of the key take the key's place and the empty fourth place.
  const lights = room.lights.map((l, i) => (i === 0 ? { ...key, at: lookSettings.studyTreeKey.at[0], colour: half } : i === 3 ? { ...key, at: lookSettings.studyTreeKey.at[1], colour: half } : l));
  return { ...room, lights } as unknown as typeof room;
}

/** The grey paper of the tree study: plain matte, lit by the study's lamps and sky, shaded where the crown stands in a lamp's way. */
function paperMaterial(room: typeof lookSettings.roomLight.study, gain: number, height: number, paint?: readonly [number, number, number]): THREE.ShaderMaterial {
  const paper = lookSettings.studyPaper;
  // The stand is not paper: it takes the same lamps and the crown's shade with its own paint, under its own name.
  const reflect = paint ? 'uPaint' : 'uReflect';
  const outline = lookSettings.fraser.growth.outlineBy;
  const v3 = (c: readonly [number, number, number], by: number): THREE.Vector3 => new THREE.Vector3(c[0] * by, c[1] * by, c[2] * by);
  return new THREE.ShaderMaterial({
    uniforms: {
      uLightAt: { value: room.lights.map((l) => v3(l.at as [number, number, number], 1)) },
      uLightColour: { value: room.lights.map((l) => v3(l.colour, gain)) },
      uSkyUp: { value: v3(room.skyUp, gain) },
      uSkyDown: { value: v3(room.skyDown, gain) },
      [reflect]: { value: v3(paint ?? paper.reflect, 1) },
      uCover: { value: paper.crownCover },
      uAim: { value: lookSettings.studyTreeKey.aim },
      uSpread: { value: new THREE.Vector2(lookSettings.studyTreeKey.spread[0], lookSettings.studyTreeKey.spread[1]) },
      uHeight: { value: height },
      uWidest: { value: Math.max(...outline.map((o) => o[1])) * height },
      uOutline: { value: outline.map((o) => new THREE.Vector2(o[0], o[1])) },
    },
    vertexShader: `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
    fragmentShader: `
#define OUTLINE ${outline.length}
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 ${reflect};
uniform float uCover;
uniform float uAim;
uniform vec2 uSpread;
uniform float uHeight;
uniform float uWidest;
uniform vec2 uOutline[OUTLINE];
varying vec3 vWorld;
varying vec3 vNormal;
// How far the crown reaches from the trunk at a height, read off the same outline the tree grows to.
float reach(float y) {
  float at = y / uHeight;
  if (at < uOutline[0].x || at > 1.0) return 0.0;
  float value = uOutline[0].y;
  for (int i = 1; i < OUTLINE; i += 1) {
    vec2 a = uOutline[i - 1];
    vec2 b = uOutline[i];
    if (at >= a.x) value = at >= b.x ? b.y : mix(a.y, b.y, (at - a.x) / (b.x - a.x));
  }
  return value * uHeight;
}
void main() {
  vec3 N = normalize(vNormal);
  vec3 light = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * N.y);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float far = max(dot(toLight, toLight), 0.09);
    vec3 L = toLight * inversesqrt(dot(toLight, toLight));
    // The way to the lamp is walked as far as the tree is tall; what lies inside the crown takes its share away.
    float most = toLight.y > 0.0 ? min(1.0, (uHeight - vWorld.y) / toLight.y) : 1.0;
    float through = 1.0;
    // Only a way that passes the trunk nearer than the crown is wide can be shaded.
    float miss = abs(vWorld.x * toLight.z - vWorld.z * toLight.x) / max(length(toLight.xz), 0.0001);
    if (most > 0.0 && miss < uWidest && uLightColour[i].g > 0.0) {
      float pace = most * sqrt(dot(toLight, toLight)) / 16.0;
      for (int k = 0; k < 16; k += 1) {
        vec3 q = vWorld + toLight * (most * (float(k) + 0.5) / 16.0);
        // The crown thins toward its edge, so its shadow ends in a soft pool and not a hard line.
        float wide = reach(q.y);
        if (wide > 0.0) through *= exp(-uCover * pace * (1.0 - smoothstep(0.45 * wide, 1.05 * wide, length(q.xz))));
      }
    }
    // The two halves of the key (the first and the fourth lamp) are aimed at the crown and fall off toward their edge.
    float spot = 1.0;
    if (i == 0 || i == 3) {
      vec3 axis = normalize(vec3(0.0, uAim * uHeight, 0.0) - uLightAt[i]);
      spot = 1.0 - smoothstep(uSpread.x, uSpread.y, degrees(acos(clamp(dot(-L, axis), -1.0, 1.0))));
    }
    light += uLightColour[i] / far * max(dot(N, L), 0.0) * through * spot;
  }
  gl_FragColor = vec4(light * ${reflect}, 1.0);
}`,
  });
}

/**
 * The spray: a stem that comes in from the left and its end twig, which parts into three shoots, flat as a fir
 * spray is. Each line is one twig: where it starts (metres), the way it points, its length.
 */
export const SPRAY: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-0.23, 0, 0.002, 1, 0.01, -0.02, 0.115],
  [-0.115, 0.001, 0, 1, 0.02, 0.03, 0.115],
];

export interface StudyScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  counts: { triangles: number };
  standIns: readonly string[];
  fixedCamera: StudyCamera | null;
  setTime(seconds: number): void;
  lens(): { aperture: number; focus: number };
  /** True where the study was asked for with the word straight: the renderer then finishes the frame with no glow, vignette or grain. */
  straight?: boolean;
  dispose(): void;
}

export function createStudy(seed: number, asked: string | null): StudyScene {
  const words = (asked ?? '').split('.');
  if (words[0] === 'ball') return createBallStudy(words);
  if (words[0] === 'one') return createOneStudy();
  // The tree study may be asked for with one part of the needles' light by itself: tree.only.shine, tree.tall.only.body.
  const onlyAt = words.indexOf('only');
  const term = onlyAt > 0 ? Math.max(0, (FRASER_TERMS as readonly string[]).indexOf(words[onlyAt + 1] ?? '')) : 0;
  fraserTerm.value = term;
  const tall = words[0] === 'tree' && words[1] === 'tall';
  // The tree study may be asked for with every shoot drawn with its real needles, or every one as a far shoot:
  // tree.near, tree.far, tree.tall.near. The same lens, lamps and paper; only the drawing of the shoots differs.
  const shoots = words[0] === 'tree' ? (words.includes('near') ? 1 : words.includes('far') ? 2 : 0) : 0;
  fraserShoots.value = shoots;
  // The limb study may draw one of the far shoot's two cards by itself: limb.forked.flatcard, limb.forked.sidecard.
  fraserCards.value = words[0] === 'limb' ? (words.includes('flatcard') ? 1 : words.includes('sidecard') ? 2 : 0) : 0;
  // The under study draws its own twig with real needles, under its own lamp and through its own lens.
  const under = words[0] === 'under';
  // The tree study may also take a small picture of itself before every frame it draws (tree.picture), with the
  // word that draws every twig as a far shoot for that picture alone, as a mirror ball's picture of the room does.
  const picture = words[0] === 'tree' && words.includes('picture');
  // The tree study may carry its strand of lights (tree.lights.400, tree.tall.lights.400): the micro bulbs in warm white,
  // steady, as many as the number after the word says. More words: night dims the study's
  // lamps to the share the look settings name, so the bulbs are what lights the picture; nowire leaves the wire
  // out; fine draws the shapes made for a picture from close; alone draws the strand by itself on black.
  const lightsAt = words[0] === 'tree' ? words.indexOf('lights') : -1;
  // The tree study may cut the leader where a topper's sleeve would begin: tree.seat, tree.tall.seat, tree.foot1740.
  const cut = words[0] === 'tree' && (words.includes('seat') || words.some((w) => /^foot\d+$/.test(w)));
  const of: StudyOf = words[0] === 'tree' && (words.length === 1 || tall || onlyAt === 1 || shoots > 0 || picture || lightsAt > 0 || cut) ? 'tree' : asked === 'far' ? 'far' : words[0] === 'shoot' ? 'shoot' : words[0] === 'limb' ? 'limb' : 'spray';
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 60);
  const disposables: { dispose(): void }[] = [];
  let triangles = 0;
  let standIns: readonly string[] = [];
  let own: StudyCamera | null = null;

  if (of === 'shoot') {
    // One shoot along the picture, its flat side up, the camera half way between above it and beside it.
    const S = lookSettings.shootStudy;
    const length = lookSettings.fraser.shootLength;
    // A fourth word, slant, turns the shoot to point at the camera, 30 degrees off the line of sight, so it is
    // seen half as long: the test of a far shoot seen along its length.
    const slant = words[3] === 'slant';
    const dir = slant ? [0.5, 0.6124, 0.6124] : [1, 0, 0];
    const twigs = new Float32Array([(-length / 2) * dir[0]!, (-length / 2) * dir[1]!, (-length / 2) * dir[2]!, dir[0]!, dir[1]!, dir[2]!, length]);
    const lamp = words[1] === 'above' || words[1] === 'side' || words[1] === 'behind' || words[1] === 'tip' ? S.lamps[words[1]] : null;
    const none: [number, number, number] = [0, 0, 0];
    const base = lookSettings.roomLight.study;
    const light = {
      skyUp: lamp ? S.sky : none,
      skyDown: lamp ? S.sky : none,
      lights: base.lights.map((l, i) => ({ ...l, at: i === 0 && lamp ? lamp : l.at, colour: i === 0 && lamp ? S.lamp : none })),
    } as unknown as typeof base;
    if (!lamp) scene.background = new THREE.Color(...S.coverGround);
    const shoot = buildTwigs(twigs, () => 1, lookSettings.fraser.modelSeed, light, false);
    // The third word is the make of the shoot: far (a far shoot), near (full needles), lighter or thin (the two
    // makes of needles between them, for the reading of the hand over from one make to the next).
    const make = words[2] === 'lighter' ? LEVEL_MID : words[2] === 'thin' ? LEVEL_THIN : null;
    shoot.setAllFar(words[2] !== 'near' && make === null);
    shoot.setAllNear(words[2] === 'near');
    shoot.setAllMake(make);
    scene.add(shoot.mesh);
    disposables.push(shoot);
    triangles = Math.round(shoot.perTwig[0]);
  } else if (of === 'limb') {
    // One middle limb of the 6 ft tree alone on the grey paper, under the tree study's lamps at its exposure,
    // seen from where the tree study sees it and at the tree study's scale.
    // A second word, forked or even, asks for the limb that forks at its nodes or the one with even side shoots,
    // whichever the whole tree grows.
    const forked = words[1] === 'forked' ? true : words[1] === 'even' ? false : fraserForks();
    const grown = growTree('fraser', 6, seed, forked);
    const L = lookSettings.limbStudy;
    // The limb: of those whose twigs lie near the asked height, the one that points nearest the asked way.
    const sums = new Map<number, [number, number, number, number]>();
    for (let i = 0; i < grown.twigCount; i += 1) {
      const sum = sums.get(grown.twigLimb[i]!) ?? [0, 0, 0, 0];
      sum[0] += grown.twigs[i * TWIG_FLOATS]!;
      sum[1] += grown.twigs[i * TWIG_FLOATS + 1]!;
      sum[2] += grown.twigs[i * TWIG_FLOATS + 2]!;
      sum[3] += 1;
      sums.set(grown.twigLimb[i]!, sum);
    }
    let pick = -1;
    let best = -Infinity;
    for (const [limb, sum] of sums) {
      if (Math.abs(sum[1] / sum[3] / grown.height - L.height) > L.band) continue;
      const left = (sum[0] * L.toward[0] + sum[2] * L.toward[1]) / Math.max(1e-6, exact.hypot(sum[0], sum[2]));
      // A long limb before a short one: the count of its twigs weighs with its direction.
      if (left * sum[3] > best) {
        best = left * sum[3];
        pick = limb;
      }
    }
    const kept: number[] = [];
    for (let i = 0; i < grown.twigCount; i += 1) if (grown.twigLimb[i] === pick) for (let k = 0; k < TWIG_FLOATS; k += 1) kept.push(grown.twigs[i * TWIG_FLOATS + k]!);
    // A third word, flat, holds the limb's side shoots in its fan's plane and makes them shorter toward its tip, as
    // T1's fans are. The study's alone: nothing of the tree's growth follows it.
    if (words.includes('flat') && kept.length > 0) {
      const R = L.fan;
      // The limb's foot is its twig nearest the trunk, its tip the twig end farthest from that foot.
      let foot = 0;
      for (let i = 0; i < kept.length; i += TWIG_FLOATS) if (exact.hypot(kept[i]!, kept[i + 2]!) < exact.hypot(kept[foot]!, kept[foot + 2]!)) foot = i;
      const o = [kept[foot]!, kept[foot + 1]!, kept[foot + 2]!];
      const endOf = (i: number): number[] => [kept[i]! + kept[i + 3]! * kept[i + 6]!, kept[i + 1]! + kept[i + 4]! * kept[i + 6]!, kept[i + 2]! + kept[i + 5]! * kept[i + 6]!];
      let tip = endOf(foot);
      let far = 0;
      for (let i = 0; i < kept.length; i += TWIG_FLOATS) {
        const e = endOf(i);
        const d = exact.hypot(e[0]! - o[0]!, e[1]! - o[1]!, e[2]! - o[2]!);
        if (d > far) { far = d; tip = e; }
      }
      // The fan's own directions: along the limb, level across it, and out of its plane.
      const a = [(tip[0]! - o[0]!) / far, (tip[1]! - o[1]!) / far, (tip[2]! - o[2]!) / far];
      const level = Math.max(1e-6, exact.hypot(a[0]!, a[2]!));
      const sd = [a[2]! / level, 0, -a[0]! / level];
      const nm = [a[1]! * sd[2]! - a[2]! * sd[1]!, a[2]! * sd[0]! - a[0]! * sd[2]!, a[0]! * sd[1]! - a[1]! * sd[0]!];
      const held = (p: number[]): number[] => {
        const r = [p[0]! - o[0]!, p[1]! - o[1]!, p[2]! - o[2]!];
        const u = r[0]! * a[0]! + r[1]! * a[1]! + r[2]! * a[2]!;
        const v = r[0]! * sd[0]! + r[1]! * sd[1]! + r[2]! * sd[2]!;
        const w = r[0]! * nm[0]! + r[1]! * nm[1]! + r[2]! * nm[2]!;
        // A side shoot leaves the limb at the fork's angle: where it left, and how much of it is kept there.
        const left = Math.max(0, Math.min(far, u - Math.abs(v)));
        const keep = 1 + (R.taper - 1) * (left / far);
        const u2 = u - Math.abs(v) * (1 - keep);
        const v2 = v * keep;
        const w2 = w * (1 - R.hold);
        return [o[0]! + a[0]! * u2 + sd[0]! * v2 + nm[0]! * w2, o[1]! + a[1]! * u2 + sd[1]! * v2 + nm[1]! * w2, o[2]! + a[2]! * u2 + sd[2]! * v2 + nm[2]! * w2];
      };
      for (let i = 0; i < kept.length; i += TWIG_FLOATS) {
        const from = held([kept[i]!, kept[i + 1]!, kept[i + 2]!]);
        const to = held(endOf(i));
        const long = Math.max(1e-6, exact.hypot(to[0]! - from[0]!, to[1]! - from[1]!, to[2]! - from[2]!));
        for (let c = 0; c < 3; c += 1) {
          kept[i + c] = from[c]!;
          kept[i + 3 + c] = (to[c]! - from[c]!) / long;
        }
        kept[i + 6] = long;
      }
    }
    const alone = { ...grown, twigs: new Float32Array(kept), twigCount: kept.length / TWIG_FLOATS };
    const base = treeStudyLamps();
    const gain = lookSettings.studyTreeGain;
    const more = (c: readonly [number, number, number]): [number, number, number] => [c[0] * gain, c[1] * gain, c[2] * gain];
    const light = { ...base, skyUp: more(base.skyUp), skyDown: more(base.skyDown), lights: base.lights.map((l) => ({ ...l, colour: more(l.colour) })) } as unknown as typeof base;
    const limb = buildTwigs(drawnTwigs(alone, forked), () => 1, lookSettings.fraser.modelSeed, light, false, undefined, forked ? -Infinity : Infinity);
    // Every shoot is drawn as the far shoot it is in the tree view, at both sizes: the study is of that drawing.
    // The word near draws the same limb with its real needles, to tell what the far shoots stand for.
    limb.setAllFar(!words.includes('near'));
    limb.setAllNear(words.includes('near'));
    scene.add(limb.mesh);
    disposables.push(limb);
    triangles = Math.round(limb.perTwig[2] * (kept.length / TWIG_FLOATS));
    // The paper stands behind the limb as it stands behind the tree; nothing shades it here.
    const wallGeometry = new THREE.PlaneGeometry(40, 16);
    const wallMaterial = paperMaterial(base, gain, 0.001);
    const wall = new THREE.Mesh(wallGeometry, wallMaterial);
    wall.position.set(0, 8, lookSettings.studyPaper.wallAt);
    scene.add(wall);
    disposables.push(wallGeometry, wallMaterial);
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < kept.length; i += TWIG_FLOATS) {
      cx += kept[i]! + kept[i + 3]! * kept[i + 6]! * 0.5;
      cy += kept[i + 1]! + kept[i + 4]! * kept[i + 6]! * 0.5;
      cz += kept[i + 2]! + kept[i + 5]! * kept[i + 6]! * 0.5;
    }
    const n = Math.max(1, kept.length / TWIG_FLOATS);
    const tree = CAMERAS.tree;
    // The same place to stand, the same pixels to a metre: only the picture is smaller, so the lens is narrower.
    const fov = (2 * exact.atan((exact.tan((tree.fov * Math.PI) / 360) * L.rows) / L.treeRows) * 180) / Math.PI;
    // A word step1, step2 and so on stands the lens that many steps to the side, the limb where it was: a pale
    // line that jumps from one such frame to the next would flicker in a moving picture.
    const stepWord = words.find((w) => /^step\d+$/.test(w));
    const aside = stepWord ? Number(stepWord.slice(4)) * L.step : 0;
    own = { position: [tree.position[0] + aside, tree.position[1], tree.position[2]], target: [cx / n + aside, cy / n, cz / n], fov, aperture: 0 };
  } else if (of !== 'tree') {
    const lines = under ? UNDER_STUDY.twigs : SPRAY;
    const twigs = new Float32Array(lines.length * TWIG_FLOATS);
    lines.forEach((t, i) => {
      const n = Math.sqrt(t[3] * t[3] + t[4] * t[4] + t[5] * t[5]);
      twigs.set([t[0], t[1], t[2], t[3] / n, t[4] / n, t[5] / n, t[6]], i * TWIG_FLOATS);
    });
    // The far study draws its shoots as the tree behind the switch draws them: one shoot a twig, with that look's
    // green, pale and stem, so what the study shows is what the tree shows.
    // The under study's lamp is its own: four corners of one broad panel, each a quarter of its strength.
    const base = lookSettings.roomLight.study;
    const quarter = [UNDER_STUDY.lamp.colour[0] / 4, UNDER_STUDY.lamp.colour[1] / 4, UNDER_STUDY.lamp.colour[2] / 4];
    const light = under ? ({ skyUp: UNDER_STUDY.skyUp, skyDown: UNDER_STUDY.skyDown, lights: base.lights.map((l, i) => ({ ...l, at: UNDER_STUDY.lamp.at[i]!, colour: quarter })) } as unknown as typeof base) : base;
    const spray = buildTwigs(twigs, () => 1, lookSettings.fraser.modelSeed, light, false, undefined, of === 'far' || under ? -Infinity : Infinity);
    // The far study: the same spray under the same light, every twig drawn as a far shoot.
    spray.setAllFar(of === 'far');
    // The near study is the close branch: every needle in full, whatever its size in the picture.
    spray.setAllNear(of === 'spray');
    scene.add(spray.mesh);
    disposables.push(spray);
    triangles = Math.round(spray.perTwig[0] * lines.length);
    if (under) own = { position: [...UNDER_STUDY.lens.position], target: [...UNDER_STUDY.lens.target], fov: UNDER_STUDY.lens.fov, aperture: UNDER_STUDY.lens.aperture };
  } else {
    // The tall study is the 7.5 ft tree, seen from as much farther off as it is taller: the same framing as the 6 ft.
    const feet = tall ? 7.5 : 6;
    const grown = growTree('fraser', feet, seed);
    if (feet !== 6) {
      const k = feet / 6;
      const c = CAMERAS.tree;
      own = { position: [c.position[0] * k, c.position[1] * k, c.position[2] * k], target: [c.target[0] * k, c.target[1] * k, c.target[2] * k], fov: c.fov, aperture: 0 };
    }
    // The whole tree is photographed at its own exposure, as T1 is: the same lights, each this much stronger.
    // A taller tree has its lamps and its paper placed by its height: each lamp as much farther off as the tree is
    // taller and stronger by the square of that, so the light on the crown is the light the 6 ft tree stands in.
    const by = feet / 6;
    const study = treeStudyLamps();
    const placed = (by === 1 ? study : { ...study, lights: study.lights.map((l) => ({ ...l, at: [l.at[0] * by, l.at[1] * by, l.at[2] * by], colour: [l.colour[0] * by * by, l.colour[1] * by * by, l.colour[2] * by * by] })) }) as unknown as typeof study;
    // At night every lamp and the sky give the share the look settings name; the gain is not touched.
    const night = lightsAt > 0 && words.includes('night') ? lookSettings.lights.study.night : 1;
    const less = (c: readonly [number, number, number]): [number, number, number] => [c[0] * night, c[1] * night, c[2] * night];
    const base = (night === 1 ? placed : { ...placed, skyUp: less(placed.skyUp), skyDown: less(placed.skyDown), lights: placed.lights.map((l) => ({ ...l, colour: less(l.colour) })) }) as unknown as typeof study;
    const gain = lookSettings.studyTreeGain;
    const more = (c: readonly [number, number, number]): [number, number, number] => [c[0] * gain, c[1] * gain, c[2] * gain];
    const lit = { ...base, skyUp: more(base.skyUp), skyDown: more(base.skyDown), lights: base.lights.map((l) => ({ ...l, colour: more(l.colour) })) } as unknown as typeof base;
    const tree = buildTree(grown, lit);
    scene.add(tree.group);
    disposables.push(tree);
    triangles = tree.triangles;
    // A word such as detail462 tells the tree a quality level's ask in thousandths, as a scene tells it (setDetail).
    const detail = words.find((w) => /^detail\d+$/.test(w));
    if (detail) tree.setDetail(Number(detail.slice(6)) / 1000);
    // The word seat cuts the leader at the lowest place a topper's sleeve may begin, as a scene with a topper does;
    // a word such as foot1740 cuts it at that many millimetres over the tree's foot.
    const foot = words.find((w) => /^foot\d+$/.test(w));
    if (words.includes('seat')) tree.setTopperFoot(topperSeat(grown));
    else if (foot) tree.setTopperFoot(Number(foot.slice(4)) / 1000);
    standIns = ['tree limbs (stand-in)'];
    if (picture) {
      // The taker stands in the scene as a thing that draws nothing. Before each frame its turn comes first: it
      // takes a square picture of the scene from the edge of the crown on the lamp's side, looking at the trunk,
      // with the word given, and hands the frame back its own target. The frame drawn after it must be, byte for
      // byte, the frame drawn with no picture taken (look:views -- --only near-lit,near-lit-picture).
      const takerGeometry = new THREE.BufferGeometry();
      takerGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      const takerMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
      const taker = new THREE.Mesh(takerGeometry, takerMaterial);
      taker.frustumCulled = false;
      taker.renderOrder = -1;
      const taken = new THREE.WebGLRenderTarget(256, 256);
      const lens = new THREE.PerspectiveCamera(90, 1, 0.02, 60);
      lens.position.set(-0.45 * by, 1.0 * by, 0.45 * by);
      lens.lookAt(0, 1.0 * by, 0);
      let taking = false;
      taker.onBeforeRender = (renderer) => {
        if (taking) return;
        taking = true;
        const before = renderer.getRenderTarget();
        const reset = renderer.info.autoReset;
        // The picture's draws are counted with the frame's, so the count tells that the picture was taken.
        renderer.info.autoReset = false;
        renderer.setRenderTarget(taken);
        takeWithFarFir(() => renderer.render(scene, lens));
        renderer.setRenderTarget(before);
        renderer.info.autoReset = reset;
        taking = false;
      };
      scene.add(taker);
      disposables.push(takerGeometry, takerMaterial, taken);
    }
    // The ground and the backdrop are one grey paper under the same lamps, and the crown's shadow falls on them.
    const paper = lookSettings.studyPaper;
    const floorGeometry = new THREE.CircleGeometry(9 * by, 48);
    const floorMaterial = paperMaterial(base, gain, grown.height);
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const wallGeometry = new THREE.PlaneGeometry(40 * by, 16 * by);
    const wall = new THREE.Mesh(wallGeometry, floorMaterial);
    wall.position.set(0, 8 * by, paper.wallAt * by);
    scene.add(wall);
    disposables.push(floorGeometry, wallGeometry, floorMaterial);
    triangles += 50;
    // No base covers the foot here, so the stand is drawn: the same lamps, shaded by the crown as the paper is.
    const stand = standShape(grown.limbs[6]!);
    const standMaterial = paperMaterial(base, gain, grown.height, lookSettings.stand.reflect);
    scene.add(new THREE.Mesh(stand.geometry, standMaterial));
    disposables.push(stand.geometry, standMaterial);
    triangles += stand.triangles;
    if (lightsAt > 0) {
      const amount = Number(words[lightsAt + 1]) > 0 ? Number(words[lightsAt + 1]) : 0;
      // The word nofar leaves out the light of all the bulbs together, to tell what it costs and gives.
      bulbFar.on = !words.includes('nofar');
      const strand = windStrand(grown, amount, seed);
      const bulbs = buildBulbs(grown, strand, 'micro', setColours('warm', ''), { wire: !words.includes('nowire'), fine: words.includes('fine'), light: lit });
      scene.add(bulbs.mesh);
      disposables.push(bulbs);
      triangles += bulbs.triangles;
      if (!bulbs.real) standIns = [...standIns, 'bulbs (stand-in)'];
      // The word bulb stands the lens before one bulb of the strand (close: as near as L1 shows its bulb).
      if (words.includes('bulb') && bulbs.real) {
        // A word such as share111 stands the lens so far off that the glass is that many ten thousandths of the
        // picture's height wide: the measure the fine shapes are picked by (lights.micro.pick).
        const wide = words.find((w) => /^share\d+$/.test(w));
        const micro = lookSettings.lights.micro;
        const asked = wide ? ((Number(wide.slice(5)) / 10000) * (micro.glass.length + micro.socket.length)) / (micro.glass.radius * 2) : 0;
        const lens = bulbLens(grown, bulbs.mesh as THREE.InstancedMesh, asked > 0 ? asked : words.includes('close') ? lookSettings.lights.study.lens.close : lookSettings.lights.study.lens.near);
        if (lens) own = { position: lens.position, target: lens.target, fov: lens.fov, aperture: lens.aperture };
      }
      if (words.includes('alone')) {
        for (const o of scene.children) o.visible = o === bulbs.mesh;
        scene.background = new THREE.Color(0, 0, 0);
      }
    }
  }

  const target = new THREE.Vector3();
  let focus = 1;
  const api: StudyScene = {
    scene,
    camera,
    counts: { triangles },
    standIns,
    fixedCamera: null,
    // Any study may be asked for with a last word straight (spray.straight, tree.tall.straight).
    ...(words.includes('straight') ? { straight: true } : {}),
    setTime() {
      const c = api.fixedCamera ?? own ?? CAMERAS[of];
      camera.position.set(...c.position);
      target.set(...c.target);
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.updateMatrixWorld();
      focus = c.focus ?? camera.position.distanceTo(target);
    },
    lens() {
      return { aperture: (api.fixedCamera ?? own ?? CAMERAS[of]).aperture, focus };
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  api.setTime(0);
  return api;
}
