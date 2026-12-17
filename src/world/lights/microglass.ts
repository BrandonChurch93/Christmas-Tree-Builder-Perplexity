// The near Micro as a glass lamp (the look word `microglass`, a trial that is off: decision (799), point 5).
// Without the word a Micro near the lens is the fine shape of twelve sides: its wall takes the bulb's colour flat
// and its filament and its tip stand on the skin. With the word the bulbs near the lens (the pick, pick.ts: a rule
// of how large a glass stands in the picture) are drawn round: a slim glass capsule with a pointed tip, in the
// fine socket turned as round (its own drawing: dark green, ribbed, its rim lit by its glass). The colour is held
// in the glass; one core inside it, found by the lens's own line through the glass, falls off toward the wall,
// and only the core is white. Strand off, the glass is dark and tinted and takes a glint. The bulbs' places, their light by the motion and the pool on the needles are
// the strand's own, as they were.
import * as THREE from 'three';
import { lookOn, lookSettings } from '../../core/lookSettings';

/** The glass as one turned shape along +Y, its middle at the origin: a straight wall, a dome, a sealed point. */
export function microGlassGeometry(): THREE.BufferGeometry {
  const G = lookSettings.lights.micro.glass;
  const N = lookSettings.lights.microGlassTrial;
  const half = G.length / 2;
  const r = G.radius;
  const shoulder = -half + G.length * N.shoulder;
  const [pointRadius, pointLength] = N.point;
  const domeTop = half - pointLength;
  const line: THREE.Vector2[] = [new THREE.Vector2(r * 0.9, -half), new THREE.Vector2(r, -half + 0.0008), new THREE.Vector2(r, shoulder)];
  // An oval from the shoulder in to the point's foot.
  const steps = 8;
  for (let j = 1; j <= steps; j += 1) {
    const f = j / steps;
    line.push(new THREE.Vector2(pointRadius + (r - pointRadius) * Math.sqrt(Math.max(0, 1 - f * f)), shoulder + (domeTop - shoulder) * f));
  }
  // The sealed point, where one is asked: without it the dome closes round on the glass's own line.
  if (pointLength > 0) line.push(new THREE.Vector2(pointRadius * 0.8, domeTop + pointLength * 0.35), new THREE.Vector2(pointRadius * 0.45, domeTop + pointLength * 0.75), new THREE.Vector2(0, half));
  return new THREE.LatheGeometry(line, N.sides);
}

/** Its vertex shader, as the strand's own are written: `instanceMatrix`, `instanceColor` and `gl_InstanceID` are the pick's to replace. */
export const MICRO_GLASS_VERTEX = /* glsl */ `
uniform highp sampler2D tSet;
uniform float uCoreAt;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLit;
varying vec3 vGlass;
varying vec3 vCore;
varying vec3 vAxis;
varying float vScale;
void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vView = -mv.xyz;
  vLit = instanceColor;
  vGlass = texelFetch(tSet, ivec2(gl_InstanceID, 0), 0).rgb;
  vCore = (modelViewMatrix * instanceMatrix * vec4(0.0, uCoreAt, 0.0, 1.0)).xyz;
  vec3 axis = (modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  vScale = length(axis);
  vAxis = axis / max(1e-9, vScale);
  gl_Position = projectionMatrix * mv;
}
`;

