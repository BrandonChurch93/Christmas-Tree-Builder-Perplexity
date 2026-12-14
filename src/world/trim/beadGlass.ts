// The crystal beads' glass (G1's second cell, S1-G), made by rule. A cut bead is clear: what the eye takes from it
// is what stands behind it, the room's light gathered at its edge, the room mirrored facet by facet, a lamp or a
// bulb flashing on the few facets turned to mirror it, one or two facets that mirror a lamp whole (G1's white
// window), and here and there a facet that splits its light to a colour. The beads are laid over the picture drawn
// before them, each facet hiding its own share of it, so the body is seen through without a second picture of the
// scene: the view is broken facet by facet and is not bent (what a facet shows lies straight behind it); the
// lamps, the bulbs and the sky are taken along each facet's own bent line. No picture is read, so the whole
// garland is one plain draw; no number here comes from a clock, so a still eye sees a still bead. The share of the garland that is drawn (uDrawn) is one number for every draw of a frame.
import * as THREE from 'three';
import { HASH_GLSL, TRIM_LIGHT_GLSL, type TrimLight } from './light';
import { trimSettings } from './trimSettings';

const VERTEX = /* glsl */ `
${HASH_GLSL}
in vec4 link; // where the second bead's middle lies in the first one's frame, and how far along the garland the link lies
in vec2 bead; // the first bead across and the second, in metres
in float part; // 0 the first bead, 1 the second, 2 the thread
uniform vec2 uDrawn; // the garland is drawn from this share of its length to this one
uniform vec2 uSmall; // a big bead's share of the picture's height under which it is drawn wholly as from far, and over which not at all
flat out float vSmall;
out vec3 vWorld;
out vec3 vBall;
out float vPart;
flat out vec3 vFacet;
flat out vec3 vSeed;
void main() {
  float lone = bead.y > 0.0 ? 0.0 : 1.0;
  vec3 own;
  if (part < 0.5) own = position * bead.x;
  else if (part < 1.5) own = link.xyz + position * bead.y;
  else own = link.xyz * (position.x - 0.5 * lone) + vec3(0.0, position.y, position.z);
  mat4 placed = modelMatrix * instanceMatrix;
  vec4 world = placed * vec4(own, 1.0);
  mat3 turn = mat3(placed);
  vWorld = world.xyz;
  vBall = turn * (part < 1.5 ? position : normal);
  vPart = part;
  vFacet = turn * normal;
  // Three numbers of the facet alone: the same at its three corners, since they carry the one normal.
  vec2 cell = vec2(normal.x * 4096.0 + float(gl_InstanceID) * 3.0 + part * 0.5, normal.y * 2048.0 + normal.z * 1024.0);
  vSeed = vec3(hash1(cell), hash1(cell + vec2(17.0, 5.0)), hash1(cell + vec2(3.0, 29.0)));
  // How small the bead is in the picture: its share of the picture's height, the same for every lens and every size of picture.
  vec4 middle = viewMatrix * placed * vec4(part < 0.5 ? vec3(0.0) : link.xyz * (part < 1.5 ? 1.0 : 0.5), 1.0);
  float tall = max(bead.x, bead.y) * projectionMatrix[1][1] / (2.0 * max(-middle.z, 1e-4));
  vSmall = 1.0 - smoothstep(uSmall.x, uSmall.y, tall);
  gl_Position = link.w < uDrawn.x || link.w > uDrawn.y ? vec4(0.0, 0.0, -2.0, 1.0) : projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
in vec3 vWorld;
in vec3 vBall;
in float vPart;
flat in vec3 vFacet;
flat in vec3 vSeed;
flat in float vSmall;
uniform vec4 uWhole; // from far: the share of what stands behind that the whole bead hides, the lamps' light spread over it, its white point, how narrow
uniform vec3 uGlass;
uniform vec4 uBody; // the share of the room's light a facet gives, how far facets differ, what the edge adds, from how far out
uniform vec4 uFlash; // a lamp's flash, how narrow, the share thrown back from the far side, the sky's share along the mirrored line
uniform vec4 uBulbs; // a near bulb's flash, how narrow, the share of the bulbs' light that fills the bead, 0
uniform vec2 uSpeck; // the share of facets that split their light to a colour, and how far from white
uniform vec3 uSee; // the least share of what stands behind that a facet hides, what the cut adds at most, the rim's share
uniform vec4 uWindow; // the two cosines a facet's turn to a lamp's mirrored line eases between, times the lamp's light, at the most
uniform float uWindowWhite; // how far a window stands from the lamp's colour toward white
uniform vec3 uThread;
out vec4 colour;
void main() {
  vec3 view = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vFacet);
  if (vPart > 1.5) {
    colour = vec4(uThread * (trimRoom(vWorld, n) + trimBulbs(vWorld, n)), 1.0);
    return;
  }
  vec3 ball = normalize(vBall);
  float facing = max(dot(ball, view), 0.0);
  // The room's light from both sides of the facet: glass lets through what falls on its far side.
  vec3 around = (trimRoom(vWorld, n) + trimRoom(vWorld, -n)) * 0.5;
  // A facet stands over or under the others by where the eye is: a far facet's line turns with the eye.
  vec3 deep = normalize(vSeed * 2.0 - 1.0);
  float stands = 1.0 + uBody.y * sin(dot(deep, view) * 9.0 + vSeed.x * 6.2832);
  float rim = smoothstep(uBody.w, 1.0, 1.0 - facing);
  // The body seen through: a facet hides its own share of what stands behind it, the rim nearly all.
  float cover = mix(uSee.x + uSee.y * vSeed.x * vSeed.x, uSee.z, rim);
  // The room mirrored on the facet, most along the glass.
  float along = 1.0 - max(dot(n, view), 0.0);
  float gives = 0.04 + 0.96 * along * along * along * along * along;
  vec3 back = reflect(-view, n);
  vec3 sky = mix(uSkyDown, uSkyUp, smoothstep(-0.4, 0.4, back.y)) * (uFlash.w * gives * uLevel * uTrimShare);
  // The lamps: a flash on a facet turned to mirror one, and a weaker one thrown back from the far side.
  vec3 own = (uToTree * vec4(vWorld, 1.0)).xyz;
  vec4 lit = texture(tLit, clamp((own - uShadeMin) / uShadeSize, 0.0, 1.0));
  vec3 inner = normalize(deep - n * 0.6);
  vec3 lamps = vec3(0.0);
  vec3 window = vec3(0.0);
  float shut = 0.0;
  // From far a bead's facets are not told apart: what they carry together lies on the bead as a whole.
  vec3 spread = vec3(0.0);
  vec3 point = vec3(0.0);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float dd = dot(toLight, toLight);
    vec3 h = normalize(toLight * inversesqrt(max(dd, 1e-8)) + view);
    float flash = pow(max(dot(h, n), 0.0), uFlash.y) + uFlash.z * pow(max(dot(h, inner), 0.0), uFlash.y);
    vec3 lamp = uLightColour[i] / max(dd, 0.09) * (mix(uTrimShade.z, 1.0, lit[i]) * uLampUp[i] * uLevel * uTrimShare);
    lamps += lamp * flash;
    // The window: the facet turned to mirror the lamp carries it whole, near white.
    float turned = smoothstep(uWindow.x, uWindow.y, dot(h, n));
    float bright = dot(lamp, vec3(0.2126, 0.7152, 0.0722));
    float carried = min(bright * uWindow.z, uWindow.w) * turned;
    window += mix(lamp / max(bright, 1e-6), vec3(1.0), uWindowWhite) * carried;
    shut = max(shut, min(carried, 1.0));
    vec3 white = mix(lamp / max(bright, 1e-6), vec3(1.0), uWindowWhite);
    spread += white * bright * (0.5 + 0.5 * dot(toLight * inversesqrt(max(dd, 1e-8)), ball));
    point += white * (min(bright * uWindow.z, uWindow.w) * pow(max(dot(h, ball), 0.0), uWhole.w));
  }
  lamps *= uFlash.x;
  cover = max(cover, shut);
  // The tree's near bulbs, mirrored the same way, in the tree's own frame.
  mat3 toTree = mat3(uToTree);
  vec3 nOwn = toTree * n;
  vec3 innerOwn = toTree * inner;
  vec3 viewOwn = toTree * view;
  vec3 ballOwn = toTree * ball;
  vec4 to[4];
  vec3 light[4];
  vec3 glints = vec3(0.0);
  int count = bulbsAt(own, to, light);
  for (int i = 0; i < 4; i += 1) {
    if (i >= count) break;
    vec3 h = normalize(to[i].xyz + viewOwn);
    glints += light[i] * (pow(max(dot(h, nOwn), 0.0), uBulbs.y) + uFlash.z * pow(max(dot(h, innerOwn), 0.0), uBulbs.y));
    point += light[i] * (uBulbs.x * pow(max(dot(h, ballOwn), 0.0), uWhole.w));
  }
  vec3 filled = trimBulbs(vWorld, ball) * uBulbs.z;
  // Here and there a facet splits its light: most to a blue, a few to a red, as S1-G has them.
  float turn = vSeed.y < 0.75 ? 0.58 + vSeed.y * 0.16 : 0.97;
  vec3 hue = clamp(abs(fract(turn + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  vec3 tint = mix(vec3(1.0), hue, vSeed.z < uSpeck.x ? uSpeck.y : 0.0);
  vec3 glass = uGlass * tint;
  // Laid over the picture behind: the light the bead gives of its own, and the share of that picture it hides.
  float whole = max(cover, uWhole.x * vSmall);
  colour = vec4(glass * ((around * uBody.x + filled + spread * (uWhole.y * vSmall)) * whole + around * (uBody.z * rim)) * stands + sky + (lamps + glints * uBulbs.x) * tint + window + point * (uWhole.z * vSmall), max(whole, min(dot(point, vec3(0.3333)) * uWhole.z * vSmall, 1.0)));
}`;

