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
import { beadsCutOn, trimSettings } from './trimSettings';

const VERTEX = /* glsl */ `
${HASH_GLSL}
in vec4 link; // where the second bead's middle lies in the first one's frame, and how far along the garland the link lies
in vec2 bead; // the first bead across and the second, in metres
in float part; // 0 the first bead, 1 the second, 2 the thread
uniform vec2 uDrawn; // the garland is drawn from this share of its length to this one
uniform vec2 uSmall; // a big bead's share of the picture's height under which it is drawn wholly as from far, and over which not at all
uniform vec3 uFarAt; // the far view of a string: a big bead's share of the picture's height under which its rule is whole, and from which it does nothing; how much broader a bead is drawn there
uniform float uFarOwn; // 1 in the page's own picture, 0 in a picture a glass ball mirrors: the far view's rule goes by the bead's size on the screen
uniform vec2 uFarSeam; // the far view's seam, the small bead between two big ones: the share of the broadening it takes, the share of its light it keeps
flat out float vSmall;
flat out float vFar;
flat out vec4 vOwn;
flat out vec3 vOwnB; // a second line of the bead's own, for its white dots
flat out vec2 vOwnTwo; // two numbers more of the bead's own, by its number along the string: how its blot is stretched, how large it is // a line of the bead's own, the same at all its corners, and 1 for the small bead of a link
out vec3 vWorld;
out vec3 vBall;
out float vPart;
flat out vec3 vFacet;
flat out vec3 vSeed;
void main() {
  float lone = bead.y > 0.0 ? 0.0 : 1.0;
  mat4 placed = modelMatrix * instanceMatrix;
  // How small the bead is in the picture: its share of the picture's height, the same for every lens and every size of picture.
  vec4 middle = viewMatrix * placed * vec4(part < 0.5 ? vec3(0.0) : link.xyz * (part < 1.5 ? 1.0 : 0.5), 1.0);
  float tall = max(bead.x, bead.y) * projectionMatrix[1][1] / (2.0 * max(-middle.z, 1e-4));
  vSmall = 1.0 - smoothstep(uSmall.x, uSmall.y, tall);
  // The string from far (S1-G at the hero's distance): its beads read broader than their glass is, each about
  // its own middle, which does not move.
  vFar = (1.0 - smoothstep(uFarAt.x, uFarAt.y, tall)) * uFarOwn;
  // The small bead between two big ones is the string's seam from far: it takes its own share of the broadening.
  float lesser = bead.y > 0.0 && (part < 0.5 ? bead.x : bead.y) < 0.6 * max(bead.x, bead.y) ? 1.0 : 0.0;
  float broad = 1.0 + uFarAt.z * vFar * mix(1.0, uFarSeam.x, lesser);
  vec2 who = vec2(float(gl_InstanceID) * 3.0 + part * 0.5, 91.0);
  // The bead's own line, by its number along the string and turned as the bead is placed: a place on the bead,
  // which goes with the bead and not with the screen or the lens.
  vOwn = vec4(normalize(mat3(placed) * (vec3(hash1(who), hash1(who + vec2(17.0, 5.0)), hash1(who + vec2(3.0, 29.0))) * 2.0 - 1.0 + 1e-4)), lesser);
  vOwnB = normalize(mat3(placed) * (vec3(hash1(who + vec2(61.0, 2.0)), hash1(who + vec2(23.0, 37.0)), hash1(who + vec2(11.0, 71.0))) * 2.0 - 1.0 + 1e-4));
  vOwnTwo = vec2(hash1(who + vec2(41.0, 13.0)), hash1(who + vec2(7.0, 53.0)));
  vec3 own;
  if (part < 0.5) own = position * (bead.x * broad);
  else if (part < 1.5) own = link.xyz + position * (bead.y * broad);
  else own = link.xyz * (position.x - 0.5 * lone) + vec3(0.0, position.y, position.z);
  vec4 world = placed * vec4(own, 1.0);
  mat3 turn = mat3(placed);
  vWorld = world.xyz;
  vBall = turn * (part < 1.5 ? position : normal);
  vPart = part;
  vFacet = turn * normal;
  // Three numbers of the facet alone: the same at its three corners, since they carry the one normal.
  vec2 cell = vec2(normal.x * 4096.0 + float(gl_InstanceID) * 3.0 + part * 0.5, normal.y * 2048.0 + normal.z * 1024.0);
  vSeed = vec3(hash1(cell), hash1(cell + vec2(17.0, 5.0)), hash1(cell + vec2(3.0, 29.0)));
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
flat in float vFar;
flat in vec4 vOwn;
flat in vec3 vOwnB;
flat in vec2 vOwnTwo;
uniform vec4 uFarBlot; // the far view's blot: how far from the bead's middle it may lie, the two shares of the half breadth its edge eases between, how far it is varied by the bead (0: round and one size)
uniform vec3 uFarBlotTone; // the tone the bead's light is drawn by inside the blot
uniform vec4 uFarGlint; // the far view's white dots, three at the bead's own places: how far out, the two shares of the half breadth a dot's edge eases between, how many times lighter
uniform vec2 uFarSeam; // the small bead between two big ones: the share of the broadening it takes, the share of its light it keeps
uniform vec4 uFarLook; // the far view of a string: the share of the facets' flashes that is kept, the share of the body's light, how far the facets are evened, the share of the white point
uniform vec3 uFarTone; // and the tone its light is drawn by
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
  // The string from far: a bead's facets are too small to flash one by one, so of their flashes only a share is
  // kept, they stand even beside each other, and the bead reads as one pearl of its body's light.
  // Where the rule does nothing each share is 1 and every sum stands in its old order, so no dot differs.
  float even = mix(stands, 1.0, uFarLook.z * vFar);
  float kept = mix(1.0, uFarLook.x, vFar);
  float pointed = uWhole.z * vSmall * mix(1.0, uFarLook.w, vFar);
  vec3 given = glass * ((around * uBody.x + filled + spread * (uWhole.y * vSmall)) * whole + around * (uBody.z * rim)) * (even * mix(1.0, uFarLook.y, vFar)) + sky * kept + (lamps + glints * uBulbs.x) * (tint * kept) + window * kept + point * pointed;
  // Glass from far (S1-G at the first view): a bead is no even pearl. The dark of the tree stands in it as one
  // cool blot, somewhere inside and at another place in each bead; across the middle from it a small glint;
  // and the small bead between two big ones is the darker seam. All of it by the same one rule (vFar), each
  // share 1 where the rule does nothing. The blot and the glint lie on the bead as the eye sees it: flatAt is
  // where this place of the ball stands on the bead's disc, in half breadths; lean is the bead's own line there.
  vec3 flatAt = ball - view * dot(ball, view);
  vec3 lean = vOwn.xyz - view * dot(vOwn.xyz, view);
  // The blot is no round dot: along the bead's own line it is stretched or pressed, and it is larger or smaller,
  // both by the bead's own two numbers, so that no two beads carry the same mark.
  vec3 off = flatAt - lean * uFarBlot.x;
  vec3 ownLine = normalize(lean + vec3(1e-4, 2e-4, 3e-4));
  float run = dot(off, ownLine);
  float stretch = exp2(uFarBlot.w * (vOwnTwo.x * 2.0 - 1.0));
  float reach = length(vec2(run / stretch, length(off - ownLine * run) * stretch)) * exp2(0.5 * uFarBlot.w * (vOwnTwo.y * 2.0 - 1.0));
  float blot = (1.0 - smoothstep(uFarBlot.y, uFarBlot.z, reach)) * vFar;
  // The white of the glass is small dots toward the ring, not one patch on the middle: three places of the
  // bead's own, one across the middle from the blot and two on its second line.
  vec3 leanB = vOwnB - view * dot(vOwnB, view);
  float nearest = min(length(flatAt + lean * uFarGlint.x), min(length(flatAt - leanB * uFarGlint.x), length(flatAt + leanB * uFarGlint.x)));
  float glint = (1.0 - smoothstep(uFarGlint.y, uFarGlint.z, nearest)) * vFar;
  vec3 marked = mix(vec3(1.0), uFarBlotTone, blot) * (mix(1.0, uFarGlint.w, glint * (1.0 - blot)) * mix(1.0, uFarSeam.y, vFar * vOwn.w));
  colour = vec4(given * mix(vec3(1.0), uFarTone, vFar) * marked, max(whole, min(dot(point, vec3(0.3333)) * uWhole.z * vSmall * mix(1.0, uFarLook.w, vFar), 1.0)));
}`;