export const MICRO_GLASS_FRAGMENT = /* glsl */ `
uniform float uBright; // what the strand multiplies a bulb's colour by
uniform vec4 uForm; // the glass's half width, the core's half length, how wide the glow and the white are (of the half width)
uniform vec4 uLit; // the wall, the glow, the white, how much darker the rim
uniform float uDeep; // how much deeper the wall's colour is than the light's
uniform float uClear; // how clear the glass is: how far the glow pales toward the core, and how grey the dark glass is
uniform vec4 uOff; // the dark glass's body, its rim, its glint, how much of the glint a lit glass keeps
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLit;
varying vec3 vGlass;
varying vec3 vCore;
varying vec3 vAxis;
varying float vScale;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  if (dot(n, v) < 0.0) n = -n;
  float facing = clamp(dot(n, v), 0.0, 1.0);
  vec3 lit = vLit / uBright;
  float most = max(lit.r, max(lit.g, lit.b));
  float own = max(1e-4, max(vGlass.r, max(vGlass.g, vGlass.b)));
  // The colour in the glass: the light's own while it burns, the set's when it is dark.
  vec3 hue = most > 1e-4 ? lit / most : vGlass / own;
  float level = min(1.5, most / own);
  float glint = pow(max(0.0, dot(n, normalize(v + normalize(vec3(0.35, 0.8, 0.45))))), 70.0);
  // The core: how far the lens's line through this place passes from the core's own line inside the glass.
  vec3 at = -vView;
  vec3 ray = -v;
  vec3 w = at - vCore;
  float ab = dot(ray, vAxis);
  float along = clamp((dot(vAxis, w) - ab * dot(ray, w)) / max(1e-4, 1.0 - ab * ab), -uForm.y * vScale, uForm.y * vScale);
  float off = length(cross(vCore + vAxis * along - at, ray)) / (uForm.x * vScale);
  float glow = exp(-off * off / (uForm.z * uForm.z));
  float white = exp(-off * off / (uForm.w * uForm.w));
  float edge = pow(1.0 - facing, 2.0);
  // The wall holds the colour deeper than the light itself is: glass that is coloured, not a white glass lit.
  vec3 deep = hue * mix(vec3(1.0), hue, uDeep);
  // Through clear glass the light about the core is pale, and the colour comes back toward the wall.
  vec3 burning = deep * level * uLit.x * (1.0 - uLit.w * edge) + mix(hue, vec3(1.0, 0.97, 0.9), uClear * glow) * level * uLit.y * glow + mix(hue, vec3(1.0, 0.97, 0.9), 0.8) * level * uLit.z * white;
  vec3 dark = mix(hue, vec3(0.55), uClear) * (uOff.x + uOff.y * edge) + vec3(uOff.z) * glint * mix(1.0, uOff.w, clamp(level, 0.0, 1.0));
  gl_FragColor = vec4(dark * (1.0 - 0.7 * clamp(level, 0.0, 1.0)) + burning, 1.0);
}
`;

/** The uniforms of the near Micro's drawing. `set` holds each bulb's own colour of the set, one place a bulb. */
export function microGlassUniforms(set: THREE.DataTexture): Record<string, THREE.IUniform> {
  const M = lookSettings.lights.micro;
  const N = lookSettings.lights.microGlassTrial;
  return {
    tSet: { value: set },
    uBright: { value: M.brightness },
    uCoreAt: { value: N.core[0] * (M.glass.length / 2) },
    uForm: { value: new THREE.Vector4(M.glass.radius, N.core[1] * (M.glass.length / 2), N.glow[1], N.white[1]) },
    uLit: { value: new THREE.Vector4(N.wall, N.glow[0], N.white[0], N.rim) },
    uDeep: { value: N.deep },
    uClear: { value: N.clear },
    uOff: { value: new THREE.Vector4(N.unlit[0], N.unlit[1], N.glint[0], N.glint[1]) },
  };
}

/**
 * THE LAMP'S OWN BODY (the look word lampbody, lookSettings.lights.lampBody). The glass's vertex shader with the
 * room's light at its place more, for the dark glass. `roomLight` is the strand's own lines that read the room
 * (build.ts hands them in). The shader without the word is not touched.
 */
export function microLampVertex(roomLight: string): string {
  const at = 'void main() {\n';
  if (MICRO_GLASS_VERTEX.split(at).length !== 2) throw new Error('microLampVertex: the glass has not one main');
  return `${roomLight}\n${MICRO_GLASS_VERTEX.replace(at, `varying vec3 vRoom;\n${at}  vec4 lampOwn = instanceMatrix * vec4(position, 1.0);\n  vRoom = roomLight(lampOwn.xyz, (modelMatrix * lampOwn).xyz);\n`)}`;
}

