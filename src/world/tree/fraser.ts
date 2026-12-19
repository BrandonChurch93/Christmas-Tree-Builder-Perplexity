// The real Fraser fir twigs (kit/03-METHOD.md, The tree): every grown twig drawn as a twig model with real needles,
// instanced, at one of three levels of detail chosen for each twig from the size of a needle on screen.
// A twig's place, direction and length live in one small texture; each level and variant draws the twigs whose
// numbers its own list holds. The lists are a pure function of the camera, the picture's height and the tree,
// so the same frame always draws the same twigs at the same levels.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { farRule, layTop, lookOn, lookSettings, nearNeedleCaps, twigTint as twigTintOf, type Rgb } from '../../core/lookSettings';
import { hash01, mix32 } from '../../core/random';
import { LIMB_FLOATS, reachAt, TWIG_FLOATS, type GrownTree, fraserForks } from './grow';
import { crownShade, shadeAt, type CrownShade } from './shade';
import { cardFinerSizes, mainBow, makeTwig, shootLean, shootPicture, shootSideFacings, type TwigModel } from './twig';
import { sampleShare } from '../../core/samplePattern';
import { BULB_POOL_GLSL, emptyPool, pixelsAMetreAt, poolOf, type TreePool } from '../lights/pool';
import { fireLamp, type RoomLight } from './roomLight';

/** Twigs in a row of the twig texture and of a list texture. */
const ROW = 64;
/** The edges of a needle's two under bands and the share a far shoot carries, written into the shader as it is built. */
const BANDS = lookSettings.fraser.underBands.edges.map((e) => e.toFixed(4));
const BAND_FAR = lookSettings.fraser.underBands.farShare.toFixed(4);

/** The height told to the drawing when no topper stands on the tree: far over any tree, so nothing is left out. */
export const NO_TOPPER = 1e6;

const VERT = /* glsl */ `
uniform sampler2D tTwigs;
uniform float uEdgeOn;
uniform sampler2D tList;
uniform float uModelLength;
uniform float uKeepNeedles;
uniform vec4 uThin; // between which two heights the needles of a shoot grow shorter, to what share, and the share the leader's own keep
uniform float uLeaderKeeps; // the share of its needles the leader keeps: under 1 they stand sparse and the pale stem shows between them
uniform float uTopperFoot; // where a topper's sleeve begins, in metres over the tree's foot
#ifdef ADDED_SHOOTS
uniform ivec2 uAdded; // the added shoots of the look words twiglet and slim: the number of the first, and of the first twig after them
#endif
#ifdef LONG_SLIM
uniform float uSlim; // 1 where the level draws the look word slim, 0 where it does not (a level under lookSettings.fraser.slim.offBelow)
#endif
uniform vec2 uRoundTop; // between which two heights a shoot's needles come to stand all round its stem
uniform vec3 uTuft; // the tuft under a topper: the number of its first twig, of the first that is needles with no stem, and of the first that is another twig laid again
uniform vec2 uTuftRoom; // the room about the leader's line a sleeve needs, and how far past the sleeve's foot a needle may stand outside it
attribute vec3 aAxis;
attribute vec4 aNeedle;
attribute float aKind;
#if defined(SHOOT_MAKE) || defined(ONE_STEM)
attribute float aFoot; // where the thing this corner belongs to stands on its shoot, along the model
#endif
#ifdef BODY_BY_DOTS
// The word needlesfar, the body by the pixel (lookSettings.fraser.needlesFar.byDots): a needle's own breadth in
// screen dots at one metre from the lens; the dots of its own breadth up to which a body's needle is its whole
// widening; that widening; and its lengthening.
uniform vec4 uBodyDots;
// How far a body's needles have grown out of their feet, 0 to 1: the lift brings its body in with its shoots
// (decision (1190), point B 3). 1 wherever no lift is coming.
uniform float uBodyIn;
attribute vec3 aBody; // from a corner of a body's needle to the foot of that needle; nothing on the twig before the body
#endif
#ifdef YOUNG_STEM
uniform vec2 uYoungStem; // between which two heights a twig's stem comes to be young wood, as the limbs' wood does there
varying float vYoung;
#endif
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vAxis;
varying vec4 vNeedle;
varying float vKind;
varying vec3 vTwig;
varying vec4 vLit;
varying vec4 vOpen; // how much of the sky this place sees, how far along its shoot it is, how many metres inside the crown its twig is, and the share of its light a room took from this shoot (0 on the tree)
varying float vLeader; // 1 on the leader's own twigs
varying float vOverFoot; // on a twig that begins on the trunk's line: how many metres over the foot of a topper's sleeve this place is
float hash(uint x) {
  x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16;
  return float(x >> 8) / 16777216.0;
}
void main() {
  int id = int(texelFetch(tList, ivec2(gl_InstanceID % ${ROW}, gl_InstanceID / ${ROW}), 0).r + 0.5);
#ifdef ADDED_SHOOTS
  // The added shoots (the look words twiglet and slim) stand in the list before a topper's tuft. A twig after them
  // is told from its fellows by the number it has without them, so the tuft is drawn the same with the word.
  uint no = uint(id >= uAdded.y ? id - (uAdded.y - uAdded.x) : id);
#else
  uint no = uint(id);
#endif
  vec4 a = texelFetch(tTwigs, ivec2((id % ${ROW}) * 4, id / ${ROW}), 0);
  vec4 b = texelFetch(tTwigs, ivec2((id % ${ROW}) * 4 + 1, id / ${ROW}), 0);
  vec3 dir = b.xyz;
  vec3 level = abs(dir.y) > 0.999 ? vec3(1.0, 0.0, 0.0) : normalize(cross(dir, vec3(0.0, 1.0, 0.0)));
  // The leader's own twigs begin on the trunk's line. Where its needles are sparse each of its twigs is turned
  // about the stem by its own number, so the needles stand out from it all round and not to one side.
  float leader = dot(a.xz, a.xz) < 1e-6 ? 1.0 : 0.0;
  if (leader > 0.5 && uLeaderKeeps < 1.0) {
    float turned = 6.2831853 * hash(no + 331u);
    vec3 round_ = vec3(cos(turned), 0.0, sin(turned));
    level = normalize(round_ - dir * dot(round_, dir));
  }
  vec3 up = cross(level, dir);
  mat3 frame = mat3(level, dir, up);
  float size = a.w / uModelLength;
  // A short shoot keeps the needles of a long one: only its length follows the twig, when the look says so.
  // A long shoot of that look keeps them too: it is long and thin, not a broad feather.
  float wide = mix(size, 1.0, uKeepNeedles);
  // The young shoots of the top carry shorter needles, and the leader's own are the shortest.
  wide *= mix(1.0, uThin.z, smoothstep(uThin.x, uThin.y, a.y));
  if (leader > 0.5) wide *= uThin.w;
#ifdef LONG_SLIM
  // The look word slim, a trial: a long shoot carries shorter needles (from which length, to which, and the share).
  // Only its needles and its far card: the stem and the bud (kinds 2 and 3) keep their line, length and thickness,
  // so the wood under a hook, a lamp or a bead rest is drawn as it was.
  // A level that asks little detail (Low) does not take the word: there the needles are whole, to the pixel (decision (541)).
  if (uSlim > 0.5 && (aKind < 1.5 || aKind > 3.5)) wide *= mix(1.0, LONG_SLIM.z, smoothstep(LONG_SLIM.x, LONG_SLIM.y, a.w));
#endif
  vLeader = leader;
#ifdef YOUNG_STEM
  vYoung = leader > 0.5 ? 0.0 : smoothstep(uYoungStem.x, uYoungStem.y, a.y);
#endif
  // A young shoot of the top that stands up carries its needles all round its stem and not as a comb: each needle
  // is turned about the stem by its own number, the more the higher its shoot begins between the two heights.
  vec3 placed = position;
#ifdef BODY_BY_DOTS
  // A body's needle is widened only while that makes it no broader than it is at uBodyDots.y dots of its own
  // breadth; past that it keeps that breadth on the screen until its own is as much, and is its own from there.
  // Its length falls to its own by the same share. Each corner moves toward its needle's foot: the foot's corners
  // by the breadth, the end by the length. One measure a shoot, by its foot's distance from the lens.
  float bodyDots = uBodyDots.x / max(distance(cameraPosition, (modelMatrix * vec4(a.xyz, 1.0)).xyz), 1e-3);
  float bodyWiden = clamp(uBodyDots.z * uBodyDots.y / max(bodyDots, 1e-3), 1.0, uBodyDots.z);
  float bodyWide = bodyWiden / uBodyDots.z;
  float bodyLong = mix(uBodyDots.w, 1.0, (uBodyDots.z - bodyWiden) / max(uBodyDots.z - 1.0, 1e-4)) / uBodyDots.w;
  placed += aBody * (1.0 - mix(bodyWide, bodyLong, aNeedle.y) * uBodyIn);
#endif
  vec3 faced = normal;
  vec3 lined = aAxis;
  float roundTop = leader > 0.5 ? 0.0 : smoothstep(uRoundTop.x, uRoundTop.y, a.y);
#ifdef ONE_STEM
  // The look word onestem, a trial: the make bows a shoot up off its own line toward its tip, while the limb's
  // wood under it and the turning of the needles below keep to the line, so on a shoot of the top two stems stood
  // side by side and the needles' feet stood off their stem. Where the needles are turned the bow is taken off
  // every corner by the place its thing has along the shoot, before the turning: stem, bud, wood and the needles'
  // axis are one line. A far shoot's card lies on the line already and is left.
  if (roundTop > 0.0 && aKind < 3.5) placed.z -= float(ONE_STEM) * aFoot * aFoot / uModelLength * roundTop;
#endif
  if (roundTop > 0.0 && aKind < 1.5) {
    float turned = 6.2831853 * fract(aNeedle.w * 61.0 + hash(no + 517u)) * roundTop;
    mat2 about = mat2(cos(turned), sin(turned), -sin(turned), cos(turned));
    placed.xz = about * placed.xz;
    faced.xz = about * faced.xz;
    lined.xz = about * lined.xz;
  }
#ifdef SHOOT_MAKE
  // The look word shoot: only a thing's place along its shoot follows the twig's length. The thing keeps its own make.
  vec3 off = vec3(placed.x, placed.y - aFoot, placed.z);
  // An upright young shoot of the top carries its needles leaning toward its tip: each turns about its own foot.
  float leanTop = roundTop * float(TOP_LEAN);
  if (leanTop > 0.0 && aKind < 1.5) {
    float out_ = length(off.xz);
    float y2 = cos(leanTop) * off.y + sin(leanTop) * out_;
    float o2 = max(cos(leanTop) * out_ - sin(leanTop) * off.y, 0.0);
    off = vec3(off.x * (out_ > 1e-6 ? o2 / out_ : 0.0), y2, off.z * (out_ > 1e-6 ? o2 / out_ : 0.0));
  }
  vec3 local = a.xyz + frame * vec3(off.x * wide, aFoot * size + off.y * wide, off.z * wide);
#else
  vec3 local = a.xyz + frame * (placed * vec3(wide, size, wide));
#endif
  // A twig that begins on the trunk's line ends where a topper's sleeve begins, and its needles with it. So does
  // a shoot that begins on the leader's skin (lookSettings.fraser.tuft.skin, decision (859)): the leader under
  // it is cut away there, and left standing its needles came through the topper's body.
  vOverFoot = leader > 0.5 || dot(a.xz, a.xz) < ${(lookSettings.fraser.tuft.skin * lookSettings.fraser.tuft.skin).toExponential(3)} ? local.y - uTopperFoot : -1.0;
  // A twig of the tuft ends there too where it stands within the sleeve's room, and a little over it outside.
  float tuft = float(id) >= uTuft.x ? 1.0 : 0.0;
  if (tuft > 0.5) vOverFoot = local.y - uTopperFoot - (dot(local.xz, local.xz) < uTuftRoom.x * uTuftRoom.x ? 0.0 : uTuftRoom.y);
  vec4 world = modelMatrix * vec4(local, 1.0);
  mat3 turn = mat3(modelMatrix);
  vWorld = world.xyz;
  vNormal = turn * (frame * faced);
  vAxis = turn * (frame * lined);
  vNeedle = aNeedle;
  vKind = aKind;
  // The last number of a twig holds how far out in the crown it is, and 2 more when it stands at a limb's tip.
  float tipTwig = step(1.5, b.w);
  vTwig = vec3(tipTwig, hash(no), hash(no + 977u));
  // The crown's own shade at this twig: what the twigs between it and each light let through, and how much of
  // the sky it sees at its base and at its tip.
  vLit = texelFetch(tTwigs, ivec2((id % ${ROW}) * 4 + 2, id / ${ROW}), 0);
  vec4 sky = texelFetch(tTwigs, ivec2((id % ${ROW}) * 4 + 3, id / ${ROW}), 0);
  float onTwig = clamp(dot(local - a.xyz, dir) / max(a.w, 1e-4), 0.0, 1.0);
  vOpen = vec4(mix(sky.x, sky.y, onTwig), clamp(position.y / uModelLength, 0.0, 1.0), sky.z, sky.w);
  // A flat needle has thickness: seen edge on it keeps a share of its width, turned toward the lens.
  if (aKind > 0.5 && aKind < 1.5 && aNeedle.z > 0.0) {
    vec3 along = normalize(vAxis);
    vec3 wide = normalize(cross(along, normalize(vNormal)));
    float half_ = aNeedle.z * size * aNeedle.x;
#ifdef BODY_BY_DOTS
    if (dot(aBody, aBody) > 0.0) half_ *= bodyWide;
#endif
    vec3 middle = world.xyz - wide * half_;
    vec3 flat_ = cross(along, normalize(cameraPosition - middle));
    float fl = length(flat_);
    if (fl > 1e-4) {
      flat_ /= fl;
      float seen = dot(wide, flat_);
      world.xyz += flat_ * (seen >= 0.0 ? 1.0 : -1.0) * half_ * max(uEdgeOn - abs(seen), 0.0);
    }
  }
  gl_Position = projectionMatrix * viewMatrix * world;
  // Buds sit at the tips of limbs only: on any other twig the bud is not drawn.
  if (aKind > 2.5 && aKind < 3.5 && tipTwig < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  // The leader's needles are sparse: each needle is kept or not by its own number. Far off, where a shoot is one
  // card, the card's cover falls by the same share.
  if (leader > 0.5 && aKind < 1.5 && aNeedle.w > uLeaderKeeps) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  // The tuft is a topper's: with none on the tree it is not drawn. A shoot of it that lies in the leader's skin
  // or stands in another's place is its needles only: the wood it grows from is drawn already. Far off, where a
  // shoot is one card, a twig laid again is nothing: the first card stands there.
  if (tuft > 0.5 && uTopperFoot > 1e5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#ifdef CARD
  if (float(id) >= uTuft.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#else
  if (float(id) >= uTuft.y && aKind > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
}`;

const FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uTopYoung;
uniform vec3 uUnder;
uniform vec3 uBand;
uniform vec3 uThrough;
uniform vec3 uStem;
uniform vec3 uStemDark;
uniform vec3 uCardStem; // the stem's colour where a far shoot's picture has stem
#ifdef YOUNG_STEM
uniform vec3 uYoungWood; // the young wood of the top's shoots, as the limbs have it
varying float vYoung;
#endif
uniform vec3 uBud;
uniform vec4 uGloss; // stripe, stripe power, gloss, gloss power
uniform float uThroughShare;
uniform vec2 uInner; // the light left where no sky is seen, and where a light is hidden
uniform vec3 uSheen; // the broad shine from a light, how much sky the upper side mirrors, and the shine of a lamp seen low along the upper side
uniform vec3 uDeep; // the shade inside the crown: the light left deep inside, and between which two depths in metres it falls to that
uniform vec3 uSilver; // the under sides a brush shows from low beside it: their share, and the sine and cosine of how far they turn up
uniform vec2 uSilverOut; // between which two shares of a far shoot's half width, out from its middle, the under sides come to show
uniform vec2 uSilverTo; // between which two leanings of a shoot toward a lamp its under sides come to face that lamp
uniform vec2 uSilverEnd; // from which share of a shoot's length its under sides fade toward its end, and the share they keep there
uniform vec3 uSilverFew; // how unevenly shoots show them: the power by which a few show far more than the rest, the least any shoot shows, and the share shown at the foot of a shoot
uniform float uLevel;
uniform float uShine;
uniform vec4 uCard; // a far shoot: the mean shine line and broad shine of its needles, how much sharper its picture is read, how much of the stem's colour it shows
uniform sampler2D tShoot; // the picture of one shoot of the spray
uniform sampler2D tLean; // which way its needles face at each place
uniform float uCut;
uniform float uSample; // which of the frame's samples this is, from 0 toward 1
uniform vec2 uSquarely;
uniform float uSweep; // how far over or under a far shoot the lens must stand before it sees upper or under sides alone
uniform vec3 uSideUpper; // a far shoot seen from its side: the mean facing of the upper sides seen (side, along, up)
uniform vec3 uSideUnder; // and of the under sides seen
uniform mat3 uSideAcross; // and which way the breadth of those needles lies: the mean of across times across
#ifdef FAR_EVEN
uniform mat3 uFlatAcross; // the same for the needles of the picture from above
uniform vec2 uFarLight; // the look word farlight: the round share of an under side's light, and how far the flat card's through light follows the upright card's
#endif
uniform float uAcross; // the share of a brush's needles that lie across a light's mirror direction and show their shine line
uniform vec2 uPale; // how much paler an outer shoot is: a far card, and far needles
#ifdef NEAR_BLADE
uniform float uCardTop; // how far a far card near the lens is painted by its upper face (fraser.card.nearTop; 0 at High)
#endif
#ifdef NEARLAMP_STUDY
uniform vec2 uNearStudy; // the word nearlamp on a thin shoot that can carry the study's body: its soft share squared, and the wide light's share
#endif
#ifdef NEAR_EASE
uniform float uNearEase; // the word needlesease: the share of the near lamp's paint a resting frame has come to, from 0 (the paint without it) to 1
#endif
uniform vec2 uCardFoot; // a far shoot in a crown: the light left at its foot, and how far along it the light is whole again
uniform vec3 uCardShade; // a far shoot among its neighbours: the darkest, the brightest, and how much stronger than near
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vAxis;
varying vec4 vNeedle;
varying float vKind;
varying vec3 vTwig;
varying vec4 vLit;
varying vec4 vOpen;
varying float vLeader;
varying float vOverFoot;
uniform float uLeaderKeeps;
uniform float uLeaderOver; // how far over the leader the lens must stand to see its needles' upper sides
uniform vec2 uCrown; // how much of the crown's own shade is used, and how much twigs differ
uniform float uTerm; // which part of the light is drawn: 0 all of it; 1 the body under the lamps; 2 the shines; 3 the light through the needles; 4 the silver; 5 the sky; 6 no light: the two faces of the needles in two flat colours
uniform mat4 uToTree; // from the room to the tree's own frame, where the strand's bulbs have their places
#ifdef WARM_TINT
uniform vec2 uBulbWarm; // the look word warm: what a lamp's own near light on a needle is multiplied by, and the share of the far light a needle takes
#endif
#ifdef BULB_KNEE
uniform vec2 uBulbKnee; // the look word sparkletwo: above which light of one bulb its light bends over, and the share of the rest it keeps; x 0 where none does (the pool tells it)
#endif
#ifdef STEM_LAMP
uniform float uStemLamp; // the look word nearclothe: the share of a lamp's own near light a clothed stem takes (fraser.nearClothe.lamp); 1 where no stem is clothed
#endif
uniform vec4 uPoolNeedle; // of a bulb's light: the share a needle takes whatever way it faces and the share of its through light it passes; of the far light: the share it takes and the share of its through light it passes
${BULB_POOL_GLSL}
#ifdef CARD_LONE
// The look word finecut (a room's greens, a trial): whether the far card keeps the pixel q, which shows the card's
// place at (across, along), by the very cut of the pixel drawn. 1 kept, 0 cut or off the card.
float cardKeptAt(vec2 at, ivec2 q, bool upright, float turn, vec2 thin, float base, float far) {
  vec2 uv = vec2(at.y, (upright ? 0.5 : 0.0) + 0.5 * clamp(0.5 + 0.5 * at.x * turn, 0.02, 0.98));
  float cover = clamp(texture2D(tShoot, uv, -uCard.z).a * thin.x, 0.0, 1.0) * thin.y;
  ivec2 lo = q & 1;
  ivec2 hi = (q >> 1) & 1;
  int stepOf = 4 * (((lo.x ^ lo.y) << 1) | lo.y) + (((hi.x ^ hi.y) << 1) | hi.y);
  float least = fract(fract((float(stepOf) + 0.5) / 16.0 + base) + uSample);
#ifdef CARD_COMB
  least = mix(float(CARD_COMB), least, far);
#endif
  vec2 edge = upright ? vec2(CARD_LONE_UPRIGHT) : vec2(-1.0, 1.0);
  bool on = at.x >= edge.x && at.x <= edge.y && at.y >= 0.0 && at.y <= 1.0;
  return on && cover > least ? 1.0 : 0.0;
}
#endif
#ifdef TWIG_BARK
// The look word twigbark: one size of the bark's grid, laid fixed on the wood. at is the place in the scars' own
// grid and level how many times that grid is doubled along the twig and round it. Each cell carries a round
// speck, dark or light, or a faint tone: the answer is the power of e the wood's colour is taken to there.
float twigSpecks(vec2 at, vec2 level) {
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
  if (vOverFoot > 0.0) discard;
  vec3 N = normalize(vNormal);
  vec3 T = normalize(vAxis);
  vec3 V = normalize(cameraPosition - vWorld);
  float side = vNeedle.z;
  bool flatNeedle = vKind > 0.5 && vKind < 1.5;
  bool needle = vKind < 1.5;
  float cardLine = 0.0;
  float cardTone = 1.0;
  float cardTop = 0.5;
  float cardBody = 1.0;
#ifdef FAR_EVEN
  float cardRaw = 1.0;
#endif
  bool cardUpright = false;
  // The upright card's own directions (toward the lens, along the shoot, up), to tell where a lamp stands in them.
  mat3 cardFrame = mat3(1.0);
  float alpha = 1.0;
  vec3 lean = vec3(0.0);
  // On a far shoot: which way its upper sides and its under sides face on the whole, and how far the lens stands
  // over the shoot (1) or under it (-1).
  vec3 leanUpper = vec3(0.0);
  vec3 leanLower = vec3(0.0);
  float lensOver = 1.0;
#ifdef CARD
  // Only the far cards cut pixels away. The needles' own drawing has no cut in it, so a needle hidden behind
  // nearer ones costs nothing.
  bool card = vKind > 3.5;
  if (card) {
    // A far shoot is the near spray seen small. Its pictures were worked out once from the spray's own needles at
    // their true number: seen from above on the flat card, from the side on the upright one. The smaller sizes
    // of the pictures are means of the larger, so with distance the brush softens and nothing glitters.
    bool upright = vNeedle.z > 0.5;
#ifdef CARD_ONLY
    // A study may draw one of the far shoot's two cards by itself: 1 the flat one, 2 the upright one.
    if (upright != (CARD_ONLY == 2)) discard;
#endif
    // One shoot shows the picture as it is, the next mirrored.
    float turn = (!upright && fract(vNeedle.w * 7.31) > 0.5) ? -1.0 : 1.0;
    vec2 uv = vec2(vNeedle.y, (upright ? 0.5 : 0.0) + 0.5 * clamp(0.5 + 0.5 * vNeedle.x * turn, 0.02, 0.98));
    vec4 px = texture2D(tShoot, uv, -uCard.z);
    vec3 Nc = normalize(vNormal);
    vec3 Tc = normalize(vAxis);
    vec3 Bc = cross(Tc, Nc);
    float back = dot(Nc, V) >= 0.0 ? 1.0 : -1.0;
    // The needles' cover is kept as partial cover: the dark behind shows between the needles and through the
    // fringe of their tips. Turned about the shoot, a card seen at a slant gives less of it, so the two cards
    // together give one brush. Seen along the shoot the same needles stand behind one another in a shorter
    // picture, so the brush is as much denser as it is shorter, down to a least length.
    vec3 off = V - dot(V, Tc) * Tc;
    float seen = length(off);
    float cover = clamp(px.a * mix(1.0, abs(dot(Nc, off)) / max(seen, 1e-3), uSquarely.x) / max(seen, uSquarely.y), 0.0, 1.0);
    // The leader's needles are sparse, so its card covers less.
    cover *= mix(1.0, uLeaderKeeps, step(0.5, vLeader));
    // The cut is on a fixed pattern of the pixel, sixteen steps over four pixels by four, begun at another step
    // on each shoot and moved on by each sample of the frame, so a pixel's samples add up to the cover.
    ivec2 q = ivec2(gl_FragCoord.xy);
    ivec2 lo = q & 1;
    ivec2 hi = (q >> 1) & 1;
    int stepOf = 4 * (((lo.x ^ lo.y) << 1) | lo.y) + (((hi.x ^ hi.y) << 1) | hi.y);
    float pattern = fract((float(stepOf) + 0.5) / 16.0 + floor(vTwig.y * 16.0) / 16.0 + (upright ? 0.4375 : 0.0));
#ifdef CARD_LONE
    // The look word finecut: the cut is all or nothing at each pixel, so where the cover is thin a card leaves
    // pixels that stand alone, square dots against a pale wall. Here the cut reads the eight pixels about its own
    // by the same rule, and a pixel is kept only where CARD_LONE of them at the least are kept on this card too.
    float keptAbout = 0.0;
    {
      vec2 stepX = dFdx(vNeedle.xy);
      vec2 stepY = dFdy(vNeedle.xy);
      vec2 thin = vec2(mix(1.0, abs(dot(Nc, off)) / max(seen, 1e-3), uSquarely.x) / max(seen, uSquarely.y), mix(1.0, uLeaderKeeps, step(0.5, vLeader)));
      float base = floor(vTwig.y * 16.0) / 16.0 + (upright ? 0.4375 : 0.0);
      float far = 1.0;
#ifdef CARD_COMB
      vec2 placesAbout = uv * vec2(CARD_COMB_SIZE);
      far = smoothstep(float(CARD_COMB_FAR) - 0.5, float(CARD_COMB_FAR) + 0.5, log2(max(max(length(dFdx(placesAbout)), length(dFdy(placesAbout))), 1e-6)) - uCard.z);
#endif
      keptAbout += cardKeptAt(vNeedle.xy - stepX - stepY, q + ivec2(-1, -1), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy - stepY, q + ivec2(0, -1), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy + stepX - stepY, q + ivec2(1, -1), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy - stepX, q + ivec2(-1, 0), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy + stepX, q + ivec2(1, 0), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy - stepX + stepY, q + ivec2(-1, 1), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy + stepY, q + ivec2(0, 1), upright, turn, thin, base, far);
      keptAbout += cardKeptAt(vNeedle.xy + stepX + stepY, q + ivec2(1, 1), upright, turn, thin, base, far);
    }
#endif
    if (uCut > 0.25) {
#ifdef CARD_COMB
      // The look word comb: the picture's strokes are cut plainly, at one share of the cover, and the samples of a
      // frame smooth their edges. Where a shoot is so small that a view of its picture is only a few places
      // across, no stroke is left to cut, and the pattern takes the cover as before.
      vec2 places = uv * vec2(CARD_COMB_SIZE);
      float size = log2(max(max(length(dFdx(places)), length(dFdy(places))), 1e-6)) - uCard.z;
      if (cover <= mix(float(CARD_COMB), fract(pattern + uSample), smoothstep(float(CARD_COMB_FAR) - 0.5, float(CARD_COMB_FAR) + 0.5, size))) discard;
#else
      if (cover <= fract(pattern + uSample)) discard;
#endif
#ifdef CARD_LONE
      if (keptAbout < float(CARD_LONE)) discard;
#endif
    } else {
      // Where the graphics card keeps several samples a pixel it takes the cover itself, in quarter steps; the
      // pattern fills in between the steps.
      alpha = cover + (pattern - 0.5) * 0.25;
      if (alpha <= 0.0) discard;
    }
    float share = 1.0 / max(px.a, 0.004);
    cardTone = min(px.r * share, 1.0) * 1.25;
#ifdef GRAIN
    // The look word grain: light and dark inside the far shoot. The picture's tone (dark at a needle's foot along
    // the stem, light at its tip, each needle a little lighter or darker than the next) is deepened about its
    // middle GRAIN_MID by the power GRAIN: the feet darker, the tips and the light needles lighter.
    cardTone = float(GRAIN_MID) * pow(cardTone / float(GRAIN_MID), float(GRAIN));
#endif
    cardBody = cardTone;
    cardUpright = upright;
    cardLine = min(px.g * share, 1.0);
    cardTop = min(px.b * share, 1.0);
    // Which way the needles seen here face on the whole, in the shoot's own directions; from behind, its mirror.
    vec4 dr = texture2D(tLean, uv, -uCard.z);
    vec3 n = dr.rgb / max(dr.a, 0.004) * 2.0 - 1.0;
    // The mean of many facings is shorter than one facing: where a brush's needles face many ways it takes less
    // of a lamp than one flat leaf would. The light of a far shoot falls by the length of that mean, as the near
    // needles' light does when each is lit by its own facing. Lit by the mean stretched to full length, far shoots
    // stood about a twelfth brighter than the near needles they stand for.
    // The upright card's picture is the shoot seen from its side, where upper sides and under sides show together
    // and face nearly opposite ways: the mean of both is short and tells neither. There each kind takes a lamp by
    // its own mean facing, whose own length carries the fall, so the body's tone is not shortened again; the other
    // parts of its light fall by the length of the two kinds' own means.
    cardTone *= upright ? mix(length(uSideUnder), length(uSideUpper), cardTop) : min(length(n), 1.0);
    if (!upright) cardBody = cardTone;
    // The under side of a shoot shows where the lens stands on its under side: by the sign of the lens's direction
    // against the shoot's upper normal, on the flat card and on the upright one alike. An under side faces the
    // other way than the upper side of its needle, so it takes each lamp by its own facing.
    vec3 upper = upright ? -Bc : Nc;
    lensOver = dot(upper, V);
    // The leader stands upright and its needles rise off it all round, so its upper side is the side toward its
    // tip: a lens beside it or below it sees their under sides.
    if (vLeader > 0.5 && uLeaderKeeps < 1.0) lensOver = V.y - uLeaderOver;
    float over = lensOver >= 0.0 ? 1.0 : -1.0;
    vec3 held = upright ? n.x * back * Nc + n.y * Tc + n.z * upper : n.x * turn * Bc + n.y * Tc + n.z * upper;
    vec3 turned = upright ? n.x * back * Nc - n.y * Tc - n.z * upper : -held;
    leanUpper = upright ? uSideUpper.x * back * Nc + uSideUpper.y * Tc + uSideUpper.z * upper : held;
    leanLower = upright ? uSideUnder.x * back * Nc + uSideUnder.y * Tc + uSideUnder.z * upper : turned;
    lean = over > 0.0 ? held : turned;
    cardFrame = mat3(back * Nc, Tc, upper);
#ifdef FAR_EVEN
    // The look word farlight: the flat card keeps its own directions too (to its side, along the shoot, up), and
    // its picture's tone before the fall by the length of the mean facing.
    if (!upright) cardFrame = mat3(turn * Bc, Tc, upper);
    cardRaw = min(px.r * share, 1.0) * 1.25;
#endif
    N = normalize(lean + 1e-4 * back * Nc);
    side = over;
    needle = true;
  }
#else
  const bool card = false;
#endif
  if (flatNeedle) {
    // A flat needle carries the normal of its top: seen from above it is the top, from below the underside.
    side = dot(N, V) >= 0.0 ? 1.0 : -1.0;
    if (side < 0.0) N = -N;
    // The leader's needles rise off an upright stem all round it: the same rule as on its far card.
    if (vLeader > 0.5 && uLeaderKeeps < 1.0) side = clamp((V.y - uLeaderOver) * 4.0, -1.0, 1.0);
  }
  // The plain light on a far shoot follows the mean of its needles' facings, which is short where they face many
  // ways; its shine follows that mean's direction.
  vec3 Nd = card ? lean : N;
  float across = abs(vNeedle.x);
  float along = vNeedle.y;
  vec3 albedo;
  // A needle's own green with no silver band in it: what light from no one way shows of a brush.
  vec3 green = vec3(-1.0);
  // How many times lighter than that green the face is where a silver band stands on it; 1 where none does.
  float bandPale = 1.0;
  float gloss = 0.0;
  float stripe = 0.0;
  float through = 0.0;
  float sheen = 0.0;
  // How much of this place is the upper side of its needles: wood and buds count as upper sides.
  float upperShare = 1.0;
#ifdef NEAR_BODY
  // The look word bladebody: the near blade's round facing for its gloss line, and how much of the word stands here.
  vec3 nyFace = N;
  float nyOn = 0.0;
#endif
  vec3 albedoUpper;
  vec3 albedoLower;
  float stemShare = 0.0;
  if (needle) {
    // Colour by age: a twig is a little younger or older than the next, and so is a needle; young growth is at the tip.
    // On a far card along runs along the shoot, so the tip of a spray is its palest part, as on T1.
    // On real needles the youngest are those toward the tip of their shoot, most of all on a twig at a limb's tip.
    // The outer shoots, which see the sky, are the pale ones: far away their silver undersides and their shine
    // read as one pale green, strongest toward the tip.
    float outer = smoothstep(0.1, 0.55, vOpen.x);
    // How much paler an outer shoot is drawn than its own colours: little or nothing on a far card, whose picture
    // brings its tone by itself.
    float paler = card ? 0.0 : uPale.y * (1.0 - uShine) * outer;
    float young = clamp(vOpen.y * vOpen.y * (0.6 + 0.4 * vTwig.x) + 0.3 * vTwig.y + 0.2 * (card ? 0.5 : vNeedle.w) - 0.25 + paler, 0.0, 1.0);
    vec3 top = mix(uTop, uTopYoung, young);
#ifdef CARD_EDGE
    // Step B: a far shoot stands for needles of the word needle's make, whose upper sides grow lighter at their
    // edges: the mean of that over a needle's breadth.
    if (card) top = mix(top, uTopYoung * 1.3, float(CARD_EDGE));
#endif
    // The two silver bands take a little over half of the under side; a far card carries the same share.
    float bands = smoothstep(${BANDS[0]}, ${BANDS[1]}, across) * (1.0 - smoothstep(${BANDS[2]}, ${BANDS[3]}, across)) * smoothstep(0.04, 0.14, along);
#ifdef NEAR_BLADE
    // The look word nearblade: how near the lens this real needle is, whole to NB_FROM metres and none from NB_TO.
    // A kept band there is a fine line at NB_LINE_AT across the half width, not a broad field.
    float nbNear = card ? 0.0 : 1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld));
