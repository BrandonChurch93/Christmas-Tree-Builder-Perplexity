// The gold star's metal (P1's first cell): satin brass, brushed from the middle of each face out to its tip. The
// faces are flat (./starShape.ts); here a ridge, a valley and the rolled edge are turned softly from one face to
// the next, so a ridge catches a line of light as a pressed one does. The brass gives back the room by rule (the
// room's own sky colours and its four lamps), with no reach into the picture the glass balls mirror. Its glow is
// a share handed by setGlow (row 106's fifth name); until the scene hands it, glowOf reads it from the one level.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { HASH_GLSL, TRIM_LIGHT_GLSL, type TrimLight } from './light';
import { keeper } from './kept';
import { starDeep, trimSettings } from './trimSettings';

/**
 * The glow's share read from the scene's one level number, and what is left for the room's light. The scene
 * writes the film's burst as a level over 1, and that is all one number can tell: a steady glow in a dim room and
 * a bright room come to the same number. This is the one place that reading stands; setGlow takes its place.
 */
export function glowOf(level: number): { room: number; glow: number } {
  const over = trimSettings.star.glow.over;
  return { room: Math.min(level, over), glow: Math.max(0, level - over) };
}

/**
 * The mean of the glow's ring round a hole over the metal of one step of the punch: the ring is whole at the
 * hole's rim (`size` of a step from its middle) and eases to nothing at `reach`. This is what the ring is drawn
 * as where the punch is finer than the picture's grain.
 */
export function ringMean(size: number, reach: number): number {
  if (reach <= size) return 0;
  // 256 steps: at reach 0.5 the sum of 64 was 8 millionths off the true mean, past what its test allows.
  const N = 256;
  let sum = 0;
  for (let i = 0; i < N; i += 1) {
    const r = size + ((i + 0.5) / N) * (reach - size);
    const t = (r - size) / (reach - size);
    sum += (1 - t * t * (3 - 2 * t)) * r;
  }
  const ring = 2 * Math.PI * sum * ((reach - size) / N);
  return ring / (1 - Math.PI * size * size);
}

/**
 * The mean over its own step of a group's point of light: whole inside half of `wide`, eased to nothing at `wide`
 * (both as shares of the group's step).
 */