/** The glass under the word lampbody: clear glass with a pale edge, a hot filament, the dome's spot and the stem's legs; dark, clear glass in the room's light. */
export const MICRO_LAMP_FRAGMENT = /* glsl */ `
uniform float uBright; // what the strand multiplies a bulb's colour by
uniform vec4 uForm; // the glass's half width, the core's half length, how wide the glow and the white are (of the half width)
uniform vec4 uLit; // the wall, the glow, the white, and nothing
uniform float uDeep; // how much deeper the wall's colour is than the light's
uniform float uClear; // how far the glow pales toward the core, and how grey the dark glass is
uniform vec4 uOff; // the dark glass's body, the stem seen in it, its glint, how much of the glint a lit glass keeps
uniform vec4 uEdge; // the edge line: from where and whole (one less the facing), its strength burning and dark
uniform vec4 uDome; // the dome's spot: how far along the glass from the core in metres, how wide, how strong; the streak
uniform vec4 uStem; // the stem's legs: how far the foot is under the core in metres, their half width at the foot and at the filament, the line's width
uniform vec3 uRoom; // the room's light on the dark glass: its share, the least it reads; the stem's strength
uniform vec4 uBody; // the inside lit by the filament: its strength, how wide about the filament; the edge along the glass: the least it keeps, over how far it fades (half widths)
uniform vec3 uThick; // the thick glass inside the edge: from where and whole (one less the facing), its strength
uniform vec3 uFold; // the stem's fold under the filament: how far from it, how wide the line, its strength
uniform vec4 uSee; // how much of what stands behind it the glass covers: in its middle, in its thick wall, at its edge line, at the stem
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLit;
varying vec3 vGlass;
varying vec3 vCore;
varying vec3 vAxis;
varying float vScale;
varying vec3 vRoom;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  if (dot(n, v) < 0.0) n = -n;
  float facing = clamp(dot(n, v), 0.0, 1.0);
  vec3 lit = vLit / uBright;
  float most = max(lit.r, max(lit.g, lit.b));
  float own = max(1e-4, max(vGlass.r, max(vGlass.g, vGlass.b)));
  vec3 hue = most > 1e-4 ? lit / most : vGlass / own;
  float level = min(1.5, most / own);
  float burn = clamp(level, 0.0, 1.0);
  vec3 pale = vec3(1.0, 0.97, 0.9);
  // The lens's line through this place, and how far it passes from the glass's own line.
  vec3 at = -vView;
  vec3 ray = -v;
  vec3 w = at - vCore;
  float ab = dot(ray, vAxis);
  float run = (dot(vAxis, w) - ab * dot(ray, w)) / max(1e-4, 1.0 - ab * ab);
  float wide = uForm.x * vScale;
  // The filament: a small hot place low in the glass, white in its middle, its colour tight about it.
  float along = clamp(run, -uForm.y * vScale, uForm.y * vScale);
  float off = length(cross(vCore + vAxis * along - at, ray)) / wide;
  float glow = exp(-off * off / (uForm.z * uForm.z));
  float white = exp(-off * off / (uForm.w * uForm.w));
  // The dome: a spot of the filament's light where the glass closes.
  float offDome = length(cross(vCore + vAxis * (uDome.x * vScale) - at, ray)) / wide;
  float dome = exp(-offDome * offDome / (uDome.y * uDome.y));
  // The stem: two pale legs from the foot up to the filament, wider apart at the filament.
  float foot = uStem.x * vScale;
  float down = clamp(run, -foot, 0.0);
  float offStem = length(cross(vCore + vAxis * down - at, ray)) / wide;
  float legAt = mix(uStem.z, uStem.y, -down / max(1e-9, foot));
  float legs = (1.0 - smoothstep(0.0, uStem.w, abs(offStem - legAt))) * step(run, 0.0) * step(-foot, run);
  // The edge: a fine pale line where the glass turns away from the lens.
  float line = smoothstep(uEdge.x, uEdge.y, 1.0 - facing);
  // Burning, the edge is the lamp's own light in the glass: strongest beside the filament and fading along the
  // glass toward the dome, never one even line; inside it the thick glass glows in a soft band.
  float far = run / wide;
  float fall = mix(uBody.z, 1.0, exp(-far * far / (uBody.w * uBody.w)));
  float thick = smoothstep(uThick.x, uThick.y, 1.0 - facing);
  // The inside is lit by the filament as the needles beside the lamp are: brightest about it, never dark.
  float body = exp(-off * off / (uBody.y * uBody.y));
  // The stem's fold: a fine pale bow under the filament, between the two legs.
  float offCore = length(cross(vCore - at, ray)) / wide;
  float fold = exp(-(offCore - uFold.x) * (offCore - uFold.x) / (uFold.y * uFold.y)) * (1.0 - smoothstep(-0.25, 0.0, far));
  vec3 deep = hue * mix(vec3(1.0), hue, uDeep);
  vec3 burning = deep * level * uLit.x
    + mix(hue, pale, 0.3) * level * uBody.x * body
    + mix(hue, pale, 0.2) * level * (uEdge.z * line + uThick.z * thick) * fall
    + mix(hue, pale, uClear * glow) * level * uLit.y * glow
    + mix(hue, pale, 0.8) * level * uLit.z * white
    + mix(hue, pale, 0.3) * level * uDome.z * dome
    + mix(hue, pale, 0.5) * level * (uRoom.z * legs + uFold.z * fold);
  // Dark, the glass is clear and takes the room's light, and never less than a least: no black disc.
  vec3 room = max(vRoom * uRoom.x, vec3(uRoom.y));
  float glint = pow(max(0.0, dot(n, normalize(v + normalize(vec3(0.35, 0.8, 0.45))))), 70.0);
  float streak = pow(max(0.0, dot(n, normalize(v + normalize(vec3(-0.6, 0.25, 0.5))))), 12.0);
  float keep = mix(1.0, uOff.w, burn);
  vec3 dark = mix(hue, vec3(0.55), uClear) * room * (uOff.x + uEdge.w * line) + room * (uOff.z * glint + uDome.w * streak) * keep + room * uOff.y * legs;
  // Drawing three: the glass is seen through. Its own light and the room's on it are laid over what stands
  // behind, of which the glass covers little in its middle, more in its thick wall, most at its edge line and at
  // the stem; burning, the filament covers what is behind it whole.
  float cover = max(max(uSee.x, uSee.y * thick), max(uSee.z * line, uSee.w * max(legs, fold * burn)));
  cover = max(cover, burn * clamp(4.0 * white + 0.6 * glow, 0.0, 1.0));
  gl_FragColor = vec4(dark * (1.0 - 0.7 * burn) + burning, clamp(cover, 0.0, 1.0));
}
`;