#ifdef NEAR_SLIM
    // The look word bladeslim: a near blade is drawn only inside NW_BREADTH of its half breadth, and all its
    // paint across is laid on the narrower blade. The word grows with the blade's breadth in the picture, from
    // none under NW_PX_FROM pixels to whole at NW_PX_WHOLE.
    float nwKeep = mix(1.0, float(NW_BREADTH), nbNear * smoothstep(float(NW_PX_FROM), float(NW_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5)));
    if (across > nwKeep) discard;
    across /= nwKeep;
#endif
    bands = mix(bands, (1.0 - smoothstep(0.5 * float(NB_LINE_WIDE), float(NB_LINE_WIDE), abs(across - float(NB_LINE_AT)))) * smoothstep(0.04, 0.14, along), nbNear);
#ifdef NEAR_TIP
    // The look word bladetip: over its last NT_LONG a near blade is drawn only inside a round outline, so it
    // ends in a blunt rounded tip and not in a flat cut. The outline grows with the blade's breadth in the
    // picture, from none under NT_PX_FROM pixels to whole at NT_PX_WHOLE.
    float ntLong = float(NT_LONG) * nbNear * smoothstep(float(NT_PX_FROM), float(NT_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5));
    float ntRun = (along - 1.0 + ntLong) / max(ntLong, 1e-5);
    if (ntRun > 0.0 && across * across > 1.0 - pow(max(ntRun, 0.0), float(NT_BLUNT))) discard;
#endif
#ifdef NEAR_PALE
    // The look word paleline: the line is wider and stronger, and broken along the blade into pale dots, each
    // needle from a place of its own. A break finer than the picture draws is drawn at its mean.
    float npRun = along * float(NP_DOTS) + vNeedle.w * 17.0;
    float npFine = fwidth(npRun);
    float npDot = smoothstep(float(NP_GAP) - 2.0 * npFine, float(NP_GAP) + 2.0 * npFine, abs(fract(npRun) - 0.5) * 2.0);
    npDot = mix(npDot, 1.0 - float(NP_GAP), smoothstep(0.2, 0.5, npFine));
    // A line finer than NP_PX_LINE pixels is drawn that wide and weaker by as much: the same light, and no
    // thread finer than the picture draws, which would flicker in a turn.
    float npWide = max(float(NP_LINE_WIDE), float(NP_PX_LINE) * fwidth(across));
    float npLine = (1.0 - smoothstep(0.5 * npWide, npWide, abs(across - float(NP_LINE_AT)))) * (float(NP_LINE_WIDE) / npWide) * smoothstep(0.04, 0.14, along);
    // By the blade's breadth in the picture (decision (935), point 3): a blade under NP_PX_FROM pixels broad is
    // drawn as without the word, its line whole and no stronger, and the word comes in whole at NP_PX_WHOLE.
    float npBroad = smoothstep(float(NP_PX_FROM), float(NP_PX_WHOLE), 2.0 / max(fwidth(across), 1e-5));
    float npGain = mix(1.0, float(NP_BAND) / float(NB_BAND), nbNear * npBroad);
    bands = mix(bands, npLine * npDot, nbNear * npBroad);
#ifdef NEAR_STIPPLE
    // The look word stipple: on a broad blade the two lines lie beside the rib, the green rib between them, and
    // each is a band of fine dots, every other row half a dot on, each dot with a strength of its own. A dot
    // finer than the picture draws is drawn at its mean. A blade under NS_PX_FROM pixels broad is as without the
    // word, and the word is whole at NS_PX_WHOLE.
    // The breadth is read from the signed place across the blade: the unsigned one folds at the rib, where a
    // pixel and its neighbour on the other side read the same and a narrow blade would pass for a broad one.
    float nsStep = fwidth(vNeedle.x);
    float nsWhole = smoothstep(float(NS_PX_FROM), float(NS_PX_WHOLE), 2.0 / max(nsStep, 1e-5));
    float nsBand = smoothstep(float(NS_AT) - float(NS_WIDE), float(NS_AT) - 0.5 * float(NS_WIDE), across) * (1.0 - smoothstep(float(NS_AT) + 0.5 * float(NS_WIDE), float(NS_AT) + float(NS_WIDE), across)) * smoothstep(0.04, 0.14, along);
    vec2 nsAt = vec2(across * float(NS_ROWS), along * float(NS_ALONG) + vNeedle.w * 17.0);
    nsAt.y += 0.5 * mod(floor(nsAt.x), 2.0);
    float nsOwn = fract(sin(dot(floor(nsAt) + vNeedle.w * 31.0, vec2(12.9898, 78.233))) * 43758.5453);
    // Each dot stands a little off its place's middle, by its own number, so the dots make no net.
    vec2 nsOff = float(NS_SHIFT) * (2.0 * vec2(fract(nsOwn * 7.31), fract(nsOwn * 13.7)) - 1.0);
    float nsDot = (1.0 - smoothstep(float(NS_DOT_IN), float(NS_DOT_OUT), length(fract(nsAt) - 0.5 - nsOff))) * mix(float(NS_DOT_LEAST), 1.0, nsOwn);
    float nsFine = max(nsStep * float(NS_ROWS), fwidth(along) * float(NS_ALONG));
    nsDot = mix(nsDot, float(NS_MEAN), smoothstep(0.2, 0.5, nsFine));
    bands = mix(bands, nsBand * (float(NS_BASE) + (1.0 - float(NS_BASE)) * nsDot), nbNear * nsWhole);
#endif
#else
    float npGain = 1.0;
#endif
#endif
#ifdef BLADE_END
    // The look word blade: the bands die away before the needle's end, so the under side of its point, which
    // faces forward and takes a lamp before the needle, shows no silver fleck.
    bands *= 1.0 - smoothstep(float(BLADE_BAND_FROM), float(BLADE_BAND_TO), along);
#endif
#ifdef BAND_BETWEEN
    // The look word bandpaint: the green of the under side beside and between its two bands is deeper, so the
    // pale lines stand over it as far as they do on M1. A far card keeps its own.
    vec3 under = mix(uUnder * float(BAND_BETWEEN), uBand, bands * 0.9);
#else
    vec3 under = mix(uUnder, uBand, card ? ${BAND_FAR} : bands * 0.9);
#endif
#ifdef FAR_BAND_BETWEEN
    // The same paint on a far shoot (step B): its under side is the mean of the real needle's, the deeper green
    // beside the bands with the bands' own share over it. Without it a far shoot stood paler than the needles
    // it stands for. Under the word blade the bands die away before the needle's end, so their share is less.
    if (card) under = mix(uUnder * float(FAR_BAND_BETWEEN), uBand, ${BAND_FAR} * float(FAR_BAND_KEPT));
#endif
    // A far card knows from its picture how much of a place shows upper sides; seen from behind it is the rest.
    // A far card knows from its picture how much of a place shows upper sides when the lens stands well over the
    // shoot. The needles sweep up off the shoot, so a lens near the shoot's own plane sees upper sides and under
    // sides together, and only a lens well under it sees under sides alone.
    // The flat card's picture is seen from above, so its share of upper sides is what a lens well over the shoot
    // sees. The upright card's picture is seen from beside the shoot: its share is what a level lens sees, more
    // as the lens rises over the shoot and less as it sinks under it.
#ifdef NEAR_BLADE
    // The look word nearblade: the under face of a near needle is a deeper green, and its bands are low.
#ifdef BAND_BETWEEN
    if (!card) under = mix(under, mix(mix(uUnder * float(BAND_BETWEEN), top, float(NB_DEEP)), uBand, bands * float(NB_BAND) * npGain), nbNear);
#else
    if (!card) under = mix(under, mix(mix(uUnder, top, float(NB_DEEP)), uBand, bands * float(NB_BAND) * npGain), nbNear);
#endif
#ifdef NEAR_STIPPLE
    // The look word stipple: the band's paint is silver grey, not the far band's own.
    if (!card) under += (NS_SILVER - uBand) * (bands * float(NB_BAND) * npGain * nbNear * nsWhole);
#endif
#endif
    float sweepUp = smoothstep(0.0, uSweep, abs(lensOver));
    float isTop = card ? (cardUpright ? (lensOver > 0.0 ? mix(cardTop, 1.0, sweepUp) : cardTop * (1.0 - sweepUp)) : cardTop * smoothstep(-uSweep, uSweep, lensOver)) : smoothstep(-0.35, 0.35, side);
#ifdef NEAR_BLADE
    // Where no shoot rides in a needle make (Medium and Low) the shoots nearest the lens are far cards: such a card
    // takes the near needle's rule for its upper face, by uCardTop (fraser.card.nearTop). At High uCardTop is 0.
    if (card) isTop = mix(isTop, 1.0, uCardTop * (1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld))) * (1.0 - smoothstep(float(NB_UNDER_FROM), float(NB_UNDER_TO), -V.y)));
    if (!card) {
      // The look word nearblade: the face of a near needle that is turned to the eye is painted as the upper face,
      // unless the lens is under the needle and looks up at it (the way to the lens falls: V.y under 0).
      isTop = mix(isTop, 1.0, nbNear * (1.0 - smoothstep(float(NB_UNDER_FROM), float(NB_UNDER_TO), -V.y)));
      // One fine groove down its middle, and a face that darkens at its edge, so one needle stands off the next.
#ifdef NEAR_GREEN
      // The look word bladegreen, a trial that is off: a near needle's green toward M1's, deeper and a little bluer,
      // on both faces; its foot pale, and its upper face lighter and yellower toward the tip.
      vec3 ngTint = mix(vec3(1.0), NG_TINT, nbNear);
      top *= ngTint;
      under *= ngTint;
      top *= mix(vec3(1.0), NG_TIP, nbNear * smoothstep(float(NG_TIP_FROM), 1.0, along));
      top *= mix(vec3(1.0), NG_FOOT_PALE, nbNear * (1.0 - smoothstep(0.0, float(NG_FOOT), along)));
#endif
#ifdef NEAR_ROUND
      // The look word roundblade, a trial that is off: the groove keeps a share of its dark, so no fold reads.
      top *= 1.0 - float(NB_GROOVE) * float(NR_GROOVE) * nbNear * (1.0 - smoothstep(0.5 * float(NB_GROOVE_WIDE), float(NB_GROOVE_WIDE), across));
#else
      top *= 1.0 - float(NB_GROOVE) * nbNear * (1.0 - smoothstep(0.5 * float(NB_GROOVE_WIDE), float(NB_GROOVE_WIDE), across));
#endif
      top *= 1.0 - float(NB_EDGE) * nbNear * smoothstep(float(NB_EDGE_FROM), 1.0, across);
#ifdef NEAR_BODY
      // The look word bladebody: both edges of a broad near blade fall darker, so the blade reads as a body.
      // The word grows with the blade's breadth in the picture, from none under NY_PX_FROM pixels to whole at
      // NY_PX_WHOLE.
      nyOn = nbNear * smoothstep(float(NY_PX_FROM), float(NY_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5));
      top *= 1.0 - float(NY_EDGE) * nyOn * smoothstep(float(NY_EDGE_FROM), 1.0, across);
#endif
      // The face is round across: its facing leans out toward its edges, so a lamp lights the side turned to it.
      // Which way across the needle grows is read from the picture itself, as the word gleam reads it.
#ifdef NEAR_STIPPLE
      vec3 nsFlat = N;
#endif
      vec3 nbB = cross(T, N);
      float nbWay = dot(nbB, dFdx(vWorld)) * dFdx(vNeedle.x) + dot(nbB, dFdy(vWorld)) * dFdy(vNeedle.x);
#ifdef NEAR_BODY
      // The round that mirrors a lamp as a thin gloss line: the flat face leaning out by NY_ROUND at the edge.
      // Where across the blade this place lies, and one pixel's step of it: on the narrower blade of the word
      // bladeslim, across what is drawn.
      float nyX = vNeedle.x;
      float nyStep = fwidth(vNeedle.x);
#ifdef NEAR_SLIM
      nyX /= nwKeep;
      nyStep /= nwKeep;
#endif
      nyFace = normalize(N + nbB * ((nbWay < 0.0 ? -1.0 : 1.0) * float(NY_ROUND) * nyX));
      // Which way across the blade its upper side lies: the side whose round leans up is the lit side, the
      // other the shaded side, darker toward its edge. It stands in the paint, so in any light.
      float nyUp = (nbWay < 0.0 ? -1.0 : 1.0) * (nbB.y < 0.0 ? -1.0 : 1.0);
      top *= 1.0 - float(NY_SHADE) * nyOn * smoothstep(0.0, float(NY_SHADE_TO), -nyUp * nyX);
      // And a ridge runs along the blade on its lit side, off the middle: a thin lighter line. A line finer
      // than NY_PX_LINE pixels is drawn that wide and weaker by as much, so no thread flickers in a turn.
      float nyWide = max(float(NY_RIDGE_WIDE), float(NY_PX_LINE) * nyStep);
      top *= 1.0 + float(NY_RIDGE) * nyOn * (float(NY_RIDGE_WIDE) / nyWide) * (1.0 - smoothstep(0.5 * nyWide, nyWide, abs(nyX - nyUp * float(NY_RIDGE_AT))));
#endif
#ifdef NEAR_ROUND
      // And the facing leans out further toward the edges: the light runs along the blade as on a round needle.
      N = normalize(N + nbB * ((nbWay < 0.0 ? -1.0 : 1.0) * mix(float(NB_ROUND), float(NR_ROUND), nbNear) * vNeedle.x * nbNear));
#else
      N = normalize(N + nbB * ((nbWay < 0.0 ? -1.0 : 1.0) * float(NB_ROUND) * vNeedle.x * nbNear));
#endif
#ifdef NEAR_STIPPLE
      // The look word stipple: the two bands lie flat beside the rib, so the round facing leans less on them
      // and one lamp at the blade's side lights both lines, not one.
      // Only where there is a band on a broad blade: elsewhere the facing is not touched, to the last bit.
      float nsLay = float(NS_FLAT) * nsBand * nbNear * nsWhole;
      if (nsLay > 0.0) N = normalize(mix(N, nsFlat, nsLay));
#endif
      Nd = N;
    }
#endif
    albedo = mix(under, top, isTop);
    green = mix(uUnder, top, isTop);
    bandPale = dot(albedo, vec3(0.2126, 0.7152, 0.0722)) / max(dot(green, vec3(0.2126, 0.7152, 0.0722)), 0.0001);
    albedoUpper = card ? top : albedo;
    albedoLower = card ? under : albedo;
    upperShare = isTop;
#ifdef FAR_PAINT
    // The look word farpaint, a trial that is off: a far shoot's paint is drawn toward the near blade's mean
    // colour, the upper face's green less its groove and its edge, by a share. A far shoot is lit by its two
    // paints, the upper and the under, so both are drawn, and the one between them. The picture's tone comes after.
    if (card) {
      vec3 fpBlade = top * float(FP_BLADE);
      albedo = mix(albedo, fpBlade, float(FP_SHARE));
      albedoUpper = mix(albedoUpper, fpBlade, float(FP_SHARE));
      albedoLower = mix(albedoLower, fpBlade, float(FP_SHARE));
    }
#endif
    // The pale foot of the needle, where it joins the twig.
    if (!card) {
#ifdef NEEDLE_MAKE
      // The look word needle: the upper side is a dark flat face that grows lighter only at its edge, as on T1c.
      albedo = mix(albedo, uTopYoung * 1.3, isTop * float(EDGE_LIGHT) * smoothstep(float(EDGE_FROM), 1.0, across));
#endif
      albedo = mix(albedo, uTopYoung * 1.3, (1.0 - smoothstep(0.0, 0.08, along)) * 0.6);
#ifdef NEEDLE_LIGHT
      // The look word gleam: one needle is darker or lighter, yellower or bluer than the next, by its own number,
      // and its skin is finely speckled where it is wide enough in the picture to show it.
      // The lighter needle is the yellower and the darker the bluer, as the lit and the shaded are on T1c.
      // The waxy bloom of the skin lies over the green as a thin pale veil, by the needle's own lightness.
      albedo += vec3(NL_BLOOM) * dot(albedo, vec3(0.2126, 0.7152, 0.0722));
      float own = 2.0 * fract(vNeedle.w * 37.7 + vTwig.y * 3.1) - 1.0;
      // No needle shades another in this drawing, so the darker half differs by more (NL_DARK times): a needle
      // under others on T1c is far darker than the middle one, and bluer.
      own *= own < 0.0 ? float(NL_DARK) : 1.0;
      albedo *= max(1.0 + float(NL_TONE) * own, 0.15) * vec3(1.0 + float(NL_HUE) * own, 1.0, 1.0 - 1.5 * float(NL_HUE) * own);
      // The darker needle is the deeper green too: its colour stands further from its own grey.
      albedo = max(mix(vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), albedo, 1.0 + float(NL_DEEP) * max(-own, 0.0)), 0.0);
      float widePx = 2.0 / max(fwidth(vNeedle.x), 1e-4);
      // The grain is round dots, one to a cell, each with its own strength; every other row stands half a cell on.
      vec2 grainAt = vec2(vNeedle.x * float(NL_GRAIN_ACROSS), along * float(NL_GRAIN_ALONG));
      grainAt.x += 0.5 * mod(floor(grainAt.y), 2.0);
      vec2 grain = floor(grainAt);
      float fleck = fract(sin(dot(grain + vNeedle.w * 17.0, vec2(12.9898, 78.233))) * 43758.5453);
      float dot_ = 1.0 - smoothstep(0.1, 0.5, length(fract(grainAt) - 0.5));
      albedo *= 1.0 + float(NL_SPECKLE) * (2.0 * fleck - 1.0) * dot_ * smoothstep(float(NL_GRAIN_ACROSS), 3.0 * float(NL_GRAIN_ACROSS), widePx);
#endif
      albedoUpper = albedo;
      albedoLower = albedo;
    }
    gloss = uGloss.z * uShine * mix(0.35, 1.0, isTop);
    // The shine is a thin line down the middle of the upper side, as on T1c.
#ifdef NEEDLE_MAKE
    // The look word needle: a fine pale line, not a stripe over a third of the breadth, and weaker against the face.
    float shineLine = 1.0 - smoothstep(float(LINE_FROM), float(LINE_TO), across);
    stripe = uGloss.x * uShine * isTop * (card ? uCard.x : float(LINE_SHARE) * shineLine);
#ifdef NEEDLE_LIGHT
    // The look word gleam: no line down the middle. The needle's round gives its own line, on its lit side.
    if (!card) stripe = 0.0;
#endif
#else
    float shineLine = 1.0 - smoothstep(0.1, 0.38, across);
    stripe = uGloss.x * uShine * isTop * (card ? uCard.x : shineLine);
#endif
    through = uThroughShare;
    // No needle shines over its whole breadth: the shine keeps to the middle of the upper side.
#ifdef NEEDLE_MAKE
    float middle = card ? uCard.y : mix(0.3, float(LINE_GLOSS), shineLine);
#else
    float middle = card ? uCard.y : mix(0.3, 1.0, shineLine);
