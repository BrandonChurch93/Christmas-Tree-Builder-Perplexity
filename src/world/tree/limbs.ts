// The limbs and the trunk of a real tree: the grown limbs as tapered tubes with bark, lit by the room's light.
// The tubes are the ones the stand-in draws (./standin.ts, limbGeometry); what is real here is the bark and the light.
import * as THREE from 'three';
import { farRule, lookOn, lookSettings } from '../../core/lookSettings';
import { NO_TOPPER, fineWoodDefines, shadeTextures, twigBarkDefines, type NeedleLight, type ShadeTextures } from './fraser';
import type { GrownTree } from './grow';
import { BULB_POOL_GLSL, poolOf } from '../lights/pool';
import { fireLamp, type RoomLight } from './roomLight';

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
varying vec3 vOwnNormal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vOwn = position;
  vOwnNormal = normal;
  vNormal = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler3D tLit;
uniform sampler3D tSky;
uniform vec3 uShadeMin;
uniform vec3 uShadeSize;
uniform vec2 uInnerLit;
uniform vec2 uClear;
uniform vec2 uTopperFoot; // where a topper's sleeve begins, in metres over the tree's foot, and the trunk's half width at its foot, squared
uniform vec3 uBark;
uniform vec3 uBarkDark;
uniform vec3 uLeader;
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
uniform vec3 uYoungWood;
uniform vec2 uYoungTop; // how far under the highest whorl the limbs' young wood begins, and how far above it the wood is all young
uniform vec2 uYoung; // how far under the highest whorl the trunk's young pale bark begins, and how far above it the bark is all young
uniform vec4 uShape; // reach at the lowest whorl, height of the lowest whorl, of the tip, of the highest whorl
uniform float uInner;
uniform float uLevel;
uniform float uRough;
uniform vec2 uPoolWood; // of a bulb's light: the share wood takes whatever way it faces, and the share it takes of the far light
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
varying vec3 vOwnNormal;
${BULB_POOL_GLSL}
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
#ifdef LIMB_BARK
// The look word limbbark: one size of the bark's grid, laid fixed on the wood, as the twig's is (fraser.ts,
// twigSpecks). at is the place in the limb's own grid and level how many times that grid is doubled along the limb
// and round it. Each cell carries a round speck, dark or light, or a faint tone: the answer is the power of e the
// wood's colour is taken to there.
float limbSpecks(vec2 at, vec2 level) {
  vec2 skin = at * exp2(level);
  skin.y += 0.5 * mod(floor(skin.x), 2.0);
  vec2 cell = floor(skin);
  float pick = fract(sin(dot(cell + vec2(37.0, 19.0) * level, vec2(12.9898, 78.233))) * 43758.5453);
  float much = fract(sin(dot(cell.yx + vec2(11.0, 7.0) * level + vec2(5.3, 1.7), vec2(12.9898, 78.233))) * 43758.5453);
  float speck = 1.0 - smoothstep(float(TB_SPECK), float(TB_SPECK_TO), length(fract(skin) - 0.5));
  float tone = pick < float(TB_DARK) ? -float(TB_DEEP) * (0.6 + 0.4 * much) : pick > 1.0 - float(TB_LIGHT) ? float(TB_PALE) * (0.6 + 0.4 * much) : float(TB_TONE) * (2.0 * much - 1.0);
  return speck * tone;
}
#endif
void main() {
  // The leader ends where a topper's sleeve begins: over that height the wood on the trunk's line is not drawn.
  if (vOwn.y > uTopperFoot.x && dot(vOwn.xz, vOwn.xz) < uTopperFoot.y) discard;
  // Bark: plates and cracks that run along the limb, finer on thin limbs because the pattern is in metres.
  float plates = noise(vOwn * vec3(90.0, 28.0, 90.0));
  float fine = noise(vOwn * 420.0);
  float bark = clamp(0.65 * plates + 0.35 * fine, 0.0, 1.0);
#ifdef FINE_WOOD
  // The look word finewood: a finer grain under the fine one, drawn where one of its cells is wide enough in the
  // picture to be seen (FINE_WOOD_LEAST screen dots; whole from twice that).
  float finerCells = 420.0 * float(FINE_WOOD);
  float finerSeen = smoothstep(float(FINE_WOOD_LEAST), 2.0 * float(FINE_WOOD_LEAST), 1.0 / max(finerCells * max(length(dFdx(vOwn)), length(dFdy(vOwn))), 1e-6));
  // The grain runs along the limb. A tube's own normal turns round its axis and never along it (limbGeometry gives
  // both ends of a side one normal), so the axis lies across the normal and across the normal's change on the
  // screen. The place is drawn in along that axis, so a cell of the grain is FINE_WOOD_LONG times as long as broad;
  // which way the axis is named does not move the place.
  vec3 turnX = dFdx(vOwnNormal);
  vec3 turnY = dFdy(vOwnNormal);
  vec3 run = cross(vOwnNormal, dot(turnX, turnX) > dot(turnY, turnY) ? turnX : turnY);
  float runLength = length(run);
  run = runLength > 1e-7 ? run / runLength : vec3(0.0, 1.0, 0.0);
  vec3 alongGrain = vOwn - run * dot(vOwn, run) * (1.0 - 1.0 / float(FINE_WOOD_LONG));
  bark = clamp(bark + float(FINE_WOOD_GRAIN) * finerSeen * (noise(alongGrain * finerCells) - 0.5), 0.0, 1.0);
#endif
  vec3 albedo = mix(uBarkDark, uBark, smoothstep(0.25, 0.75, bark));
#ifdef LIMB_BARK
  // The look word limbbark: the twig's paint on a near limb, whole to TB_NEAR metres from the lens and none from
  // TB_NEAR_TO, so the first view keeps its picture. The limb's axis lies across its normal and across the
  // normal's change on the screen, as the fine grain reads it; a cut end has one normal and keeps today's paint.
  vec3 lbTurnX = dFdx(vOwnNormal);
  vec3 lbTurnY = dFdy(vOwnNormal);
  vec3 lbRun = cross(vOwnNormal, dot(lbTurnX, lbTurnX) > dot(lbTurnY, lbTurnY) ? lbTurnX : lbTurnY);
  float lbLong = length(lbRun);
  float lbOn = (1.0 - smoothstep(float(TB_NEAR), float(TB_NEAR_TO), distance(cameraPosition, vWorld))) * step(1e-7, lbLong);
  if (lbOn > 0.0) {
    lbRun /= lbLong;
    // The axis is named one way, outward and up, so the place along the limb runs one way on all of it.
    if (dot(lbRun, vec3(vOwn.x, 0.5, vOwn.z)) < 0.0) lbRun = -lbRun;
    vec3 lbFrom = abs(lbRun.y) < 0.8 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 lbSide = normalize(cross(lbRun, lbFrom));
    vec3 lbOver = cross(lbRun, lbSide);
    vec3 lbFace = normalize(vOwnNormal);
    // Its specks lie in cells held near TB_CELL pixels: the limb's grid is doubled or halved, along the limb and
    // round it each by its own size in the picture, and each size is laid fixed on the wood and faded into the
    // next. Round the limb the size is read from how fast the facing turns, so the grid has no seam.
    vec2 lbAt = vec2(dot(vOwn, lbRun) * float(LB_ALONG), atan(dot(lbFace, lbOver), dot(lbFace, lbSide)) * (float(LB_ROUND) / 3.14159265));
    vec2 lbStep = vec2(length(vec2(dot(dFdx(vOwn), lbRun), dot(dFdy(vOwn), lbRun))) * float(LB_ALONG), length(vec2(length(dFdx(lbFace)), length(dFdy(lbFace)))) * (float(LB_ROUND) / 3.14159265));
    vec2 lbLevel = -log2(max(lbStep * float(TB_CELL), 1e-6));
    vec2 lbLow = floor(lbLevel);
    vec2 lbUp = smoothstep(0.0, 1.0, lbLevel - lbLow);
    float lbTone = (1.0 - lbUp.x) * ((1.0 - lbUp.y) * limbSpecks(lbAt, lbLow) + lbUp.y * limbSpecks(lbAt, lbLow + vec2(0.0, 1.0)))
      + lbUp.x * ((1.0 - lbUp.y) * limbSpecks(lbAt, lbLow + vec2(1.0, 0.0)) + lbUp.y * limbSpecks(lbAt, lbLow + vec2(1.0)));
    // Two sizes half faded into each other would read fainter than one: the sum keeps its strength.
    lbTone /= sqrt((lbUp.x * lbUp.x + (1.0 - lbUp.x) * (1.0 - lbUp.x)) * (lbUp.y * lbUp.y + (1.0 - lbUp.y) * (1.0 - lbUp.y)));
    // The round, twice. By the world's up: the side turned down is darker and the side turned up a little lighter,
    // each by the limb's own number. A limb that stands upright has no under side and takes none.
    vec3 lbWorld = normalize(vNormal);
    vec3 lbWayX = dFdx(lbWorld);
    vec3 lbWayY = dFdy(lbWorld);
    vec3 lbAxis = cross(lbWorld, dot(lbWayX, lbWayX) > dot(lbWayY, lbWayY) ? lbWayX : lbWayY);
    float lbUpright = lbAxis.y / max(length(lbAxis), 1e-7);
    float lbLies = sqrt(max(1.0 - lbUpright * lbUpright, 1e-4));
    float lbTurned = clamp(lbWorld.y / lbLies, -1.0, 1.0) * smoothstep(float(TB_LIES), float(TB_LIES_TO), lbLies);
    float lbUnder = float(LB_UP) * max(lbTurned, 0.0) + float(LB_UNDER) * min(lbTurned, 0.0);
    // And to the lens: the wood that turns away to the limb's outline is darker, so a limb seen from over it or
    // from under it reads round as well. The facing is read across the limb's round alone, not along it, and
    // through either side of the tube's wall.
    vec3 lbAlong = lbAxis / max(length(lbAxis), 1e-7);
    vec3 lbEye = normalize(cameraPosition - vWorld);
    lbEye -= lbAlong * dot(lbEye, lbAlong);
    float lbFacing = min(abs(dot(lbWorld, lbEye / max(length(lbEye), 1e-6))), 1.0);
    float lbEdge = mix(float(LB_EDGE), 1.0, pow(lbFacing, float(LB_EDGE_POW)));
    albedo *= mix(vec3(1.0), vec3(LB_TINT) * (exp(lbTone) * (1.0 + lbUnder) * lbEdge), lbOn);
  }
#endif
  // The rough surface turns the normal a little, by the slope of the pattern.
  vec3 N = normalize(vNormal + uRough * vec3(noise(vOwn * 300.0 + 7.0) - 0.5, noise(vOwn * 300.0 + 19.0) - 0.5, noise(vOwn * 300.0 + 31.0) - 0.5));
  // Inside the crown a limb stands in the shade of the needles round it: the crown's own shade, as the twigs have it.
  vec3 box = (vOwn - uShadeMin) / uShadeSize;
  vec4 lit = texture(tLit, box);
  float open = mix(uInner, 1.0, texture(tSky, box).r);
  // Under the lowest limbs the trunk stands clear of the needles, and the lamps reach it from the side.
  float clear = uClear.y * (1.0 - smoothstep(uShape.y - uClear.x, uShape.y, vOwn.y));
  lit = mix(lit, vec4(1.0), clear);
  open = mix(open, 1.0, clear);
  // The leader's young bark is paler.
  float leader = smoothstep(uShape.w - uYoung.x, uShape.w + uYoung.y, vOwn.y) * (1.0 - smoothstep(0.0, 0.03, length(vOwn.xz)));
  albedo = mix(albedo, uLeader * (0.8 + 0.4 * bark), leader);
  // The shoots of the top whorls are a few years old: their wood is pale and tan, not yet brown bark.
  float youngTop = smoothstep(uShape.w - uYoungTop.x, uShape.w + uYoungTop.y, vOwn.y) * (1.0 - leader);
  albedo = mix(albedo, uYoungWood * (0.8 + 0.4 * bark), youngTop);
  vec3 light = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * N.y) * albedo * open;
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float far = max(dot(toLight, toLight), 0.09);
    vec3 L = toLight * inversesqrt(dot(toLight, toLight));
    light += uLightColour[i] / far * mix(uInnerLit.y, 1.0, lit[i]) * albedo * max(dot(N, L), 0.0);
  }
  // The strand's bulbs light the wood near them.
  vec3 pool = vec3(0.0);
  if (uBulbPool.w > 0.5) {
    vec4 bulbTo[4];
    vec3 bulbLight[4];
    int bulbs = bulbsAt(vOwn, bulbTo, bulbLight);
    vec3 No = normalize(vOwnNormal);
    for (int i = 0; i < bulbs; i += 1) pool += bulbLight[i] * (uPoolWood.x + (1.0 - uPoolWood.x) * max(dot(No, bulbTo[i].xyz), 0.0));
  }
  pool += bulbFarAt(vOwn) * uPoolWood.y;
