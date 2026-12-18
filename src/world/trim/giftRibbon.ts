// The ribbon of a gift (B1, S1e): two bands of satin, one each way over the box, up one side, over the soft edge,
// across the top and down the other side to the cloth. A band lies a little proud of the paper (./giftBox.ts) and
// the second lies over the first, so where they cross on the top one is seen to lie on the other. Both stay
// inside what the stand-in's ribbon took past a gift's box, which is what giftNear in ./standin.ts holds clear.
// Its width comes from the gifts' seed and the gift's number, so adding a gift never changes the ones already there.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { hash01 } from '../../core/random';
import { keeper, type Lent } from './kept';
import { BETWEEN_GLSL, CONTACT_GLSL, HASH_GLSL, TRIM_LIGHT_GLSL, contactUniforms, type TrimLight } from './light';
import type { Gift } from './standin';
import { bowSoft, ribbonWoven, sheenBroad, sheenLoops, trimSettings } from './trimSettings';

/** How wide the ribbon of the gift with this number is (0 the first packed). */
export function ribbonWidth(gift: Gift, index: number): number {
  const R = trimSettings.gifts.ribbon;
  const share = R.width[0] + (R.width[1] - R.width[0]) * hash01(trimSettings.gifts.seed, index, 3);
  return Math.min(R.most, Math.max(R.least, share * Math.min(gift.width, gift.depth)));
}

/** The two bands of one gift, ready to be drawn. */
export interface RibbonShape {
  positions: Float32Array;
  normals: Float32Array;
  /** Three numbers a corner: which way the band's threads run there. */
  threads: Float32Array;
  /**
   * Four numbers a corner: how far across the band from its middle and how far along it from its start (metres),
   * half the band's width, and how high the corner stands over the box's foot.
   */
  band: Float32Array;
  index: Uint32Array;
  triangles: number;
}

/**
 * The ribbon of a gift at one of the three shapes (0 the nearest). `foot` is how high the box's foot stands over
 * the floor. No corner lies further than twice `proud` outside the gift's declared box.
 */
export function ribbonShape(gift: Gift, index: number, level: 0 | 1 | 2, foot = 0): RibbonShape {
  const G = trimSettings.gifts;
  const steps = G.shapes[level].edge;
  const hx = gift.width / 2;
  const hz = gift.depth / 2;
  const soft = Math.min(G.edge, hx / 3, (gift.height - foot) / 6, hz / 3);
  const halfWide = ribbonWidth(gift, index) / 2;
  const cos = exact.cos(gift.turn);
  const sin = exact.sin(gift.turn);
  const line = 2 * (steps + 1) + 2;
  const corners = 2 * line * 2;
  const positions = new Float32Array(corners * 3);
  const normals = new Float32Array(corners * 3);
  const threads = new Float32Array(corners * 3);
  const band = new Float32Array(corners * 4);
  const index_ = new Uint32Array(2 * (line - 1) * 6);
  let c = 0;
  let k = 0;
  // The first band runs along the box's width, the second along its depth and lies over the first.
  for (let b = 0; b < 2; b += 1) {
    const half = b === 0 ? hx : hz;
    const lift = G.ribbon.proud * (b + 1);
    const round = soft + lift;
    // The band's line from the foot of one side to the foot of the other: where it is (along, up), which way it
    // faces and which way it runs.
    const pts: [number, number, number, number][] = [[-half - lift, foot, -1, 0]];
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * (Math.PI / 2);
      pts.push([-(half - soft) - round * exact.cos(a), gift.height - soft + round * exact.sin(a), -exact.cos(a), exact.sin(a)]);
    }
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * (Math.PI / 2);
      pts.push([half - soft + round * exact.sin(a), gift.height - soft + round * exact.cos(a), exact.sin(a), exact.cos(a)]);
    }
    pts.push([half + lift, foot, 1, 0]);
    const first = c;
    let along = 0;
    pts.forEach(([u, y, nu, ny], i) => {
      if (i > 0) {
        const du = u - pts[i - 1]![0];
        const dy = y - pts[i - 1]![1];
        along += Math.sqrt(du * du + dy * dy);
      }
      // The band runs a quarter turn on from the way it faces.
      const tu = ny;
      const ty = -nu;
      for (let s = 0; s < 2; s += 1) {
        const v = (s === 0 ? -1 : 1) * halfWide;
        // On the first band `u` is the box's width and the band is wide along its depth; on the second the other way.
        const x = b === 0 ? u : -v;
        const z = b === 0 ? v : u;
        const nx = b === 0 ? nu : 0;
        const nz = b === 0 ? 0 : nu;
        const tx = b === 0 ? tu : 0;
        const tz = b === 0 ? 0 : tu;
        positions[c * 3] = gift.x + x * cos + z * sin;
        positions[c * 3 + 1] = y;
        positions[c * 3 + 2] = gift.z - x * sin + z * cos;
        normals[c * 3] = nx * cos + nz * sin;
        normals[c * 3 + 1] = ny;
        normals[c * 3 + 2] = -nx * sin + nz * cos;
        threads[c * 3] = tx * cos + tz * sin;
        threads[c * 3 + 1] = ty;
        threads[c * 3 + 2] = -tx * sin + tz * cos;
        band[c * 4] = v;
        band[c * 4 + 1] = along;
        band[c * 4 + 2] = halfWide;
        band[c * 4 + 3] = y - foot;
        c += 1;
      }
    });
    for (let i = 0; i < line - 1; i += 1) {
      const o = first + i * 2;
      index_[k] = o;
      index_[k + 1] = o + 1;
      index_[k + 2] = o + 2;
      index_[k + 3] = o + 1;
      index_[k + 4] = o + 3;
      index_[k + 5] = o + 2;
      k += 6;
    }
  }
  return { positions, normals, threads, band, index: index_, triangles: index_.length / 3 };
}