/**
 * THE GLOW'S WASH IN THE GLASS (the look word lampwash, lookSettings.lights.lampWash; decision (971), point 3).
 * A burning glass lays the lamp's own light over its clear part, so its inside is never darker than the lit needles
 * beside it, and no further than the edge allows: the wash stops where the inside would stand over a share of the
 * edge's own light, less an allowance for what stands behind, and never over a set most. The glass cannot read what
 * stands behind it, so the allowance is a number, not a measure. No draw more, no triangle more.
 */
export const MICRO_LAMP_WASH = /* glsl */ `  vec3 washWeigh = vec3(0.2126, 0.7152, 0.0722);
  vec3 washEdge = min(vec3(1.0), mix(hue, pale, 0.2) * level * (uEdge.z + uThick.z) + deep * level * uLit.x);
  float washRoom = uWash.x * dot(washEdge, washWeigh) - dot(min(burning, vec3(1.0)), washWeigh) - uWash.y * level * dot(hue, washWeigh);
  vec3 washTint = mix(hue, pale, 0.3);
  burning += washTint * (clamp(washRoom, 0.0, uWash.z) * (1.0 - line) * burn / max(1e-4, dot(washTint, washWeigh)));
`;

/**
 * THE WASH IN THE LAMP'S OWN COLOUR (the look word lamphue; decisions (989), point 6, and (1017), point 3). The
 * wash's tint was the lamp's colour paled by 0.3 toward white, so the clear middle of a red or an orange glass read
 * pale beside its lamp. With the word the tint is the lamp's colour itself; the sum, its share of the edge and its
 * most are the wash's own, so the edge stays the brightest of the glass. A white lamp's wash is its own white: a
 * warm white glass reads a shade more amber, which is that lamp's colour. No draw more, no triangle more.
 */
export const MICRO_LAMP_WASH_HUE = MICRO_LAMP_WASH.replace('  vec3 washTint = mix(hue, pale, 0.3);\n', '  vec3 washTint = hue;\n');

/** The glass's fragment shader as the page draws it: the lamp's own, with the wash laid in under the word lampwash, in the lamp's own colour under the word lamphue. */
export function microLampFragment(): string {
  if (!lookOn('lampwash')) return MICRO_LAMP_FRAGMENT;
  const wash = lookOn('lamphue') ? MICRO_LAMP_WASH_HUE : MICRO_LAMP_WASH;
  const head = 'uniform vec4 uSee;';
  const at = "  // Dark, the glass is clear and takes the room's light, and never less than a least: no black disc.\n";
  if (MICRO_LAMP_FRAGMENT.split(head).length !== 2 || MICRO_LAMP_FRAGMENT.split(at).length !== 2) throw new Error('microLampFragment: the glass has not one place for the wash');
  return MICRO_LAMP_FRAGMENT.replace(head, `uniform vec3 uWash; // the wash: the share of the edge's light the inside may reach, the allowance for what stands behind, the most\n${head}`).replace(at, `${wash}${at}`);
}