#endif
    gloss *= middle;
    sheen = isTop * middle;
    // The tone of a far shoot's needles comes with its picture, and so does its stem, in the stem's own colour.
    if (card) {
#ifdef CARD_SKIN
      // Step B, the word gleam on a far shoot: the mean over its needles of the skin's bloom and of each needle's
      // own tone, hue and depth of green, as the real needles carry them at any width.
      albedo = max(CARD_SKIN * albedo, 0.0);
      albedoUpper = max(CARD_SKIN * albedoUpper, 0.0);
      albedoLower = max(CARD_SKIN * albedoLower, 0.0);
#endif
      albedo = mix(albedo * cardTone, uCardStem, cardLine * uCard.w);
      green = mix(green * cardTone, uCardStem, cardLine * uCard.w);
      // The stem is no side of a needle: it takes the lamp as the side of the shoot the lens sees does.
      albedoUpper *= cardBody;
      albedoLower *= cardBody;
      stemShare = cardLine * uCard.w;
    }
  } else if (vKind < 2.5) {
    // Bark: grey brown with darker rings where old needles sat.
    // Woody and grey brown at the foot of the twig, yellow green on its young shoots, with the small dark scars
    // old needles leave.
#ifdef NEEDLE_MAKE
    // The look word needle: no scars on a square grid. The skin is mottled: soft patches, each row set off from
    // the next and closed round the stem.
    vec2 skin = vec2(along * float(SCAR_ALONG), vNeedle.x * float(SCAR_ROUND));
    skin.y += 0.5 * mod(floor(skin.x), 2.0) + 0.37 * sin(floor(skin.x) * 12.9898);
    vec2 cell = floor(skin);
    vec2 inCell = fract(skin) - 0.5;
    float blot = fract(sin(dot(vec2(cell.x, mod(cell.y, float(SCAR_ROUND))), vec2(12.9898, 78.233))) * 43758.5453);
    float scar = float(SCAR_DARK) * 2.0 * blot * (1.0 - smoothstep(0.1, 0.5, length(inCell)));
#else
    float scar = step(0.84, fract(sin(dot(floor(vec2(along * 120.0, vNeedle.x * 9.0)), vec2(12.9898, 78.233))) * 43758.5453));
#ifdef FINE_WOOD
    // The look word finewood: under the scars a finer grid of fainter ones, drawn where one of its cells is wide
    // enough in the picture to be seen (FINE_WOOD_LEAST screen dots; whole from twice that). Each a soft round in
    // its cell and not the cell's square, each row set half a cell off the next and closed round the stem.
    vec2 fineSkin = vec2(along * 120.0, vNeedle.x * 9.0) * float(FINE_WOOD);
    float fineSeen = smoothstep(float(FINE_WOOD_LEAST), 2.0 * float(FINE_WOOD_LEAST), 1.0 / max(max(length(dFdx(fineSkin)), length(dFdy(fineSkin))), 1e-6));
    fineSkin.y += 0.5 * mod(floor(fineSkin.x), 2.0);
    vec2 fineCell = vec2(floor(fineSkin.x), mod(floor(fineSkin.y), 9.0 * float(FINE_WOOD)));
    float fineRound = 1.0 - smoothstep(float(FINE_WOOD_ROUND), 0.5, length(fract(fineSkin) - 0.5));
    // The scars that stand are soft rounds with the word too, each in its own cell of the scars' grid, where a
    // cell is wide enough in the picture for its square to be seen (the same least); a far stem is as it was.
    vec2 scarSkin = vec2(along * 120.0, vNeedle.x * 9.0);
    float scarSeen = smoothstep(float(FINE_WOOD_LEAST), 2.0 * float(FINE_WOOD_LEAST), 1.0 / max(max(length(dFdx(scarSkin)), length(dFdy(scarSkin))), 1e-6));
    scar *= mix(1.0, 1.0 - smoothstep(float(FINE_WOOD_ROUND), 0.5, length(fract(scarSkin) - 0.5)), scarSeen);
    scar = max(scar, float(FINE_WOOD_SCAR) * fineSeen * fineRound * step(0.84, fract(sin(dot(fineCell + 17.0, vec2(12.9898, 78.233))) * 43758.5453)));
#endif
#endif
#ifdef TWIG_BARK
    // The look word twigbark: how broad the twig is in the picture, in pixels, read from how fast its round
    // facing turns from one pixel to the next. The word is none under TB_PX_FROM pixels and whole from
    // TB_PX_WHOLE, and the square scars go as it comes.
    vec3 tbFlat = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 tbRound = normalize(vNormal);
    float tbTurn = length(vec2(length(dFdx(tbRound)), length(dFdy(tbRound))));
    float tbBroad = 2.0 * abs(dot(tbFlat, V)) / (sqrt(max(1.0 - dot(T, V) * dot(T, V), 0.04)) * max(tbTurn, 1e-5));
    float tbOn = smoothstep(float(TB_PX_FROM), float(TB_PX_WHOLE), tbBroad);
    // Held to the near wood, as the near blade's paint is: whole to TB_NEAR metres from the lens and none from
    // TB_NEAR_TO, so the first view keeps its picture.
    tbOn *= 1.0 - smoothstep(float(TB_NEAR), float(TB_NEAR_TO), distance(cameraPosition, vWorld));
    scar *= 1.0 - tbOn;
#endif
    albedo = mix(uStemDark, uStem, smoothstep(0.08, 0.6, vOpen.y)) * (1.0 - 0.5 * scar);
#ifdef TWIG_BARK
    // Its specks lie in cells held near TB_CELL pixels: the scars' grid is doubled or halved, along the twig and
    // round it each by its own size in the picture, and each size is laid fixed on the wood and faded into the
    // next, so the grain comes and goes with its size and none of it slides along the bark as the lens nears.
    vec2 tbAt = vec2(along * 120.0, vNeedle.x * 9.0);
    vec2 tbStep = vec2(length(vec2(dFdx(tbAt.x), dFdy(tbAt.x))), length(vec2(dFdx(tbAt.y), dFdy(tbAt.y))));
    vec2 tbLevel = -log2(max(tbStep * float(TB_CELL), 1e-6));
    vec2 tbLow = floor(tbLevel);
    vec2 tbUp = smoothstep(0.0, 1.0, tbLevel - tbLow);
    float tbTone = (1.0 - tbUp.x) * ((1.0 - tbUp.y) * twigSpecks(tbAt, tbLow) + tbUp.y * twigSpecks(tbAt, tbLow + vec2(0.0, 1.0)))
      + tbUp.x * ((1.0 - tbUp.y) * twigSpecks(tbAt, tbLow + vec2(1.0, 0.0)) + tbUp.y * twigSpecks(tbAt, tbLow + vec2(1.0)));
    // Two sizes half faded into each other would read fainter than one: the sum keeps its strength.
    tbTone /= sqrt((tbUp.x * tbUp.x + (1.0 - tbUp.x) * (1.0 - tbUp.x)) * (tbUp.y * tbUp.y + (1.0 - tbUp.y) * (1.0 - tbUp.y)));
    // The round: the side turned down by the world's up is darker and the side turned up lighter, so it turns
    // with the twig and not with the lens. A twig that stands upright has no under side and takes none.
    float tbLies = sqrt(max(1.0 - T.y * T.y, 1e-4));
    float tbUnder = float(TB_ROUND) * clamp(tbRound.y / tbLies, -1.0, 1.0) * smoothstep(float(TB_LIES), float(TB_LIES_TO), tbLies);
    albedo *= mix(vec3(1.0), vec3(TB_TINT) * (exp(tbTone) * (1.0 + tbUnder)), tbOn);
#endif
#ifdef YOUNG_STEM
    // The look word shoot: a shoot of the top whorls lies on young wood and is its one stem, so it has that wood's colour.
    albedo = mix(albedo, uYoungWood * (1.0 - 0.3 * scar), vYoung);
#endif
    albedoUpper = albedo;
    albedoLower = albedo;
    gloss = 0.04;
  } else {
    albedo = uBud * (0.7 + 0.6 * vNeedle.w);
#ifdef NEEDLE_MAKE
    // The look word needle: lines of scales. Each scale ends in a blunt point toward the bud's tip, lies over
    // the foot of the next, and is paler at its edge than where it comes out from under the one before.
    float scaleAt = vNeedle.y * float(BUD_ALONG) + 0.5 * abs(2.0 * fract(vNeedle.x * float(BUD_ROUND) + vNeedle.w) - 1.0);
    float inScale = fract(scaleAt);
    albedo *= (1.0 - float(BUD_LINE) * (1.0 - smoothstep(0.0, 0.14, inScale))) * (0.82 + 0.3 * inScale);
    // Its edge is pale: the scales read as bands across the bud.
    albedo *= 1.0 + float(BUD_EDGE) * smoothstep(0.72, 0.92, inScale);
#endif
    albedoUpper = albedo;
    albedoLower = albedo;
    gloss = 0.5;
#ifdef BUD_SHINE
    gloss *= float(BUD_SHINE);
#endif
  }
  // Shade under the brush of a twig.
  // In a crown the foot of a far shoot lies under the tips of the shoots before it: only its outer part is in the open.
  float shade = card ? mix(1.0, mix(uCardFoot.x, 1.0, smoothstep(0.0, uCardFoot.y, vOpen.y)), uCrown.x) : needle ? mix(0.55, 1.0, smoothstep(0.0, 0.5, along)) : 0.7;
  // One twig stands in the shade of its neighbours more than the next.
  // Far away the difference is wider: a few shoots stand bright against many dark ones, as on T1.
  shade *= mix(1.0, card ? mix(uCardShade.x, uCardShade.y, vTwig.z * vTwig.z * sqrt(vTwig.z)) : mix(0.3, 1.0, vTwig.z * vTwig.z), card ? min(uCrown.y * uCardShade.z, 1.0) : uCrown.y);
  // Inside the crown the needles of the boughs around take what the lamps and the sky send between the whorls:
  // the hollows between them are dark, and the outer shoots stand pale against them, as on T1.
  shade *= mix(1.0, mix(1.0, uDeep.x, smoothstep(uDeep.y, uDeep.z, vOpen.z)), uCrown.x);
  // The sky this place sees, through the crown's own twigs.
  float open = mix(uInner.x, 1.0, mix(1.0, vOpen.x, uCrown.x));
  // A study may ask for one part of the light by itself; each part is kept (times 1) or left out (times 0).
  vec4 part = uTerm < 0.5 ? vec4(1.0) : vec4(uTerm < 1.5 ? 1.0 : 0.0, uTerm > 1.5 && uTerm < 2.5 ? 1.0 : 0.0, uTerm > 2.5 && uTerm < 3.5 ? 1.0 : 0.0, uTerm > 3.5 && uTerm < 4.5 ? 1.0 : 0.0);
  float partSky = uTerm < 0.5 || uTerm > 4.5 ? 1.0 : 0.0;
  vec3 light = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * Nd.y) * albedo * open * partSky;
#ifdef NEEDLE_LIGHT
  // The look word gleam, on a real needle: its upper side is round across, with a shallow groove down its middle,
  // so its facing leans out toward its edges and in again at the groove. A lamp then lights the side of the needle
  // turned to it and leaves the other, and its mirror stands as a narrow line on the lit side, off the middle.
  // Which way across the needle grows is read from the picture itself. A needle too narrow in the picture to show
  // its round keeps its flat facing, and so the light it gives on the whole.
  vec3 Ng = N;
  float rounded = 0.0;
  if (needle && !card) {
    float widePx = 2.0 / max(fwidth(vNeedle.x), 1e-4);
    rounded = smoothstep(float(NL_FROM), float(NL_WHOLE), widePx);
    vec3 Bn = cross(T, N);
    float way = dot(Bn, dFdx(vWorld)) * dFdx(vNeedle.x) + dot(Bn, dFdy(vWorld)) * dFdy(vNeedle.x);
    float ax = vNeedle.x;
    float leanOut = float(NL_ROUND) * ax - float(NL_GROOVE) * ax * exp(-ax * ax / (float(NL_GROOVE_WIDE) * float(NL_GROOVE_WIDE)));
    Ng = normalize(N + Bn * ((way < 0.0 ? -1.0 : 1.0) * leanOut * rounded * upperShare));
    // In the shade the green is deep and cool: the sky's light is less on a needle, and bluer.
    light *= mix(vec3(1.0), vec3(NL_SKY), rounded);
  }
#endif
  // The glossy upper side mirrors the sky at a low angle: a lit spray reads silver green.
  float graze = 1.0 - max(dot(N, V), 0.0);
  light += uSkyUp * (uSheen.y * sheen * graze * graze * graze * open) * partSky;
  // Seen from low beside it a brush shows the silver under sides of the needles that sweep up on its near side:
  // they face out toward the eye and down, and are pale where the shoot turns them to a lamp. Real needles show
  // them by their own shape; a far shoot's flat picture does not, so it is given them here.
  vec3 outV = V - dot(V, N) * N;
  vec3 Nu = normalize(outV * (uSilver.y / max(length(outV), 1e-3)) - N * uSilver.z);
  // One shoot is twisted to show more of them than the next: a few stand pale against many that stay green.
  // They show most toward the tip of a shoot, where the needles stand up off it, and needle by needle: a far
  // shoot's picture keeps their grain.
  float grain = cardTone * cardTone * 0.64;
  // The under sides show on the outer part of the needles, where they stand clear of the shoot: not as a line
  // down its middle.
  float underSeen = card ? uSilver.x * smoothstep(0.0, 0.35, dot(Nu, V)) * mix(uSilverFew.y, 1.0, pow(vTwig.z, uSilverFew.x)) * mix(uSilverFew.z, 1.0, vOpen.y * vOpen.y) * mix(1.0, uSilverEnd.y, smoothstep(uSilverEnd.x, 1.0, vOpen.y)) * grain * grain * (1.0 - cardLine) * smoothstep(uSilverOut.x, uSilverOut.y, abs(vNeedle.x)) : 0.0;
  vec3 silver = mix(uUnder, uBand, ${BAND_FAR});
#ifdef FAR_BAND_BETWEEN
  silver = mix(uUnder * float(FAR_BAND_BETWEEN), uBand, ${BAND_FAR} * float(FAR_BAND_KEPT));
#endif
  float low = graze * graze * graze;
  // Where a far shoot's needles face many ways the mean of their facings is short: its shine is spread as wide as
  // they are, and as much weaker, so the whole of it stays what the needles one by one would give.
  vec2 glossWide = vec2(uGloss.w, 1.0);
  if (card) {
    float len = min(length(lean), 1.0);
    glossWide.x = uGloss.w * len / mix(uGloss.w, 1.0, len);
    glossWide.y = (1.0 + glossWide.x) / (1.0 + uGloss.w);
  }
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float far = max(dot(toLight, toLight), 0.09);
    vec3 L = toLight * inversesqrt(dot(toLight, toLight));
    // The crown shades itself from a light: what arrives is what the twigs on the way let through.
    vec3 E = uLightColour[i] / far * mix(uInner.y, 1.0, mix(1.0, vLit[i], uCrown.x));
    float facing = dot(Nd, L);
    vec3 H = normalize(L + V);
    // An upper side takes a lamp a little past its own edge, as a brush of needles does. An under side takes a
    // lamp by its own facing alone: a lamp on the upper side reaches it only by what comes through the needle.
    // Real needles carry their own facing. On a far shoot the upper sides and the under sides seen in one place
    // face opposite ways, and each takes the lamp by its own.
    float facingUpper = card ? dot(leanUpper, L) : facing;
    float facingLower = card ? dot(leanLower, L) : facing;
    float lowerLight = max(facingLower, 0.0);
    float behind = max(-facing, 0.0);
    if (cardUpright) {
      // A needle is round across: its edges take a lamp that its flat face is turned from. With the lamp at a
      // toward the face and b toward the breadth, the light over a half round seen face on is
      // ((pi - phi) a + b) / pi of a flat face squarely lit, phi the angle of (a, b) off the face.
      vec3 Ls = L * cardFrame;
      float b = sqrt(max(dot(Ls, uSideAcross * Ls), 0.0));
      float phi = acos(clamp(facingLower / max(sqrt(facingLower * facingLower + b * b), 1e-4), -1.0, 1.0));
      lowerLight = max(((3.14159265 - phi) * facingLower + b) / 3.14159265, 0.0);
      // Each kind of face lets a lamp behind it through by its own facing, under the shade its picture holds, and
      // as a half round does: a quarter of pi of what a flat face lets through.
      behind = (upperShare * max(-facingUpper, 0.0) + (1.0 - upperShare) * max(-facingLower, 0.0)) * cardBody * 0.7854;
    }
#ifdef FAR_EVEN
    // The look word farlight: both cards light their under sides by one rule, the needle's own. A needle's under
    // side is flat over most of its breadth and round only at its two edges, so of a lamp it takes the flat
    // face's share by its facing and the edges' share as a half round does. Before, the upright card lit its under
    // sides as whole half rounds (pale under nearly any lamp) and the flat card as wholly flat faces.
    if (card) {
      float plain = max(facingLower, 0.0);
      if (cardUpright) {
        lowerLight = mix(plain, lowerLight, uFarLight.x);
      } else {
        vec3 Lf = L * cardFrame;
        float bf = sqrt(max(dot(Lf, uFlatAcross * Lf), 0.0));
        float phif = acos(clamp(facingLower / max(sqrt(facingLower * facingLower + bf * bf), 1e-4), -1.0, 1.0));
        lowerLight = mix(plain, max(((3.14159265 - phif) * facingLower + bf) / 3.14159265, 0.0), uFarLight.x);
        // How far the flat card lets a lamp behind it through by the upright card's rule: each kind of face by
        // its own facing, under the picture's shade, as through a half round.
        behind = mix(behind, (upperShare * max(-facingUpper, 0.0) + (1.0 - upperShare) * max(-facingLower, 0.0)) * cardRaw * 0.7854, uFarLight.y);
      }
    }
#endif
    vec3 c = albedoUpper * (upperShare * max(facingUpper * 0.8 + 0.2, 0.0)) + albedoLower * ((1.0 - upperShare) * lowerLight);
    c = mix(c, uCardStem * max(facing * 0.8 + 0.2, 0.0), stemShare) * part.x;
#ifdef NEEDLE_LIGHT
    if (rounded > 0.0) {
      // The body by the round facing, with less of the lamp past its edge, and warm where it is lit.
      float facingRound = dot(Ng, L);
      vec3 body = albedo * max(facingRound * (1.0 - float(NL_WRAP)) + float(NL_WRAP), 0.0) * vec3(NL_WARM);
      c = mix(c, body * part.x, rounded);
    }
#endif
    c += uThrough * through * behind * part.z;
    float th = dot(T, H);
    // The shine line shows on a needle that lies across the mirror direction. A far shoot's needles point many
    // ways, so a steady share of them show it whatever the light's place.
#ifdef CARD
    c += vec3(stripe * uAcross * max(facing, 0.0)) * part.y;
#else
    c += vec3(stripe * pow(sqrt(max(1.0 - th * th, 0.0)), uGloss.y) * max(facing, 0.0)) * part.y;
#endif
    float nh = max(dot(N, H), 0.0);
    c += vec3(gloss * glossWide.y * pow(nh, glossWide.x) * step(0.0, facing)) * part.y;
#ifdef NEAR_BODY
    // The look word bladebody: the round of a near blade mirrors a lamp of the room as a thin line on its lit side.
    c += vec3(float(NY_LINE) * nyOn * upperShare * pow(max(dot(nyFace, H), 0.0), float(NY_POWER)) * smoothstep(-0.05, 0.1, dot(nyFace, L))) * part.y;
#endif
#ifdef NEEDLE_LIGHT
    if (rounded > 0.0) {
      // The gleam, a narrow line where the round mirrors the lamp, and the broad pale band of the waxy skin beside it.
      float mirror = max(dot(Ng, H), 0.0);
      float lit = smoothstep(-0.05, 0.1, dot(Ng, L));
      c += (vec3(NL_GLEAM_TINT) * (float(NL_GLEAM) * pow(mirror, float(NL_GLEAM_POWER))) + (vec3(float(NL_BAND)) + albedo * float(NL_BAND_GREEN)) * pow(mirror, float(NL_BAND_POWER))) * (lit * rounded * upperShare) * part.y;
    }
#endif
    // The broad shine: the eighth power, by three squarings. It is broad enough to serve a far shoot as it is.
    nh *= nh; nh *= nh; nh *= nh;
    c += vec3(uSheen.x * sheen * nh * max(facing, 0.0)) * part.y;
    // Low along its waxy upper side a needle shines broadly, most where the brush faces the lamp squarely.
    c += vec3(uSheen.z * sheen * low * max(facing, 0.0) * max(facing, 0.0)) * part.y;
    // Only those turned squarely to the lamp go pale: the rest keep the green of the brush.
    float turned = max(dot(Nu, L), 0.0);
    // The needles sweep toward the tip of their shoot, so their under sides face a lamp the shoot points toward
    // and are hidden from one it points away from: the pale is on the lamp's side of the crown, as on T1.
    c += silver * (underSeen * turned * turned * smoothstep(uSilverTo.x, uSilverTo.y, dot(T, L))) * part.w;
    light += E * c;
  }
  // The strand's bulbs light what is near them: the face seen takes a bulb before it by its facing, and a bulb
  // behind it shows through the needle. The crown's shade is not in it: a bulb lies among the needles it lights.
  vec3 pool = vec3(0.0);
  if (uTerm < 0.5 && (uBulbPool.w > 0.5 || uBulbFar.x > 0.0)) {
    vec3 inTree = (uToTree * vec4(vWorld, 1.0)).xyz;
    if (uBulbPool.w > 0.5) {
      vec4 bulbTo[4];
      vec3 bulbLight[4];
      int bulbs = bulbsAt(inTree, bulbTo, bulbLight);
#ifdef BULB_KNEE
      // The look word sparkletwo: close to a lamp that flashes, one bulb's light bends over, so the needles beside
      // it do not go pale (decision (1700), point 3). uBulbKnee.x is 0 on every other motion and on a kept frame.
      if (uBulbKnee.x > 0.0) {
        for (int i = 0; i < 4; i += 1) {
          if (i >= bulbs) break;
          float most = max(bulbLight[i].r, max(bulbLight[i].g, bulbLight[i].b));
          if (most > uBulbKnee.x) bulbLight[i] *= (uBulbKnee.x + (most - uBulbKnee.x) * uBulbKnee.y) / most;
        }
      }
#endif
      vec3 Nt = normalize(mat3(uToTree) * N);
#ifdef NEAR_BODY
      vec3 nyFaceT = normalize(mat3(uToTree) * nyFace);
      vec3 nyVt = normalize(mat3(uToTree) * V);
#endif
#ifdef GLINT
      // The look word glint: a waxy needle mirrors a lamp that stands beside it. Seen small, the needles of a brush
      // face many ways and only one here and there throws the lamp to the lens: specks of light among the green
      // round each lamp. The fir is cut in places of GLINT_CELLS to a metre in its own frame; each place has one
      // facing, turned off the shoot's by up to GLINT_TURN, and shows the lamp's mirror in a round of its middle.
      // Seen near, where a place would stand some pixels wide, the specks are gone (GLINT_NEAR, metres a pixel):
      // there a needle shows its own shine.
      vec3 Vt = normalize(mat3(uToTree) * V);
      vec3 glintAt = inTree * float(GLINT_CELLS);
      vec3 glintTurn = fract(floor(glintAt) * vec3(0.1031, 0.1030, 0.0973));
      glintTurn += dot(glintTurn, glintTurn.yxz + 33.33);
      glintTurn = fract((glintTurn.xxy + glintTurn.yxx) * glintTurn.zyx);
      vec3 glintFaces = normalize((dot(Nt, Vt) < 0.0 ? -Nt : Nt) + (glintTurn - 0.5) * float(GLINT_TURN));
      vec2 glintNear = vec2(GLINT_NEAR);
      // Metres of the fir to a pixel across the line of sight: the lesser stretch of a pixel on the face seen, so a
      // needle seen edge on, whose pixel is long along it, is not taken for a far one.
      vec3 glintDx = dFdx(inTree);
      vec3 glintDy = dFdy(inTree);
      vec3 glintStretch = vec3(dot(glintDx, glintDx), dot(glintDy, glintDy), dot(glintDx, glintDy));
      float glintPixel = sqrt(max(0.5 * (glintStretch.x + glintStretch.y) - sqrt(0.25 * (glintStretch.x - glintStretch.y) * (glintStretch.x - glintStretch.y) + glintStretch.z * glintStretch.z), 0.0));
      float glintSeen = needle || card ? (1.0 - smoothstep(float(GLINT_ROUND), 0.5, length(fract(glintAt) - 0.5))) * smoothstep(glintNear.x, glintNear.y, glintPixel) : 0.0;
      vec3 glint = vec3(0.0);
#endif
#ifdef FACET
      // The look word facet: a far shoot is one flat face to a lamp beside it, and a brush of needles so near a
      // lamp stood as one smooth bright fan. Its needles stand all round the shoot and face many ways: most take
      // the lamp slantwise and a few squarely. The fir is cut in places of FACET_CELLS to a metre in its own
      // frame; each takes FACET_LOW of a lamp's near light and up to FACET_RISE more by its own number raised
      // to FACET_POWER, so the mean over many places is the light as it stood. Seen near (FACET_NEAR, metres a
      // pixel across the line of sight, as the word glint measures it) every place takes the whole: there each
      // needle has its own face.
      vec3 facetOwn = fract(floor(inTree * float(FACET_CELLS)) * vec3(0.1031, 0.1030, 0.0973));
      facetOwn += dot(facetOwn, facetOwn.yxz + 33.33);
      float facetShare = fract((facetOwn.x + facetOwn.y) * facetOwn.z);
      vec2 facetNear = vec2(FACET_NEAR);
      vec3 facetDx = dFdx(inTree);
      vec3 facetDy = dFdy(inTree);
      vec3 facetStretch = vec3(dot(facetDx, facetDx), dot(facetDy, facetDy), dot(facetDx, facetDy));
      float facetPixel = sqrt(max(0.5 * (facetStretch.x + facetStretch.y) - sqrt(0.25 * (facetStretch.x - facetStretch.y) * (facetStretch.x - facetStretch.y) + facetStretch.z * facetStretch.z), 0.0));
      float facetLit = needle || card ? mix(1.0, float(FACET_LOW) + float(FACET_RISE) * pow(facetShare, float(FACET_POWER)), smoothstep(facetNear.x, facetNear.y, facetPixel)) : 1.0;
#endif
      for (int i = 0; i < bulbs; i += 1) {
        float facing = dot(Nt, bulbTo[i].xyz);
#ifdef STEM_LAMP
        // THE NEAR SHOOT CLOTHED: a clothed stem stands under its own needles, and they take a lamp's near light
        // before it does. Where no stem is clothed (uStemLamp 1) nothing is reckoned here.
        if (uStemLamp < 1.0 && vKind > 1.5 && vKind < 2.5) bulbLight[i] *= uStemLamp;
#endif
#ifdef GLINT
        // The mirror is of the lamp itself: its own colour, not the warmed light the needles' green takes, and
        // paler than the lamp by GLINT_PALE, as a point that bright burns toward white.
        vec3 mirrored = mix(bulbLight[i], vec3(dot(bulbLight[i], vec3(0.2126, 0.7152, 0.0722))), float(GLINT_PALE));
#endif
#if defined(GLINT) && defined(NEARLAMP)
        // The look word nearlamp, on the near needles (the thin make alone carries the word): the mirror there is
        // paled by NEARLAMP_PALE in place of GLINT_PALE and is NEARLAMP_MIRROR of itself: a warm point of the
        // lamp's own colour, where a pale strong one burnt to a white dot.
#ifdef NEAR_EASE
        if (needle) mirrored = mix(mirrored, mix(bulbLight[i], vec3(dot(bulbLight[i], vec3(0.2126, 0.7152, 0.0722))), float(NEARLAMP_PALE)) * float(NEARLAMP_MIRROR), uNearEase);
#else
        if (needle) mirrored = mix(bulbLight[i], vec3(dot(bulbLight[i], vec3(0.2126, 0.7152, 0.0722))), float(NEARLAMP_PALE)) * float(NEARLAMP_MIRROR);
#endif
#endif
#ifdef WARM_TINT
        // The look word warm: a lamp's own light on the needles beside it is strong, short and warm: uBulbWarm.x
        // times what it was (the pool tells it, by the amount), in the lamp's colour times WARM_TINT. The tint goes
        // by the lamp's own warmth (decision (388), point 3): whole for a lamp as warm as Warm White, none for one
        // with no more red than blue, so a cool lamp throws a cool pool and a white one a white (tintShare).
        float warmth = (bulbLight[i].r - bulbLight[i].b) / max(float(WARM_FULL) * (bulbLight[i].r + bulbLight[i].b), 1e-9);
        bulbLight[i] *= (warmth >= 1.0 ? vec3(WARM_TINT) : mix(vec3(1.0), vec3(WARM_TINT), max(warmth, 0.0))) * uBulbWarm.x;
#endif
#if defined(GLINT) && defined(WARM_TINT)
        // With the word warm a lamp's near light is uBulbWarm.x times itself, and its mirror with it.
        mirrored *= uBulbWarm.x;
#endif
#ifdef FACET
        // The place's share of the lamp's near light; the lamp's mirror (the word glint) is not in it.
        bulbLight[i] *= facetLit;
#endif
#ifdef TIPS
        // The look word tips: the other form of a lamp's near light on a far shoot. It falls to half at a
        // share of the pool's soft distance (TIPS_SOFT is that share squared) and stands TIPS_GAIN times as
        // strong at the glass; and a place of the shoot's picture takes it by its own tone over TIPS_MID raised
        // to TIPS: the light tips much, the dark feet and the gaps next to none. The lamp's mirror is not in it.
        if (card) {
          float tipsFar = bulbTo[i].w * bulbTo[i].w;
          bulbLight[i] *= float(TIPS_GAIN) * float(TIPS_SOFT) * (tipsFar + uBulbPool.y) / (tipsFar + float(TIPS_SOFT) * uBulbPool.y) * pow(max(cardTone, 1e-4) / float(TIPS_MID), float(TIPS));
        }
#endif
#ifdef NEARLAMP
        // The look word nearlamp: a lamp's near light on the near needles stood as a pale lime wash round the
        // lamp. There it falls to half at a share of the pool's soft distance (NEARLAMP_SOFT is that share
        // squared) and stands NEARLAMP_GAIN times as strong at the glass; and a needle takes it by how far
        // along itself the place lies over NEARLAMP_TIP, raised to NEARLAMP: the tips much, the feet little.
        // The wood takes it whole. The lamp's mirror is not in it.
        {
          float nearFar = bulbTo[i].w * bulbTo[i].w;
#ifdef NEARLAMP_STUDY
          // A thin shoot that can carry the study's body is told the soft share each frame: the study's own where it stands (thinStudy.near).
#ifdef NEAR_EASE
          bulbLight[i] *= mix(1.0, float(NEARLAMP_GAIN) * uNearStudy.x * (nearFar + uBulbPool.y) / (nearFar + uNearStudy.x * uBulbPool.y) * (needle ? pow(max(along, 0.0) / float(NEARLAMP_TIP), float(NEARLAMP)) : 1.0), uNearEase);
#else
          bulbLight[i] *= float(NEARLAMP_GAIN) * uNearStudy.x * (nearFar + uBulbPool.y) / (nearFar + uNearStudy.x * uBulbPool.y) * (needle ? pow(max(along, 0.0) / float(NEARLAMP_TIP), float(NEARLAMP)) : 1.0);
#endif
#else
          bulbLight[i] *= float(NEARLAMP_GAIN) * float(NEARLAMP_SOFT) * (nearFar + uBulbPool.y) / (nearFar + float(NEARLAMP_SOFT) * uBulbPool.y) * (needle ? pow(max(along, 0.0) / float(NEARLAMP_TIP), float(NEARLAMP)) : 1.0);
#endif
        }
#endif
#ifdef TIGHT
        // The look word tight: on a far shoot a lamp's near light spread as an even wash well past the lamp
        // (half way down at 7.2 px of a 2880 px canvas; the approved 3.5). There the green takes TIGHT of it
        // and nothing comes through the needles' backs. The lamp's mirror above is not in it.
        if (card) {
          bulbLight[i] *= float(TIGHT);
          facing = max(facing, 0.0);
        }
#endif
#ifdef POOL_GREEN
        // The look word poolgreen: a bulb near a needle lights its green, as the bulbs' light together does below.
        // The silver band shows pale only on a needle turned squarely to a lamp; under a bulb among the needles
        // the banded under sides took the bulb's own colour and stood yellow beside the green (decision (209)).
        // The band keeps a share of its lightness there, in the needle's green: a paler line, not a yellow one
        // (decision (221)). POOL_GREEN is that share.
        pool += bulbLight[i] * ((green.x < 0.0 ? albedo : green * (1.0 + float(POOL_GREEN) * (bandPale - 1.0))) * (uPoolNeedle.x + (1.0 - uPoolNeedle.x) * max(facing, 0.0)) + uThrough * (through * uPoolNeedle.y * max(-facing, 0.0)));
#else
        pool += bulbLight[i] * (albedo * (uPoolNeedle.x + (1.0 - uPoolNeedle.x) * max(facing, 0.0)) + uThrough * (through * uPoolNeedle.y * max(-facing, 0.0)));
#endif
#ifdef NEAR_BODY
        // The look word bladebody: the round of a near blade mirrors the lamp beside it as a thin line along
        // the blade, in the lamp's light as the green beside it takes it. The line is in the blade's own green
        // (its colour over its largest part), so close under a lamp it reads as lit green and not as cream
        // paint (decision (1001), point 7 (b)).
        vec3 nyGreen = green.x < 0.0 ? albedo : green;
        nyGreen /= max(max(nyGreen.r, nyGreen.g), max(nyGreen.b, 1e-4));
        pool += bulbLight[i] * nyGreen * (float(NY_LINE) * nyOn * upperShare * pow(max(dot(nyFaceT, normalize(bulbTo[i].xyz + nyVt)), 0.0), float(NY_POWER)) * smoothstep(-0.05, 0.1, dot(nyFaceT, bulbTo[i].xyz)));
#endif
#ifdef GLINT
        glint += mirrored * pow(max(dot(glintFaces, normalize(bulbTo[i].xyz + Vt)), 0.0), float(GLINT_POWER));
#endif
      }
#ifdef GLINT
      pool += glint * (float(GLINT) * glintSeen);
#endif
    }
#ifdef GRAIN
    vec3 poolNear = pool;
#endif
    // And the light of all the bulbs together, from no one way: read at every quality level. Half of it comes
    // from behind a needle and shows through it; the silver bands, which only a needle turned squarely to a lamp
    // shows pale, are not in it.
#ifdef NEARLAMP
    // The look word nearlamp: on the near needles the wide light is NEARLAMP_WIDE of itself, where a lamp's near
    // light is drawn (not at Low, which draws none). The wide light's own lines below stand as they were: for
    // them alone its name reads this share.
#ifdef NEARLAMP_STUDY
#ifdef NEAR_EASE
    vec3 nearWide = bulbFarAt(inTree) * (uBulbPool.w > 0.5 ? mix(1.0, uNearStudy.y, uNearEase) : 1.0);
#else
    vec3 nearWide = bulbFarAt(inTree) * (uBulbPool.w > 0.5 ? uNearStudy.y : 1.0);
#endif
#define bulbFarAt(at) nearWide
#else
    vec3 nearWide = bulbFarAt(inTree) * (uBulbPool.w > 0.5 ? float(NEARLAMP_WIDE) : 1.0);
#define bulbFarAt(at) nearWide
#endif
#endif
#ifdef WARM_TINT
    // And the wide light of all the lamps together is uBulbWarm.y of itself (the pool tells it: 1 where a place reads no lamp of its own).
    pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w)) * uBulbWarm.y;