#ifdef YOUNG_POOL
  // The look word shoot: the young wood of the top takes less of a bulb's light, so it is no pale rod under the bulbs.
  pool *= mix(1.0, float(YOUNG_POOL), youngTop);
#endif
  gl_FragColor = vec4(light * uLevel + pool * albedo, 1.0);
}`;

export interface BarkLimbs {
  material: THREE.ShaderMaterial;
  setLevel(level: number): void;
  /** The room's fire by name (row 106): while it burns its own lamp is drawn no darker than fraser.fireLeast, and with it out the lamp is out. See ./roomLight.ts. */
  setRoomLight(room: RoomLight): void;
  /** Where a topper's sleeve begins, in metres over the tree's foot: the leader's wood ends there. Nothing: the leader is whole. */
  setTopperFoot(height: number | null): void;
  /**
   * The trial word neartwig (lookSettings.ts, THE CARD UNDER AND THE TWIG PAINTED): the bark's own program with two
   * bark colours of its own, for the tubes a shoot lies along, and `paint`, which turns those two toward the
   * needle's green by fraser.nearTwig where its numbers have changed. Nothing without the word.
   */
  nearTwig: { material: THREE.ShaderMaterial; paint(): void } | null;
  dispose(): void;
}

/** The look word `limbbark` in the limbs' shader (lookSettings.fraser.limbBark): the twig's paint and its numbers (twigBarkDefines), the limb's own grid and tint. */
export function limbBarkDefines(): Record<string, string> {
  const { TWIG_BARK: _twig, TB_TINT: _tint, TB_PX_FROM: _from, TB_PX_WHOLE: _whole, TB_ROUND: _round, ...twig } = twigBarkDefines();
  const B = lookSettings.fraser.limbBark;
  // The look word limbout: the round set again for the wall that faces out (lookSettings.fraser.limbOut).
  const round = lookOn('limbout') ? lookSettings.fraser.limbOut.round : B.round;
  return {
    ...twig,
    LIMB_BARK: '',
    LB_ALONG: B.cells[0].toFixed(1),
    LB_ROUND: B.cells[1].toFixed(1),
    LB_TINT: `vec3(${B.tint.map((v) => v.toFixed(3)).join(', ')})`,
    LB_UP: round[0].toFixed(3),
    LB_UNDER: round[1].toFixed(3),
    LB_EDGE: B.edge[0].toFixed(3),
    LB_EDGE_POW: B.edge[1].toFixed(3),
  };
}

/** The bark that a tree's limb tubes are drawn with, in the light they stand in and in the crown's own shade. */
export function barkFor(tree: GrownTree, light: NeedleLight, shade?: ShadeTextures): BarkLimbs {
  const own = shade ? null : shadeTextures();
  const shadow = shade ?? own!;
  const B = lookSettings.fraser.bark;
  const v3 = (c: readonly [number, number, number]) => new THREE.Vector3(c[0], c[1], c[2]);
  const material = new THREE.ShaderMaterial({
    // The look word `topwood`, a trial: the top's young wood in the stem's brown, with its own share of a bulb's light.
    // The look word `finewood`, a trial: a finer grain under the bark's fine one (fineWoodDefines); nothing with the word off.
    defines: { ...(lookOn('topwood') ? { YOUNG_POOL: lookSettings.fraser.topWood.pool.toFixed(3) } : lookOn('shoot') ? { YOUNG_POOL: lookSettings.fraser.shootMake.woodPool.toFixed(3) } : {}), ...fineWoodDefines(), ...(lookOn('limbbark') ? limbBarkDefines() : {}) },
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uBark: { value: v3(B.colour) },
      uBarkDark: { value: v3(B.dark) },
      uLeader: { value: v3(B.leader) },
      uYoungWood: { value: lookOn('topwood') ? v3(lookSettings.fraser.colour.stem).multiplyScalar(lookSettings.fraser.topWood.tone) : v3(B.youngWood) },
      // The even growth keeps its brown wood to the top: the young wood begins far above its tip.
      uYoungTop: { value: lookSettings.fraser.forked ? new THREE.Vector2(lookSettings.fraser.limbForks.youngWood[0], lookSettings.fraser.limbForks.youngWood[1]) : new THREE.Vector2(-1000, 1001) },
      uYoung: { value: lookSettings.fraser.forked ? new THREE.Vector2(lookSettings.fraser.limbForks.youngBark[0], lookSettings.fraser.limbForks.youngBark[1]) : new THREE.Vector2(0, 0.08) },
      uSkyUp: { value: v3(light.skyUp) },
      uSkyDown: { value: v3(light.skyDown) },
      uLightAt: { value: light.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
      uLightColour: { value: light.lights.map((l) => v3(l.colour)) },
      uShape: { value: new THREE.Vector4(tree.reach, tree.lowest, tree.height, tree.highest) },
      uInner: { value: B.innerShade },
      uInnerLit: { value: new THREE.Vector2(B.innerShade, B.innerLit) },
      uClear: { value: new THREE.Vector2(B.clear.over, B.clear.share) },
      tLit: { value: shadow.lit },
      tSky: { value: shadow.sky },
      uShadeMin: { value: shadow.min },
      uShadeSize: { value: shadow.size },
      uLevel: { value: 1 },
      uRough: { value: B.rough },
      // No topper: the leader is whole. The trunk is the first limb, and its half width at its foot is the widest the wood on the trunk's line gets.
      uTopperFoot: { value: new THREE.Vector2(NO_TOPPER, tree.limbs[6]! * tree.limbs[6]!) },
      // The strand's bulbs, when one is on this tree.
      ...poolOf(tree).uniforms,
      uPoolWood: { value: new THREE.Vector2(lookSettings.lights.pool.wood, farRule().wood) },
    },
  });
  const fire = fireLamp(light, material.uniforms.uLightColour!.value as THREE.Vector3[]);
  // The trial word neartwig: the same rows and the same uniforms, each the bark's own but the two bark colours.
  // The trial word hightwig asks for the same painted bark, for the frames it paints at High.
  const twigMaterial = lookOn('neartwig') || lookOn('hightwig') ? material.clone() : null;
  if (twigMaterial) twigMaterial.uniforms = { ...material.uniforms, uBark: { value: v3(B.colour) }, uBarkDark: { value: v3(B.dark) } };
  let twigStood = '';
  const nearTwig = twigMaterial
    ? {
        material: twigMaterial,
        paint(): void {
          const T = lookSettings.fraser.nearTwig;
          const by = `${T.paint},${T.shade}`;
          if (by === twigStood) return;
          twigStood = by;
          const green = v3(lookSettings.fraser.colour.top).multiplyScalar(T.shade);
          (twigMaterial.uniforms.uBark!.value as THREE.Vector3).copy(v3(B.colour)).lerp(green, T.paint);
          (twigMaterial.uniforms.uBarkDark!.value as THREE.Vector3).copy(v3(B.dark)).lerp(green, T.paint);
        },
      }
    : null;
  return {
    material,
    nearTwig,
    setLevel(level) {
      material.uniforms.uLevel!.value = level;
      fire.setLevel(level);
    },
    setRoomLight(room) {
      fire.setRoomLight(room);
    },
    setTopperFoot(height) {
      (material.uniforms.uTopperFoot!.value as THREE.Vector2).x = height ?? NO_TOPPER;
    },
    dispose() {
      own?.lit.dispose();
      own?.sky.dispose();
      material.dispose();
      twigMaterial?.dispose();
    },
  };
}
