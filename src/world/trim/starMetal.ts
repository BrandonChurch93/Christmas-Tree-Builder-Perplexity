// The gold star's metal (P1's first cell): satin brass, brushed from the middle of each face out to its tip. The
// faces are flat (./starShape.ts); here a ridge, a valley and the rolled edge are turned softly from one face to
// the next, so a ridge catches a line of light as a pressed one does. The brass gives back the room by rule (the
// room's own sky colours and its four lamps), with no reach into the picture the glass balls mirror. Its glow is
// a share handed by setGlow (row 106's fifth name); until the scene hands it, glowOf reads it from the one level.
import * as THREE from 'three';
import { HASH_GLSL, TRIM_LIGHT_GLSL, type TrimLight } from './light';
import { keeper } from './kept';
import { trimSettings } from './trimSettings';

/**
 * The glow's share read from the scene's one level number, and what is left for the room's light. The scene
 * writes the film's burst as a level over 1, and that is all one number can tell: a steady glow in a dim room and
 * a bright room come to the same number. This is the one place that reading stands; setGlow takes its place.
 */
export function glowOf(level: number): { room: number; glow: number } {
  const over = trimSettings.star.glow.over;
  return { room: Math.min(level, over), glow: Math.max(0, level - over) };
}

const VERTEX = /* glsl */ `
in vec4 ridge;
in vec4 valley;
in vec4 rim;
in vec3 brush;
in float piece;
out vec3 vWorld;
out vec3 vOwn;
out vec3 vNormal;
out vec4 vRidge;
out vec4 vValley;
out vec4 vRim;
out vec3 vBrush;
out vec2 vAt;
out float vPiece;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  mat3 turn = mat3(modelMatrix);
  vWorld = world.xyz;
  vOwn = position;
  vNormal = turn * normal;
  vRidge = vec4(turn * ridge.xyz, ridge.w);
  vValley = vec4(turn * valley.xyz, valley.w);
  vRim = vec4(turn * rim.xyz, rim.w);
  vBrush = turn * brush;
  // Where on its face, in the star's own space: along the brushing and across it. The brushed lines are laid by
  // this, so they stay on the metal when the tree is turned (decision (139), point 6).
  vAt = vec2(dot(position, brush), dot(position, cross(normal, brush)));
  vPiece = piece;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
${HASH_GLSL}
in vec3 vWorld;
in vec3 vOwn;
in vec3 vNormal;
in vec4 vRidge;
in vec4 vValley;
in vec4 vRim;
in vec3 vBrush;
in vec2 vAt;
in float vPiece;
uniform vec3 uBrass;
uniform vec3 uSoft; // how wide a ridge, a valley and the rolled edge turn, in metres
uniform vec4 uRough; // rough along the brushing and across it, how deep the brushed lines, how many a metre
uniform vec4 uGives; // the share of the room given back, of the lamps, of the bulbs, and how much brighter along a face
uniform float uSatin; // the share of the room's wide light the satin gives back
uniform vec2 uCoat; // the lacquer's share of a lamp, and how soon the mirrored room turns from floor to ceiling
uniform vec4 uGlow; // the glow's colour and its share now
uniform vec3 uGlowOn; // how much the faces glow, how much more the ridges, how much darker the sleeve
uniform vec4 uGlowBy; // the little that is added evenly, what a face turned from the glow keeps, how far the glow tints the brass
uniform vec3 uGlowFrom; // where the glow falls from, in the room
uniform vec4 uBurn; // over share 1: what the ridges add, how wide their band, what the core adds, how far it reaches
uniform vec2 uBurnAt; // the height of the star's middle over its zero, and how far the burning pales to white
uniform vec4 uPunch; // holes a metre, a hole's radius as a share of the step, how far its rim leans, how far from an edge none is punched
uniform vec4 uPunchOn; // how much darker a hole is than the metal, how bright the glow through it, the two grains its telling fades between
out vec4 colour;
void main() {
  vec3 flat_ = normalize(vNormal);
  float onRidge = 1.0 - smoothstep(0.0, uSoft.x, vRidge.w);
  float inValley = 1.0 - smoothstep(0.0, uSoft.y, vValley.w);
  float atRim = 1.0 - smoothstep(0.0, uSoft.z, vRim.w);
  vec3 n = normalize(flat_ + (vRidge.xyz - flat_) * onRidge + (vValley.xyz - flat_) * inValley + (vRim.xyz - flat_) * atRim);
  vec3 view = normalize(cameraPosition - vWorld);
  vec3 along = normalize(vBrush - n * dot(vBrush, n));
  vec3 across = cross(n, along);
  // The brushed lines: fine scratches along the brushing, each leaning the face a little; gone before they are
  // finer than the picture's grain, so they never shimmer.
  // On the sleeve they are the rings a lathe leaves.
  float lines = mix(vAt.y, vOwn.y, vPiece) * uRough.w;
  float fine = 1.0 - smoothstep(0.35, 1.0, fwidth(lines));
  float lean = (noise2(vec2(lines, vAt.x * 9.0 * (1.0 - vPiece))) - 0.5) * uRough.z * fine;
  n = normalize(n + across * lean);
  across = cross(n, along);
  // The punched pattern: rows of small holes over each face, every other row set half a step along; none by a
  // ridge, a valley or the edge, and none on the sleeve. Finer than the picture's grain it is its own mean, so
  // it never shimmers. The metal round a hole is pressed in, so its rim catches a lamp as a point.
  vec3 brushed = normalize(vBrush);
  vec2 at = vec2(dot(vOwn, brushed), dot(vOwn, cross(flat_, brushed))) * uPunch.x;
  float grain = max(fwidth(at.x), fwidth(at.y));
  float told = 1.0 - smoothstep(uPunchOn.z, uPunchOn.w, grain);
  vec2 cell = vec2(fract(at.x + 0.5 * mod(floor(at.y), 2.0)), fract(at.y)) - 0.5;
  float from = length(cell);
  float clear = smoothstep(uPunch.w, uPunch.w * 1.5, min(vRidge.w, min(vValley.w, vRim.w))) * (1.0 - vPiece);
  float hole = mix(3.1416 * uPunch.y * uPunch.y, 1.0 - smoothstep(uPunch.y - grain, uPunch.y + grain, from), told) * clear;
  float pressed = smoothstep(uPunch.y, uPunch.y + grain, from) * (1.0 - smoothstep(uPunch.y * 1.3, uPunch.y * 1.9, from)) * told * clear;
  n = normalize(n - (along * cell.x + across * cell.y) * (uPunch.z * pressed / max(from, 1e-3)));
  across = cross(n, along);

  vec3 own = (uToTree * vec4(vWorld, 1.0)).xyz;
  vec4 lit = texture(tLit, clamp((own - uShadeMin) / uShadeSize, 0.0, 1.0));
  // The room given back. Satin scatters it wide, so most of it is the room's light as the face itself looks at
  // it; the rest is the sky's two colours where the mirrored line looks.
  vec3 back = reflect(-view, n);
  vec3 room = mix(uSkyDown, uSkyUp, smoothstep(-uCoat.y, uCoat.y, back.y)) * uGives.x;
  vec3 wide = trimRoom(vWorld, n) * uSatin;
  // The lamps: each a stretched light, narrow along the brushing and wide across it.
  vec3 lamps = vec3(0.0);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float dd = dot(toLight, toLight);
    vec3 l = toLight * inversesqrt(max(dd, 1e-8));
    vec3 h = normalize(l + view);
    float up = max(dot(h, n), 1e-3);
    float a = dot(h, along) / uRough.x;
    float b = dot(h, across) / uRough.y;
    float lobe = exp(-(a * a + b * b) / (up * up));
    float facing = max(dot(n, l) * 0.7 + 0.3, 0.0);
    lamps += uLightColour[i] / max(dd, 0.09) * lobe * facing * mix(uTrimShade.z, 1.0, lit[i]);
  }
  float edge = 1.0 - max(dot(n, view), 0.0);
  edge = edge * edge * edge * edge * edge;
  vec3 brass = mix(uBrass, vec3(1.0), uGives.w * edge) * (1.0 - uGlowOn.z * vPiece);
  vec3 light = wide + (room + lamps * uGives.y) * (uLevel * uTrimShare) + trimBulbs(vWorld, n) * uGives.z;
  // The lacquer over the brass gives a lamp back in the lamp's own colour, so a lit face is paler than a shaded one.
  vec3 coat = lamps * (uGives.y * uCoat.x * uLevel * uTrimShare);
  // The glow: the star's own warm light, none on the sleeve. The brass gives it back in its own colour and face
  // by face, most where a face is turned to where it falls from, so a lit face stands against a darker one and no
  // face washes out; only a little is added evenly. The ridges take the glow's own colour and burn first.
  float turned = smoothstep(-0.1, 0.8, dot(flat_, uGlowFrom));
  float face = uGlowBy.y + (1.0 - uGlowBy.y) * turned * turned;
  vec3 given = brass * mix(vec3(1.0), uGlow.rgb, uGlowBy.z) * (uGlowOn.x * face);
  // Past share 1 (the film's burst) the faces climb by the root of the share, so they keep their facets, and
  // the ridges climb straight, so they are what burns.
  float faces = min(uGlow.a, sqrt(uGlow.a));
  vec3 glow = (given * faces + uGlow.rgb * ((uGlowBy.x + uGlowOn.y * onRidge) * uGlow.a)) * (1.0 - vPiece);
  // The burst alone (the share over 1): the ridges burn in a wider band and the middle of the star burns as a
  // core, both paler than the glow and brighter than white, so the frame's own glow can take them. At share 1
  // and under this adds nothing.
  float over = max(uGlow.a - 1.0, 0.0);
  float band = 1.0 - smoothstep(0.0, uSoft.x * uBurn.y, vRidge.w);
  vec2 off = vec2(vOwn.x, vOwn.y - uBurnAt.x) / uBurn.w;
  float core = exp(-dot(off, off));
  glow += mix(uGlow.rgb, vec3(1.0), uBurnAt.y) * ((uBurn.x * band * band + uBurn.z * core) * over) * (1.0 - vPiece);
  // Through a hole the inside of the star is seen: dark with the glow off, the glow itself with it on, and by
  // the face's own share of it: far off the holes are drawn as their mean, and a mean that were the same on every
  // face would lay one even warmth over all ten and take the facets away.
  vec3 through = uGlow.rgb * (uPunchOn.y * faces * face);
  colour = vec4(mix(brass * light + coat + glow, (brass * light) * (1.0 - uPunchOn.x) + through, hole), 1.0);
}`;