/** The uniforms of the glass under the word lampbody; the glass's own are kept where the two agree. */
export function microLampUniforms(set: THREE.DataTexture): Record<string, THREE.IUniform> {
  const M = lookSettings.lights.micro;
  const N = lookSettings.lights.microGlassTrial;
  const B = lookSettings.lights.lampBody;
  const half = M.glass.length / 2;
  return {
    ...microGlassUniforms(set),
    uForm: { value: new THREE.Vector4(M.glass.radius, N.core[1] * half, B.glow[1], B.white[1]) },
    uLit: { value: new THREE.Vector4(B.wall, B.glow[0], B.white[0], 0) },
    uOff: { value: new THREE.Vector4(B.unlit, B.unlitStem, N.glint[0], N.glint[1]) },
    uEdge: { value: new THREE.Vector4(...B.edge) },
    uDome: { value: new THREE.Vector4((B.dome[0] - N.core[0]) * half, B.dome[1], B.dome[2], B.streak) },
    uStem: { value: new THREE.Vector4((N.core[0] + 1) * half, B.stem[0], B.stem[1], B.stem[2]) },
    uRoom: { value: new THREE.Vector3(B.room[0], B.room[1], B.stem[3]) },
    uBody: { value: new THREE.Vector4(B.body[0], B.body[1], B.fall[0], B.fall[1]) },
    uThick: { value: new THREE.Vector3(...B.thick) },
    uFold: { value: new THREE.Vector3(...B.fold) },
    uSee: { value: new THREE.Vector4(...B.see) },
    ...(lookOn('lampwash') ? { uWash: { value: new THREE.Vector3(...lookSettings.lights.lampWash) } } : {}),
  };
}

/**
 * The glow about a burning lamp: a flat round that faces the lens, at the core's own place, so the glass covers its
 * middle and it is seen about the lamp, over what stands behind. As the lamp's own shader is written, for the pick.
 */
export const MICRO_HALO_VERTEX = /* glsl */ `
uniform float uCoreAt;
uniform float uWide; // the round's half width, in metres at a bulb of size 1
uniform float uBack; // how far behind the core the round stands, the same measure
varying vec2 vAt;
varying vec3 vLit;
void main() {
  vec4 core = modelViewMatrix * instanceMatrix * vec4(0.0, uCoreAt, 0.0, 1.0);
  float scale = length((modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vAt = position.xy * 2.0;
  vLit = instanceColor;
  core.xy += vAt * uWide * scale;
  core.z -= uBack * scale;
  gl_Position = projectionMatrix * core;
}
`;

export const MICRO_HALO_FRAGMENT = /* glsl */ `
uniform float uBright; // what the strand multiplies a bulb's colour by
uniform vec2 uHalo; // how strong at the core, how fast it falls off
varying vec2 vAt;
varying vec3 vLit;
void main() {
  float r2 = dot(vAt, vAt);
  if (r2 >= 1.0) discard;
  // Nothing at the round's edge, whatever the fall.
  float fall = (exp(-r2 * uHalo.y) - exp(-uHalo.y)) / (1.0 - exp(-uHalo.y));
  gl_FragColor = vec4(vLit / uBright * uHalo.x * fall, 1.0);
}
`;

/** The uniforms of the glow about a near lamp. */
export function microHaloUniforms(): Record<string, THREE.IUniform> {
  const M = lookSettings.lights.micro;
  const N = lookSettings.lights.microGlassTrial;
  return {
    uBright: { value: M.brightness },
    uCoreAt: { value: N.core[0] * (M.glass.length / 2) },
    uWide: { value: N.halo[1] * M.glass.radius },
    uBack: { value: N.halo[3] * M.glass.radius },
    uHalo: { value: new THREE.Vector2(N.halo[0], N.halo[2]) },
  };
}

/** Each bulb's own colour of the set as a picture one place a bulb wide (the dark glass's tint). */
export function setTexture(colours: readonly THREE.Color[], count: number): THREE.DataTexture {
  const n = Math.max(1, count);
  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i += 1) {
    const c = colours[i % colours.length]!;
    data.set([c.r, c.g, c.b, 1], i * 4);
  }
  const texture = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
}