/**
 * The mark of a bow, in metres: a corner of a bow carries its height over the foot and this much more in the
 * fourth number of `band`, and by it the satin knows a bow from a band (no gift stands half so high). The foot's
 * shade, read from the same number, is nothing at a bow's height either way.
 */
export const BOW_MARK = 10;

const VERTEX = /* glsl */ `
in vec3 thread;
in vec4 band;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vThread;
out vec4 vBand;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * normal;
  vThread = mat3(modelMatrix) * thread;
  vBand = band;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
${CONTACT_GLSL}
${BETWEEN_GLSL}
${HASH_GLSL}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vThread;
in vec4 vBand;
uniform vec3 uRibbon;
uniform vec4 uSatin; // how narrow the sheen and how strong, how much of it is white, how much darker the woven edges
uniform vec4 uSatinLie; // how narrow the sheen across the threads; how far the face turns aside in a streak, a streak's width and its length
uniform vec4 uRibbonLow; // how much darker the foot of a band and how far up; the share of a plain light the satin gives back dull; the share of its far side's light that comes through
uniform float uSatinWide; // the share of the room's and the bulbs' one-sided light the satin gives back as sheen
uniform float uSatinCamber; // how far the band's face turns aside from its middle to its woven edge
uniform vec4 uWoven; // the ribbon woven: the word's share (0: off), a rib's width in metres, how far a rib turns the face, how much deeper its hollow
uniform vec4 uWovenOn; // a rib told whole under this share of a rib to a pixel and not at all over this one; the lit colour kept whole up to here and bent under here
uniform float uWovenDeep; // how much deeper the band is at its woven edges than along its middle
uniform float uBowSoft; // on a bow: the share of its far side's one-sided light that comes through as a soft light (0: off)
uniform vec2 uSheenBroad; // on a band: by how much more its held colour stands along its middle (0: off), and how far across the light reaches
uniform vec3 uSheenBow; // on a bow: how many times its lit colour is taken before the hold (0: off), by how much more its held colour stands along the middle of its width, and the lit colour from which the lift is whole
uniform float uBowGlint; // on a bow: the share of the lamps' glint it keeps
uniform vec4 uBow; // on a bow: the share of a plain light it gives back dull, the share of its far side's light that comes through, the share of the wide lights' sheen it keeps; and the height by which a bow is known
out vec4 colour;
void main() {
  vec3 n = normalize(vNormal);
  // A loop of the bow is seen from inside too.
  if (!gl_FrontFacing) n = -n;
  vec3 thread = normalize(vThread);
  vec3 view = normalize(cameraPosition - vWorld);
  // Satin does not lie dead flat: it lies in soft streaks along its threads, its face turned a little aside in
  // each, so its sheen stands in bands along the ribbon (S1e, B1). The streaks are told by the place across and
  // along the band alone: told by its width too, they broke into dots where a bow's loop widens from its knot.
  float streak = noise2(vec2(vBand.x / uSatinLie.z, vBand.y / uSatinLie.w)) - 0.5;
  // Nor does a drawn band lie flat across: it stands a little round from edge to edge, so its light and its sheen
  // change across it and a soft light runs along its length (decision (838), point 4).
  vec3 aside = normalize(cross(n, thread));
  n = normalize(n + (2.0 * uSatinLie.y * streak + uSatinCamber * clamp(vBand.x / vBand.z, -1.0, 1.0)) * aside);
  // THE RIBBON WOVEN (on by decision (963); nothing of it is run while its share is 0). A woven ribbon has a
  // fine rib across it: each rib turns the face a little along the thread, so the light and the sheen break rib
  // by rib. A rib is told only where it is wider than a pixel; under that the band is as it was.
  float ribbed = 0.0;
  if (uWoven.x > 0.0) {
    float fine = max(fwidth(vBand.y), 1e-7) / uWoven.y;
    ribbed = uWoven.x * (1.0 - smoothstep(uWovenOn.x, uWovenOn.y, fine)) * cos(6.2831853 * vBand.y / uWoven.y);
    n = normalize(n + uWoven.z * ribbed * thread);
  }
  // The woven edges: the outer tenth of the band each side, a little darker.
  float rim = smoothstep(0.8, 0.95, abs(vBand.x) / vBand.z);
  vec3 satin = uRibbon * (1.0 - uSatin.w * rim) * (1.0 - uRibbonLow.x * exp(-vBand.w / uRibbonLow.y));
  // Satin is thin: a face turned from the light still takes a share of what falls on its other side.
  float shade = giftShadeOn(vWorld, n);
  // A bow is known by its height: its corners carry the mark over their own (./giftBow.ts). Its loops stand free
  // and open to the bulbs, so its satin has numbers of its own, or it reads as a hot red (decision (886)).
  float bow = step(0.5 * uBow.w, vBand.w);
  float body = mix(uRibbonLow.z, uBow.x, bow);
  vec3 light = max(trimRoom(vWorld, n) + trimBulbs(vWorld, n), mix(uRibbonLow.w, uBow.y, bow) * (trimRoom(vWorld, -n) + trimBulbs(vWorld, -n))) * shade;
  vec3 sheen = trimSheen(vWorld, n, thread, view, uSatin.x, uSatinLie.x) * (uSatin.y * mix(1.0, uBowGlint, bow) * shade);
  // The room and the tree's bulbs are wide lights with no one place to shine from. A thread throws the eye's line
  // back in a ring about itself; of that ring the way nearest the face's own is read, and the satin gives back
  // what comes from that way over what comes from the way against it: the light's one-sided share, none of its
  // even one. So a band that lies under the light shines and a band on a box's side stays deep.
  float lean = dot(view, thread);
  vec3 toward = normalize(n - thread * dot(n, thread)) * sqrt(max(1.0 - lean * lean, 0.0)) - thread * lean;
  // A wide light's sheen is no white glint: it comes back in the thread's own dye.
  vec3 sided = trimRoom(vWorld, toward) + trimBulbs(vWorld, toward) - trimRoom(vWorld, -toward) - trimBulbs(vWorld, -toward);
  // THE BOW'S SOFT SIDE (on by decision (990); its share is 0 where bow=plain is said, and then this is the line as it was).
  // A loop's face turned from the tree had no sheen at all and stood as a black line on the band beneath it. Satin
  // is thin: of the one-sided light on its far side a share comes through, soft, on a bow alone.
  vec3 wide = (max(sided, vec3(0.0)) + (uBowSoft * bow) * max(-sided, vec3(0.0))) * (uSatinWide * mix(1.0, uBow.z, bow) * shade);
  colour = vec4(satin * (light * body + wide) + mix(satin, vec3(1.0), uSatin.z) * sheen, 1.0);
  if (uWoven.x > 0.0) {
    vec3 lit = satin * (light * body + wide);
    // Under the tree's bulbs a band on a box's top burnt to one flat signal red. Its lit colour is kept whole up
    // to a first amount and bends under a second, its hue kept: a deep red that still has a light and a dark.
    float top = max(lit.r, max(lit.g, lit.b));
    float room = uWovenOn.w - uWovenOn.z;
    float held = top < uWovenOn.z ? top : uWovenOn.z + room * (1.0 - exp(-(top - uWovenOn.z) / room));
    // A lighter stripe runs down the band's middle and it deepens to its woven edges; the hollow between two
    // ribs is deeper than a rib's back.
    float across = clamp(vBand.x / vBand.z, -1.0, 1.0);
    float woven = (held / max(top, 1e-6)) * (1.0 - uWovenDeep * across * across) * (1.0 - uWoven.w * (0.5 - 0.5 * ribbed));
    // THE BROAD SHEEN (decision (963), point 7; ON with the loops' by decision (1034), point 1). The hold keeps the wide lights'
    // sheen under its ceiling with the rest, so no soft light was left along the band's length. Along the middle
    // the held colour stands a share higher and falls off softly to the edges; ribs and edges keep their depth.
    woven *= 1.0 + (uSheenBroad.x * (1.0 - bow)) * exp(-across * across / (uSheenBroad.y * uSheenBroad.y));
    // THE LOOPS TAKE THE LIGHT (decision (1014), point 4; ON by decision (1034), point 1; off where sheen=off is said). The line above leaves
    // a bow out, and a bow's own numbers keep it far under the hold, so beside a band with its sheen the loops
    // stood deep and dull. A bow's lit colour is taken some times over before the hold, which keeps it from a hot
    // red as it keeps the band, and the same soft light stands along the middle of its width. A sheen is of the
    // light: the lift is whole on a face the light falls on and less on one in shade, so the hollows keep their dark.
    if (uSheenBow.x > 0.0 && bow > 0.5) {
      float lifted = top * (1.0 + (uSheenBow.x - 1.0) * min(top / uSheenBow.z, 1.0));
      float heldUp = lifted < uWovenOn.z ? lifted : uWovenOn.z + room * (1.0 - exp(-(lifted - uWovenOn.z) / room));
      woven *= (heldUp / max(held, 1e-6)) * (1.0 + uSheenBow.y * exp(-across * across / (uSheenBroad.y * uSheenBroad.y)));
    }
    colour.rgb += lit * (uWoven.x * (woven - 1.0));
  }
}`;