// THE CUT GLASS (decision (664), point 5; trimSettings.beads.glass.cut), drawn in place of the program above where
// the address says ?beads=cut. The cause it answers: above, from far and from between, a bead is a disc that hides
// what stands behind it and is filled with the room's light, a lit thing; cut crystal is a clear thing that shows
// lights. Here, at every distance by the one rule: the body is seen through, cool and dark, a few facets lighter
// by where the eye is; the edge is a thin silver ring; and the light is in the glints, a lamp or a near bulb
// mirrored whole on the one facet turned to it, eased so that none burns. Each bead's cut is turned about a line
// of its own, so no two beads flash at the same place. The same mesh, the same corners, one draw: the vertex
// program is the one above, with nothing drawn broader. No number here comes from a clock.
const FRAGMENT_CUT = /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
in vec3 vWorld;
in vec3 vBall;
in float vPart;
flat in vec3 vFacet;
flat in vec3 vSeed;
flat in float vSmall;
flat in float vFar;
flat in vec4 vOwn;
flat in vec3 vOwnB;
flat in vec2 vOwnTwo;
uniform vec3 uGlass;
uniform vec4 uBody; // the share of the room's light at the bead; the rest is not read here
uniform vec4 uFlash; // read here: the last, the sky's share along the mirrored line
uniform vec4 uBulbs; // read here: the third, the share of the bulbs' light that fills the bead
uniform vec2 uSpeck; // the share of facets that split their light to a colour, and how far from white
uniform vec4 uWindow; // read here: the two cosines a facet's turn to a light's mirrored line eases between
uniform float uWindowWhite; // how far a glint stands from its light's colour toward white
uniform vec3 uThread;
uniform vec3 uCutBody; // a facet's share of the light at the bead, what a facet turned to the eye's line adds, how few those are
uniform vec3 uCutCore; // the tone of the body's light
uniform vec3 uCutSee; // the share of what stands behind that a facet hides, what a turned facet adds, the rim's share
uniform vec3 uCutRim; // from how far out the edge stands, the share of the room's light it gives, the share of the mirrored sky
uniform vec4 uCutGlint; // a lamp's glint: times its light, at the most; a near bulb's: times its light, at the most
uniform float uCutTurn; // how far a bead's cut is turned about its own line, 0 to 1 of a whole turn
uniform float uCutSeam; // what the small bead between two big ones keeps of its light: the seam that tells bead from bead
out vec4 colour;
// Eased to its most: a weak light is taken whole, a strong one never over the most.
float eased(float light, vec2 rule) {
  return rule.y * (1.0 - exp(-rule.x * light / max(rule.y, 1e-4)));
}
void main() {
  vec3 view = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vFacet);
  if (vPart > 1.5) {
    colour = vec4(uThread * (trimRoom(vWorld, n) + trimBulbs(vWorld, n)), 1.0);
    return;
  }
  vec3 ball = normalize(vBall);
  float facing = max(dot(ball, view), 0.0);
  // The bead's cut, turned about the bead's own line by the bead's own number: the facet's line for the glints.
  float by = vOwnTwo.x * 6.2832 * uCutTurn;
  vec3 cut = n * cos(by) + cross(vOwn.xyz, n) * sin(by) + vOwn.xyz * (dot(vOwn.xyz, n) * (1.0 - cos(by)));
  // The light at the bead: the room's from both sides of the facet, and the bulbs' that fills it.
  vec3 around = (trimRoom(vWorld, n) + trimRoom(vWorld, -n)) * 0.5;
  vec3 filled = trimBulbs(vWorld, ball) * uBulbs.z;
  // A facet turned to the eye's line stands lighter: a number of the facet and of the eye's line alone.
  vec3 deep = normalize(vSeed * 2.0 - 1.0);
  float turnedToEye = pow(0.5 + 0.5 * sin(dot(deep, view) * 9.0 + vSeed.x * 6.2832), uCutBody.z);
  float rim = smoothstep(uCutRim.x, 1.0, 1.0 - facing);
  float cover = mix(uCutSee.x + uCutSee.y * turnedToEye, uCutSee.z, rim);
  // The room mirrored on the facet, most along the glass.
  float along = 1.0 - max(dot(n, view), 0.0);
  float gives = 0.04 + 0.96 * along * along * along * along * along;
  vec3 back = reflect(-view, n);
  vec3 sky = mix(uSkyDown, uSkyUp, smoothstep(-0.4, 0.4, back.y)) * (uFlash.w * uCutRim.z * gives * uLevel * uTrimShare);
  // The glints. A lamp: mirrored whole on the facet turned to it.
  vec3 own = (uToTree * vec4(vWorld, 1.0)).xyz;
  vec4 lit = texture(tLit, clamp((own - uShadeMin) / uShadeSize, 0.0, 1.0));
  vec3 glints = vec3(0.0);
  float shut = 0.0;
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float dd = dot(toLight, toLight);
    vec3 h = normalize(toLight * inversesqrt(max(dd, 1e-8)) + view);
    vec3 lamp = uLightColour[i] / max(dd, 0.09) * (mix(uTrimShade.z, 1.0, lit[i]) * uLampUp[i] * uLevel * uTrimShare);
    float bright = dot(lamp, vec3(0.2126, 0.7152, 0.0722));
    float carried = eased(bright, uCutGlint.xy) * smoothstep(uWindow.x, uWindow.y, dot(h, cut));
    glints += mix(lamp / max(bright, 1e-6), vec3(1.0), uWindowWhite) * carried;
    shut = max(shut, min(carried, 1.0));
  }
  // A near bulb of the tree, the same way, in the tree's own frame: it goes as the strand goes.
  mat3 toTree = mat3(uToTree);
  vec3 cutOwn = toTree * cut;
  vec3 viewOwn = toTree * view;
  vec4 to[4];
  vec3 light[4];
  int count = bulbsAt(own, to, light);
  for (int i = 0; i < 4; i += 1) {
    if (i >= count) break;
    vec3 h = normalize(to[i].xyz + viewOwn);
    float bright = dot(light[i], vec3(0.2126, 0.7152, 0.0722));
    float carried = eased(bright, uCutGlint.zw) * smoothstep(uWindow.x, uWindow.y, dot(h, cutOwn));
    glints += mix(light[i] / max(bright, 1e-6), vec3(1.0), uWindowWhite) * carried;
    shut = max(shut, min(carried, 1.0));
  }
  cover = max(cover, shut);
  // Here and there a facet splits its light: most to a blue, a few to a red, as S1-G has them.
  float turn = vSeed.y < 0.75 ? 0.58 + vSeed.y * 0.16 : 0.97;
  vec3 hue = clamp(abs(fract(turn + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  vec3 tint = mix(vec3(1.0), hue, vSeed.z < uSpeck.x ? uSpeck.y : 0.0);
  vec3 body = (around * uBody.x + filled) * ((uCutBody.x + uCutBody.y * turnedToEye) * (1.0 - rim)) * uCutCore + around * (uCutRim.y * rim);
  colour = vec4((uGlass * tint * body + sky + glints * tint) * mix(1.0, uCutSeam, vOwn.w), cover);
}`;

/** The beads' material and what the scene sets on it. */
export interface BeadGlass {
  material: THREE.ShaderMaterial;
  /** The part of the garland that is drawn, as two places along it (drawnRange in ./beadShape.ts): whole until it is set. */
  drawn: THREE.Vector2;
  /** Says which of the three shapes is drawn: the window's facet is as wide as that shape's cut. */
  setShape(shape: 0 | 1 | 2): void;
  /** Says whether the picture now drawn is the page's own (true) or one a glass ball mirrors (false): the far view's rule of a string holds in the page's own only. */
  setOwn(own: boolean): void;
  /** The garland is let go. The kept material stays for the next garland; one made for this garland alone goes. */
  free(): void;
}

// The page lets a garland go before it makes the next one. A material let go takes its program with it, and the
// next garland's first frame then waits for the same program to be made again (MEASURED on the page: about 3.9 s
// where the picture is drawn by software, at every change of garland, drape or rows). So one material is kept from
// garland to garland and lent to one garland at a time, its numbers set anew at each lending. A second garland
// that stands while the first still holds it gets a material of its own, let go with it, as before.
let kept: THREE.ShaderMaterial | null = null;
let keptCut = false; // whether the kept material draws the cut glass (?beads=cut): a garland of the other kind gets its own
let lent = false;

/** The glass of a garland of beads under a tree's light. */
export function beadGlass(light: TrimLight): BeadGlass {
  const G = trimSettings.beads.glass;
  const drawn = new THREE.Vector2(-1, 2);
  // The cut glass (decision (664), point 5), behind its word: off, no name and no number below is another than before.
  const cut = beadsCutOn();
  const first = cut ? G.cut.window[0]! : G.window.from[0]!;
  const window = new THREE.Vector4(first[0], first[1], G.window.gain, G.window.most);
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
    uFarAt: { value: new THREE.Vector3(G.string.from[0], G.string.from[1], G.string.broad) },
    uFarOwn: { value: 1 },
    uFarLook: { value: new THREE.Vector4(G.string.flashes, G.string.body, G.string.even, G.string.point) },
    uFarTone: { value: new THREE.Vector3(G.string.tone[0], G.string.tone[1], G.string.tone[2]) },
    uFarBlot: { value: new THREE.Vector4(G.string.blot.at, G.string.blot.wide[0], G.string.blot.wide[1], G.string.blot.vary) },
    uFarBlotTone: { value: new THREE.Vector3(G.string.blot.tone[0], G.string.blot.tone[1], G.string.blot.tone[2]) },
    uFarGlint: { value: new THREE.Vector4(G.string.glint.at, G.string.glint.wide[0], G.string.glint.wide[1], G.string.glint.gain) },
    uFarSeam: { value: new THREE.Vector2(G.string.seam.broad, G.string.seam.light) },
  };
  if (cut) {
    const C = G.cut;
    // The far bead is broadened by the cut's own number, from the kept glass's distances (decision (674), point 2).
    uniforms.uFarAt = { value: new THREE.Vector3(G.string.from[0], G.string.from[1], C.broad) };
    uniforms.uWindowWhite = { value: C.white };
    uniforms.uCutBody = { value: new THREE.Vector3(C.body[0], C.body[1], C.body[2]) };
    uniforms.uCutCore = { value: new THREE.Vector3(C.core[0], C.core[1], C.core[2]) };
    uniforms.uCutSee = { value: new THREE.Vector3(C.see[0], C.see[1], C.see[2]) };
    uniforms.uCutRim = { value: new THREE.Vector3(C.rim[0], C.rim[1], C.sky) };
    uniforms.uCutGlint = { value: new THREE.Vector4(C.lamp[0], C.lamp[1], C.bulb[0], C.bulb[1]) };
    uniforms.uCutTurn = { value: C.turn };
    uniforms.uCutSeam = { value: C.seam };
  }
  // Laid over what is drawn before it (the light it gives is whole, the picture behind keeps what the bead does not hide);
  // the beads still write how far they stand, so a nearer bead hides a farther one and the lens knows them.
  const make = (): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({ name: 'crystal beads', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: cut ? FRAGMENT_CUT : FRAGMENT, uniforms, transparent: true, premultipliedAlpha: true });
  let material: THREE.ShaderMaterial;
  if (lent || (kept !== null && keptCut !== cut)) material = make();
  else {
    lent = true;
    if (kept) {
      // The same list the renderer holds, with this garland's numbers in it: every name is set anew.
      for (const name of Object.keys(kept.uniforms)) delete kept.uniforms[name];
      Object.assign(kept.uniforms, uniforms);
    } else {
      kept = make();
      keptCut = cut;
    }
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
      // The cut glass has its own two cosines for each shape: a glint is one facet, and few facets carry one.
      const from = cut ? G.cut.window[shape]! : G.window.from[shape]!;
      window.set(from[0], from[1], G.window.gain, G.window.most);
    },
    setOwn(own) {
      uniforms.uFarOwn!.value = own ? 1 : 0;
    },
  };
}