/** The star's material and the two numbers the scene sets on it. */
export interface StarMetal {
  material: THREE.ShaderMaterial;
  /** The room's level as the scene tells it. Until setGlow is called, what stands over 1 in it is the glow. */
  setLevel(level: number): void;
  /** The glow's share: 0 off, 1 on the page, 1 x (1 + burst) in the film. Once called, the level is the room's alone. */
  setGlow(share: number): void;
  /** The star is let go. The kept material stays for the next star; one made for this star alone goes. */
  free(): void;
}

// One material kept from star to star (./kept.ts): its program is the same for every star, the numbers are the star's.
const lend = keeper((uniforms) => new THREE.ShaderMaterial({ name: 'gold star', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms }));

/**
 * The star's metal under a tree's light, for a star `tall` metres from its lowest tips to its top whose middle
 * stands `centre` metres over its zero.
 */
export function starMetal(light: TrimLight, tall: number, centre: number): StarMetal {
  const S = trimSettings.star;
  const glow = new THREE.Vector4(S.glow.colour[0], S.glow.colour[1], S.glow.colour[2], 0);
  const uniforms: Record<string, THREE.IUniform> = {
    ...light.uniforms,
    // The crown lays no shade on the star: it stands over the crown.
    uTrimCrown: { value: new THREE.Vector3(1, 0, 0) },
    // The star keeps its own share of the rig and of the far bulbs: the floor's are fitted to the cloth.
    uTrimShare: { value: S.metal.share },
    uTrimLamps: { value: 1 },
    uTrimLean: { value: new THREE.Vector3(0, 0, 1) },
    uTrimShade: { value: new THREE.Vector3(trimSettings.light.wrap, S.metal.shade[0], S.metal.shade[1]) },
    uTrimBulbs: { value: (light.uniforms.uTrimBulbs!.value as THREE.Vector4).clone().setW(S.metal.far) },
    uSatin: { value: S.metal.satin },
    uCoat: { value: new THREE.Vector2(S.metal.coat, S.metal.split) },
    uBrass: { value: new THREE.Vector3(S.metal.colour[0], S.metal.colour[1], S.metal.colour[2]) },
    uSoft: { value: new THREE.Vector3(S.soft.ridge * tall, S.soft.valley * tall, S.soft.rim * tall) },
    uRough: { value: new THREE.Vector4(S.metal.along, S.metal.across, S.metal.lines, S.metal.linesIn / tall) },
    uGives: { value: new THREE.Vector4(S.metal.mirror, S.metal.lamps, S.metal.bulbs, S.metal.edge) },
    uGlow: { value: glow },
    uGlowOn: { value: new THREE.Vector3(S.glow.faces, S.glow.ridges, 1 - S.metal.sleeveDark) },
    uGlowBy: { value: new THREE.Vector4(S.glow.even, S.glow.kept, S.glow.tint, 0) },
    uGlowFrom: { value: new THREE.Vector3(S.glow.from[0], S.glow.from[1], S.glow.from[2]).normalize() },
    uBurn: { value: new THREE.Vector4(S.glow.burn.ridges, S.glow.burn.wide, S.glow.burn.core, S.glow.burn.reach * tall) },
    uBurnAt: { value: new THREE.Vector2(centre, S.glow.burn.white) },
    uPunch: { value: new THREE.Vector4(S.punch.rows / tall, S.punch.size, S.punch.press, (S.punch.clear * tall) / S.punch.rows) },
    uPunchOn: { value: new THREE.Vector4(S.punch.dark, S.punch.points, S.punch.told[0], S.punch.told[1]) },
  };
  const lent = lend(uniforms);
  let handed = false;
  return {
    material: lent.material,
    free: lent.free,
    setLevel(level) {
      if (handed) {
        light.setLevel(level);
        return;
      }
      const read = glowOf(level);
      light.setLevel(read.room);
      glow.w = read.glow;
    },
    setGlow(share) {
      handed = true;
      glow.w = Math.max(0, share);
    },
  };
}