#else
    pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w));
#endif
#ifdef NEARLAMP
#undef bulbFarAt
#endif
#ifdef GRAIN
    // The look word grain: where that wide light is all but gone (a hollow of the crown far from every lamp) the
    // shoot stood black. There it is lifted, up to 1 + GRAIN_LIFT times where there is next to none; where the
    // light it gives is GRAIN_DIM, by a third of that, and at five times GRAIN_DIM it stands as it stood.
    vec3 wide = pool - poolNear;
    pool = poolNear + wide * (1.0 + float(GRAIN_LIFT) * exp(-dot(wide, vec3(0.2126, 0.7152, 0.0722)) / float(GRAIN_DIM)));
#endif
  }
#ifdef YOUNG_STEM
  // And it takes less of a bulb's light, as that wood does: no pale rod under the bulbs.
  if (!needle && vKind < 2.5) pool *= mix(1.0, float(YOUNG_POOL), vYoung);
#endif
#ifdef NEAR_FILL
  // The look word nearfill, a fill at the lens: the room's light on a real needle near the lens (whole to NF_FROM
  // metres, none from NF_TO) is times NF_GAIN. It is held by the strand: where the strand lights the needles (the
  // very test under which its light is read above) there is no fill, and the lit fir is drawn as without the word.
  if (needle && !card && !(uBulbPool.w > 0.5 || uBulbFar.x > 0.0)) light *= 1.0 + (float(NF_GAIN) - 1.0) * (1.0 - smoothstep(float(NF_FROM), float(NF_TO), distance(cameraPosition, vWorld)));