/** The beads' material and what the scene sets on it. */
export interface BeadGlass {
  material: THREE.ShaderMaterial;
  /** The part of the garland that is drawn, as two places along it (drawnRange in ./beadShape.ts): whole until it is set. */
  drawn: THREE.Vector2;
  /** Says which of the three shapes is drawn: the window's facet is as wide as that shape's cut. */
  setShape(shape: 0 | 1 | 2): void;
  /** The garland is let go. The kept material stays for the next garland; one made for this garland alone goes. */
  free(): void;
}

// The page lets a garland go before it makes the next one. A material let go takes its program with it, and the
// next garland's first frame then waits for the same program to be made again (MEASURED on the page: about 3.9 s
// where the picture is drawn by software, at every change of garland, drape or rows). So one material is kept from
// garland to garland and lent to one garland at a time, its numbers set anew at each lending. A second garland
// that stands while the first still holds it gets a material of its own, let go with it, as before.
let kept: THREE.ShaderMaterial | null = null;
let lent = false;

/** The glass of a garland of beads under a tree's light. */
export function beadGlass(light: TrimLight): BeadGlass {
  const G = trimSettings.beads.glass;
  const drawn = new THREE.Vector2(-1, 2);
  const window = new THREE.Vector4(G.window.from[0]![0], G.window.from[0]![1], G.window.gain, G.window.most);
  const uniforms: Record<string, THREE.IUniform> = {
    ...light.uniforms,
    // The beads hang on the crown, not under it: the shade of the crown on the floor is not theirs.
    uTrimCrown: { value: new THREE.Vector3(1, 0, 0) },
    uTrimShare: { value: G.share },
    uTrimLamps: { value: 1 },
    uTrimLean: { value: new THREE.Vector3(0, 0, 1) },
    uTrimShade: { value: new THREE.Vector3(trimSettings.light.wrap, G.shade[0], G.shade[1]) },
    uTrimBulbs: { value: (light.uniforms.uTrimBulbs!.value as THREE.Vector4).clone().setW(G.far) },
    uGlass: { value: new THREE.Vector3(G.colour[0], G.colour[1], G.colour[2]) },
    uBody: { value: new THREE.Vector4(G.body, G.differ, G.rim, G.rimFrom) },
    uFlash: { value: new THREE.Vector4(G.lamps, G.tight, G.inner, G.mirror) },
    uBulbs: { value: new THREE.Vector4(G.bulbs, G.bulbsTight, G.glow, 0) },
    uSpeck: { value: new THREE.Vector2(G.speck, G.speckDeep) },
    uThread: { value: new THREE.Vector3(G.thread[0], G.thread[1], G.thread[2]) },
    uDrawn: { value: drawn },
    uSee: { value: new THREE.Vector3(G.see[0], G.see[1], G.see[2]) },
    uWindow: { value: window },
    uWindowWhite: { value: G.window.white },
    uSmall: { value: new THREE.Vector2(G.small.from[0], G.small.from[1]) },
    uWhole: { value: new THREE.Vector4(G.small.see, G.small.lamps, G.small.point, G.small.tight) },
  };
  // Laid over what is drawn before it (the light it gives is whole, the picture behind keeps what the bead does not hide);
  // the beads still write how far they stand, so a nearer bead hides a farther one and the lens knows them.
  const make = (): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({ name: 'crystal beads', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, premultipliedAlpha: true });
  let material: THREE.ShaderMaterial;
  if (lent) material = make();
  else {
    lent = true;
    if (kept) {
      // The same list the renderer holds, with this garland's numbers in it: every name is set anew.
      for (const name of Object.keys(kept.uniforms)) delete kept.uniforms[name];
      Object.assign(kept.uniforms, uniforms);
    } else kept = make();
    material = kept;
  }
  let gone = false;
  return {
    material,
    free() {
      if (gone) return;
      gone = true;
      if (material === kept) lent = false;
      else material.dispose();
    },
    drawn,
    setShape(shape) {
      window.set(G.window.from[shape]![0], G.window.from[shape]![1], G.window.gain, G.window.most);
    },
  };
}
