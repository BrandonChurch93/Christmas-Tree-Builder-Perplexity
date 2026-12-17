// The near Micro as a glass lamp (the look word `microglass`, a trial that is off: decision (799), point 5).
// Without the word a Micro near the lens is the fine shape of twelve sides: its wall takes the bulb's colour flat
// and its filament and its tip stand on the skin. With the word the bulbs near the lens (the pick, pick.ts: a rule
// of how large a glass stands in the picture) are drawn round: a slim glass capsule with a pointed tip, in the
// fine socket turned as round (its own drawing: dark green, ribbed, its rim lit by its glass). The colour is held
// in the glass; one core inside it, found by the lens's own line through the glass, falls off toward the wall,
// and only the core is white. Strand off, the glass is dark and tinted and takes a glint. The bulbs' places, their light by the motion and the pool on the needles are
// the strand's own, as they were.
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';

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