#endif
  // A room may draw one shoot of its greens in less light than the next (buildFirShoots): all of its light alike,
  // needles and far card. On the tree the share taken is 0, and 1.0 times a number is that number.
  gl_FragColor = vec4((light * shade * uLevel + pool) * (1.0 - vOpen.w), alpha);
  // A study may ask for the two faces of the needles in two flat colours, to count through the lens which face
  // shows: the upper face red, the banded under face blue, wood and buds green. No lamp and no shade is in it.
  if (uTerm > 5.5) gl_FragColor = vec4(needle ? mix(vec3(0.0, 0.0, 0.6), vec3(0.6, 0.0, 0.0), upperShare) : vec3(0.0, 0.6, 0.0), alpha);
}`;

const v3 = (c: Rgb): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);

/** The look word `grain` in the needles' shader (lookSettings.fraser.grainTrial): how much the far shoot's tone is deepened, and about which middle. */
function grainDefines(): Record<string, string> {
  const G = lookSettings.fraser.grainTrial;
  return { GRAIN: G.deep.toFixed(3), GRAIN_MID: G.mid.toFixed(3), GRAIN_LIFT: G.lift.toFixed(3), GRAIN_DIM: G.dim.toFixed(5) };
}

/** The look word `glint` in the needles' shader (lookSettings.fraser.glintTrial): the specks of a lamp's mirror on the needles beside it. */
function glintDefines(): Record<string, string> {
  const G = lookSettings.fraser.glintTrial;
  return { GLINT: G.gain.toFixed(3), GLINT_POWER: G.power.toFixed(1), GLINT_TURN: G.turn.toFixed(3), GLINT_CELLS: (1 / G.cell).toFixed(2), GLINT_ROUND: G.round.toFixed(3), GLINT_PALE: G.pale.toFixed(3), GLINT_NEAR: `${G.near[0].toFixed(5)}, ${G.near[1].toFixed(5)}` };
}

/** The look word `tight` in the far shoots' shader (lookSettings.fraser.tightTrial): none of it without the word. */
export function tightDefines(): Record<string, string> {
  return lookOn('tight') ? { TIGHT: lookSettings.fraser.tightTrial.near.toFixed(3) } : {};
}

/** The look word `tips` in the far shoots' shader (lookSettings.fraser.tipsTrial): none of it without the word. */
export function tipsDefines(): Record<string, string> {
  const T = lookSettings.fraser.tipsTrial;
  // The tree's light (the look word `lit`, lookSettings.lights.litTrial.gain) stands in place of the word's own gain.
  const gain = lookOn('lit') ? lookSettings.lights.litTrial.gain : T.gain;
  return lookOn('tips') ? { TIPS: T.tone.toFixed(2), TIPS_MID: T.mid.toFixed(3), TIPS_SOFT: (T.soft * T.soft).toFixed(4), TIPS_GAIN: gain.toFixed(3) } : {};
}

/** The look word `nearlamp` in the near needles' shader, the thin make (lookSettings.fraser.nearTrial): none of it without the word. */
export function nearlampDefines(on: boolean = lookOn('nearlamp')): Record<string, string> {
  const N = lookSettings.fraser.nearTrial;
  return on ? { NEARLAMP: N.tipPower.toFixed(2), NEARLAMP_TIP: N.tip.toFixed(3), NEARLAMP_SOFT: (N.soft * N.soft).toFixed(4), NEARLAMP_GAIN: N.gain.toFixed(3), NEARLAMP_MIRROR: N.mirror.toFixed(3), NEARLAMP_PALE: N.pale.toFixed(3), NEARLAMP_WIDE: N.wide.toFixed(3) } : {};
}

/**
 * The two numbers of the word `nearlamp` a thin shoot is told each frame where it can carry the study's body: the
 * soft share squared and the wide light's share. The study's own where it stands (lookSettings.fraser.thinStudy.near),
 * nearTrial's where it does not: there the shoot is lit as with no study word.
 */
export function nearStudyOf(stands: boolean): [number, number] {
  const N = lookSettings.fraser.nearTrial;
  const S = lookSettings.fraser.thinStudy.near;
  return stands ? [S.soft * S.soft, S.wide] : [N.soft * N.soft, N.wide];
}

/** The two numbers of the near lamp's rule for the fir's lighter make at rest (the look word `restneedle`: lookSettings.fraser.restNeedle.near). */
export function restNearOf(): [number, number] {
  const R = lookSettings.fraser.restNeedle.near;
  return [R.soft * R.soft, R.wide];
}

/** The share of a lamp's near light a near needle takes with the word `nearlamp`, at a distance in metres and a place along the needle (0 its foot, 1 its tip). */
export function nearlampAt(metres: number, along: number, soft: number = lookSettings.lights.pool.soft): number {
  const N = lookSettings.fraser.nearTrial;
  const far = metres * metres;
  const s2 = N.soft * N.soft;
  return ((N.gain * s2 * (far + soft * soft)) / (far + s2 * soft * soft)) * exact.pow(Math.max(along, 0) / N.tip, N.tipPower);
}

/** The share of a lamp's near light a far shoot takes with the word `tips`, at a distance in metres and a tone of its picture. */
export function tipsAt(metres: number, tone: number, soft: number = lookSettings.lights.pool.soft): number {
  const T = lookSettings.fraser.tipsTrial;
  const far = metres * metres;
  const s2 = T.soft * T.soft;
  return ((T.gain * s2 * (far + soft * soft)) / (far + s2 * soft * soft)) * exact.pow(Math.max(tone, 1e-4) / T.mid, T.tone);
}

/** The look word `facet` in the needles' shader (lookSettings.fraser.facetTrial): the face a place of the fir turns to a lamp's near light. */
export function facetDefines(): Record<string, string> {
  const C = lookSettings.fraser.facetTrial;
  // The look word spread: the least share is spreadTrial.low; the rise follows it, so the mean stays.
  const low = lookOn('spread') ? lookSettings.fraser.spreadTrial.low : C.low;
  return { FACET: '', FACET_LOW: low.toFixed(3), FACET_RISE: ((C.power + 1) * (1 - low)).toFixed(3), FACET_POWER: C.power.toFixed(1), FACET_CELLS: (1 / C.cell).toFixed(2), FACET_NEAR: `${C.near[0].toFixed(5)}, ${C.near[1].toFixed(5)}` };
}

/** A colour between two, the share `t` of the second. */
const between = (a: Rgb, b: Rgb, t: number): THREE.Vector3 => new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

/** The look word `warm` in the needles' shader (lookSettings.lights.warmTrial): the near light's tint and the warmth of a lamp that takes the whole of it. Its level and the far light's share are the pool's to tell (uBulbWarm). */
function warmDefines(): Record<string, string> {
  const W = lookSettings.lights.warmTrial;
  return { WARM_TINT: W.tint.map((v) => v.toFixed(3)).join(', '), WARM_FULL: W.full.toFixed(3) };
}

/** The parts of a needle's light a study can draw by themselves, to see what each gives. */
export const FRASER_TERMS = ['all', 'body', 'shine', 'through', 'silver', 'sky', 'faces'] as const;
/** Which part every Fraser fir twig draws: 0 is all of it, and nothing but a study sets another. */
export const fraserTerm = { value: 0 };
/**
 * How every Fraser fir twig is drawn: 0 by its size in the picture, 1 with its real needles, 2 as a far shoot.
 * Nothing but a study sets another: it tells what the far shoot's rule gives against the needles it stands for.
 */
export const fraserShoots = { value: 0 };
/**
 * Which of a far shoot's two cards are drawn: 0 both, 1 the flat one alone, 2 the upright one alone. Read when a
 * fir's twigs are built, and nothing but a study sets another: it tells what each picture gives by itself.
 */
export const fraserCards = { value: 0 };
/**
 * The word the taker of a picture gives the fir for that one picture alone (the room as a mirror ball sees it, say).
 * While it is given every twig of every Fraser fir is drawn as a far shoot, the least the twigs cost, and the
 * frame's own sort is left standing: the lists the frame sorted are neither read nor written, so the frame after
 * the picture draws what it would have drawn with no picture taken.
 */
export const fraserPicture = { far: false };

/** Takes a picture with the word given, and takes the word back whatever happens in the taking. */
export function takeWithFarFir<T>(take: () => T): T {
  const before = fraserPicture.far;
  fraserPicture.far = true;
  try {
    return take();
  } finally {
    fraserPicture.far = before;
  }
}

/**
 * The look word `quietbud` in the needles' shader (lookSettings.fraser.quietBud): the bud's shine, told with or without
 * the word needle, so a bud under the word all is matt and shows no pin of light (decision (831), point 2).
 */
function quietBudDefines(): Record<string, string> {
  return { BUD_SHINE: lookSettings.fraser.quietBud.shine.toFixed(3) };
}

/**
 * The loop's mark on a scene (scene.userData.frameRest; decision (849), point 9): what the page's live loop says the
 * frame is: 'rest' (at rest, in the level's own make), 'move', or 'finest' (at rest, and the fir draws High's finest
 * make whatever level the scene stands at: a desk page's rest, decision (835), point 10); or the capture's 'kept'.
 * No mark at all is null: the fir then reads the frame the old way, by its samples. A word the fir does not know is
 * drawn as a move (decision (857), point 3): a loop newer than the fir never gets a make it did not ask for.
 */
export function restMarkOf(told: unknown): 'kept' | 'finest' | 'rest' | 'move' | null {
  if (told === undefined || told === null) return null;
  return told === 'kept' || told === 'finest' || told === 'rest' ? told : 'move';
}

/**
 * How far a far card near the lens is painted by its upper face at a level's ask (lookSettings.ts, THE NEAR CARD'S
 * UPPER FACE; fraser.card.nearTop): the setting where no shoot rides in a needle make (Medium and Low), 0 where
 * one does (High, and under the trial word needlelow).
 */
export function nearCardTop(detail: number): number {
  return detail >= lookSettings.fraser.needleFromDetail || lookOn('needlelow') ? 0 : lookSettings.fraser.card.nearTop;
}

/**
 * The clothed stem's numbers at Medium: nearClothe's own, or with the trial word `nearstem` (decision (1782)) its
 * paint with the shade and the lamp's share of fraser.nearStem. Read where nearClothed says the stem is clothed.
 */
export function nearStemPaint(): { paint: number; shade: number; lamp: number } {
  const F = lookSettings.fraser;
  return lookOn('nearstem') ? { paint: F.nearClothe.paint, shade: F.nearStem.shade, lamp: F.nearStem.lamp } : F.nearClothe;
}

/**
 * Whether the nearest shoots ride in a needle make with their stem clothed at a level's ask (lookSettings.ts, THE
 * NEAR SHOOT CLOTHED; the trial word nearclothe): on the fir alone (`fir`; never a room's greens), at an ask from
 * fraser.nearClothe.fromDetail and under fraser.needleFromDetail (Medium), and only with the word.
 */
export function nearClothed(detail: number, fir: boolean): boolean {
  const F = lookSettings.fraser;
  return fir && lookOn('nearclothe') && detail >= F.nearClothe.fromDetail && detail < F.needleFromDetail;
}

/**
 * Whether a stem is clothed at High's ask (lookSettings.ts, THE STEM CLOTHED AT HIGH ON A LIVE PAGE; the trial word
 * highclothe): on the fir alone, at an ask of fraser.needleFromDetail or over, only with the word, and only in a
 * frame the page's live loop marked (`live`, liveFrameOf): never a kept frame, never a frame no loop marked.
 */
export function highClothed(detail: number, fir: boolean, live: boolean): boolean {
  return fir && live && lookOn('highclothe') && detail >= lookSettings.fraser.needleFromDetail;
}

/**
 * Whether the limb tubes a shoot lies along are painted at High's ask (lookSettings.ts, THE TWIG PAINTED AT HIGH ON
 * A LIVE PAGE; the trial word hightwig): where highClothed acts, with its own word, and only where the word
 * highclothe is on too.
 */
export function highTwigged(detail: number, live: boolean): boolean {
  return live && lookOn('hightwig') && lookOn('highclothe') && detail >= lookSettings.fraser.needleFromDetail;
}

/**
 * Whether the limbs and the stems of a marked rest take High's ask at a level's own ask (lookSettings.ts, THE LIMBS
 * AND STEMS AT LOW'S REST; the word lowlimb): on the fir alone, with the word, at an ask under the near band, where
 * neither nearClothed nor highClothed acts by the level's ask. What High's ask then gives is highClothed's and
 * highTwigged's to say, by their own words.
 */
export function lowLimbed(detail: number, fir: boolean): boolean {
  return fir && lookOn('lowlimb') && detail < lookSettings.fraser.nearClothe.fromDetail;
}

/**
 * Whether a frame of this kind is one lowLimbed's make stands in (lookSettings.ts, THE SAME ON A MOVE AT LOW; the
 * word lowmove): a rest the page's loop marked, plain or finest, and with the word a move it marked. Never a kept
 * frame. `frame` is the loop's mark as the fir reads it.
 */
export function lowFrame(frame: 'kept' | 'finest' | 'rest' | 'move'): boolean {
  return frame === 'rest' || frame === 'finest' || (frame === 'move' && lookOn('lowmove'));
}

/**
 * Whether a frame is one the page's live loop marked, a move or a rest, and not a kept one. `kept` and `told` are
 * the scene's two marks as they stand (scene.userData.frameKept and frameRest: set before the render, taken off by
 * the fir as it reads them at the frame's first sample); `read` is what the fir read at that first sample, for a
 * later sample and for a picture drawn after it. A kept frame is never live, whatever else is said.
 */
export function liveFrameOf(kept: unknown, told: unknown, read: { marked: boolean; frame: FarFrame }): boolean {
  if (kept === true) return false;
  const said = restMarkOf(told);
  if (said !== null) return said !== 'kept';
  return read.marked && read.frame !== 'kept';
}

/**
 * Whether the limb tubes a shoot lies along are painted at a level's ask (lookSettings.ts, THE CARD UNDER AND THE
 * TWIG PAINTED; the word neartwig): at the asks nearClothed acts at, with its own word, and only where the word
 * nearclothe is on too (decision (1536), point 5: -nearclothe alone turns the whole make off).
 */
export function nearTwigged(detail: number): boolean {
  const F = lookSettings.fraser;
  return lookOn('neartwig') && lookOn('nearclothe') && detail >= F.nearClothe.fromDetail && detail < F.needleFromDetail;
}

/** The look word `nearblade` in the needles' shader (lookSettings.fraser.nearBlade): the paint of a real needle near the lens. */
export function nearBladeDefines(): Record<string, string> {
  const B = lookSettings.fraser.nearBlade;
  return {
    NEAR_BLADE: '',
    NB_FROM: B.near[0].toFixed(3),
    NB_TO: B.near[1].toFixed(3),
    NB_UNDER_FROM: B.under[0].toFixed(3),
    NB_UNDER_TO: B.under[1].toFixed(3),
    NB_BAND: B.band.toFixed(3),
    NB_LINE_AT: B.line[0].toFixed(3),
    NB_LINE_WIDE: B.line[1].toFixed(3),
    NB_DEEP: B.deep.toFixed(3),
    NB_GROOVE: B.groove[0].toFixed(3),
    NB_GROOVE_WIDE: B.groove[1].toFixed(3),
    NB_EDGE: B.edge[0].toFixed(3),
    NB_EDGE_FROM: B.edge[1].toFixed(3),
    NB_ROUND: B.round.toFixed(3),
  };
}

/** The look word `paleline` in the needles' shader (lookSettings.fraser.paleLine), on the word nearblade: the near blade's two under lines stronger and broken into dots. */
export function paleLineDefines(): Record<string, string> {
  const P = lookSettings.fraser.paleLine;
  return { NEAR_PALE: '', NP_BAND: P.band.toFixed(3), NP_LINE_AT: P.line[0].toFixed(3), NP_LINE_WIDE: P.line[1].toFixed(3), NP_DOTS: P.dots.toFixed(1), NP_GAP: P.gap.toFixed(3), NP_PX_FROM: P.broad[0].toFixed(2), NP_PX_WHOLE: P.broad[1].toFixed(2), NP_PX_LINE: P.fine.toFixed(2) };
}

/** The look word `stipple` in the needles' shader (lookSettings.fraser.stipple), on the words nearblade and paleline: on a broad blade the two under lines beside the rib, each a band of fine silver grey dots. */
export function stippleDefines(): Record<string, string> {
  const S = lookSettings.fraser.stipple;
  return { NEAR_STIPPLE: '', NS_AT: S.line[0].toFixed(3), NS_WIDE: S.line[1].toFixed(3), NS_ROWS: S.rows.toFixed(1), NS_ALONG: S.along.toFixed(1), NS_DOT_LEAST: S.dot.toFixed(3), NS_DOT_IN: S.round[0].toFixed(3), NS_DOT_OUT: S.round[1].toFixed(3), NS_SHIFT: S.shift.toFixed(3), NS_MEAN: S.mean.toFixed(4), NS_BASE: S.base.toFixed(3), NS_PX_FROM: S.broad[0].toFixed(2), NS_PX_WHOLE: S.broad[1].toFixed(2), NS_SILVER: `vec3(${S.silver.map((v) => v.toFixed(3)).join(', ')})`, NS_FLAT: S.flat.toFixed(3) };
}

/** The look word `bladebody` in the needles' shader (lookSettings.fraser.bladeBody), on the word nearblade: a near blade is a body, with a thin line along it. */
export function bladeBodyDefines(): Record<string, string> {
  const B = lookSettings.fraser.bladeBody;
  return {
    NEAR_BODY: '',
    NY_LINE: B.line.toFixed(3),
    NY_POWER: B.power.toFixed(1),
    NY_ROUND: B.round.toFixed(3),
    NY_RIDGE: B.ridge[0].toFixed(3),
    NY_RIDGE_AT: B.ridge[1].toFixed(3),
    NY_RIDGE_WIDE: B.ridge[2].toFixed(3),
    NY_PX_LINE: B.pxLine.toFixed(2),
    NY_EDGE: B.edge[0].toFixed(3),
    NY_EDGE_FROM: B.edge[1].toFixed(3),
    NY_SHADE: B.shade[0].toFixed(3),
    NY_SHADE_TO: B.shade[1].toFixed(3),
    NY_PX_FROM: B.broad[0].toFixed(1),
    NY_PX_WHOLE: B.broad[1].toFixed(1),
  };
}

/** The look word `twigbark` in the needles' shader (lookSettings.fraser.twigBark): a near twig's skin is a rough red brown bark, round specks in cells held to the wood, its under side darker. */
export function twigBarkDefines(): Record<string, string> {
  const B = lookSettings.fraser.twigBark;
  return {
    TWIG_BARK: '',
    TB_CELL: B.cell.toFixed(2),
    TB_DARK: B.share[0].toFixed(3),
    TB_LIGHT: B.share[1].toFixed(3),
    TB_DEEP: B.deep[0].toFixed(3),
    TB_PALE: B.deep[1].toFixed(3),
    TB_TONE: B.tone.toFixed(3),
    TB_SPECK: B.speck[0].toFixed(3),
    TB_SPECK_TO: B.speck[1].toFixed(3),
    TB_ROUND: B.round.toFixed(3),
    TB_LIES: B.lies[0].toFixed(3),
    TB_LIES_TO: B.lies[1].toFixed(3),
    TB_TINT: `vec3(${B.tint.map((v) => v.toFixed(3)).join(', ')})`,
    TB_PX_FROM: B.broad[0].toFixed(1),
    TB_PX_WHOLE: B.broad[1].toFixed(1),
    TB_NEAR: B.near[0].toFixed(3),
    TB_NEAR_TO: B.near[1].toFixed(3),
  };
}

/** The look word `bladeslim` in the needles' shader (lookSettings.fraser.bladeSlim), on the word nearblade: a near blade is drawn narrower, by paint. */
export function bladeSlimDefines(): Record<string, string> {
  const S = lookSettings.fraser.bladeSlim;
  return { NEAR_SLIM: '', NW_BREADTH: S.breadth.toFixed(3), NW_PX_FROM: S.broad[0].toFixed(1), NW_PX_WHOLE: S.broad[1].toFixed(1) };
}

/** The look word `bladetip` in the needles' shader (lookSettings.fraser.bladeTip), on the word nearblade: a near blade ends in a blunt rounded tip. */
export function bladeTipDefines(): Record<string, string> {
  const T = lookSettings.fraser.bladeTip;
  return { NEAR_TIP: '', NT_LONG: T.long.toFixed(3), NT_BLUNT: T.blunt.toFixed(2), NT_PX_FROM: T.broad[0].toFixed(1), NT_PX_WHOLE: T.broad[1].toFixed(1) };
}

/**
 * Whether a place on a near blade is drawn with the word `bladetip`: `across` from 0 at the rib to 1 at the edge,
 * `along` from 0 at the foot to 1 at the end, the blade `broadPx` pixels broad in the picture, and `near` the near
 * blade's own share (1 at the lens, 0 where the word nearblade paints nothing). The needles' shader does the same sum.
 */
export function bladeTipKeeps(across: number, along: number, broadPx: number, near = 1): boolean {
  const T = lookSettings.fraser.bladeTip;
  const t = Math.min(1, Math.max(0, (broadPx - T.broad[0]) / (T.broad[1] - T.broad[0])));
  const long = T.long * near * t * t * (3 - 2 * t);
  const run = (along - 1 + long) / Math.max(long, 1e-5);
  return !(run > 0 && across * across > 1 - exact.pow(Math.max(run, 0), T.blunt));
}

/** The look word `roundblade` in the needles' shader (lookSettings.fraser.roundBlade), on the word nearblade: the near blade's facing rounder, its groove less. */
export function roundBladeDefines(): Record<string, string> {
  const R = lookSettings.fraser.roundBlade;
  return { NEAR_ROUND: '', NR_ROUND: R.round.toFixed(3), NR_GROOVE: R.groove.toFixed(3) };
}

/** The look word `bladegreen` in the needles' shader (lookSettings.fraser.bladeGreen), on the word nearblade: the near blade's green toward M1's, its foot pale, its tip lighter. */
export function bladeGreenDefines(): Record<string, string> {
  const G = lookSettings.fraser.bladeGreen;
  const vec = (c: readonly number[]): string => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;
  return { NEAR_GREEN: '', NG_TINT: vec(G.tint), NG_FOOT: G.foot.toFixed(3), NG_FOOT_PALE: vec(G.footPale), NG_TIP_FROM: G.tipFrom.toFixed(3), NG_TIP: vec(G.tip) };
}

/** The look word `nearfill` in the needles' shader (lookSettings.fraser.nearFill): the fill at the lens on a real needle. */
export function nearFillDefines(): Record<string, string> {
  const N = lookSettings.fraser.nearFill;
  return { NEAR_FILL: '', NF_FROM: N.near[0].toFixed(3), NF_TO: N.near[1].toFixed(3), NF_GAIN: N.gain.toFixed(3) };
}

/**
 * The mean over a needle's half width of what the near blade paints on the upper face: 1 less the groove's
 * depth over its mean width less the edge's depth over its mean width. The two do not meet across the needle.
 */
export function nearBladeMean(): number {
  const B = lookSettings.fraser.nearBlade;
  return 1 - B.groove[0] * 0.75 * B.groove[1] - (B.edge[0] * (1 - B.edge[1])) / 2;
}

/** The look word `farpaint`, a trial that is off: what the drawing is told (lookSettings.fraser.farPaint). */
export function farPaintDefines(): Record<string, string> {
  const P = lookSettings.fraser.farPaint;
  return { FAR_PAINT: '', FP_BLADE: P.blade.toFixed(3), FP_SHARE: P.share.toFixed(3) };
}

/** The look word `shoot`, a trial: every needle, stem and bud keeps its own make on a shoot of any length. */
/** The look word `needle`, a trial: what the drawing is told of the needle's own make (the bud's scales and finish, the stem's skin). */
const needleDefines = (): Record<string, string> => {
  const N = lookSettings.fraser.needleMake;
  return {
    NEEDLE_MAKE: '',
    // The look word `quietbud`, a trial: a bud is matt and its scales' edges stand out less.
    BUD_SHINE: (lookOn('quietbud') ? lookSettings.fraser.quietBud.shine : lookSettings.fraser.shootMake.budShine).toFixed(3),
    BUD_ROUND: N.bud.round.toFixed(1),
    BUD_ALONG: N.bud.along.toFixed(1),
    BUD_LINE: N.bud.line.toFixed(3),
    BUD_EDGE: (lookOn('quietbud') ? lookSettings.fraser.quietBud.edge : N.bud.edge).toFixed(3),
    SCAR_ALONG: N.scar.along.toFixed(1),
    SCAR_ROUND: N.scar.round.toFixed(1),
    SCAR_DARK: N.scar.dark.toFixed(3),
    LINE_FROM: N.shine.line[0].toFixed(3),
    LINE_TO: N.shine.line[1].toFixed(3),
    LINE_SHARE: N.shine.lineShare.toFixed(3),
    LINE_GLOSS: N.shine.lineGloss.toFixed(3),
    EDGE_FROM: N.shine.edge[0].toFixed(3),
    EDGE_LIGHT: N.shine.edge[1].toFixed(3),
  };
};

/** The look word `gleam`, a trial that works with `needle` on: what the drawing is told of the needles' light. */
const needleLightDefines = (): Record<string, string> => {
  const all = lookSettings.fraser.needleLight;
  const L = { ...all, ...all.variants[all.variant - 1]! };
  const three = (c: readonly number[]): string => c.map((v) => v.toFixed(3)).join(', ');
  return {
    NEEDLE_LIGHT: '',
    NL_ROUND: L.round.toFixed(3),
    NL_GROOVE: L.groove[0].toFixed(3),
    NL_GROOVE_WIDE: L.groove[1].toFixed(3),
    NL_FROM: L.fromPx[0].toFixed(2),
    NL_WHOLE: L.fromPx[1].toFixed(2),
    NL_WRAP: L.wrap.toFixed(3),
    NL_WARM: three(L.warm),
    NL_SKY: three(L.sky),
    NL_GLEAM: L.gleam[0].toFixed(3),
    NL_GLEAM_POWER: L.gleam[1].toFixed(1),
    NL_BAND: L.band[0].toFixed(3),
    NL_BAND_POWER: L.band[1].toFixed(1),
    NL_BAND_GREEN: L.band[2].toFixed(3),
    NL_GLEAM_TINT: three(L.gleamTint),
    NL_TONE: L.tone.toFixed(3),
    NL_HUE: L.hue.toFixed(3),
    NL_DARK: L.dark.toFixed(3),
    NL_DEEP: L.deep.toFixed(3),
    NL_BLOOM: three(L.bloom),
    NL_SPECKLE: L.speckle[0].toFixed(3),
    NL_GRAIN_ACROSS: L.speckle[1].toFixed(1),
    NL_GRAIN_ALONG: L.speckle[2].toFixed(1),
  };
};
/** Whether the needles' light is drawn: the word `gleam` with the word `needle`. The blade and its light go together. */
export const needleLightOn = (): boolean => lookOn('needle') && lookOn('gleam');
/**
 * What a far shoot's card is told of its needles' under sides (step B), where a word moves them on the real
 * needles: under `bandpaint` the share of its lightness the green beside the bands keeps, and under `blade` (with
 * `needle`) the share of the bands left where they die away before the needle's end, the mean over its length.
 * With neither word the card is told nothing and draws as it stood.
 */
export const farBandDefines = (): Record<string, string> => {
  const F = lookSettings.fraser;
  const paint = lookOn('bandpaint');
  const blade = lookOn('needle') && lookOn('blade');
  if (!paint && !blade) return {};
  return { FAR_BAND_BETWEEN: (paint ? F.bandPaint.between : 1).toFixed(3), FAR_BAND_KEPT: (blade ? (F.bladeMake.bandEnd[0] + F.bladeMake.bandEnd[1]) / 2 : 1).toFixed(4) };
};
/** The mean over a needle's breadth of the word needle's fine shine line (1 inside line[0], 0 past line[1]). */
const makeLine = (): number => (lookSettings.fraser.needleMake.shine.line[0] + lookSettings.fraser.needleMake.shine.line[1]) / 2;
/**
 * A far shoot's shine under the word `needle` (step B, decision (236), point 6): the mean over a needle's breadth
 * of its thin shine line and of how much of the broad shine it lets through, by the make's own rule as the real
 * needles draw it. Under the word `gleam` a real needle carries no line down its middle, so its far shoot has none.
 * Without the word needle the two means stand as written (lookSettings.fraser.card.shine).
 */
export const cardShine = (): readonly [number, number] => {
  const F = lookSettings.fraser;
  if (!lookOn('needle')) return [F.card.shine[1], F.card.shine[2]];
  const S = F.needleMake.shine;
  return [needleLightOn() ? 0 : S.lineShare * makeLine(), 0.3 + (S.lineGloss - 0.3) * makeLine()];
};
/**
 * What a far shoot's card is told of the needle's make and light under the word `needle` (step B). CARD_EDGE is
 * the mean over a needle's breadth of how much lighter its upper side is at its edge. CARD_SKIN, under the word
 * `gleam`, is the mean over the needles of what the gleam does to a needle's colour at any width: the skin's
 * bloom, each needle's own tone and hue, and the deeper green of the darker ones. Each of those is a plain sum
 * of the three colours, so their mean over the needles' own numbers (even from -1 to 1) is one table of nine.
 * The round of the needle, its sky and its gleam are not given: a needle as narrow as those a far shoot stands
 * for shows none of them (needleLight.fromPx).
 */
/**
 * The wood from near with the look word `finewood` (lookSettings.fraser.fineWood): how many times finer the grid
 * under a stem's scars and under the bark's grain is, the least screen dots a cell of it is drawn at, how
 * strong its scars and its grain are, how many times longer than broad the bark's finer grain runs along a limb, and
 * how far from a cell's middle a stem's fainter scar stays dark. With the word off nothing is defined: the stems and
 * the bark are as they are.
 */
export const fineWoodDefines = (): Record<string, string> => {
  if (!lookOn('finewood')) return {};
  const W = lookSettings.fraser.fineWood;
  return { FINE_WOOD: W.times.toFixed(1), FINE_WOOD_LEAST: W.least.toFixed(1), FINE_WOOD_SCAR: W.scar.toFixed(3), FINE_WOOD_GRAIN: W.grain.toFixed(3), FINE_WOOD_LONG: W.long.toFixed(1), FINE_WOOD_ROUND: W.round.toFixed(3) };
};

/**
 * The far card with the look word `comb` (lookSettings.fraser.comb): the share of the cover its strokes are cut at,
 * the size of its picture in places, and the size of the picture from which the pattern cuts again. `combed` false
 * is a caller that keeps the kept picture with the word on (buildFirShoots, decision (293)): nothing is defined.
 * `cut` is the share for shoots that have one of their own (a room's greens: lookSettings.fraser.greenComb).
 */
export const combDefines = (combed = true, cut: number = lookSettings.fraser.comb.cut): Record<string, string> => {
  if (!combed || !lookOn('comb')) return {};
  const C = lookSettings.fraser.comb;
  const P = lookSettings.fraser.card.picture;
  // The look word `finecard`: the picture's largest size is so many doublings larger, and the size from which the
  // pattern cuts again stands as many places lower. With the word off both are as they were.
  const up = cardFinerSizes();
  return { CARD_COMB: cut.toFixed(3), CARD_COMB_SIZE: `${(P.along << up).toFixed(1)}, ${((C.across << up) * 2).toFixed(1)}`, CARD_COMB_FAR: (C.far + up).toFixed(1) };
};

export const cardMakeDefines = (): Record<string, string> => {
  const S = lookSettings.fraser.needleMake.shine;
  const out: Record<string, string> = { CARD_EDGE: ((S.edge[1] * (1 - S.edge[0])) / 2).toFixed(4) };
  if (!needleLightOn()) return out;
  const all = lookSettings.fraser.needleLight;
  const L = { ...all, ...all.variants[all.variant - 1]! };
  const w = [0.2126, 0.7152, 0.0722] as const;
  const mean = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const steps = 2000;
  for (let i = 0; i < steps; i += 1) {
    let own = ((i + 0.5) / steps) * 2 - 1;
    if (own < 0) own *= L.dark;
    const tone = Math.max(1 + L.tone * own, 0.15);
    const scale = [tone * (1 + L.hue * own), tone, tone * (1 - 1.5 * L.hue * own)];
    const deep = L.deep * Math.max(-own, 0);
    // The colour c goes to c + bloom (w . c), then each channel by its scale, then away from its own grey.
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const scaled = (k: number): number => scale[k]! * ((k === c ? 1 : 0) + L.bloom[k]! * w[c]!);
        const grey = w[0] * scaled(0) + w[1] * scaled(1) + w[2] * scaled(2);
        mean[r * 3 + c] = mean[r * 3 + c]! + ((1 + deep) * scaled(r) - deep * grey) / steps;
      }
    }
  }
  // The drawing's table is written column by column.
  const cols = [0, 1, 2].map((c) => [0, 1, 2].map((r) => mean[r * 3 + c]!.toFixed(4)).join(', '));
  out.CARD_SKIN = `mat3(${cols.join(', ')})`;
  return out;
};

const ownMake = (): boolean => lookOn('shoot') && lookSettings.fraser.shootMake.ownMake;

function twigGeometryOf(model: TwigModel): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(model.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(model.normal, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(model.axis, 3));
  g.setAttribute('aNeedle', new THREE.BufferAttribute(model.needle, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(model.kind, 1));
  if (ownMake() || lookOn('onestem')) g.setAttribute('aFoot', new THREE.BufferAttribute(model.foot, 1));
  g.setIndex(new THREE.BufferAttribute(model.index, 1));
  g.instanceCount = 0;
  return g;
}

/** The levels a twig is drawn at: full needles, lighter needles, a far card, thin needles, or not at all. */
export const LEVEL_FULL = 0;
export const LEVEL_MID = 1;
export const LEVEL_CARD = 2;
export const LEVEL_THIN = 3;
export const LEVEL_NONE = 4;
export type TwigLevel = 0 | 1 | 2 | 3 | 4;

/**
 * The level of detail of a twig from the width of one of its needles on screen, in pixels. A card is drawn only
 * where a needle is finer than about a pixel; above that every twig is real needles.
 */
export function twigLevel(needlePx: number, cardBelow: number = lookSettings.fraser.cardBelowPx): 0 | 1 | 2 | 3 {
  const F = lookSettings.fraser;
  return needlePx >= F.fullAbovePx ? LEVEL_FULL : needlePx >= F.midAbovePx ? LEVEL_MID : needlePx >= cardBelow ? LEVEL_THIN : LEVEL_CARD;
}

/**
 * From how many screen dots of a needle's breadth a shoot is thin needles and no far card. The look word `thinfrom`,
 * a trial (lookSettings.fraser.thinFrom): on the fir thin needles begin at a wider needle. The word is the fir's: a
 * room's greens (`fir` false) keep the rule as it stands, and with the word off every shoot does.
 */
export const thinFromPx = (fir: boolean): number => (fir && lookOn('thinfrom') ? lookSettings.fraser.thinFrom.px : lookSettings.fraser.cardBelowPx);

/**
 * The study of real needles on a large picture (lookSettings.fraser.thinStudy; the look words `thinall` and
 * `thinfront`, trials and off): what the sort is told, or null where the fir is drawn as it rides. `from` is the
 * needle's breadth in screen dots from which a shoot is thin needles, `most` the cap on thin needles, and `crown`
 * the metres of crown before a shoot past which it is a far card (null: the hidden rule alone). The words are the
 * fir's and High's alone (`detail` 1). `thinfront` wins where both are on. `rows` is the height of the picture
 * being drawn, in dots: `thinfront` stands in a picture of thinStudy.rows and more and in no smaller one, at every
 * view alike (decision (654), point 4), so a window is one make from the first view to the nearest and the front
 * never changes make as the lens comes in. The page and the count (tools/look-makes.mjs) read this one function.
 */
export interface ThinStudy {
  from: number;
  most: number;
  crown: number | null;
}
/**
 * What the word `needlesfar` is told of the page's count (decision (730), point 3 (a)): `page`, the triangles of
 * the frame before with every needled shoot counted as a far card, or null where no count stands for this lens;
 * `extra`, the triangles a needled shoot costs more than a far card; `standing`, the cap of the frame before, or
 * null where there was none.
 */
export interface FarCount {
  page: number | null;
  extra: number;
  standing: number | null;
}
/**
 * The cap of the word `needlesfar` by the page's count (lookSettings.fraser.needlesFar): how many of the tree's own
 * shoots, and as many of the added ones, may be thin needles so that the page stays under High's bound. In whole
 * steps, `most` at most, none under nothing. It falls at once; it rises only by two steps or more, or back to
 * `most`. With no count it is `least`.
 */
export function needlesFarMost(count: FarCount): number {
  const N = lookSettings.fraser.needlesFar;
  if (count.page === null) return Math.min(N.most, N.least);
  const room = (N.bound - N.spare - count.page) / Math.max(1, count.extra) / 2;
  const cap = Math.max(0, Math.min(N.most, Math.floor(room / N.step) * N.step));
  const stood = count.standing;
  if (stood !== null && cap > stood && cap < N.most && cap < stood + 2 * N.step) return stood;
  return cap;
}
/** Whether the nearer needles are lifted at rest (the look word `restlift`, lookSettings.fraser.restLift). */
export function restLiftOn(): boolean {
  return lookOn('restlift') && lookSettings.fraser.restLift.most > 0;
}
/**
 * The cap of the word `restlift` by the page's count (lookSettings.fraser.restLift): how many of the tree's own
 * shoots (and, with `both`, as many of the added ones) may be thin needles in a resting frame so that the page
 * stays under the lift's bound, High's own at every level (decision (1187), point A 1). `count.extra` is what a
 * thin shoot as it rides costs more than a far card. In whole steps, `ceiling` at most (the setting's `most`, or
 * what the guard by time has left of it), none under nothing; it falls at once and rises only by two steps or
 * more, or back to the ceiling. With no count it is 0: the sort takes the level's own cap where this one is under
 * it, so a frame with no count is drawn as it rides.
 */
export function restLiftMost(count: FarCount, both: boolean, ceiling: number = lookSettings.fraser.restLift.most): number {
  const L = lookSettings.fraser.restLift;
  if (count.page === null) return 0;
  const most = Math.max(0, Math.min(L.most, ceiling));
  const room = (L.bound - L.spare - count.page) / Math.max(1, count.extra) / (both ? 2 : 1);
  const cap = Math.max(0, Math.min(most, Math.floor(room / L.step) * L.step));
  const stood = count.standing;
  if (stood !== null && cap > stood && cap < most && cap < stood + 2 * L.step) return stood;
  return cap;
}
/**
 * The guard by time over the lift (decision (1187), point A 2; lookSettings.fraser.restLift.bar): what is left of
 * the lift's ceiling for this visit (null: all of it), how many counted frames in a row were slow, and how often
 * it has halved. The page's own, not a fir's: a tree made anew in the same visit keeps what the guard learned.
 */
export const restLiftGuard: { ceiling: number | null; slow: number; halved: number } = { ceiling: null, slow: 0, halved: 0 };
/** Whether the guard by time stands: always, but for the trial word `liftunguarded` (a proof on a slow card). */
export function restLiftGuarded(): boolean {
  return !lookOn('liftunguarded');
}
/**
 * The guard is told a lifted resting frame whose lists stood: it took `took` milliseconds with a cap of `stood`
 * and `drawn` thin shoots. Over `pause` it is a page set aside and says nothing. Not over `bar` it ends the row.
 * Over `bar` it is slow: the second slow one in a row halves the ceiling, from what stood or was drawn, whichever
 * is less, in whole steps, down to none; the row begins anew. It says whether it halved.
 * The fir takes the lower ceiling only at the rest after its next move, and is judged once a rest (decision
 * (1189), point C 3 c): needles are never taken from under a visitor's eye while the view stands.
 */
export function restLiftTook(took: number, stood: number, drawn: number): boolean {
  const L = lookSettings.fraser.restLift;
  const G = restLiftGuard;
  if (!(took <= L.pause)) return false;
  if (took <= L.bar) {
    G.slow = 0;
    return false;
  }
  G.slow += 1;
  if (G.slow < 2) return false;
  G.slow = 0;
  G.ceiling = Math.max(0, Math.floor(Math.min(G.ceiling ?? L.most, stood, drawn) / 2 / L.step) * L.step);
  G.halved += 1;
  return true;
}
/**
 * The body by the pixel of the word `needlesfar` (lookSettings.fraser.needlesFar.byDots; decision (730), point 3
 * (b)): what a body's needle is widened and lengthened by where its own breadth is `dots` screen dots. The whole
 * widening up to `from` dots; then the needle keeps its breadth on the screen until its own is as much, and is its
 * own from there; the lengthening falls to 1 by the same share. The drawing (BODY_BY_DOTS) reckons the same.
 */
export function needlesFarBody(dots: number): { widen: number; long: number } {
  const N = lookSettings.fraser.needlesFar;
  const widen = Math.min(N.body.widen, Math.max(1, (N.body.widen * N.byDots.from) / Math.max(dots, 1e-3)));
  const share = (N.body.widen - widen) / Math.max(N.body.widen - 1, 1e-4);
  return { widen, long: N.body.long + (1 - N.body.long) * share };
}
/** Whether the word `needlesfar` stands: by its own name, or by the pair's (`needlespair`, this word and `nearlamp` as one). */
export function needlesFarOn(): boolean {
  return lookOn('needlesfar') || lookOn('needlespair');
}
/** Whether the stop is eased (the look word `needlesease`, lookSettings.fraser.needlesEase): only where the word `needlesfar` stands. */
export function needlesEaseOn(): boolean {
  return lookOn('needlesease') && needlesFarOn();
}
/** The clock the eased stop goes by, in milliseconds: the page's own. A test sets another. */
export const needlesEaseClock = { now: (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now()) };
/**
 * The sort once a resting frame (decision (769), point 2). Where the needles' word draws a resting frame, the lists
 * its first sorted sample made serve the samples after it: the lens stands still within a still, and a sample's
 * shift (part of a dot) moves only the picture's edge, which the lists are cut by with a margin far wider than a
 * dot. A sample whose lens has moved or turned against the fir (a lens with an opening, a fir turned within the
 * shutter) is sorted as before.
 * `every`: sort at every sample, as before (a test's and a measure's switch). `made`: the sorts made, counted.
 */
export const needlesSort = { every: false, made: 0 };
/** The share of the eased stop that is gone, `since` milliseconds after the rest's first frame: 0 to 1. */
export function needlesEaseShare(since: number, ms: number = lookSettings.fraser.needlesEase.ms): number {
  return ms > 0 ? Math.min(1, Math.max(0, since / ms)) : 1;
}
/** A shoot's own number in the eased stop, by its place in the fir's list: from 0 to under 1, scattered over the crown. */
export function needlesEaseRank(shoot: number): number {
  return hash01(shoot, 0, 7577);
}
/**
 * The eased stop's lists (lookSettings.fraser.needlesEase): `levels` holds the makes with the needles whole and
 * `rides` the makes as the fir rides, for `count` shoots. A shoot that is thin needles in the first and a far card
 * in the second stays a far card while its own number is not under `share`. Tells how many wait.
 */
export function easeLevels(levels: Uint8Array, rides: Uint8Array, count: number, share: number): number {
  let wait = 0;
  for (let i = 0; i < count; i += 1) {
    if (levels[i] === LEVEL_THIN && rides[i] === LEVEL_CARD && needlesEaseRank(i) >= share) {
      levels[i] = LEVEL_CARD;
      wait += 1;
    }
  }
  return wait;
}
/**
 * A frame as the word `needlesfar` reads it (lookSettings.fraser.needlesFar): `kept` a film frame or a still, its
 * cap by hand; `rest` the live page's frame of more than one sample, its cap by the page's count; `move` the live
 * page's frame of one sample, the fir as it rides.
 */
export type FarFrame = 'kept' | 'rest' | 'move';
/**
 * `count`: what the word `needlesfar` is told of the page's count; left out by one that keeps no count (the cap is
 * `most` then). `frame`: what the frame is to that word; left out, a resting frame.
 */
export function thinStudyOf(fir: boolean, detail: number, rows: number, count?: FarCount, frame: FarFrame = 'rest'): ThinStudy | null {
  if (!fir || detail < 1) return null;
  const F = lookSettings.fraser;
  const S = F.thinStudy;
  if (lookOn('thinfront')) return rows >= S.rows ? { from: 0, most: S.most, crown: S.crown } : null;
  if (lookOn('thinall')) return { from: F.cardBelowPx, most: S.most, crown: null };
  if (needlesFarOn()) {
    if (rows < F.needlesFar.rows || frame === 'move') return null;
    return { from: 0, most: frame === 'kept' ? F.needlesFar.kept : count ? needlesFarMost(count) : F.needlesFar.most, crown: null };
  }
  return null;
}

/** What the sort may know of the picture: the view, and how deep in the crown a place is. */
export interface TwigView {
  /** The camera's projection times its view, in the tree's own space (16 numbers, columns first). */
  clip: ArrayLike<number>;
  /** How far out in the crown a place is, from 0 at the trunk to 1 at the outline and more outside it. */
  depthOf?: (x: number, y: number, z: number) => number;
}

/**
 * The twigs that are drawn: every grown twig, and beside each the sprays the look settings add to fill the crown.
 * Same layout as a grown tree's twigs (TWIG_FLOATS a twig). The grown twigs come first, in their own order.
 */
export function drawnTwigs(tree: GrownTree, forked = fraserForks()): Float32Array {
  const F = lookSettings.fraser;
  // A limb that forks at its nodes is all its own shoots: no sprays are added beside them.
  const fill = forked ? [] : F.fill;
  const n = tree.twigCount;
  const out = new Float32Array(n * (1 + fill.length) * TWIG_FLOATS);
  out.set(tree.twigs.subarray(0, n * TWIG_FLOATS));
  const RAD = Math.PI / 180;
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const dx = tree.twigs[o + 3]!;
    const dy = tree.twigs[o + 4]!;
    const dz = tree.twigs[o + 5]!;
    // The twig's own side and up, as the stand-in and the twig model have them.
    let sx = dz;
    let sz = -dx;
    const sn = exact.hypot(sx, sz);
    if (sn < 1e-4) { sx = 1; sz = 0; } else { sx /= sn; sz /= sn; }
    const ux = -sz * dy;
    const uy = sz * dx - sx * dz;
    const uz = sx * dy;
    // Limbs differ: the sprays of one patch of the crown (an eighth of the way round, a band of height) are all
    // longer and more upswept, or shorter and flatter, than the next patch's. It breaks the outline as real limbs do.
    const px = tree.twigs[o]!;
    const pz = tree.twigs[o + 2]!;
    const sector = (px > 0 ? 1 : 0) + (pz > 0 ? 2 : 0) + (Math.abs(px) > Math.abs(pz) ? 4 : 0);
    const patch = hash01(sector, Math.floor(tree.twigs[o + 1]! / F.patchHeight), 517);
    const reach = F.patchReach[0] + (F.patchReach[1] - F.patchReach[0]) * patch;
    const sweep = (patch - 0.5) * F.patchLift;
    fill.forEach((f, k) => {
      const wobble = hash01(i, k, 311) - 0.5;
      const turn = (f.turn + wobble * 24) * RAD;
      const lift = (f.lift + sweep + (hash01(i, k, 733) - 0.5) * 16) * RAD;
      const ct = exact.cos(turn) * exact.cos(lift);
      const st = exact.sin(turn) * exact.cos(lift);
      const sl = exact.sin(lift);
      const q = (n + i * fill.length + k) * TWIG_FLOATS;
      // Near the leader the crown is narrow, and its sprays are short with it.
      // Deep inside the crown a fir is bare: a grown twig nearer the trunk than a share of the outline has no sprays beside it.
      const outAt = exact.hypot(tree.twigs[o]!, tree.twigs[o + 2]!);
      // And here and there a patch of the crown is open short of its tips, so the dark inside and its limbs show.
      const outShare = outAt / Math.max(0.08, reachAt(tree, tree.twigs[o + 1]!));
      const bare = outShare < F.bareInside || (patch < F.gapShare && outShare < F.gapInside) || tree.twigs[o + 1]! > F.openTop * tree.height;
      const len = bare ? 0 : tree.twigs[o + 6]! * f.length * reach * Math.min(1, F.fillNarrow[0] + outAt / F.fillNarrow[1]);
      // A spray leaves the grown twig a little way along it, or an earlier spray of the same twig near its end,
      // so that sprays climb one from another toward the tier above.
      const parent = f.on === undefined ? o : (n + i * fill.length + f.on) * TWIG_FLOATS;
      const from = f.on === undefined ? tree.twigs : out;
      const share = f.on === undefined ? 0.25 * hash01(i, k, 91) : 0.7 + 0.25 * hash01(i, k, 91);
      const back = from[parent + 6]! * share;
      out[q] = from[parent]! + from[parent + 3]! * back;
      out[q + 1] = from[parent + 1]! + from[parent + 4]! * back;
      out[q + 2] = from[parent + 2]! + from[parent + 5]! * back;
      out[q + 3] = dx * ct + sx * st + ux * sl;
      out[q + 4] = dy * ct + uy * sl;
      out[q + 5] = dz * ct + sz * st + uz * sl;
      out[q + 6] = len;
    });
  }
  return out;
}

/**
 * Sorts twigs into levels of detail for a camera. `eye` is the camera in the tree's own space,
 * `pxPerMetreAtOne` is how many pixels a metre covers at a distance of one metre. Writes the level of each twig.
 * The size of a needle on screen picks the level: real needles wherever a needle is about a pixel wide or more,
 * a card only below that. With a `view`, a twig outside the picture is not drawn, and a twig with more crown
 * between it and the camera than the look settings say is a card, since nothing of its needles can be seen.
 * The nearest twigs come first, and three caps keep the cost of a close frame in bounds: past each cap a twig steps
 * down one make of needles, and only past the last does it become a card. `detail` is the level's ask, 0 to 1.
 * `added` names the shoots the drawing adds (the look words `twiglet` and `slim`; from which number, to before
 * which). They never stand among the tree's own: those are ranked first and alone, against the caps as they stand,
 * so each holds the very make it holds with no shoot added, at any eye (decision (542), point 4). The added ones
 * are ranked after them against caps of their own (the look settings' fraser.twiglet.caps), none at the full make.
 * With `addedDrawn` false none of them is drawn. `thinFrom` is the needle's breadth in screen dots from which a
 * shoot is thin needles (thinFromPx): the settings' cardBelowPx where nothing is said. `study` is the study of real
 * needles on a large picture (thinStudyOf): where it is given its `from` and its cap stand for the thin make, of
 * the tree's own shoots and of the added ones, and with a `view` a shoot behind more crown than it allows is a card.
 * `lift` is the thin make's cap in a resting frame where no study stands (the look word `restlift`, restLiftMost):
 * the level's own cap where that is more, of the tree's own shoots and of the added ones; the ask is not moved.
 */
export function sortTwigs(twigs: Float32Array, count: number, eye: readonly [number, number, number], pxPerMetreAtOne: number, out: Uint8Array, detail = 1, view?: TwigView, added: readonly [number, number] = [1e9, 1e9], addedDrawn = true, thinFrom: number = lookSettings.fraser.cardBelowPx, study: ThinStudy | null = null, lift: number | null = null, clothed = false): Uint8Array {
  const F = lookSettings.fraser;
  // The level asked (src/scenes/levels.ts, detail from 0 to 1) sheds close twigs: fewer are full, lighter or thin.
  const keep = F.detailLeast + (1 - F.detailLeast) * Math.min(1, Math.max(0, detail));
  // The near needle (the look word `nearneedle`): at High the nearest shoots take their better makes, by its own caps.
  // The near needle at rest (the look word `restneedle`): where the study's needles stand (a frame at rest or a kept
  // one, High's ask) the nearest shoots are lighter by its caps; the full make keeps its cap. A move has no study.
  const R = F.restNeedle;
  const rest = lookOn('restneedle') && study && detail >= 1 ? { full: Math.round(F.fullMost * keep), mid: R.mid, added: [Math.round(F.twiglet.caps[0] * keep), R.added, 0] as const } : null;
  const nearer = lookOn('nearneedle') && detail >= 1 ? nearNeedleCaps() : rest;
  // At Low a shoot rides in no needle make at all (lookSettings.ts, NO NEEDLE MAKE AT LOW;
  // fraser.needleFromDetail): its lighter make's thin dark needles and open bright stem read as a bare stem among
  // the far cards' broad pale needles. The trial word needlelow gives the full and the lighter make back to Low.
  // The trial word nearclothe gives both back to the fir at Medium, their stems clothed (`clothed`, nearClothed).
  const needleRides = detail >= F.needleFromDetail || lookOn('needlelow') || clothed;
  const fullMost = nearer ? nearer.full : needleRides ? Math.round(F.fullMost * keep) : 0;
  const midMost = nearer ? nearer.mid : needleRides ? Math.round(F.midMost * keep) : 0;
  // Under High a shoot rides in no thin make (lookSettings.ts, THE THIN MAKE AT HIGH ALONE; fraser.thinFromDetail):
  // where a picture has one sample a dot, thin needles under a dot wide are cut away and leave the stem bare, where
  // its far card shows it whole.
  const thinRides = detail >= F.thinFromDetail || lookOn('liftlow');
  const thinMost = study ? study.most : Math.max(thinRides ? Math.round(F.thinMost * keep) : 0, lift ?? 0);
  const thinAt = study ? study.from : thinFrom;
  const m = view?.clip;
  const depthOf = view?.depthOf;
  // How much a metre across the picture is in the view's own measure, for the margin a twig's size asks.
  const sx = m ? exact.hypot(m[0]!, m[4]!, m[8]!) : 0;
  const sy = m ? exact.hypot(m[1]!, m[5]!, m[9]!) : 0;
  const near: { i: number; d: number }[] = [];
  const nearAdded: { i: number; d: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    const half = twigs[o + 6]! / 2;
    // A spray with no length (deep inside the crown, where a fir is bare) is not drawn. Nor is an added shoot
    // where none is asked.
    const isAdded = i >= added[0] && i < added[1];
    if (half === 0 || (isAdded && !addedDrawn)) {
      out[i] = LEVEL_NONE;
      continue;
    }
    const px = twigs[o]! + twigs[o + 3]! * half;
    const py = twigs[o + 1]! + twigs[o + 4]! * half;
    const pz = twigs[o + 2]! + twigs[o + 5]! * half;
    if (m) {
      const r = (half * 2 + F.viewMargin) * 1.3;
      const cw = m[3]! * px + m[7]! * py + m[11]! * pz + m[15]!;
      const cx = m[0]! * px + m[4]! * py + m[8]! * pz + m[12]!;
      const cy = m[1]! * px + m[5]! * py + m[9]! * pz + m[13]!;
      if (cw < -r || Math.abs(cx) > Math.max(cw, 0) + r * sx || Math.abs(cy) > Math.max(cw, 0) + r * sy) {
        out[i] = LEVEL_NONE;
        continue;
      }
    }
    const x = px - eye[0];
    const y = py - eye[1];
    const z = pz - eye[2];
    const d = Math.max(0.02, Math.sqrt(x * x + y * y + z * z));
    let level: TwigLevel = twigLevel((F.needleWidth * pxPerMetreAtOne) / d, thinAt);
    if (level !== LEVEL_CARD && depthOf) {
      // Metres of crown between the camera and the twig, from five places on the way.
      let inside = 0;
      for (let k = 1; k <= 5; k += 1) {
        const t = (k - 0.5) / 5;
        if (depthOf(eye[0] + x * t, eye[1] + y * t, eye[2] + z * t) < F.hiddenInside) inside += 1;
      }
      if ((d * inside) / 5 > F.hiddenPast) level = LEVEL_CARD;
      // The study's own measure (the look word thinfront): the crown before the shoot, marched toward the lens.
      // Past the crown and going outward nothing more of it lies ahead.
      if (level !== LEVEL_CARD && study && study.crown !== null) {
        const S = F.thinStudy;
        let before = 0;
        let last = depthOf(px, py, pz);
        for (let s = S.step; s <= S.reach && s < d; s += S.step) {
          const t = s / d;
          const q = depthOf(px - x * t, py - y * t, pz - z * t);
          if (q < F.hiddenInside) {
            before += S.step;
            if (before > study.crown + 1e-9) break;
          } else if (q > last) break;
          last = q;
        }
        if (before > study.crown + 1e-9) level = LEVEL_CARD;
      }
    }
    out[i] = level;
    if (level !== LEVEL_CARD) (isAdded ? nearAdded : near).push({ i, d });
  }
  near.sort((a, b) => a.d - b.d || a.i - b.i);
  let full = 0;
  let mid = 0;
  let thin = 0;
  for (let k = 0; k < near.length; k += 1) {
    const i = near[k]!.i;
    let level = out[i]!;
    if (level === LEVEL_FULL && full >= fullMost) level = LEVEL_MID;
    if (level === LEVEL_MID && full + mid >= midMost) level = LEVEL_THIN;
    if (level === LEVEL_THIN && thin >= thinMost) level = LEVEL_CARD;
    if (level === LEVEL_FULL) full += 1;
    else if (level === LEVEL_MID) mid += 1;
    else if (level === LEVEL_THIN) thin += 1;
    out[i] = level;
  }
  // The added shoots, nearest first, against their own caps: they take no place of the tree's own.
  if (nearAdded.length > 0) {
    const caps = F.twiglet.caps;
    const most = [nearer ? nearer.added[0] : needleRides ? Math.round(caps[0] * keep) : 0, nearer ? nearer.added[1] : needleRides ? Math.round(caps[1] * keep) : 0, study ? study.most : Math.max(thinRides ? Math.round(caps[2] * keep) : 0, lift ?? 0)] as const;
    nearAdded.sort((a, b) => a.d - b.d || a.i - b.i);
    let fullAdded = 0;
    let midAdded = 0;
    let thinAdded = 0;
    for (let k = 0; k < nearAdded.length; k += 1) {
      const i = nearAdded[k]!.i;
      let level = out[i]!;
      if (level === LEVEL_FULL && fullAdded >= most[0]) level = LEVEL_MID;
      if (level === LEVEL_MID && fullAdded + midAdded >= most[1]) level = LEVEL_THIN;
      if (level === LEVEL_THIN && thinAdded >= most[2]) level = LEVEL_CARD;
      if (level === LEVEL_FULL) fullAdded += 1;
      else if (level === LEVEL_MID) midAdded += 1;
      else if (level === LEVEL_THIN) thinAdded += 1;
      out[i] = level;
    }
  }
  return out;
}

export interface FraserTwigs {
  /** The one mesh a scene holds for all the twigs. */
  mesh: THREE.Mesh;
  /** Triangles when every twig is at the far level: the least the twigs ever cost. */
  trianglesFar: number;
  /** Triangles the twigs cost in a picture taken with the word of fraserPicture: every twig that has a length, as a far shoot. */
  trianglesPicture: number;
  /** Triangles of one twig at each level (full, lighter, far card), averaged over the variants. */
  perTwig: [number, number, number];
  /** Triangles of one twig drawn as thin needles, averaged over the variants. */
  perTwigThin: number;
  /** Triangles the study's body adds to one twig drawn as thin needles (lookSettings.fraser.thinStudy.body), averaged over the variants; 0 without the study's words. */
  perTwigBody: number;
  /** Triangles of one of this crown's own shoots at each level (full, lighter, far card), the means over the shoots, each by the model it takes: a crown of single shoots has fewer than the spray models' means say. */
  perShoot: [number, number, number];
  /** The same means for a shoot drawn as thin needles as it rides, and for what the study's body adds to it. */
  perShootThin: number;
  perShootBody: number;
  /** The crown's own shade, for whatever else stands in it (the limbs): how much of each light and of the sky arrives. */
  shade: ShadeTextures;
  setLevel(level: number): void;
  /** The room's fire by name (row 106): while it burns its own lamp is drawn no darker than fraser.fireLeast, and with it out the lamp is out. See ./roomLight.ts. */
  setRoomLight(room: RoomLight): void;
  /** The quality level's ask, from 0 to 1 (src/scenes/levels.ts): less detail keeps fewer close twigs. */
  setDetail(detail: number): void;
  /**
   * Whether a picture of this scene about to be drawn is of a frame the page's live loop marked and not a kept one
   * (liveFrameOf), on the fir alone: by the scene's marks where they stand, else by what the fir read at the
   * frame's first sample. For what is drawn beside the needles and must go with them (the limbs, build.ts).
   */
  live(scene: THREE.Scene): boolean;
  /**
   * Whether a picture of this scene about to be drawn with this camera is the frame's own at the finest rest (the
   * mark `finest`: the needles of that picture are sorted by High's ask whatever the level asks), and not a kept
   * one: by the scene's marks where they stand, else by what the fir read at the frame's first sample, as `live`
   * goes. A mirror's picture never is. For the limbs (build.ts, the word restlimb).
   */
  finest(scene: THREE.Scene, camera: THREE.Camera): boolean;
  /**
   * Whether a picture of this scene about to be drawn with this camera is the frame's own at a rest the page's
   * loop marked (the mark `rest` or `finest`; with the word lowmove a marked move too: lowFrame), not a kept one,
   * at an ask lowLimbed acts at: by the scene's marks where they stand; with none, never at a frame's first
   * sample, and at a later one by what the fir read at the first. A mirror's picture never is. For the limbs
   * (build.ts, the word lowlimb): the fir's stems take their paint in the same pictures.
   */
  lowRest(scene: THREE.Scene, camera: THREE.Camera): boolean;
  /** Where a topper's sleeve begins, in metres over the tree's foot: the twigs that begin on the trunk's line end there. Nothing: they are whole. */
  setTopperFoot(height: number | null): void;
  /** The height the twigs' drawing holds for that: NO_TOPPER while the leader is whole. */
  topperFoot(): number;
  /** Every twig as a far shoot, whatever its distance: for the study that sets a far shoot beside its spray. */
  setAllFar(on: boolean): void;
  /** Draws every twig with its full needles whatever its size in the picture: the truth a far shoot is set beside. */
  setAllNear(on: boolean): void;
  /** Every twig at one make of needles (lighter or thin) whatever its size, or null for the rule: for the study that reads the hand over between two makes. */
  setAllMake(level: typeof LEVEL_MID | typeof LEVEL_THIN | null): void;
  dispose(): void;
}

/** The crown's own shade as two pictures in depth, with the corner and the size in metres of the room they fill. */
export interface ShadeTextures {
  lit: THREE.Data3DTexture;
  sky: THREE.Data3DTexture;
  min: THREE.Vector3;
  size: THREE.Vector3;
}

/** The shade pictures of a crown. Left out, a single box that shades nothing. */
export function shadeTextures(shade?: CrownShade): ShadeTextures {
  const s: CrownShade = shade ?? { min: [0, 0, 0], cell: 1, nx: 1, ny: 1, nz: 1, sky: new Uint8Array([255]), lit: new Uint8Array([255, 255, 255, 255]) };
  const lit = new THREE.Data3DTexture(s.lit, s.nx, s.ny, s.nz);
  lit.format = THREE.RGBAFormat;
  const sky = new THREE.Data3DTexture(s.sky, s.nx, s.ny, s.nz);
  sky.format = THREE.RedFormat;
  for (const t of [lit, sky]) {
    t.type = THREE.UnsignedByteType;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
  }
  return { lit, sky, min: new THREE.Vector3(s.min[0], s.min[1], s.min[2]), size: new THREE.Vector3(s.nx * s.cell, s.ny * s.cell, s.nz * s.cell) };
}

/** The light a needle is drawn in: a sky above and below, and four lights with their places. */
export type NeedleLight = (typeof lookSettings.roomLight)[keyof typeof lookSettings.roomLight];

/** The crown's shade of each tree whose real needles were built last, for what else lies in that crown. */
const SHADES = new WeakMap<GrownTree, ShadeTextures>();

/**
 * The crown's shade as worked out last for a grown tree, kept with that tree (decision (187), point 3): its
 * numbers, and what they were worked out from, the twigs that cast it, the lights' places and the shade's rule.
 * Held by the tree itself, so it goes when the tree goes.
 */
const KEPT_SHADES = new WeakMap<GrownTree, { twigs: Float32Array; lights: readonly number[]; rule: string; shade: CrownShade }>();

/**
 * The shade of a tree's crown from the twigs that cast it and the lights' places: the kept one when it was worked
 * out from the very same twigs, lights and rule, to the byte and the number, and a fresh one otherwise, which is
 * then the one kept. So a tree drawn again (another trim, a topper put on, the same size asked once more) does not
 * walk its crown again, and what is drawn is the same to the byte (tests/look-fraser.test.ts).
 */
function shadeKept(tree: GrownTree, twigs: Float32Array, lights: readonly (readonly [number, number, number])[]): CrownShade {
  const places = lights.flatMap((at) => [at[0], at[1], at[2]]);
  const rule = JSON.stringify(lookSettings.fraser.shade);
  const kept = KEPT_SHADES.get(tree);
  if (kept && kept.rule === rule && kept.lights.length === places.length && kept.lights.every((v, i) => Object.is(v, places[i])) && kept.twigs.length === twigs.length) {
    let same = true;
    for (let i = 0; i < twigs.length && same; i += 1) same = Object.is(kept.twigs[i], twigs[i]);
    if (same) return kept.shade;
  }
  const shade = crownShade(twigs, lights);
  KEPT_SHADES.set(tree, { twigs: twigs.slice(), lights: places, rule, shade });
  return shade;
}

/** The shade of a tree's crown as its real needles drew it, or nothing when they were never built: the strand's wire reads it. */
export function shadeOf(tree: GrownTree): ShadeTextures | undefined {
  return SHADES.get(tree);
}

/**
 * The lowest place a topper's sleeve may begin on the real fir, in metres over the tree's foot: the height of the
 * strand's last turn, the top whorl and the lay's share of the leader over it, and over that what the wire and its
 * last bulb need.
 */
export function sleeveFoot(tree: Pick<GrownTree, 'height' | 'highest'>): number {
  return tree.highest + (tree.height - tree.highest) * layTop() + lookSettings.lights.lay.seat;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * The tuft under a topper (the look word `tuft`; the settings tell its parts): the twigs the drawing adds about
 * the leader between the top whorl and the sleeve's foot. Same layout as a grown tree's twigs. First the shoots the
 * whorl gains, whole; from the twig `bare` on, the shoots in the leader's skin and the ring under the foot, which
 * are needles with no stem; from the twig `again` on, the grown twigs laid again in their places. `tips` are the
 * twigs that end a shoot of the whorl. They are the drawing's alone: the tree as grown does not hold them.
 */
export function tuftTwigs(tree: GrownTree): { twigs: Float32Array; bare: number; again: number; tips: number[] } {
  const S = lookSettings.fraser.tuft;
  const RAD = Math.PI / 180;
  const foot = sleeveFoot(tree);
  const from = tree.highest;
  const skin = (y: number): number => tree.limbs[6]! + (tree.limbs[7]! - tree.limbs[6]!) * (y / tree.height);
  // How much the leader narrows a metre: a shoot in its skin runs up it and in with it.
  const narrows = (tree.limbs[6]! - tree.limbs[7]!) / tree.height;
  const out: number[] = [];
  const tips: number[] = [];
  const lay = (x: number, y: number, z: number, dx: number, dy: number, dz: number, length: number): void => {
    const l = exact.hypot(dx, dy, dz);
    out.push(x, y, z, dx / l, dy / l, dz / l, length);
  };
  // The whorl's own shoots: the limbs that leave the trunk from the top whorl up, each by the way it points.
  const ways: number[] = [];
  let whorlLong = 0;
  for (let i = 1; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    const ax = tree.limbs[o]!;
    const ay = tree.limbs[o + 1]!;
    const az = tree.limbs[o + 2]!;
    if (ay < from - 1e-6 || exact.hypot(ax, az) > tree.limbs[6]! + 1e-6) continue;
    const dx = tree.limbs[o + 3]! - ax;
    const dz = tree.limbs[o + 5]! - az;
    if (dx * dx + dz * dz < 1e-10) continue;
    ways.push(exact.atan2(dz, dx));
    // A limb's pieces lie end to end: its length is told to the end of the last of them.
    let j = i;
    let length = exact.hypot(dx, tree.limbs[o + 4]! - ay, dz);
    while (j + 1 < tree.limbCount && tree.limbs[(j + 1) * LIMB_FLOATS] === tree.limbs[j * LIMB_FLOATS + 3] && tree.limbs[(j + 1) * LIMB_FLOATS + 1] === tree.limbs[j * LIMB_FLOATS + 4] && tree.limbs[(j + 1) * LIMB_FLOATS + 2] === tree.limbs[j * LIMB_FLOATS + 5]) {
      j += 1;
      const q = j * LIMB_FLOATS;
      length += exact.hypot(tree.limbs[q + 3]! - tree.limbs[q]!, tree.limbs[q + 4]! - tree.limbs[q + 1]!, tree.limbs[q + 5]! - tree.limbs[q + 2]!);
    }
    whorlLong = Math.max(whorlLong, length);
  }
  // The shoots the whorl gains: each where the widest gap between its neighbours is, the higher ones shorter and
  // steeper, the outer half of each turned up a little. None is longer than the whorl's own, and none ends over the foot.
  for (let j = 0; j < S.whorl.count && whorlLong > 0; j += 1) {
    ways.sort((p, q) => p - q);
    let a = j * GOLDEN;
    let widest = -1;
    for (let w = 0; w < ways.length; w += 1) {
      const next = w + 1 < ways.length ? ways[w + 1]! : ways[0]! + Math.PI * 2;
      if (next - ways[w]! > widest) {
        widest = next - ways[w]!;
        a = ways[w]! + widest / 2;
      }
    }
    ways.push(a > Math.PI ? a - Math.PI * 2 : a);
    const high = S.whorl.count > 1 ? j / (S.whorl.count - 1) : 0;
    const y = from + (foot - from) * S.whorl.upTo * high;
    const rise = (S.whorl.rise[0] + (S.whorl.rise[1] - S.whorl.rise[0]) * high) * RAD;
    const turned = Math.min(rise + S.whorl.turn * RAD, 88 * RAD);
    let long = whorlLong * (S.whorl.long[1] + (S.whorl.long[0] - S.whorl.long[1]) * high);
    // Its tip stays under the foot by the ring's own measure.
    const rises = 0.55 * exact.sin(rise) + 0.45 * exact.sin(turned);
    long = Math.min(long, (foot - S.seat.under - y) / rises);
    const r = Math.max(0, skin(y) - S.leader.sunk);
    const cx = exact.cos(a);
    const cz = exact.sin(a);
    lay(cx * r, y, cz * r, cx * exact.cos(rise), exact.sin(rise), cz * exact.cos(rise), long * 0.55);
    const reach = r + long * 0.55 * exact.cos(rise);
    tips.push(out.length / TWIG_FLOATS);
    lay(cx * reach, y + long * 0.55 * exact.sin(rise), cz * reach, cx * exact.cos(turned), exact.sin(turned), cz * exact.cos(turned), long * 0.45);
  }
  // What follows is needles only.
  const bare = out.length / TWIG_FLOATS;
  // The leader's clothing: short shoots in its skin, one over the next, each turned on round it.
  let k = 0;
  for (let y = from; y < foot - S.leader.long * 0.3; y += S.leader.every, k += 1) {
    const a = k * GOLDEN;
    const r = Math.max(0, skin(y) - S.leader.sunk);
    lay(exact.cos(a) * r, y, exact.sin(a) * r, -exact.cos(a) * narrows, 1, -exact.sin(a) * narrows, S.leader.long);
  }
  // The ring under the sleeve's foot: short shoots that stand out from the leader, each begun a little lower.
  const lean = S.seat.lean * RAD;
  for (let j = 0; j < S.seat.count; j += 1) {
    const a = 0.7 + j * GOLDEN;
    const y = foot - S.seat.under - S.seat.step * j;
    const r = Math.max(0, skin(y) - S.leader.sunk);
    lay(exact.cos(a) * r, y, exact.sin(a) * r, exact.cos(a) * exact.sin(lean), exact.cos(lean), exact.sin(a) * exact.sin(lean), S.seat.long);
  }
  // The twigs of the whorl's shoots laid again in their places, the gained ones and the grown ones.
  const first = out.length / TWIG_FLOATS;
  for (let t = 0; t < S.again; t += 1) {
    for (let f = 0; f < bare * TWIG_FLOATS; f += 1) out.push(out[f]!);
    for (let i = 0; i < tree.twigCount; i += 1) {
      const o = i * TWIG_FLOATS;
      const x = tree.twigs[o]!;
      const z = tree.twigs[o + 2]!;
      if (tree.twigs[o + 1]! < from - 1e-6 || x * x + z * z < 1e-6 || tree.twigs[o + 6]! === 0) continue;
      for (let f = 0; f < TWIG_FLOATS; f += 1) out.push(tree.twigs[o + f]!);
    }
  }
  return { twigs: new Float32Array(out), bare, again: first, tips };
}

/**
 * The small shoots the drawing adds on the grown shoots (the look word `twiglet`, a trial; the look settings'
 * fraser.twiglet). A list of the drawing's own, TWIG_FLOATS a shoot, in the order of the grown shoots: nothing
 * but the needles' drawing reads it, so no hang place, lamp, ball or bead rests on it. Each shoot's numbers come
 * from the grown shoot's own place in its list, so the growth's own stream is not drawn on.
 */
export function addedShoots(tree: GrownTree): Float32Array {
  const A = lookSettings.fraser.twiglet;
  const RAD = Math.PI / 180;
  const n = tree.twigCount;
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const length = tree.twigs[o + 6]!;
    if (length < A.from) continue;
    const count = Math.min(A.most, Math.floor((length - A.clear) / A.step));
    if (count < 1) continue;
    const dx = tree.twigs[o + 3]!;
    const dy = tree.twigs[o + 4]!;
    const dz = tree.twigs[o + 5]!;
    // The shoot's own side and up, as drawnTwigs has them.
    let sx = dz;
    let sz = -dx;
    const sn = exact.hypot(sx, sz);
    if (sn < 1e-4) { sx = 1; sz = 0; } else { sx /= sn; sz /= sn; }
    const ux = -sz * dy;
    const uy = sz * dx - sx * dz;
    const uz = sx * dy;
    const first = hash01(i, 0, 1193) < 0.5 ? 1 : -1;
    for (let k = 0; k < count; k += 1) {
      const along = count === 1 ? 0.5 : k / (count - 1);
      const long = length * (A.long[0] + (A.long[1] - A.long[0]) * along) * (0.85 + 0.3 * hash01(i, k, 1201));
      if (long < A.least) continue;
      const at = A.clear + A.step * (k + 0.2 + 0.6 * hash01(i, k, 1213));
      const lean = (A.lean + (hash01(i, k, 1217) - 0.5) * 2 * A.leanWide) * RAD;
      const roll = (A.roll + (hash01(i, k, 1223) - 0.5) * 2 * A.rollWide) * RAD;
      const side = (k % 2 === 0 ? first : -first) * exact.cos(roll) * exact.sin(lean);
      // The frame's third way points down on a level shoot (its y is never above 0): up is against it.
      const up = -exact.sin(roll) * exact.sin(lean);
      const on = exact.cos(lean);
      out.push(
        tree.twigs[o]! + dx * at, tree.twigs[o + 1]! + dy * at, tree.twigs[o + 2]! + dz * at,
        dx * on + sx * side + ux * up, dy * on + uy * up, dz * on + sz * side + uz * up,
        long,
      );
    }
  }
  return new Float32Array(out);
}

/** Whether a level of this detail draws the look word `slim`: Medium and High do, Low does not (decision (541), point 2). */
export function slimAt(detail: number): boolean {
  return detail >= lookSettings.fraser.slim.offBelow;
}

/**
 * The look word `bold`: by how many sizes a far shoot's pictures are read smaller on a canvas of this many rows
 * (lookSettings.fraser.boldTrial). 0 at a laptop's 900 rows and at the phone's 1,055; 0.75 at 1,800; 1.01 at 2,160.
 */
export function boldAt(rows: number): number {
  const B = lookSettings.fraser.boldTrial;
  return Math.min(B.most, Math.max(0, exact.log(Math.max(rows, 1) / B.rows) / Math.LN2 - B.free));
}

/** Every twig of a grown Fraser fir, as real needles. */
export function buildFraserTwigs(tree: GrownTree, seed: number, light: NeedleLight = lookSettings.roomLight.living, forked = fraserForks()): FraserTwigs {
  const grown = drawnTwigs(tree, forked);
  // The look word `tuft`, a trial: the tuft under a topper, twigs of the drawing's own after the grown ones.
  const tuft = forked && lookOn('tuft') ? tuftTwigs(tree) : undefined;
  // The look word `twiglet`, a trial: small shoots of the drawing's own, after the grown ones and before a tuft's.
  // The look word `slim` draws them too: it is the whole third make, the tufts and the long shoots' shorter needles.
  const more = forked && (lookOn('twiglet') || lookOn('slim')) ? addedShoots(tree) : undefined;
  const moreLength = more ? more.length : 0;
  const twigs = tuft || more ? new Float32Array(grown.length + moreLength + (tuft ? tuft.twigs.length : 0)) : grown;
  if (twigs !== grown) {
    twigs.set(grown);
    if (more) twigs.set(more, grown.length);
    if (tuft) twigs.set(tuft.twigs, grown.length + moreLength);
  }
  const addedOf: readonly [number, number] = more ? [grown.length / TWIG_FLOATS, (grown.length + moreLength) / TWIG_FLOATS] : [1e9, 1e9];
  const grownCount = (grown.length + moreLength) / TWIG_FLOATS;
  const tips = limbTips(tree, twigs);
  if (tuft) for (const t of tuft.tips) tips[grownCount + t] = 1;
  const U = lookSettings.fraser.tuft;
  const tuftOf: readonly [number, number, number, number, number] = tuft ? [grownCount, grownCount + tuft.bare, grownCount + tuft.again, U.clear, U.over] : [1e9, 1e9, 1e9, 0, 0];
  const T = lookSettings.fraser.limbForks.thinTop;
  const thin: readonly [number, number, number, number, number] = forked ? [T.from * tree.height, T.to * tree.height, T.share, T.leader, T.leaderKeeps] : [1e9, 2e9, 1, 1, 1];
  // The look word `whorl`, a trial: the shoots of the top carry their needles all round (TopOrder in grow.ts).
  const O = lookSettings.fraser.limbForks.topOrder;
  const round: readonly [number, number] = forked && lookOn('whorl') ? [O.round[0]! * tree.height, O.round[1]! * tree.height] : [1e9, 2e9];
  // The look word `shoot`, a trial: a twig's stem is young wood where the limbs' wood is (the bark's youngWood, between the same two heights).
  const Y = lookSettings.fraser.limbForks.youngWood;
  const young: readonly [number, number] = forked && lookOn('shoot') ? [tree.highest - Y[0]!, tree.highest + Y[1]!] : [1e9, 2e9];
  const built = buildTwigs(twigs, (x, y, z) => exact.hypot(x, z) / Math.max(0.08, reachAt(tree, y)), seed, light, true, tips, forked ? -Infinity : (lookSettings.fraser.growth.shootsAbove ?? 2) * tree.height, thin, poolOf(tree), round, young, tuftOf, undefined, tree, true, addedOf, lookOn('slim'));
  SHADES.set(tree, built.shade);
  return built;
}

/** Whether a room's greens take the finer cut (the look word `finecut`, a trial, off and outside all). */
export const greensFineCut = (): boolean => lookOn('finecut');

/**
 * The far card of a room's greens with the look word `finecut` (lookSettings.fraser.fineCut): how many of the eight
 * pixels about a pixel must be kept on the same card for it to stay, and the upright card's two edges across (the
 * flat card runs from -1 to 1). `lone` false, or the word's count at 0: nothing is defined.
 */
export const fineCutDefines = (lone = greensFineCut()): Record<string, string> => {
  const C = lookSettings.fraser.card;
  const least = lookSettings.fraser.fineCut.least;
  if (!lone || least <= 0) return {};
  return { CARD_LONE: least.toFixed(1), CARD_LONE_UPRIGHT: `${(-C.under).toFixed(4)}, ${C.over.toFixed(4)}` };
};

/** Whether a room's greens are combed where their caller does not say (the look word `greencomb`, a trial). */
export const greensCombed = (): boolean => lookOn('greencomb');

/**
 * Greens of a room from the fir's own shoot (a bough on a mantel, a garland of fir): every shoot of the list is one
 * shoot alone with the tree's own needles, stem, far card and rule of light, so that a room has one foliage.
 * `shoots` is a plain list (TWIG_FLOATS a shoot: its foot, its way at unit length, its length in metres) in the
 * tree's own frame, and the mesh goes where the tree's meshes go: `light` holds its lamps in that frame. The shoots
 * shade nothing of each other. `pool` is the strand's bulbs where they should light the greens (poolOf of the
 * tree); left out, no bulb does. The models and the far card's pictures are the tree's own (the look settings'
 * model seed), so the pictures are worked out once for both. With the Fraser fir switched off it hands nothing,
 * and the room keeps its stand-in.
 * `lightOf` holds one number a shoot, from 0 to 1, in the order of `shoots` (row 122): the share of its light that
 * shoot is drawn in, all of it alike (the lamps, the sky, the bulbs), at every make, needles and far card. A room
 * hands it for shoots that hang in a shade the door knows nothing of. Left out, or 1 for a shoot, the shoot is
 * drawn as it always was, to the pixel. It rides in the shoot's own record: no draw and no picture more.
 * `combed` (decision (293)): the look word `comb` was drawn and judged for the fir, not for a room's greens, so
 * these shoots keep the far shoot's kept picture with the word on unless the caller asks for the combed one. With
 * comb on, the page then holds two pictures of the far shoot, the fir's and the greens'.
 * The look word `greencomb` (a trial, off: decision (667), point 5) asks the combed one where the caller says
 * nothing: the greens then take the combed picture and its plain cut at a share of their own, and keep their
 * tone (lookSettings.fraser.greenComb). With the word off, a caller that says nothing has the kept picture.
 * `lone`: the finer cut of the far card (the look word `finecut`, a trial, off: decision (707), point 4); a caller
 * that says nothing has it with the word and not without.
 */
export function buildFirShoots(shoots: Float32Array, light: NeedleLight = lookSettings.roomLight.living, pool: TreePool = emptyPool(), lightOf?: Float32Array, combed = greensCombed(), lone = greensFineCut()): FraserTwigs | null {
  if (!lookSettings.fraser.real) return null;
  return buildTwigs(shoots, () => 1, lookSettings.fraser.modelSeed, light, false, undefined, fraserForks() ? -Infinity : -1e9, undefined, pool, undefined, undefined, undefined, lightOf, undefined, combed, undefined, undefined, combed, lone);
}

/**
 * Which drawn twigs stand at the tip of a limb, and so carry buds: a grown twig with no other grown twig starting
 * a little farther out from the trunk close by. The sprays added beside it carry none.
 * The rule asks only whether one such twig is there, within tipWithin of the twig's foot. So the twigs' feet are
 * sorted into cells a little wider than that reach, and a twig is held against those of its own cell and of the
 * cells round it alone: the list is the same to the byte as with every twig held against every other
 * (tests/look-fraser.test.ts holds that loop as its measure), at a small share of the time (decision (187)).
 */
export function limbTips(tree: GrownTree, twigs: Float32Array): Uint8Array {
  const F = lookSettings.fraser;
  const n = tree.twigCount;
  const tips = new Uint8Array(twigs.length / TWIG_FLOATS);
  if (n === 0) return tips;
  const within = F.tipWithin * F.tipWithin;
  // A little wider than the reach, so that two feet nearer than the reach are never more than one cell apart,
  // however the division rounds.
  const cell = F.tipWithin * 1.0001;
  let x0 = Infinity;
  let y0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let z1 = -Infinity;
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    x0 = Math.min(x0, twigs[o]!);
    x1 = Math.max(x1, twigs[o]!);
    y0 = Math.min(y0, twigs[o + 1]!);
    y1 = Math.max(y1, twigs[o + 1]!);
    z0 = Math.min(z0, twigs[o + 2]!);
    z1 = Math.max(z1, twigs[o + 2]!);
  }
  const nx = Math.floor((x1 - x0) / cell) + 1;
  const ny = Math.floor((y1 - y0) / cell) + 1;
  const nz = Math.floor((z1 - z0) / cell) + 1;
  // The twigs by cell: how many stand in each, then where each cell's twigs begin in one list.
  const cellOf = new Int32Array(n);
  const begin = new Int32Array(nx * ny * nz + 1);
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const c = (Math.floor((twigs[o + 1]! - y0) / cell) * nz + Math.floor((twigs[o + 2]! - z0) / cell)) * nx + Math.floor((twigs[o]! - x0) / cell);
    cellOf[i] = c;
    begin[c + 1] = begin[c + 1]! + 1;
  }
  for (let c = 0; c < nx * ny * nz; c += 1) begin[c + 1] = begin[c + 1]! + begin[c]!;
  const list = new Int32Array(n);
  const filled = begin.slice(0, nx * ny * nz);
  for (let i = 0; i < n; i += 1) {
    const c = cellOf[i]!;
    list[filled[c]!] = i;
    filled[c] = filled[c]! + 1;
  }
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const x = twigs[o]!;
    const y = twigs[o + 1]!;
    const z = twigs[o + 2]!;
    const r = exact.hypot(x, z) || 1;
    const c = cellOf[i]!;
    const cx = c % nx;
    const cz = Math.floor(c / nx) % nz;
    const cy = Math.floor(c / (nx * nz));
    let last = 1;
    for (let ay = Math.max(0, cy - 1); ay <= Math.min(ny - 1, cy + 1) && last === 1; ay += 1) {
      for (let az = Math.max(0, cz - 1); az <= Math.min(nz - 1, cz + 1) && last === 1; az += 1) {
        for (let ax = Math.max(0, cx - 1); ax <= Math.min(nx - 1, cx + 1) && last === 1; ax += 1) {
          const at = (ay * nz + az) * nx + ax;
          for (let k = begin[at]!; k < begin[at + 1]! && last === 1; k += 1) {
            const j = list[k]!;
            if (j === i) continue;
            const q = j * TWIG_FLOATS;
            const dx = twigs[q]! - x;
            const dy = twigs[q + 1]! - y;
            const dz = twigs[q + 2]! - z;
            if (dx * dx + dy * dy + dz * dz < within && (dx * x + dz * z) / r > F.tipAhead) last = 0;
          }
        }
      }
    }
    tips[i] = last;
  }
  return tips;
}

/**
 * Twigs from a plain list (TWIG_FLOATS a twig), as real needles. `depthOf` says how far out in the crown a place is,
 * from 0 at the trunk to 1 at the outside; `light` is the light they stand in; `crown` is false for twigs that are
 * not a tree's crown about the y axis (a spray alone), which then shade nothing of each other and hide nothing of
 * each other. `tips` says which twigs carry buds; left out, every twig does. `tuft` tells the twigs of a tuft
 * under a topper, which stand last in the list (tuftTwigs): the number of the first, of the first that is needles
 * with no stem, of the first that is another twig laid again, and the two measures of a sleeve's room. `lightOf`
 * holds, by twig, the share of its light a twig is drawn in (see buildFirShoots); left out, every twig is drawn whole.
 * `shadeFor` is the grown tree whose crown these twigs are: its shade is kept with it (shadeKept); left out, the
 * shade is worked out here each time.
 * `combed` false keeps the far shoot's kept picture and cut with the look word `comb` on (see buildFirShoots).
 * `slim` true gives the long shoots shorter needles (the look word `slim`): the tree's own twigs alone ask it, for
 * the word was drawn and judged for the fir; a room's greens and the study's shoots stay to the pixel with the word
 * on (decision (535), point 3, as (293) did for comb).
 * `greens` true tells a room's greens that are combed: the comb's cut at their own share and their own tone
 * (lookSettings.fraser.greenComb), not the fir's; nor the words glint and facet, which are a lamp's near light on
 * the fir. Of a green's material only the picture and the cut move.
 * `lone` true gives a room's greens the finer cut of the far card (the look word `finecut`, fineCutDefines).
 */
export function buildTwigs(twigs: Float32Array, depthOf: (x: number, y: number, z: number) => number, seed: number, light: NeedleLight, crown = true, tips?: Uint8Array, plainAbove = Infinity, thin: readonly [number, number, number, number, number?] = [1e9, 2e9, 1, 1, 1], pool: TreePool = emptyPool(), roundTop: readonly [number, number] = [1e9, 2e9], young: readonly [number, number] = [1e9, 2e9], tuft: readonly [number, number, number, number, number] = [1e9, 1e9, 1e9, 0, 0], lightOf?: Float32Array, shadeFor?: GrownTree, combed = true, added: readonly [number, number] = [1e9, 1e9], slim = false, greens = false, lone = false): FraserTwigs {
  const F = lookSettings.fraser;
  // The spray models first, then the models of one shoot alone.
  const models = F.variants + F.plainVariants;
  const room = light;
  // Every twig one shoot alone: the tree forks at its nodes, and its far shoots take that look's needles and stem.
  const forkedLook = plainAbove === -Infinity;
  const count = twigs.length / TWIG_FLOATS;
  const rows = Math.max(1, Math.ceil(count / ROW));
  // The crown's own shade, from these twigs and this light. Twigs that are not a crown shade nothing.
  // A tuft under a topper casts none: it comes and goes with the topper, and the crown's shade is made once.
  const grownCount = Math.min(count, tuft[0]);
  // The small shoots the drawing adds (the look word `twiglet`) cast none either: the shade stays the grown crown's.
  const castCount = Math.min(grownCount, added[0]);
  const casting = castCount < count ? twigs.subarray(0, castCount * TWIG_FLOATS) : twigs;
  const places = light.lights.map((l) => l.at);
  // A grown tree's crown keeps its shade with the tree (shadeKept); twigs of no tree have theirs worked out here.
  const shadow = crown ? (shadeFor ? shadeKept(shadeFor, casting, places) : crownShade(casting, places)) : undefined;
  const data = new Float32Array(ROW * 4 * rows * 4);
  const variantOf = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    const x = twigs[o]!;
    const y = twigs[o + 1]!;
    const z = twigs[o + 2]!;
    const depth = Math.min(1, depthOf(x, y, z));
    data.set([x, y, z, twigs[o + 6]!, twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!, exact.pow(depth, 1.6) + (!tips || tips[i] === 1 ? 2 : 0)], i * 16);
    if (shadow) {
      const len = twigs[o + 6]!;
      const at = (t: number) => shadeAt(shadow, x + twigs[o + 3]! * len * t, y + twigs[o + 4]! * len * t, z + twigs[o + 5]! * len * t);
      // The boxes give a soft shade that falls off evenly into the crown. A real crown is sharper: a shoot most of
      // a lamp reaches stands in its light whole, and one little of it reaches stands in the dark, so the tips of
      // a tier are lit over the dark gap under them. Between the two shares the light rises smoothly.
      const lit = at(0.6).lit;
      const H = F.shade.hard;
      if (H[1] > H[0]) {
        for (let l = 0; l < 4; l += 1) {
          const t = Math.min(1, Math.max(0, (lit[l]! - H[0]) / (H[1] - H[0])));
          lit[l] = t * t * (3 - 2 * t);
        }
      }
      data.set(lit, i * 16 + 8);
      // How many metres of crown lie between this twig and the outline at its height.
      const fromTrunk = exact.hypot(x, z);
      const inside = depth > 1e-6 ? Math.max(0, fromTrunk / depth - fromTrunk) : 0;
      data.set([at(0.1).sky, at(1).sky, inside, 0], i * 16 + 12);
    } else data.set([1, 1, 1, 1, 1, 1, 0, 0], i * 16 + 8);
    // The light a room draws this shoot in, from 0 to 1 (buildFirShoots): the record holds the share taken, so that
    // a shoot nothing is said of holds 0, as every twig of the tree does.
    if (lightOf && i < lightOf.length) data[i * 16 + 15] = 1 - Math.min(1, Math.max(0, lightOf[i]!));
    // Above `plainAbove` a twig is one shoot alone, as the open top of a fir has them.
    // A twig after the added shoots (a topper's tuft) takes the variant it has without them.
    const no = i >= added[1] ? i - (added[1] - added[0]) : i;
    variantOf[i] = y > plainAbove && F.plainVariants > 0 ? F.variants + (mix32(no + 1) % F.plainVariants) : mix32(no + 1) % F.variants;
  }
  const twigTex = new THREE.DataTexture(data, ROW * 4, rows, THREE.RGBAFormat, THREE.FloatType);
  twigTex.needsUpdate = true;
  const shade = shadeTextures(shadow);

  // The far shoot's picture, with its smaller sizes worked out here so they are the same on every machine.
  // The look word grain (decision (361)) was drawn and judged for the fir, not for a room's greens: like the word
  // comb (decision (293)), it is not read for the shoots of a caller that keeps the kept picture.
  // A room's combed greens keep their tone: the grain's deepening was drawn and judged for the fir (greenComb).
  const grained = combed && lookOn('grain') && (!greens || lookSettings.fraser.greenComb.grain);
  const picture = shootPicture(seed, combed);
  const shootTex = new THREE.DataTexture(picture[0]!.data, picture[0]!.width, picture[0]!.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  shootTex.mipmaps = picture.map((l) => ({ data: l.data, width: l.width, height: l.height })) as unknown as typeof shootTex.mipmaps;
  shootTex.generateMipmaps = false;
  shootTex.minFilter = THREE.LinearMipmapLinearFilter;
  shootTex.magFilter = THREE.LinearFilter;
  shootTex.unpackAlignment = 1;
  shootTex.needsUpdate = true;
  const leanPicture = shootLean(seed, combed);
  const leanTex = new THREE.DataTexture(leanPicture[0]!.data, leanPicture[0]!.width, leanPicture[0]!.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  leanTex.mipmaps = leanPicture.map((l) => ({ data: l.data, width: l.width, height: l.height })) as unknown as typeof leanTex.mipmaps;
  leanTex.generateMipmaps = false;
  leanTex.minFilter = THREE.LinearMipmapLinearFilter;
  leanTex.magFilter = THREE.LinearFilter;
  leanTex.unpackAlignment = 1;
  leanTex.needsUpdate = true;

  // The forked tree's green is deeper and cooler than the even growth's, and its pale a soft grey green.
  const tint = forkedLook ? v3(F.limbForks.tint) : new THREE.Vector3(1, 1, 1);
  const twigTint = lookOn('twigbrown') ? v3(twigTintOf()) : new THREE.Vector3(1, 1, 1);
  const shared = {
    tTwigs: { value: twigTex },
    uModelLength: { value: F.shootLength },
    uKeepNeedles: { value: forkedLook ? F.limbForks.needles : 0 },
    uThin: { value: new THREE.Vector4(thin[0], thin[1], thin[2], thin[3]) },
    uLeaderKeeps: { value: thin[4] ?? 1 },
    uRoundTop: { value: new THREE.Vector2(roundTop[0], roundTop[1]) },
    uTuft: { value: new THREE.Vector3(tuft[0], tuft[1], tuft[2]) },
    uTuftRoom: { value: new THREE.Vector2(tuft[3], tuft[4]) },
    // No topper: the leader's twigs are whole.
    uTopperFoot: { value: NO_TOPPER },
    // The look word slim: 1 where the level draws it. Read by the text only with the word (LONG_SLIM).
    uSlim: { value: 1 },
    // The added shoots' place in the list. Read by the text only where shoots are added (ADDED_SHOOTS).
    uAdded: { value: new THREE.Vector2(added[0], added[1]) },
    uLeaderOver: { value: F.limbForks.thinTop.leaderOver },
    uCardStem: { value: grained ? v3(F.grainTrial.stem) : lookOn('midrib') ? v3(F.midrib.stem) : forkedLook ? v3(F.limbForks.stem) : v3(F.colour.stem).multiplyScalar(0.9) },
    uYoungStem: { value: new THREE.Vector2(young[0], young[1]) },
    uYoungWood: { value: v3(F.bark.youngWood) },
    uTop: { value: v3(F.colour.top).multiply(tint) },
    uTopYoung: { value: v3(F.colour.topYoung).multiply(tint) },
    uUnder: { value: v3(F.colour.under).multiply(tint) },
    uBand: { value: forkedLook ? v3(F.limbForks.pale) : v3(F.colour.band) },
    uThrough: { value: v3(F.colour.through).multiply(tint) },
    // The look word `twigbrown`, a trial: the stem's two colours take M1's hue (lookSettings.fraser.twigBrown).
    uStem: { value: (grained ? between(F.colour.stem, F.grainTrial.stem, F.grainTrial.near) : v3(F.colour.stem)).multiply(twigTint) },
    uStemDark: { value: (grained ? between(F.colour.stemDark, F.grainTrial.stem, F.grainTrial.near) : v3(F.colour.stemDark)).multiply(twigTint) },
    uBud: { value: v3(lookOn('quietbud') ? F.quietBud.colour : lookOn('needle') ? F.needleMake.bud.colour : lookOn('shoot') ? F.shootMake.budColour : F.colour.bud) },
    uGloss: { value: new THREE.Vector4(F.stripe, F.stripePower, F.gloss, F.glossPower) },
    uThroughShare: { value: F.throughShare },
    uInner: { value: new THREE.Vector2(F.innerShade, F.innerLit) },
    uSheen: { value: new THREE.Vector3(F.sheen.light, F.sheen.sky, F.sheen.low) },
    uDeep: { value: new THREE.Vector3(F.deepShade.least, F.deepShade.from, F.deepShade.to) },
    uSilverOut: { value: new THREE.Vector2(F.silver.out[0], F.silver.out[1]) },
    uSilverTo: { value: new THREE.Vector2(F.silver.toward[0], F.silver.toward[1]) },
    uSilverEnd: { value: forkedLook ? new THREE.Vector2(F.limbForks.silverEnd[0], F.limbForks.silverEnd[1]) : new THREE.Vector2(0.5, 1) },
    uSilverFew: { value: new THREE.Vector3(forkedLook ? F.limbForks.silverFew : F.silver.few, forkedLook ? F.limbForks.silverLeast : F.silver.least, F.silver.foot) },
    uSilver: { value: new THREE.Vector3(F.silver.share * (forkedLook ? F.limbForks.silver : 1), exact.sin((F.silver.turn * Math.PI) / 180), exact.cos((F.silver.turn * Math.PI) / 180)) },
    uEdgeOn: { value: F.edgeOn },
    uCrown: { value: crown ? new THREE.Vector2(F.crownShade, F.twigShade) : new THREE.Vector2(0, 0) },
    uLevel: { value: 1 },
    uCard: { value: new THREE.Vector4(cardShine()[0], cardShine()[1], F.card.picture.sharper, lookOn('midrib') ? F.midrib.line : forkedLook ? F.limbForks.stemShows : F.card.line) },
    tLean: { value: leanTex },
    uSample: sampleShare,
    uSquarely: { value: new THREE.Vector2(F.card.squarely, F.card.endOn) },
    uSweep: { value: F.card.sweep },
    uSideUpper: { value: new THREE.Vector3(...shootSideFacings(seed, combed).upper) },
    uSideUnder: { value: new THREE.Vector3(...shootSideFacings(seed, combed).under) },
    uSideAcross: { value: new THREE.Matrix3().fromArray(shootSideFacings(seed, combed).underAcross) },
    uFlatAcross: { value: new THREE.Matrix3().fromArray(shootSideFacings(seed, combed).flatAcross) },
    uFarLight: { value: new THREE.Vector2(F.farLight.round, F.farLight.through) },
    uAcross: { value: F.card.shine[3] },
    tShoot: { value: shootTex },
    uPale: { value: new THREE.Vector2(F.card.pale[0], F.card.pale[1]) },
    uCardTop: { value: 0 },
    uTerm: fraserTerm,
    uCardFoot: { value: new THREE.Vector2(F.card.foot[0], F.card.foot[1]) },
    uCardShade: { value: new THREE.Vector3(F.card.among[0], F.card.among[1], F.card.among[2]) },
    uCut: { value: 0.5 },
    uSkyUp: { value: v3(room.skyUp) },
    uSkyDown: { value: v3(room.skyDown) },
    uLightAt: { value: room.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
    uLightColour: { value: room.lights.map((l) => v3(l.colour)) },
    // The strand's bulbs, when one is on this tree (src/world/lights/pool.ts).
    ...pool.uniforms,
    uToTree: { value: new THREE.Matrix4() },
    uStemLamp: { value: 1 },
    uPoolNeedle: { value: new THREE.Vector4(lookSettings.lights.pool.needle.round, lookSettings.lights.pool.needle.through, farRule().needle, farRule().through) },
  };

  interface Batch { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; material: THREE.ShaderMaterial; paired: THREE.ShaderMaterial | null; easing: THREE.ShaderMaterial | null; list: Float32Array; tex: THREE.DataTexture; triangles: number; n: number; bodyFrom: number | null; body: number; rests: boolean; pale: THREE.Vector2 | null; near: THREE.Vector2 | null }
  const batches: Batch[] = [];
  const perTwig: [number, number, number] = [0, 0, 0];
  let perTwigThin = 0;
  let perTwigBody = 0;
  // The study of real needles on a large picture: the fir's thin twigs carry the study's body, drawn only where the
  // study stands (thinStudyOf). Without one of its words no model has it.
  const thinBody = !crown ? undefined : lookOn('thinfront') || lookOn('thinall') ? F.thinStudy.body : needlesFarOn() ? F.needlesFar.body : undefined;
  // The body by the pixel is the word needlesfar's own body's alone (lookSettings.fraser.needlesFar.byDots). The
  // first number, a needle's own breadth in screen dots at one metre, is set at each sort by the picture's rows.
  const byDots = thinBody !== undefined && thinBody === F.needlesFar.body;
  // The eased stop with the pair (the look word needlesease): the share of the near lamp's paint this draw has; 1 is the pair's own make.
  const nearEase = { value: 1 };
  const bodyDots = new THREE.Vector4(0, F.needlesFar.byDots.from, F.needlesFar.body.widen, F.needlesFar.body.long);
  // The share of the lift's coming by which its body has grown (uBodyIn): the eased stop's share while a lifted
  // rest comes in, 1 otherwise, so no shoot that stood through the move takes its body in one frame.
  const bodyIn = { value: 1 };
  // Needles are drawn before cards, nearest make first, so a card behind needles costs little.
  const order: readonly (0 | 1 | 2 | 3)[] = [LEVEL_FULL, LEVEL_MID, LEVEL_THIN, LEVEL_CARD];
  const placeOf = [0, 1, 3, 2];
  for (const level of order) {
    for (let variant = 0; variant < models; variant += 1) {
      // The look word restneedle: the fir's lighter make at the full make's number and breadth; a room's greens keep theirs.
      const model = makeTwig(level, variant, seed, level === LEVEL_THIN ? thinBody : undefined, level === LEVEL_MID && crown && lookOn('restneedle') ? F.restNeedle.make : undefined);
      // A thin twig with the study's body is drawn as it rides until the study stands: its first corners alone.
      const bodyFrom = model.bodyFrom ?? null;
      const asRides = bodyFrom === null ? model.triangles : bodyFrom / 3;
      // The counts a reader keeps are of the spray models.
      if (variant < F.variants) {
        if (level === LEVEL_THIN) {
          perTwigThin += asRides / F.variants;
          perTwigBody += (model.triangles - asRides) / F.variants;
        } else perTwig[level] += model.triangles / F.variants;
      }
      const geometry = twigGeometryOf(model);
      // The word needlesfar: a body's corners know the way to their needle's foot, for the body by the pixel.
      const dots = byDots && level === LEVEL_THIN && model.bodyFoot !== undefined;
      if (dots) geometry.setAttribute('aBody', new THREE.BufferAttribute(model.bodyFoot!, 3));
      if (bodyFrom !== null) geometry.setDrawRange(0, bodyFrom);
      // The thin make's own share of the outer shoots' pale, so the study can set it where it stands (thinStudy.tone).
      // The look word restneedle: the fir's lighter make stands beside the thin make at rest, so it takes the thin
      // make's paint there (its pale, the near lamp's rule and the pair): one green under one lamp (decision (893), 4).
      const rests = level === LEVEL_MID && crown && thinBody !== undefined && lookOn('restneedle');
      const pale = bodyFrom !== null || rests ? new THREE.Vector2(F.card.pale[0], F.card.pale[1]) : null;
      // And its own two numbers of the word nearlamp, so the study can set them where it stands (thinStudy.near).
      // The pair (the look word needlespair): a second make of the thin shoot's paint with the near lamp's rule,
      // drawn where and when the word needlesfar's needles stand; the first make is the paint without the pair.
      const pairs = ((level === LEVEL_THIN && bodyFrom !== null) || rests) && lookOn('needlespair') && !lookOn('nearlamp');
      const near = (bodyFrom !== null || rests) && (lookOn('nearlamp') || pairs) ? new THREE.Vector2(...nearStudyOf(false)) : null;
      const list = new Float32Array(ROW * rows);
      const tex = new THREE.DataTexture(list, ROW, rows, THREE.RedFormat, THREE.FloatType);
      tex.needsUpdate = true;
      const paintOf = (nearOn: boolean, eased = false): THREE.ShaderMaterial => new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { ...shared, ...(dots ? { uBodyDots: { value: bodyDots }, uBodyIn: bodyIn } : {}), ...(pale ? { uPale: { value: pale } } : {}), ...(near && nearOn ? { uNearStudy: { value: near } } : {}), ...(eased ? { uNearEase: nearEase } : {}), tList: { value: tex }, uShine: { value: level === LEVEL_CARD ? F.card.shine[0] : F.shine[level === LEVEL_THIN ? 2 : level]! } },
        side: THREE.DoubleSide,
        defines: { ...(dots ? { BODY_BY_DOTS: '' } : {}), ...(level === LEVEL_CARD ? { CARD: '' } : {}), ...(ownMake() ? { SHOOT_MAKE: '', TOP_LEAN: ((F.shootMake.topLean * Math.PI) / 180).toFixed(4) } : {}), ...(lookOn('shoot') ? { BUD_SHINE: F.shootMake.budShine.toFixed(3), YOUNG_STEM: '', YOUNG_POOL: F.shootMake.woodPool.toFixed(3) } : {}), ...(lookOn('needle') ? needleDefines() : {}), ...(lookOn('nearclothe') || lookOn('highclothe') ? { STEM_LAMP: '' } : {}), ...(lookOn('sparkletwo') ? { BULB_KNEE: '' } : {}), ...(lookOn('quietbud') ? quietBudDefines() : {}), ...(lookOn('nearblade') ? nearBladeDefines() : {}), ...(lookOn('nearblade') && lookOn('roundblade') ? roundBladeDefines() : {}), ...(lookOn('nearblade') && lookOn('bladegreen') ? bladeGreenDefines() : {}), ...(lookOn('nearblade') && lookOn('paleline') ? paleLineDefines() : {}), ...(lookOn('nearblade') && lookOn('paleline') && lookOn('stipple') ? stippleDefines() : {}), ...(lookOn('nearblade') && lookOn('bladetip') ? bladeTipDefines() : {}), ...(lookOn('nearblade') && lookOn('bladebody') ? bladeBodyDefines() : {}), ...(lookOn('nearblade') && lookOn('bladeslim') ? bladeSlimDefines() : {}), ...(lookOn('twigbark') ? twigBarkDefines() : {}), ...(crown && lookOn('nearfill') ? nearFillDefines() : {}), ...(crown && lookOn('farpaint') ? farPaintDefines() : {}), ...(needleLightOn() && level !== LEVEL_CARD ? needleLightDefines() : {}), ...(lookOn('needle') && level === LEVEL_CARD ? cardMakeDefines() : {}), ...(lookOn('onestem') ? { ONE_STEM: mainBow().toFixed(4) } : {}), ...(added[0] < added[1] ? { ADDED_SHOOTS: '' } : {}), ...(slim ? { LONG_SLIM: `vec3(${F.slim.from.toFixed(4)}, ${F.slim.to.toFixed(4)}, ${F.slim.share.toFixed(4)})` } : {}), ...(lookOn('poolgreen') ? { POOL_GREEN: lookSettings.lights.pool.needle.band.toFixed(3) } : {}), ...(lookOn('warm') ? warmDefines() : {}), ...(grained ? grainDefines() : {}), ...(combed && !greens && lookOn('glint') ? glintDefines() : {}), ...(combed && !greens && lookOn('facet') ? facetDefines() : {}), ...(level === LEVEL_CARD ? tightDefines() : {}), ...(level === LEVEL_CARD ? tipsDefines() : {}), ...(level === LEVEL_THIN ? nearlampDefines(nearOn) : {}), ...(rests ? nearlampDefines(nearOn) : {}), ...(near && nearOn ? { NEARLAMP_STUDY: '' } : {}), ...(eased ? { NEAR_EASE: '' } : {}), ...(lookOn('bandpaint') && level !== LEVEL_CARD ? { BAND_BETWEEN: F.bandPaint.between.toFixed(3) } : {}), ...(level === LEVEL_CARD ? farBandDefines() : {}), ...(level === LEVEL_CARD ? combDefines(combed, greens ? lookSettings.fraser.greenComb.cut : undefined) : {}), ...(level === LEVEL_CARD ? fineCutDefines(lone) : {}), ...(crown && level !== LEVEL_CARD ? fineWoodDefines() : {}), ...(lookOn('needle') && lookOn('blade') && level !== LEVEL_CARD ? { BLADE_END: '', BLADE_BAND_FROM: F.bladeMake.bandEnd[0].toFixed(3), BLADE_BAND_TO: F.bladeMake.bandEnd[1].toFixed(3) } : {}), ...(level === LEVEL_CARD && lookOn('farlight') ? { FAR_EVEN: '' } : {}), ...(level === LEVEL_CARD && fraserCards.value > 0 ? { CARD_ONLY: String(fraserCards.value) } : {}) },
        // A card's edge is given as coverage where the picture keeps several samples a pixel.
        alphaToCoverage: level === LEVEL_CARD,
      });
      const material = paintOf(lookOn('nearlamp'));
      const paired = pairs ? paintOf(true) : null;
      // The eased stop (the look word needlesease) with the pair: a third make, the pair's paint by a share, drawn
      // only while the share is under 1.
      const easing = pairs && lookOn('needlesease') ? paintOf(true, true) : null;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `fraser twigs level ${level} model ${variant}`;
      mesh.frustumCulled = false;
      mesh.userData = { level, variant };
      batches.push({ mesh, geometry, material, paired, easing, list, tex, triangles: asRides, n: 0, bodyFrom, body: model.triangles - asRides, rests, pale, near });
    }
  }

  // The triangles of one of this crown's shoots as thin needles, the mean over the shoots by the model each takes.
  const perShoot: [number, number, number] = [0, 0, 0];
  let perShootThin = 0;
  let perShootBody = 0;
  for (let i = 0; i < count; i += 1) {
    for (const level of order) {
      const b = batches[placeOf[level]! * models + variantOf[i]!]!;
      if (level === LEVEL_THIN) {
        perShootThin += b.triangles / count;
        perShootBody += b.body / count;
      } else perShoot[level] += b.triangles / count;
    }
  }
  // The lists are made again whenever the camera, the picture's height or the tree's own place has changed.
  let allFar = false;
  let allNear = false;
  let allMake: typeof LEVEL_MID | typeof LEVEL_THIN | null = null;
  const levels = new Uint8Array(count);
  const far = new Float32Array(count);
  const byNear = new Uint32Array(count);
  const eye = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  const clip = new THREE.Matrix4();
  const seen = new THREE.Matrix4();
  const view: TwigView = { clip: clip.elements, depthOf: crown ? depthOf : undefined };
  const size = new THREE.Vector2();
  let key = '';
  // What the lists were sorted by, less the picture's edge, where the frame's own picture sorted them last: see `needlesSort`.
  let stood: string | null = null;
  // The rows of the picture last sorted for, and whether the makes of the paint that only a rest draws are made.
  let rowsSeen = 0;
  let restMade = false;
  // THE READY WORD (the look word finestready, a trial that is OFF and outside the word all: decision (896), point
  // 2). A page that may rest under the mark finest says so once on the scene (scene.userData.finestWanted true).
  // The fir says scene.userData.finestReady false from the first time it is drawn in a scene at all, in any
  // picture, before the page asks (decision (916), point 4): a page that reads the word between its asking and the
  // next frame reads false and waits. Where the fir first sees the page's asking, in a picture of the frame's own,
  // it draws every make of its paint once with no shoot (the shoot's own, the pair's and the eased stop's, of every
  // make of needles: so each is compiled there, at the load, and not in the first finest frame), and sets the word
  // true. A fir made anew does the same again. Unmade, it sets false only where the word was its own. Without the
  // word, and for a room's greens, nothing is set: the page reads undefined, never heard, and need not wait.
  const readies = crown && lookOn('finestready');
  let readyMade = false;
  let readyScene: THREE.Scene | null = null;
  const readyBy = {};
  let detail = 1;
  const twigletAsked = lookOn('twiglet');
  const bold = lookOn('bold') && lookOn('comb');
  // The word `needlesfar` and the page's count (decision (730), point 3 (a); lookSettings.fraser.needlesFar). The
  // other parts choose their near forms while a frame is drawn, so the count is the frame before's: when the
  // frame's own draw of the scene has ended (the scene's onAfterRender, on the camera that carries the frame's
  // mark, at the first sample, which carries the shadows) the renderer's triangles are read and what the needled
  // shoots cost more than far cards is taken off. The next sort is told that page, or none where the lens has
  // moved too far from where it was counted. The older study words keep no count.
  const farCounts = crown && needlesFarOn() && !lookOn('thinall') && !lookOn('thinfront');
  const farExtra = perShootThin + perShootBody - perShoot[LEVEL_CARD];
  let farPage: number | null = null;
  const farPageAt = new THREE.Vector3();
  // Where the lens stood at the frame's own draw, in the tree's own space: a mirror's draw after it moves `eye`.
  const farEye = new THREE.Vector3();
  let farStanding: number | null = null;
  // The nearer needles lifted at rest (the look word restlift): what a thin shoot as it rides costs more than a far
  // card, and the cap of the frame before (null where there was none: a move ends it).
  const lifts = farCounts && restLiftOn();
  const liftExtra = farExtra;
  let liftStanding: number | null = null;
  // Whether this draw's thin shoots have the study's body (the lift draws them as the study does: decision (1190), point B 3).
  let bodied = false;
  // Whether the frame's own picture stands lifted, and the thin make's cap of a move at this draw's ask: the word
  // scene.userData.frameLifted is written from them (decision (1190), point B 2).
  let liftedNow = false;
  let woodKept: THREE.Vector3[] | null = null;
  let woodStood = '';
  /** Whether the frame's own picture stands in the body at rest alone (no shoot over a move's count). */
  let bodyAloneNow = false;
  let liftOwn = 0;
  let liftShare = 1;
  // The guard by time: what the frame before was to it (0 none of its own, 1 lifted with its lists sorted anew,
  // 2 lifted with its lists as they stood), when that frame began, and the thin shoots it drew.
  // A rest keeps the ceiling it began under, and is judged once: the lower one is taken at the rest after a move.
  const guards = lifts && restLiftGuarded();
  let liftCeiling: number | null = guards ? restLiftGuard.ceiling : null;
  let liftJudged = false;
  let liftKind: 0 | 1 | 2 = 0;
  let liftAt = 0;
  let liftThin = 0;
  // What the frame is to the word (FarFrame), said at the frame's own draw, first sample: kept where the capture
  // marked the scene (the mark is taken off as it is read); else resting where the frame before had a sample past
  // its first, moving where it had none. A frame's later sample makes a moving frame a resting one.
  // The loop's mark (decisions (835), points 8 to 10, and (849), point 9): where the page's live loop has written
  // scene.userData.frameRest ('rest' or 'move', anew before each frame's render; 'kept' is the capture's), the frame
  // is what the mark says, whatever its samples: a slow page that rests in frames of one sample is at rest, and a
  // frame of a move stays a moving one through all its samples. The mark is taken off as it is read, so a frame
  // that no loop marked (a capture, the autopilot, a study page) is read the old way, by its samples.
  let farFrame: FarFrame = 'rest';
  let farMany = false;
  let farMarked = false;
  // Whether the frame being drawn is one the page's live loop marked and not a kept one (liveFrameOf), said anew
  // before each picture is sorted: the trial word highclothe paints in such a frame alone.
  let liveFrame = false;
  // The mark `finest`: a rest whose own picture is sorted by High's ask (1) whatever the level asks.
  let farFinest = false;
  // The eased stop (the look word needlesease): the clock's reading at the rest's first frame (null: no rest
  // stands), the share of the ease this frame has, said at its first sample, and the makes as the fir rides.
  const eases = farCounts && lookOn('needlesease');
  let easeFrom: number | null = null;
  let easeShare = 1;
  const rides = eases ? new Uint8Array(count) : null;
  let farMore = 0;
  let farDrew = false;
  let study: ThinStudy | null = null;
  const farCounted = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): void => {
    if (!farDrew || camera.userData.frameOwn !== true) return;
    farDrew = false;
    // A renderer that empties its count at each draw tells only that draw's: no count is kept from it.
    if (sampleShare.value !== 0 || renderer.info.autoReset) return;
    farPage = renderer.info.render.triangles - farMore;
    farPageAt.copy(farEye);
  };
  let farHooked: THREE.Scene | null = null;
  const farHook = (scene: THREE.Scene): void => {
    farHooked = scene;
    // One teller a scene, the newest tree's: a tree made again takes the place of the one before.
    scene.userData.fraserFarCount = farCounted;
    if (scene.userData.fraserFarHook === true) return;
    scene.userData.fraserFarHook = true;
    const after = scene.onAfterRender;
    scene.onAfterRender = function (this: THREE.Object3D, ...told) {
      after.apply(this, told);
      const tell = this.userData.fraserFarCount as ((renderer: THREE.WebGLRenderer, camera: THREE.Camera) => void) | undefined;
      if (tell) tell(told[0] as THREE.WebGLRenderer, told[2]);
    };
  };
  const sort = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): void => {
    const target = renderer.getRenderTarget();
    const height = target ? target.height : renderer.getDrawingBufferSize(size).y;
    rowsSeen = height;
    inverse.copy(drawer.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const px = (height * camera.projectionMatrix.elements[5]!) / 2;
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(drawer.matrixWorld);
    // Several samples a pixel (the live look): a card's edge is coverage. One sample: a plain cut.
    const many = target ? target.samples > 0 : renderer.getContextAttributes().antialias === true;
    shared.uCut.value = many ? 0.06 : 0.5;
    shared.uCardTop.value = nearCardTop(detail);
    bodyDots.x = F.needleWidth * px;
    if (bold) shared.uCard.value.z = F.card.picture.sharper - boldAt(height);
    const everyFar = allFar || fraserShoots.value === 2;
    const everyNear = allNear || fraserShoots.value === 1;
    // The twigs of a tuft stand last and are a topper's: with none on the tree the lists are made without them.
    const shown = shared.uTopperFoot.value < NO_TOPPER ? count : grownCount;
    // The study is told before the lists are kept or made again: with the word `needlesfar` its cap goes by the
    // page's count, so the cap is part of what the lists are kept by. In a picture that is not the frame's own (a
    // mirror's) that word draws the fir as it rides. A frame of several samples is one cap: the first sample is
    // told the count, and the samples after it keep the first's cap.
    const own = camera.userData.frameOwn === true;
    const first = sampleShare.value === 0;
    let told: FarCount | undefined;
    // The count is a resting frame's alone: a kept frame's cap is by hand and a moving frame draws no needles.
    if (farCounts && own && farFrame === 'rest') {
      // The first sample is told the count. So is a later one where no cap stands: a rest's first frame, whose
      // first sample was drawn as a moving one and counted the page.
      const asks = first || farStanding === null;
      const stale = !asks || farPage === null || eye.distanceTo(farPageAt) > F.needlesFar.fresh * eye.length();
      told = { page: stale ? null : farPage, extra: farExtra, standing: stale ? null : farStanding };
    }
    // The mark `finest` (decision (835), point 10): the frame's own picture at rest is sorted by High's ask whatever
    // the level asks, so a desk page that moves on a lower rung rests in High's make. A mirror's picture, a move
    // and the fir as it rides keep the level's ask.
    const ask = farCounts && own && farFinest && farFrame === 'rest' ? 1 : detail;
    // THE NEAR SHOOT CLOTHED (the trial word nearclothe): the stem's wood colours go toward the needle's green
    // where the word acts, and are the make's own again where it does not. Given only where that changes.
    const clothed = nearClothed(ask, crown);
    // THE STEM CLOTHED AT HIGH ON A LIVE PAGE (the trial word highclothe): the same paint by its own numbers, in a
    // frame the page's loop marked. A kept frame and a frame no loop marked have none of it. By the level's own
    // ask: a lower level's rest in High's make is left bare as it stands, unless fraser.highClothe.lowerRest.
    // The word lowlimb: under the near band the frame's own picture of a marked rest takes High's ask for this paint;
    // with the word lowmove a marked move does too.
    const lowRest = farCounts && own && liveFrame && farMarked && lowFrame(farFrame) && lowLimbed(detail, crown);
    const paints = clothed ? nearStemPaint() : highClothed(lowRest ? 1 : F.highClothe.lowerRest > 0 ? ask : detail, crown, farCounts && liveFrame) ? F.highClothe : null;
    shared.uStemLamp.value = paints ? paints.lamp : 1;
    const under = clothed && lookOn('nearunder');
    const woodBy = paints ? `${paints.paint},${paints.shade}` : '';
    if (woodBy !== woodStood) {
      const wood = [shared.uStem.value, shared.uStemDark.value, shared.uYoungWood.value];
      if (woodKept) wood.forEach((c, i) => c.copy(woodKept![i]!));
      woodKept = paints ? wood.map((c) => c.clone()) : null;
      if (paints) {
        const green = v3(F.colour.top).multiplyScalar(paints.shade);
        for (const c of wood) c.lerp(green, paints.paint);
      }
      woodStood = woodBy;
    }
    study = farCounts && !own ? null : thinStudyOf(crown, ask, height, told, farCounts ? farFrame : 'rest');
    if (told && study && !first && farStanding !== null) study.most = farStanding;
    else if (told) farStanding = study ? study.most : null;
    // The lift (the look word restlift): a resting frame's own picture where no study stands, on a page whose loop
    // marks its frames. Its cap goes by the page's count as the study's does; a frame of several samples is one
    // cap. A moving frame, a kept one, a mirror's picture and a frame no loop marked have none.
    const addedDrawn = !(slim && !slimAt(ask) && !twigletAsked);
    let lift: number | null = null;
    // Under High the lift stands only with the trial word liftlow (lookSettings.ts, THE THIN MAKE AT HIGH ALONE).
    // In a picture under the lift's least measure it stands only with the trial word liftsmall (THE LIFT IN A
    // SMALL PICTURE): there its shoots run together, so the resting frame is the moving one.
    const liftWhole = px >= F.liftFromPx || lookOn('liftsmall');
    // THE BODY AT REST ALONE (lookSettings.ts; decision (1300), point 3): at High, in a picture from the body's
    // measure on where the whole lift does not stand, the cap is reckoned as the lift's (the bound, the guard by
    // time) but is not given to the sort: no card becomes a shoot, and the thin shoots of a move take their body.
    // (restBody.most over 0: that cap is given to the sort in its place, where the bound leaves room for it.)
    const bodyAlone = !liftWhole && detail >= F.thinFromDetail && px >= F.restBody.fromPx && px <= F.restBody.toPx;
    if (lifts && farMarked && told && !study && (detail >= F.thinFromDetail || lookOn('liftlow')) && (liftWhole || bodyAlone)) {
      lift = !first && liftStanding !== null ? liftStanding : restLiftMost({ page: told.page, extra: liftExtra, standing: told.page === null ? null : liftStanding }, addedDrawn && added[0] < added[1], liftCeiling ?? undefined);
      liftStanding = lift;
    }
    // The eased stop: a resting frame's share, where the needles stand in the frame's own picture.
    const share = eases && (study || lift !== null) && own && farFrame === 'rest' ? easeShare : 1;
    // The lifted shoots are drawn with the body the study draws, in the paint the thin make has as it rides, so
    // that the fir at rest is the fir of the move grown finer, not a thinner one: from the first shoot that comes
    // in, the body growing out of each needle's foot by the coming's share (uBodyIn).
    const ownMost = Math.round(F.thinMost * (F.detailLeast + (1 - F.detailLeast) * Math.min(1, Math.max(0, ask))));
    // The body alone stands where the bound leaves room for the level's own count with its body, and no less.
    const lifted = lift !== null && (bodyAlone ? lift >= Math.max(ownMost, F.restBody.most) : lift > ownMost) && share > 0;
    if (own) {
      liftedNow = lifted;
      bodyAloneNow = lifted && bodyAlone;
      liftOwn = ownMost;
      liftShare = share;
    }
    const by = `${px},${ask},${everyFar},${everyNear},${allMake},${shown},${study ? study.most : -1}${eases ? `,${share}` : ''}${lift !== null ? `,lift ${lift}` : ''}${lifted ? ',bodied' : ''}`;
    // The sort once a resting frame: a later sample of the frame's own picture keeps the lists where the lens stands
    // as it stood and nothing else the lists go by has moved.
    // (Where the lens stands and faces against the fir, and how wide it sees: all of the picture but a sample's shift.)
    const stands =
      farCounts && own && farFrame === 'rest' && study
        ? `${seen.multiplyMatrices(camera.matrixWorldInverse, drawer.matrixWorld).elements.join(',')},${camera.projectionMatrix.elements[0]},${by}`
        : null;
    if (stands !== null && !first && !needlesSort.every && stands === stood) return;
    const now = `${clip.elements.join(',')},${by}`;
    // The guard by time counts a lifted resting frame whose lists stood; one that sorts them anew pays for the sort.
    if (guards && own && first) liftKind = lift !== null && lift > 0 ? (now === key ? 2 : 1) : 0;
    if (now === key) return;
    key = now;
    bodied = study !== null || lifted;
    stood = stands;
    needlesSort.made += 1;
    levels.fill(LEVEL_NONE, shown);
    // The added shoots are ranked apart from the tree's own (decision (542), point 4). The look word `slim` without
    // `twiglet`: a level that asks little detail (Low) draws none of them, so it is the level without the word, to
    // the pixel (decision (541), point 2).
    sortTwigs(twigs, shown, [eye.x, eye.y, eye.z], px, levels, ask, view, added, addedDrawn, thinFromPx(crown), study, bodyAlone ? (lifted && F.restBody.most > 0 ? F.restBody.most : null) : lift, clothed);
    // The eased stop: a shoot whose number is not yet under the share is drawn as the fir rides, where that is a far card.
    if (rides && share < 1) {
      rides.fill(LEVEL_NONE, shown);
      sortTwigs(twigs, shown, [eye.x, eye.y, eye.z], px, rides, detail, view, added, !(slim && !slimAt(detail) && !twigletAsked), thinFromPx(crown), null, null, nearClothed(detail, crown));
      easeLevels(levels, rides, shown, share);
    }
    // The study's body: a thin twig draws its needles more where the study stands, and is the twig as it rides elsewhere.
    for (const b of batches) {
      if (b.bodyFrom === null && !b.pale) continue;
      if (b.bodyFrom !== null) b.geometry.setDrawRange(0, bodied ? Infinity : b.bodyFrom);
      if (b.pale) b.pale.y = F.card.pale[1] * (study ? F.thinStudy.tone.pale : bodied ? 1 + (F.restLift.pale - 1) * share : 1);
      if (b.near) b.near.set(...nearStudyOf(study !== null));
      // The lighter make at rest (the look word restneedle) has its own two numbers: its blades are narrower than
      // the study's body and cover less, so the same numbers would leave it darker than the thin make beside it.
      if (b.near && b.rests && study) b.near.set(...restNearOf());
    }
    // The look word `twiglet`: a level that asks little detail draws a share of the added shoots, the same ones always.
    if (added[0] < added[1] && ask < F.twiglet.lowBelow) {
      for (let i = added[0]; i < added[1] && i < shown; i += 1) if (hash01(i, 0, 1229) >= F.twiglet.lowShare) levels[i] = LEVEL_NONE;
    }
    // The study can ask for every twig as a far shoot, to set a far shoot beside the spray it stands for.
    if (everyFar) for (let i = 0; i < count; i += 1) if (levels[i] !== LEVEL_NONE) levels[i] = LEVEL_CARD;
    if (everyNear) for (let i = 0; i < count; i += 1) if (levels[i] !== LEVEL_NONE) levels[i] = LEVEL_FULL;
    // Or for every twig at one make of needles, to set two makes side by side at the size where one hands over to the other.
    if (allMake !== null) for (let i = 0; i < count; i += 1) if (levels[i] !== LEVEL_NONE) levels[i] = allMake;
    for (const b of batches) b.n = 0;
    // Nearest first, so that what is hidden behind nearer needles is thrown away before it is lit.
    let drawn = 0;
    for (let i = 0; i < count; i += 1) {
      if (levels[i] === LEVEL_NONE) continue;
      const o = i * TWIG_FLOATS;
      const x = twigs[o]! - eye.x;
      const y = twigs[o + 1]! - eye.y;
      const z = twigs[o + 2]! - eye.z;
      far[i] = x * x + y * y + z * z;
      byNear[drawn] = i;
      drawn += 1;
    }
    const nearFirst = byNear.subarray(0, drawn).sort((a, b) => far[a]! - far[b]! || a - b);
    for (let k = 0; k < drawn; k += 1) {
      const i = nearFirst[k]!;
      const b = batches[placeOf[levels[i]!]! * models + variantOf[i]!]!;
      b.list[b.n] = i;
      b.n += 1;
      // The trial word nearunder: a clothed shoot in the full or the lighter make is its far card too, under its needles.
      if (under && (levels[i] === LEVEL_FULL || levels[i] === LEVEL_MID)) {
        const c = batches[placeOf[LEVEL_CARD]! * models + variantOf[i]!]!;
        c.list[c.n] = i;
        c.n += 1;
      }
    }
    for (const b of batches) {
      b.geometry.instanceCount = b.n;
      b.tex.needsUpdate = true;
    }
  };
  // One mesh stands in the scene for all the twigs. When its turn to be drawn comes it sorts the twigs and draws
  // every batch itself, each at the tree's own place, so a scene holds one twig mesh whatever the levels are.
  const drawerGeometry = new THREE.BufferGeometry();
  drawerGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const drawerMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  const drawer = new THREE.Mesh(drawerGeometry, drawerMaterial);
  drawer.name = 'fraser twigs';
  drawer.frustumCulled = false;
  drawer.userData = { part: 'fraser-twigs' };
  // The batches are not in the scene, so nothing sends their corners to the graphics card. Once, before their first
  // draw, they are drawn with no twigs into a picture of one pixel, which sends them. Nothing of it is seen.
  let sent: THREE.WebGLRenderer | null = null;
  const send = (renderer: THREE.WebGLRenderer): void => {
    const warm = new THREE.Scene();
    for (const b of batches) {
      b.geometry.instanceCount = 0;
      warm.add(b.mesh);
    }
    const scratch = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const before = renderer.getRenderTarget();
    const reset = renderer.info.autoReset;
    renderer.info.autoReset = false;
    renderer.setRenderTarget(scratch);
    renderer.render(warm, new THREE.Camera());
    renderer.setRenderTarget(before);
    renderer.info.autoReset = reset;
    for (const b of batches) warm.remove(b.mesh);
    scratch.dispose();
    key = '';
    sent = renderer;
  };
  // The word of a picture (fraserPicture): every twig that has a length is drawn as a far shoot from lists of its
  // own, made the first time the word is given, in the twigs' own order. The frame's lists and counts are not
  // touched, and the cut, which every make shares, is set for the picture and put back as it stood.
  const everyFarCount = new Uint32Array(models);
  for (let i = 0; i < count; i += 1) if (twigs[i * TWIG_FLOATS + 6]! !== 0) everyFarCount[variantOf[i]!]! += 1;
  let everyFarLists: THREE.DataTexture[] | null = null;
  const cardBatch = (variant: number): Batch => batches[placeOf[LEVEL_CARD]! * models + variant]!;
  const drawEveryFar = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    if (!everyFarLists) {
      everyFarLists = [];
      for (let variant = 0; variant < models; variant += 1) {
        const list = new Float32Array(ROW * rows);
        let n = 0;
        for (let i = 0; i < count; i += 1) {
          if (variantOf[i] !== variant || twigs[i * TWIG_FLOATS + 6]! === 0) continue;
          list[n] = i;
          n += 1;
        }
        const tex = new THREE.DataTexture(list, ROW, rows, THREE.RedFormat, THREE.FloatType);
        tex.needsUpdate = true;
        everyFarLists.push(tex);
      }
    }
    const target = renderer.getRenderTarget();
    const many = target ? target.samples > 0 : renderer.getContextAttributes().antialias === true;
    const cut = shared.uCut.value;
    shared.uCut.value = many ? 0.06 : 0.5;
    const sharper = shared.uCard.value.z;
    if (bold) shared.uCard.value.z = F.card.picture.sharper - boldAt(target ? target.height : renderer.getDrawingBufferSize(size).y);
    for (let variant = 0; variant < models; variant += 1) {
      const n = everyFarCount[variant]!;
      if (n === 0) continue;
      const b = cardBatch(variant);
      const list = b.material.uniforms.tList!;
      list.value = everyFarLists[variant]!;
      b.material.uniformsNeedUpdate = true;
      b.geometry.instanceCount = n;
      b.mesh.matrixWorld.copy(drawer.matrixWorld);
      renderer.renderBufferDirect(camera, scene, b.geometry, b.material, b.mesh, null as never);
      list.value = b.tex;
      b.material.uniformsNeedUpdate = true;
      b.geometry.instanceCount = b.n;
    }
    shared.uCut.value = cut;
    shared.uCard.value.z = sharper;
  };
  // The room's fire by name: the fire's lamp among the four the needles draw.
  const fire = fireLamp(room, shared.uLightColour.value);
  // The look word `phone` (lookSettings.lights.phoneTrial.lift): the pool is told the pixels a metre takes at the
  // fir's middle before the needles draw, and where no place reads a lamp the needles' share of the wide light goes by them.
  const phoned = lookOn('phone');
  const firAt = new THREE.Vector3();
  const lensAt = new THREE.Vector3();
  const rowsOf = new THREE.Vector2();
  drawer.onBeforeRender = (renderer, scene, camera) => {
    if (sent !== renderer) send(renderer as THREE.WebGLRenderer);
    // The ready word: false from the fir's first drawing in a scene, whatever the picture, until its paints are made.
    if (readies && !readyMade && readyScene !== scene) {
      readyScene = scene;
      scene.userData.finestReady = false;
      scene.userData.finestReadyBy = readyBy;
    }
    // The bulbs as they are this frame, and where the tree stands.
    pool.sync();
    if (phoned) {
      const target = (renderer as THREE.WebGLRenderer).getRenderTarget();
      const rows = target ? target.height : (renderer as THREE.WebGLRenderer).getDrawingBufferSize(rowsOf).y;
      firAt.setFromMatrixPosition(drawer.matrixWorld);
      firAt.y += pool.middle;
      pool.small(pixelsAMetreAt(rows, camera.projectionMatrix.elements[5]!, firAt.distanceTo(lensAt.setFromMatrixPosition(camera.matrixWorld))));
    }
    shared.uToTree.value.copy(drawer.matrixWorld).invert();
    if (fraserPicture.far) {
      drawEveryFar(renderer as THREE.WebGLRenderer, scene, camera);
      return;
    }
    if (farCounts && camera.userData.frameOwn === true) {
      if (sampleShare.value === 0) {
        // The guard by time: the frame before, where it was a lifted one whose lists stood, took until now.
        if (guards) {
          const at = needlesEaseClock.now();
          if (liftKind === 2 && liftStanding !== null && !liftJudged) liftJudged = restLiftTook(at - liftAt, liftStanding, liftThin);
          else if (liftKind === 0) restLiftGuard.slow = 0;
          liftKind = 0;
          liftAt = at;
        }
        const said = restMarkOf(scene.userData.frameRest);
        // The fourth word is a rest to all that follows; what it adds is the ask the lists are sorted by.
        const mark = said === 'finest' ? 'rest' : said;
        farFinest = said === 'finest' && scene.userData.frameKept !== true;
        const moved = farFrame === 'move';
        farMarked = mark !== null;
        farFrame = scene.userData.frameKept === true ? 'kept' : mark !== null ? mark : farMany ? 'rest' : 'move';
        scene.userData.frameKept = false;
        scene.userData.frameRest = undefined;
        farMany = false;
        // A moving frame ends the cap that stood: the rest after it is told the count anew.
        if (farFrame === 'move') {
          farStanding = null;
          liftStanding = null;
          liftCeiling = guards ? restLiftGuard.ceiling : null;
          liftJudged = false;
          easeFrom = null;
        } else if (eases && farFrame === 'rest') {
          // A marked rest is known at its first sample: the eased stop begins in the first frame after a move.
          if (farMarked && moved) {
            easeFrom = needlesEaseClock.now();
            easeShare = 0;
          } else easeShare = easeFrom === null ? 1 : needlesEaseShare(needlesEaseClock.now() - easeFrom);
        }
      } else {
        farMany = true;
        if (!farMarked && farFrame === 'move') {
          farFrame = 'rest';
          // The rest's first frame, at its second sample: the eased stop begins here, with no shoot come in yet.
          if (eases) {
            easeFrom = needlesEaseClock.now();
            easeShare = 0;
          }
        }
      }
    }
    liveFrame = liveFrameOf(scene.userData.frameKept, scene.userData.frameRest, { marked: farMarked, frame: farFrame });
    sort(renderer as THREE.WebGLRenderer, camera);
    // The eased stop with the pair: the near lamp's paint by the frame's share, in the frame's own picture at rest.
    nearEase.value = eases && camera.userData.frameOwn === true && farFrame === 'rest' ? easeShare : 1;
    bodyIn.value = camera.userData.frameOwn === true && liftedNow && !study ? liftShare : 1;
    // The word the page's meter reads (decision (1190), points A 2 and B 2): whether this frame's own picture was
    // drawn with thin needles above the count of a move. The frames of the coming say so from the first such
    // needle on; a move (from its first frame), a kept frame and a fir without the lift say no. It is written in
    // every frame the fir draws, false too, never left standing (decision (1192), point B 1).
    // The fir alone writes it: a room's greens, made by this maker too and drawn after the fir, leave the word be.
    if (crown && camera.userData.frameOwn === true) scene.userData.frameLifted = false;
    // A kept frame neither reads the page's count nor leaves one.
    if (farCounts && camera.userData.frameOwn === true && farFrame !== 'kept') {
      // What this frame's needled shoots cost more than far cards of their own make would: taken off the count.
      farMore = 0;
      liftThin = 0;
      for (let k = 0; k < batches.length; k += 1) {
        const b = batches[k]!;
        if (b.bodyFrom !== null) farMore += b.n * (b.triangles + (bodied ? b.body : 0) - cardBatch(k % models).triangles);
        if (Math.floor(k / models) === placeOf[LEVEL_THIN]) liftThin += b.n;
      }
      // The body alone: every thin shoot drawn carries more than a move's, so one such shoot marks the frame.
      scene.userData.frameLifted = liftedNow && (bodyAloneNow ? liftThin > 0 : liftThin > liftOwn);
      farEye.copy(eye);
      farDrew = true;
      if (farHooked !== scene) farHook(scene);
    }
    for (const b of batches) {
      if (b.n === 0) continue;
      b.mesh.matrixWorld.copy(drawer.matrixWorld);
      // The pair's paint where the word's needles stand in this picture; the shoot's own paint elsewhere.
      (renderer as THREE.WebGLRenderer).renderBufferDirect(camera, scene, b.geometry, b.paired && study ? (b.easing && nearEase.value < 1 ? b.easing : b.paired) : b.material, b.mesh, null as never);
    }
    // The makes of the paint that only a rest draws (the pair's and the eased stop's) are made with the others
    // (decision (769), point 3a): in the first picture of the frame's own where the needles may stand, each is
    // drawn once with no shoot. Its paint is made there, at the opening, and not at the first stop; no triangle
    // is drawn and no draw is counted by it.
    if (!restMade && farCounts && camera.userData.frameOwn === true && thinStudyOf(crown, detail, rowsSeen, undefined, 'kept') !== null) {
      restMade = true;
      for (const b of batches) {
        for (const paint of [b.paired, b.easing]) {
          if (!paint) continue;
          const shoots = b.geometry.instanceCount;
          b.geometry.instanceCount = 0;
          b.mesh.matrixWorld.copy(drawer.matrixWorld);
          (renderer as THREE.WebGLRenderer).renderBufferDirect(camera, scene, b.geometry, paint, b.mesh, null as never);
          b.geometry.instanceCount = shoots;
        }
      }
    }
    // The ready word: every make of the paint is made here, once, where the page first says it may rest under finest.
    if (readies && !readyMade && camera.userData.frameOwn === true && scene.userData.finestWanted === true) {
      readyMade = true;
      restMade = true;
      readyScene = scene;
      scene.userData.finestReady = false;
      scene.userData.finestReadyBy = readyBy;
      for (const b of batches) {
        for (const paint of [b.material, b.paired, b.easing]) {
          if (!paint) continue;
          const shoots = b.geometry.instanceCount;
          b.geometry.instanceCount = 0;
          b.mesh.matrixWorld.copy(drawer.matrixWorld);
          (renderer as THREE.WebGLRenderer).renderBufferDirect(camera, scene, b.geometry, paint, b.mesh, null as never);
          b.geometry.instanceCount = shoots;
        }
      }
      scene.userData.finestReady = true;
    }
  };

  return {
    mesh: drawer,
    trianglesFar: Math.round(perTwig[2] * count),
    trianglesPicture: everyFarCount.reduce((sum, n, variant) => sum + n * cardBatch(variant).triangles, 0),
    perTwig,
    perTwigThin,
    perTwigBody,
    perShoot,
    perShootThin,
    perShootBody,
    shade,
    setLevel(level) {
      shared.uLevel.value = level;
      fire.setLevel(level);
    },
    live(scene) {
      return farCounts && liveFrameOf(scene.userData.frameKept, scene.userData.frameRest, { marked: farMarked, frame: farFrame });
    },
    finest(scene, camera) {
      if (!farCounts || camera.userData.frameOwn !== true || scene.userData.frameKept === true) return false;
      const said = restMarkOf(scene.userData.frameRest);
      return said !== null ? said === 'finest' : farFinest && farFrame === 'rest';
    },
    lowRest(scene, camera) {
      if (!farCounts || !lowLimbed(detail, crown) || camera.userData.frameOwn !== true || scene.userData.frameKept === true) return false;
      const said = restMarkOf(scene.userData.frameRest);
      if (said !== null) return lowFrame(said);
      // No mark stands. The limbs are told before the fir reads (the scene's hook, then the mesh): at a frame's first
      // sample no mark is a frame no loop marked; at a later sample the fir has read the frame, and its read holds.
      return sampleShare.value !== 0 && farMarked && lowFrame(farFrame);
    },
    setRoomLight(to) {
      fire.setRoomLight(to);
    },
    setTopperFoot(height) {
      shared.uTopperFoot.value = height ?? NO_TOPPER;
    },
    topperFoot() {
      return shared.uTopperFoot.value;
    },
    setAllFar(on) {
      allFar = on;
    },
    setAllNear(on) {
      allNear = on;
    },
    setAllMake(level) {
      allMake = level;
    },
    setDetail(next) {
      detail = next;
      shared.uSlim.value = slimAt(next) ? 1 : 0;
      pool.setDetail(next);
    },
    dispose() {
      // The ready word: a fir unmade takes its own true back; a newer fir's word is left as it stands.
      if (readyScene && readyScene.userData.finestReadyBy === readyBy) {
        readyScene.userData.finestReady = false;
        readyScene.userData.finestReadyBy = undefined;
      }
      readyScene = null;
      for (const b of batches) {
        b.geometry.dispose();
        b.material.dispose();
        b.paired?.dispose();
        b.easing?.dispose();
        b.tex.dispose();
      }
      for (const t of everyFarLists ?? []) t.dispose();
      twigTex.dispose();
      shootTex.dispose();
      leanTex.dispose();
      shade.lit.dispose();
      shade.sky.dispose();
      drawerGeometry.dispose();
      drawerMaterial.dispose();
    },
  };
}