/**
 * The material of the gifts' ribbon under a tree's light. A band drawn with it carries `thread` and `band`. It is
 * drawn from both sides, since the bow's loops (./giftBow.ts) are seen from inside too.
 */
export function ribbonMaterial(light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform> = contactUniforms().uniforms): THREE.ShaderMaterial {
  return make(numbers(light, colour, shade));
}

/**
 * The same material, kept from one set of gifts to the next (./kept.ts): its program is the same for every
 * ribbon, the numbers are this ribbon's. The gifts let it go by `free`.
 */
export function ribbonLent(light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform> = contactUniforms().uniforms): Lent {
  return lend(numbers(light, colour, shade));
}

const numbers = (light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform>): Record<string, THREE.IUniform> => {
  const G = trimSettings.gifts;
  const c = new THREE.Color(colour);
  return {
    ...light.uniforms,
    ...shade,
    uRibbon: { value: new THREE.Vector3(c.r, c.g, c.b) },
    uSatin: { value: new THREE.Vector4(G.ribbon.tight, G.ribbon.sheen, G.ribbon.pale, G.ribbon.edge) },
    uSatinLie: { value: new THREE.Vector4(G.ribbon.across, G.ribbon.streak, G.ribbon.streakWide, G.ribbon.streakLong) },
    uSatinWide: { value: G.ribbon.wide },
    uSatinCamber: { value: G.ribbon.camber },
    // The ribbon woven: on (share 1) by decision (963); share 0 where ribbon=plain is said (./trimSettings.ts, ribbonWoven).
    uWoven: { value: new THREE.Vector4(ribbonWoven() ? 1 : 0, G.ribbonWoven.rib, G.ribbonWoven.lean, G.ribbonWoven.valley) },
    uWovenOn: { value: new THREE.Vector4(G.ribbonWoven.told[0], G.ribbonWoven.told[1], G.ribbonWoven.hold[0], G.ribbonWoven.hold[1]) },
    uWovenDeep: { value: G.ribbonWoven.deep },
    // The bow's soft side: on by decision (990); share 0 where bow=plain is said (./trimSettings.ts, bowSoft).
    uBowSoft: { value: bowSoft() ? G.bowSoft.share : 0 },
    // The sheen: on band and bow together by decision (1034) (./trimSettings.ts, sheenLoops). The word sheen=off
    // gives 0 to both; sheen=broad gives the band its sheen alone (sheenBroad).
    uSheenBroad: { value: new THREE.Vector2(sheenBroad() || sheenLoops() ? G.sheenBroad.share : 0, G.sheenBroad.wide) },
    uSheenBow: { value: new THREE.Vector3(sheenLoops() ? G.sheenLoops.lift : 0, sheenLoops() ? G.sheenLoops.share : 0, G.sheenLoops.lit) },
    uBowGlint: { value: G.bow.satin.glint },
    uBow: { value: new THREE.Vector4(G.bow.satin.body, G.bow.satin.through, G.bow.satin.wide, BOW_MARK) },
    uRibbonLow: { value: new THREE.Vector4(G.paper.low, G.paper.lowReach, G.ribbon.body, G.ribbon.through) },
  };
};
const make = (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ name: 'gift ribbon', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms });
const lend = keeper(make);