export function groupMean(wide: number): number {
  const N = 64;
  let sum = 0;
  for (let i = 0; i < N; i += 1) {
    const r = ((i + 0.5) / N) * wide;
    const t = Math.min(1, Math.max(0, (r - 0.5 * wide) / (0.5 * wide)));
    sum += (1 - t * t * (3 - 2 * t)) * r;
  }
  return Math.min(1, 2 * Math.PI * sum * (wide / N));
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
flat out float vFace;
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
  // Where on its face, in the star's own space: along the brushing and across it. The brushed lines and the punch
  // are laid by this, so they stay on the metal when the tree is turned (decision (139), point 6).
  vAt = vec2(dot(position, brush), dot(position, cross(normal, brush)));
  // A whole number of the face's own, by the way it looks in the star's own space: the seed of its holes.
  vFace = floor(dot(normal, vec3(12.9898, 78.233, 37.719)) * 20.0);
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
flat in float vFace;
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
uniform vec2 uGlowTurn; // how straight a face must look there to take none of the glow, and all of it
uniform vec4 uSpill; // round a hole on a glowing face: the glow's share at its rim, how far it reaches in steps, its mean over a step; and how much brighter the mirrored room is toward a lamp
uniform vec3 uShake; // a hole's middle shaken by this share of the step each way, its size smaller by up to this share, and the holes' mean share of the metal
uniform vec3 uTint; // on a glowing face the metal between the holes loses this share of its green and of its blue, and this share of that lies far from any hole
uniform vec2 uHalo; // on a glowing face: the share of its red the metal between the holes loses with its green and blue, and how far the metal at a hole's rim is drawn toward the hole's own colour, easing to nothing at the spill's reach
uniform vec4 uFar; // far off, on a glowing face: how many steps of the punch make one group of holes, how wide a group's point of light is in its own step, that point's mean over its step, and how far the holes' mean is gathered into the groups
uniform float uCool; // the lacquer's share of a lamp that is bluer than red
uniform vec2 uRoomBy; // how narrowly the mirrored room is brighter toward a lamp, and how much lighter the floor is mirrored than the room's own lower colour
uniform vec3 uVary; // how far one hole's light lies under the next, how far the light behind falls off from the star's middle to a tip, one over a tip's distance
uniform vec4 uBurn; // over share 1: what the ridges add, how wide their band, what the core adds, how far it reaches
uniform vec2 uBurnAt; // the height of the star's middle over its zero, and how far the burning pales to white
uniform vec4 uPunch; // holes a metre, a hole's radius as a share of the step, how far its rim leans, how far from an edge none is punched
uniform vec4 uPunchOn; // how much darker a hole is than the metal, how bright the glow through it, the two grains its telling fades between
uniform vec4 uDeep; // the holes seen through: the word's share (0: off), the metal's thickness in steps of the punch, the lit inside's share straight through, how much the pressed rim shades the metal
uniform vec4 uDeepOn; // the two cosines between which the lit inside comes, and the wall's share of the room's light and of the glow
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
  // The rows run along the ridge and are counted from it, so both faces of an arm carry the same rows; side
  // says which way from the ridge this face lies, for the lean of a hole's rim.
  float side = sign(dFdx(vAt.y) * dFdx(vRidge.w) + dFdy(vAt.y) * dFdy(vRidge.w));
  vec2 at = vec2(vAt.x, vRidge.w) * uPunch.x;
  // Never nothing (decision (408)): on the sleeve both of these are the same at every corner, so their change over a
  // pixel is 0 there, and a smoothstep whose two edges meet is undefined. On a face the grain is far over this.
  float grain = max(max(fwidth(at.x), fwidth(at.y)), 1e-6);
  float told = 1.0 - smoothstep(uPunchOn.z, uPunchOn.w, grain);
  float row = floor(at.y);
  float step_ = at.x + 0.5 * mod(row, 2.0);
  // Each hole has its own seed: its place in the rows and its face, both of the star's own space, so a hole is
  // the same hole at every turn. By it the hole's middle is shaken from its place in the rows and its size is
  // made smaller; a hole with its rim stays inside its own step, so no hole is cut by the next one's.
  vec2 id = vec2(floor(step_) + vFace, row + vFace * 3.0);
  vec2 raw = vec2(fract(step_), fract(at.y)) - 0.5;
  vec2 cell = raw - (vec2(hash1(id + 17.0), hash1(id + 41.0)) - 0.5) * (2.0 * uShake.x);
  float sized = uPunch.y * (1.0 - uShake.y * hash1(id + 73.0));
  float within = 1.0 - smoothstep(0.4, 0.5, max(abs(raw.x), abs(raw.y)));
  float from = length(cell);
  cell.y *= side;
  float clear = smoothstep(uPunch.w, uPunch.w * 1.5, min(vRidge.w, min(vValley.w, vRim.w))) * (1.0 - vPiece);
  // Far off, where the holes are drawn as their mean, a glowing face would stand as one flat colour. There the
  // holes of such a face are told in groups: a coarser lattice in the same rows, each group a soft point of
  // light with its own seeded place, the mean of them the holes' own mean. Where a group in its turn is finer
  // than the picture's grain it fades to that mean too, so nothing shimmers at any distance.
  vec2 atFar = at / uFar.x;
  float rowFar = floor(atFar.y);
  float stepFar = atFar.x + 0.5 * mod(rowFar, 2.0);
  vec2 idFar = vec2(floor(stepFar) + vFace, rowFar + vFace * 3.0);
  vec2 cellFar = vec2(fract(stepFar), fract(atFar.y)) - 0.5 - (vec2(hash1(idFar + 19.0), hash1(idFar + 43.0)) - 0.5) * (2.0 * uShake.x);
  float toldFar = (1.0 - told) * (1.0 - smoothstep(uPunchOn.z, uPunchOn.w, grain / uFar.x));
  float glows = smoothstep(uGlowTurn.x, uGlowTurn.y, dot(flat_, uGlowFrom));
  float grouped = mix(1.0, (1.0 - smoothstep(0.5 * uFar.y, uFar.y, length(cellFar))) / uFar.z, uFar.w * toldFar * glows * glows * min(uGlow.a, 1.0));
  float hole = mix(min(uShake.z * grouped, 1.0), 1.0 - smoothstep(sized - grain, sized + grain, from), told) * clear;
  float pressed = smoothstep(sized, sized + grain, from) * (1.0 - smoothstep(min(sized * 1.3, 0.42), min(sized * 1.9, 0.5), from)) * within * told * clear;
  n = normalize(n - (along * cell.x + across * cell.y) * (uPunch.z * pressed / max(from, 1e-3)));
  across = cross(n, along);
  // The light behind a hole: each hole's own by a seed of its place on its face (the star's own space, so it
  // holds at every turn), and less from the star's middle, where its lamp would sit, out to a tip. Under the
  // fade a hole's own share is the mean of them all.
  float one = mix(1.0 - 0.5 * uVary.x, 1.0 - uVary.x * hash1(id), told);
  float behind = one * (1.0 - uVary.y * smoothstep(0.0, 1.0, length(vec2(vOwn.x, vOwn.y - uBurnAt.x)) * uVary.z));
  // The glow spilt on the metal round a hole: a soft ring past its rim, its own mean under the fade.
  float ring = mix(min(uSpill.z * grouped, 1.0), (1.0 - smoothstep(sized, uSpill.y, from)) * within, told) * clear;

  vec3 own = (uToTree * vec4(vWorld, 1.0)).xyz;
  vec4 lit = texture(tLit, clamp((own - uShadeMin) / uShadeSize, 0.0, 1.0));
  // The room given back. Satin scatters it wide, so most of it is the room's light as the face itself looks at
  // it; the rest is the sky's two colours where the mirrored line looks.
  vec3 back = reflect(-view, n);
  float upper = smoothstep(-uCoat.y, uCoat.y, back.y);
  // Under the star stand the lit tree and the floor it lights, not the room's dark lower half: the mirrored
  // floor is that much lighter than the room's own lower colour.
  vec3 room = mix(uSkyDown * uRoomBy.y, uSkyUp, upper) * uGives.x;
  // The upper room is no one colour: it is brighter toward each lamp, so two faces that mirror the upper room
  // differ by which lamp each is turned to. Under the star the tree stands in the way.
  vec3 toward = vec3(0.0);
  vec3 wide = trimRoom(vWorld, n) * uSatin;
  // The lamps: each a stretched light, narrow along the brushing and wide across it.
  vec3 lamps = vec3(0.0);
  vec3 lacquer = vec3(0.0);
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
    vec3 lamp = uLightColour[i] / max(dd, 0.09) * lobe * facing * mix(uTrimShade.z, 1.0, lit[i]);
    lamps += lamp;
    // The lacquer gives a lamp back uncoloured: of a lamp bluer than red (the window's cold one) only a share,
    // or the face that stands at its mirrored line reads blue, where brass never does.
    lacquer += lamp * mix(1.0, uCool, step(uLightColour[i].r, uLightColour[i].b));
    toward += uLightColour[i] / max(dd, 0.09) * pow(max(dot(back, l), 0.0), uRoomBy.x) * mix(uTrimShade.z, 1.0, lit[i]);
  }
  // On the star's faces only: the spike below it stands as it stood.
  // Not on the rolled edge: it is too narrow to mirror a lamp, and drawn so it would stand as a lit outline.
  room += toward * (upper * uSpill.w * (1.0 - atRim) * (1.0 - vPiece));
  float edge = 1.0 - max(dot(n, view), 0.0);
  edge = edge * edge * edge * edge * edge;
  vec3 brass = mix(uBrass, vec3(1.0), uGives.w * edge) * (1.0 - uGlowOn.z * vPiece);
  vec3 light = wide + (room + lamps * uGives.y) * (uLevel * uTrimShare) + trimBulbs(vWorld, n) * uGives.z;
  // The lacquer over the brass gives a lamp back in the lamp's own colour, so a lit face is paler than a shaded one.
  vec3 coat = lacquer * (uGives.y * uCoat.x * uLevel * uTrimShare);
  // The glow: the star's own warm light, none on the sleeve. The brass gives it back in its own colour and face
  // by face, most where a face is turned to where it falls from, so a lit face stands against a darker one and no
  // face washes out; only a little is added evenly. The ridges take the glow's own colour and burn first.
  float turned = smoothstep(uGlowTurn.x, uGlowTurn.y, dot(flat_, uGlowFrom));
  float face = uGlowBy.y + (1.0 - uGlowBy.y) * turned * turned;
  vec3 given = brass * mix(vec3(1.0), uGlow.rgb, uGlowBy.z) * (uGlowOn.x * face);
  // Past share 1 (the film's burst) the faces climb by the root of the share, so they keep their facets, and
  // the ridges climb straight, so they are what burns.
  float faces = min(uGlow.a, sqrt(uGlow.a));
  // On a face turned to the glow it spills on the metal between the holes: no light laid on the metal, but a
  // tint that takes green and blue off all the metal gives back there, most at a hole's rim.
  float spilt = uSpill.x * min(uGlow.a, 1.0) * turned * turned * (uTint.z + (1.0 - uTint.z) * ring) * (1.0 - vPiece);
  vec3 tint = vec3(1.0 - uHalo.x * spilt, 1.0 - uTint.x * spilt, 1.0 - uTint.y * spilt);
  vec3 glow = (given * tint * faces + uGlow.rgb * ((uGlowBy.x + uGlowOn.y * onRidge) * uGlow.a)) * (1.0 - vPiece);
  // The burst alone (the share over 1): the ridges burn in a wider band and the middle of the star burns as a
  // core, both paler than the glow and brighter than white, so the frame's own glow can take them. At share 1
  // and under this adds nothing.
  float over = max(uGlow.a - 1.0, 0.0);
  float band = 1.0 - smoothstep(0.0, uSoft.x * uBurn.y, vRidge.w);
  vec2 off = vec2(vOwn.x, vOwn.y - uBurnAt.x) / uBurn.w;
  float core = exp(-dot(off, off));
  glow += mix(uGlow.rgb, vec3(1.0), uBurnAt.y) * ((uBurn.x * band * band + uBurn.z * core) * over) * (1.0 - vPiece);
  // Through a hole the inside of the star is seen: dark with the glow off (and each hole by its own share, so
  // the points of a dark face differ one from the next as the lit ones do), the glow itself with it on, and by
  // the face's own share of it: far off the holes are drawn as their mean, and a mean that were the same on every
  // face would lay one even warmth over all ten and take the facets away.
  vec3 through = uGlow.rgb * (uPunchOn.y * faces * face * behind);
  vec3 onMetal = (brass * light + coat) * tint + glow;
  vec3 inHole = (brass * light) * (1.0 - uPunchOn.x * one) + through;
  // Round a hole of a glowing face its light lies over the metal as a soft ring: the metal there is drawn part of
  // the way to the hole's own colour, most at the rim, so a point of light is wider than its hole (as on S1e)
  // and no ring is lighter than the hole it lies round. None on a face turned from the glow.
  float ringed = uHalo.y * min(uGlow.a, 1.0) * turned * turned * ring * (1.0 - vPiece);
  colour = vec4(mix(mix(onMetal, inHole, ringed), inHole, hole), 1.0);
  // THE HOLES SEEN THROUGH (on by decision (941); nothing of it is run while its share is 0). Close alone,
  // where the holes are told one by one: under the fade to their mean the picture is as it was.
  if (uDeep.x > 0.0) {
    float deep = uDeep.x * told * clear;
    float straight = abs(dot(view, flat_));
    // The eye's line goes on through the metal: at the back it has moved, along the view's part in the face, by
    // the thickness over the cosine. That move told in steps of the punch, by how the rows change over the picture.
    vec3 px = dFdx(vWorld);
    vec3 py = dFdy(vWorld);
    vec3 slide = (flat_ * dot(view, flat_) - view) * (uDeep.y / (uPunch.x * max(straight, 0.2)));
    float xx = dot(px, px);
    float xy = dot(px, py);
    float yy = dot(py, py);
    vec2 by = vec2(dot(slide, px) * yy - dot(slide, py) * xy, dot(slide, py) * xx - dot(slide, px) * xy) / max(xx * yy - xy * xy, 1e-20);
    vec2 moved = dFdx(at) * by.x + dFdy(at) * by.y;
    // The hole's own place again (the lean of its rim turned it over by side), and the same point on the back.
    float back = length(vec2(cell.x, cell.y * side) + moved);
    float through_ = 1.0 - smoothstep(sized - grain, sized + grain, back);
    // Straight through, the lit inside, whichever way the face is turned to the glow; aslant, the face's own share.
    float inside = max(face, uDeep.z * smoothstep(uDeepOn.x, uDeepOn.y, straight));
    vec3 seen = (brass * light) * (1.0 - uPunchOn.x * one) + uGlow.rgb * (uPunchOn.y * faces * inside * behind);
    // Where the line meets the metal before the back: the hole's wall, a crescent of brass under the room's
    // light and the glow's; on a face that carries the glow (face) the wall glows whole.
    vec3 walled = brass * (light * uDeepOn.z + uGlow.rgb * (mix(uDeepOn.w, 1.0, face) * min(uGlow.a, 1.0)));
    // The pressed rim shades the metal round the hole; not on a face that carries the glow, where the rim is lit.
    vec3 shaded = onMetal * (1.0 - uDeep.w * pressed * (1.0 - face));
    vec3 drawn = mix(mix(shaded, inHole, ringed), mix(walled, seen, through_), hole);
    colour.rgb = mix(colour.rgb, drawn, deep);
  }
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
    uGlowTurn: { value: new THREE.Vector2(S.glow.turned[0], S.glow.turned[1]) },
    uSpill: { value: new THREE.Vector4(S.punch.spill, S.punch.reach, ringMean(S.punch.size * (1 - S.punch.sizes / 2), S.punch.reach), S.metal.side) },
    uShake: { value: new THREE.Vector3(S.punch.shake, S.punch.sizes, Math.PI * S.punch.size * S.punch.size * (1 - S.punch.sizes + (S.punch.sizes * S.punch.sizes) / 3)) },
    uTint: { value: new THREE.Vector3(S.punch.takes[0], S.punch.takes[1], S.punch.between) },
    uHalo: { value: new THREE.Vector2(S.punch.dim, S.punch.halo) },
    uFar: { value: new THREE.Vector4(S.punch.groups, S.punch.groupWide, groupMean(S.punch.groupWide), S.punch.grouped) },
    uCool: { value: S.metal.coatCool },
    uRoomBy: { value: new THREE.Vector2(S.metal.sideTight, S.metal.floor) },
    uVary: { value: new THREE.Vector3(S.punch.vary, S.punch.fall, (1 + exact.cos(Math.PI / 5)) / tall) },
    uBurn: { value: new THREE.Vector4(S.glow.burn.ridges, S.glow.burn.wide, S.glow.burn.core, S.glow.burn.reach * tall) },
    uBurnAt: { value: new THREE.Vector2(centre, S.glow.burn.white) },
    uPunch: { value: new THREE.Vector4(S.punch.rows / tall, S.punch.size, S.punch.press, (S.punch.clear * tall) / S.punch.rows) },
    uPunchOn: { value: new THREE.Vector4(S.punch.dark, S.punch.points, S.punch.told[0], S.punch.told[1]) },
    // The holes seen through: on (share 1) by decision (941); share 0 where star=plain is said (./trimSettings.ts, starDeep).
    uDeep: { value: new THREE.Vector4(starDeep() ? 1 : 0, S.through.thick, S.through.inside, S.through.rim) },
    uDeepOn: { value: new THREE.Vector4(S.through.straight[0], S.through.straight[1], S.through.wall, S.through.wallGlow) },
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
