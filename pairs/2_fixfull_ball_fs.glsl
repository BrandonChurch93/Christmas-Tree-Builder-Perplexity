#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define gl_FragDepthEXT gl_FragDepth
#define texture2D texture
#define textureCube texture
#define texture2DProj textureProj
#define texture2DLodEXT textureLod
#define texture2DProjLodEXT textureProjLod
#define textureCubeLodEXT textureLod
#define texture2DGradEXT textureGrad
#define texture2DProjGradEXT textureProjGrad
#define textureCubeGradEXT textureGrad
precision highp float;
	precision highp int;
	precision highp sampler2D;
	precision highp samplerCube;
	precision highp sampler3D;
	precision highp sampler2DArray;
	precision highp sampler2DShadow;
	precision highp samplerCubeShadow;
	precision highp sampler2DArrayShadow;
	precision highp isampler2D;
	precision highp isampler3D;
	precision highp isamplerCube;
	precision highp isampler2DArray;
	precision highp usampler2D;
	precision highp usampler3D;
	precision highp usamplerCube;
	precision highp usampler2DArray;
	
#define HIGH_PRECISION
#define SHADER_TYPE ShaderMaterial
#define SHADER_NAME 
#define DOUBLE_SIDED
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
#define OPAQUE
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}
vec4 linearToOutputTexel( vec4 value ) {
	return LinearTransferOETF( vec4( mat3( 1.0000,0.0000,-0.0000,-0.0000,1.0000,-0.0000,-0.0000,0.0000,1.0000 ) * value.rgb, value.a ) );
}
float luminance( const in vec3 rgb ) {
	const vec3 weights = vec3( 0.2126, 0.7152, 0.0722 );
	return dot( weights, rgb );
}


uniform samplerCube tRoom;
uniform samplerCube tRoomFine; // the word fineroom: the shared picture taken a second time, finer
uniform float uFineMore;      // how many halvings finer it is than the shared one; 0: this frame has none
uniform float uOwn;
uniform mat4 uToBox;
uniform mat3 uFromBox;
uniform vec3 uBoxMin;
uniform vec3 uBoxMax;
uniform vec3 uTakenAt;
uniform mat4 uToTree;
uniform vec3 uCone;
uniform vec4 uCrown;
uniform float uLods;
uniform float uGlass;
uniform vec2 uWave;
uniform vec3 uPits;
uniform vec4 uPitRag;
uniform vec4 uPitLaw;
uniform vec4 uPitForm;
uniform vec4 uPitFields;
uniform vec4 uPitLay;
uniform vec3 uPitPale;
uniform vec4 uPitCore;
uniform vec2 uPitFar;
uniform vec3 uPitKeeps;
// The pits, near (the word nearpits): the cells a pixel spans under which a pit is wholly near and from which on it
// is as it was, how much wider it is drawn and how deep a small one is; the cores' shares; what a core keeps.
uniform vec4 uPitNear;
uniform vec2 uPitNearCore;
uniform vec3 uPitNearKeeps;
uniform vec4 uOldPits;
uniform float uOldPitShare;
uniform vec3 uMottle;
uniform vec4 uDust;
uniform vec2 uDustAt;
uniform vec4 uHair;
uniform vec3 uHairIs;
uniform vec3 uRim;
uniform vec3 uOldMilk;   // the finish Mercury: the share of the mirrored room read soft, the halvings of the copy it is read from, the veil of soft light in white
uniform vec3 uOldWorn;   // its thin places: cells to the radius, what they take of the mirror, what they give of the soft light
uniform vec3 uOldCells;  // its spots at three widths: cells to the radius
uniform vec3 uOldShare;  // the share of cells that hold one, each width
uniform vec3 uOldSize;   // a spot's half width in its cell, each width
uniform vec2 uOldGone;   // what a spot gives of the lacquer in the soft light, and how many times over the lacquer colours it
uniform vec3 uOldThin;   // a light lacquer lies thin: the lacquer's brightness from which and to which, and the share of white it then lets through
uniform vec3 uOldDeep;   // a deep lacquer lies thick: how many times over it colours, what it keeps, the share of the veil it has
uniform vec3 uOldWall;   // the wall of clear glass round the silvering: the facing it begins at, how soft its edge, what it gives of the lacquer in the soft light
uniform vec2 uOldEdge;   // the flaking along the silvering's edge: how far inside it reaches (in facing), how thick the spots stand there
uniform vec4 uOldBare;   // its worn lacquer: the least and the most share of a ball's face it takes, the share of the soft copy the bare silver gives, how far its edge is torn (in its own half width)
uniform vec4 uOldBareIs; // the cells of the tearing to the radius, how soft the edge, and how low and how high on the ball its middle lies (-1 the foot, 1 the top)
uniform vec4 uOldSilver; // the grey of the bare silver, and how far the clouds push a fleck about in its cell
uniform vec4 uOldIsles;  // the fine flakes along its edge: cells to the radius, share at the edge, half width in the cell, how far from the edge they reach (in the place's half width)
uniform vec4 uOldLeft;   // the islands of lacquer left in it: cells to the radius, the share of cells that hold one, half width in the cell; and the share of a ball's wear that is its one place
uniform vec4 uOldLesser; // the lesser patches: the cells of their cloud to the radius, the height the cloud must stand over on a ball not worn and on the most worn, how far the tearing clouds move their edge
uniform vec4 uOldFleck;  // the flecks at two widths: cells to the radius and share on the most worn ball, of the wider and of the finer
uniform vec4 uOldTarnish; // the tarnish: how far inside its edge the silver is whole (in the place's half width), how dark it is at the edge, how deep its grain, and how bright the lacquer left in it
uniform vec4 uOldGrain;  // the cells of the grain and of the slow blotches to the radius, how much of the edge's tarnish a blotch has, and the grain's mean over a face
uniform vec3 uOldWarm;   // the colour the tarnish turns the silver
uniform vec3 uOldTears;  // how much of the tearing each of its three clouds is, the widest first
uniform vec3 uOldRagged; // how far the middle spots' clouds push the parts of a wider fleck, of a finer fleck and of a flake about (in the cell)
uniform vec4 uOldChips;  // the chips of the lacquer: cells to the radius, share, half width, what they give of the uncoloured mirror
uniform vec3 uOldRim;    // its rim, as uRim
uniform vec4 uSatin;
uniform vec3 uSatinIs;
uniform vec4 uGlitter;   // the flakes: the cells to the ball's radius at the finest, the fewest pixels across a cell, how far a flake leans (radians), how many times the cells may double in width
uniform vec4 uGlitterIs; // the halvings of the copy of the room a flake reads, the bell a bulb is in a flake (radians), the cells of the slow cloud to the radius, how much the cloud takes of the flakes at most
uniform vec4 uGlitterDrift; // the drifts the flakes lie in: how many lie across the ball's radius, and how far a drift tilts its flakes (radians, about); how far the flakes one sees at the very edge are turned to the lens; how much of a lit bulb's light a flake gives back uncoloured
uniform vec4 uGlitterRim; // how far the glass is turned from the lens (1 less the cosine) where the flakes begin to run into their gleam, and where they all have; where they begin to stand in one another's way, and what they keep of their light at the very edge
uniform vec2 uGlitterLoose; // the share of the flakes that lie loose, and how many times as far as the rest they lean
uniform vec4 uGlitterHue; // the hue a flake lays on the light it gives back, over the lacquer's; the share of the flakes' light that the drawn flakes carry
uniform vec4 uGlitterOf; // the share of its light a flake gives back, how much of that uncoloured, the share of the room's soft light the lacquer under the flakes gives, how far one flake's brightness stands from another's
uniform vec3 uBrass;
uniform vec4 uBrassIs;
uniform vec4 uTabs;     // the crown's tabs: how many round, the height of their tips, the height their slits end at, the height over which a tab narrows to its point
uniform vec4 uTabsIs;   // a slit's half width, a point's half width, how flat a tab lies, what a cut narrower than a pixel takes
uniform vec4 uPress;    // the pressing of a tab: how far its bosses turn the sheet, what the field loses, how far the grain turns it, pebbles to the radius
uniform float uLoopKeeps; // what the crown's loop keeps of the brass
uniform vec2 uCapCure; // the standing cap's cures: the dark of the crown's field, the grey of its wire
uniform vec4 uHookGlint; // the hook's glint (the word hookglint): its share of the steel's soft light, its blur in steps under the softest; what the wide steel keeps of its soft share, what the thin wire's soft light keeps
uniform vec3 uHookLine; // what the steel's mirror keeps of its roughness; the turns between which the broad glint dies out
uniform vec4 uCapMetal; // the cap as metal (the word capmetal): the sheet's soft share and its roughness; the same two on the round of its top
uniform vec4 uCapRound; // how far the sheet faces up where the round's smoother metal begins, is full, ends and is gone
uniform vec2 uCapFar;   // the breadths of a pixel in cap radii between which the round's smoother metal dies out
uniform vec4 uDull;
uniform vec3 uCup;      // the plain cup's own brass: what it keeps of each colour of light
uniform vec4 uCupIs;    // how rough it is, the share of its light that is the room's soft light, how much darker its dark patches are, what the soft light keeps
uniform vec3 uMatte;    // the crown's matte sheet: the sine and the cosine of how far its four side reads lean from the way it faces, and the share of the pool it takes on a ball with its own picture
uniform vec4 uScratch;
uniform vec4 uScratchIs;
uniform vec4 uScuff;
uniform vec4 uScuffIs;
uniform vec4 uSteel;
uniform vec3 uSteelIs;
uniform vec2 uThin;
uniform sampler2D tLights;
uniform vec3 uLights;
uniform vec3 uPoolMetal; // of a bulb's light: the share the sheet takes whatever way it faces, the share a wire takes, the share both take of the far light

precision highp sampler3D;
uniform sampler3D tBulbCells;
uniform sampler2D tBulbs;
uniform vec3 uBulbMin; // the corner of the cells
uniform vec4 uBulbCells; // how many cells each way, and one over a cell's size
uniform vec4 uBulbPool; // the strength, the soft radius squared, one over the reach squared, how many bulbs a place reads
uniform float uBulbThin; // one over the length the needles between thin a bulb's near light by; 0 when they do not
uniform sampler3D tBulbFar;
uniform vec3 uFarMin; // the corner of the far light's room
uniform vec3 uFarInv; // one over that room's size
uniform vec4 uBulbFar; // how much of the far light is on, between which two shares of the strand, and how soft that edge is
uniform vec4 uFarShape; // the core squared, one over the fade, one over the reach squared, the strength times the soft radius squared
// What the far light already holds of one bulb this far off.
float bulbFarOf(float dd) {
  if (uBulbFar.x <= 0.0) return 0.0;
  float left = max(1.0 - dd * uFarShape.z, 0.0);
  return uFarShape.w * left * left * exp(-sqrt(dd) * uFarShape.y) / (dd + uFarShape.x);
}
vec3 bulbFarAt(vec3 at) {
  if (uBulbFar.x <= 0.0) return vec3(0.0);
  vec3 uvw = (at - uFarMin) * uFarInv;
  if (any(lessThan(uvw, vec3(0.0))) || any(greaterThan(uvw, vec3(1.0)))) return vec3(0.0);
  vec4 far = texture(tBulbFar, uvw);
  float shown = smoothstep(uBulbFar.y - uBulbFar.w, uBulbFar.y, far.a) * (1.0 - smoothstep(uBulbFar.z, uBulbFar.z + uBulbFar.w, far.a));
  return far.rgb * (uBulbFar.x * shown);
}
int bulbsAt(vec3 at, out vec4 to[4], out vec3 light[4]) {
  int most = int(uBulbPool.w + 0.5);
  if (most == 0) return 0;
  vec3 cell = floor((at - uBulbMin) * uBulbCells.w);
  if (any(lessThan(cell, vec3(0.0))) || any(greaterThanEqual(cell, uBulbCells.xyz))) return 0;
  vec4 ids = texelFetch(tBulbCells, ivec3(cell), 0);
  int n = 0;
  for (int k = 0; k < 4; k += 1) {
    if (k >= most) break;
    int id = int(ids[k] + 0.5) - 1;
    if (id < 0) break;
    vec4 bulb = texelFetch(tBulbs, ivec2(0, id), 0);
    vec3 d = bulb.xyz - at;
    float dd = dot(d, d);
    // Whole at the glass, falling with the square of the distance, and gone at the reach.
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    float near = uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    // The needles between the bulb and this place thin it (the look word pools).
    if (uBulbThin > 0.0) near *= exp(-sqrt(dd) * uBulbThin);
    float share = bulb.w * max(near - bulbFarOf(dd), 0.0);
    if (share <= 0.0) continue;
    to[n] = vec4(d * inversesqrt(max(dd, 1e-10)), sqrt(dd));
    light[n] = texelFetch(tBulbs, ivec2(1, id), 0).rgb * share;
    n += 1;
  }
  return n;
}
vec3 bulbGlowAt(vec3 at, int skip) {
  vec3 glow = bulbFarAt(at);
  int most = int(uBulbPool.w + 0.5);
  if (most == 0) return glow;
  vec3 cell = floor((at - uBulbMin) * uBulbCells.w);
  if (any(lessThan(cell, vec3(0.0))) || any(greaterThanEqual(cell, uBulbCells.xyz))) return glow;
  vec4 ids = texelFetch(tBulbCells, ivec3(cell), 0);
  for (int k = 0; k < 4; k += 1) {
    if (k >= most) break;
    int id = int(ids[k] + 0.5) - 1;
    if (id < 0) break;
    if (id == skip) continue;
    vec4 bulb = texelFetch(tBulbs, ivec2(0, id), 0);
    vec3 d = bulb.xyz - at;
    float dd = dot(d, d);
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    float near = uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    if (uBulbThin > 0.0) near *= exp(-sqrt(dd) * uBulbThin);
    glow += texelFetch(tBulbs, ivec2(1, id), 0).rgb * (bulb.w * max(near - bulbFarOf(dd), 0.0));
  }
  return glow;
}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;
varying vec3 vLocal;
varying float vId;
varying vec4 vShape;
uniform vec4 uRibs;
uniform vec3 uQuilt;
uniform vec2 uQuiltFine; // the pixels of a diamond drawn smooth and in full

uniform vec2 uRibsEnds; // the two heights between which the lobes run out toward the cap
vec3 ribLobe(vec3 unit, float count, vec2 is) {
  float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
  // At the very top and foot there is no turn to read: any stands for it, since the lobes are nothing there.
  float t = waist > 1e-6 ? fract(atan(-unit.z, unit.x) * count / 6.2831853) - 0.5 : 0.0;
  float s = 2.0 * abs(t);
  float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);
  float slope = s < is.y ? 2.0 * s : 2.0 * is.y * (1.0 - s) / (1.0 - is.y);
  float w = clamp((unit.y - uRibsEnds.x) / (uRibsEnds.y - uRibsEnds.x), 0.0, 1.0);
  float keeps = 1.0 - w * w * (3.0 - 2.0 * w);
  float fades = -6.0 * w * (1.0 - w) / (uRibsEnds.y - uRibsEnds.x) * waist;
  float deep = is.x * waist * keeps;
  return vec3(deep * fall / is.y, is.x * keeps * slope * sign(t) * count / (3.14159265 * is.y), is.x * (waist * fades - unit.y * keeps) * fall / is.y);
}


vec3 quiltFace(vec3 unit, float count, vec3 is) {
  float y = clamp(unit.y, -0.9999, 0.9999);
  float waist = sqrt(1.0 - y * y);
  float per = count / 6.2831853;
  float u = atan(-unit.z, unit.x) * per;
  float v = 0.5 * log((1.0 + y) / (1.0 - y)) * per;
  float x = 2.0 * fract(u + v) - 1.0;
  float z = 2.0 * fract(u - v) - 1.0;
  bool first = abs(x) >= abs(z);
  float m = first ? abs(x) : abs(z);
  float w = clamp((abs(y) - is.y) / (is.z - is.y), 0.0, 1.0);
  float keeps = 1.0 - w * w * (3.0 - 2.0 * w);
  float fades = -6.0 * w * (1.0 - w) / (is.z - is.y) * sign(y) * waist;
  float round = 2.0 * per * (first ? sign(x) : sign(z));
  float up = 2.0 * per * (first ? sign(x) : -sign(z));
  return vec3(is.x * waist * keeps * m, is.x * keeps * round, is.x * (keeps * up + (waist * fades - y * keeps) * m));
}


float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// One speck in a cell of a grid, or none: 1 at its middle, 0 outside it.
float speck(vec3 p, float share, float size, float seed) {
  vec3 cell = floor(p);
  if (hash3(cell + seed) > share) return 0.0;
  vec3 at = 0.25 + 0.5 * vec3(hash3(cell + seed + 1.7), hash3(cell + seed + 5.3), hash3(cell + seed + 9.1));
  float wide = size * (0.4 + 0.6 * hash3(cell + seed + 2.9));
  return 1.0 - smoothstep(wide * 0.6, wide, length(fract(p) - at));
}

// Dust on a flat sheet: single specks, each anywhere in its own cell of a grid and of its own size, so that no
// row and no pair shows; the nine cells round a place are asked, since a speck may lie over its cell's edge.
float dustSpecks(vec2 p, float share, float size, float seed) {
  if (share <= 0.0) return 0.0;
  vec2 cell = floor(p);
  float most = 0.0;
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      if (hash3(vec3(c, seed)) > share) continue;
      vec2 at = c + vec2(hash3(vec3(c, seed + 1.7)), hash3(vec3(c, seed + 5.3)));
      float lot = hash3(vec3(c, seed + 2.9));
      float wide = size * (0.3 + 0.7 * lot * lot);
      most = max(most, 1.0 - smoothstep(wide * 0.5, wide, length(p - at)));
    }
  }
  return most;
}

// A few short hairs on the same sheet: each a straight line of its own length lying its own way.
float dustHairs(vec2 p, float share, vec3 form, float seed) {
  if (share <= 0.0) return 0.0;
  vec2 cell = floor(p);
  float most = 0.0;
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      if (hash3(vec3(c, seed)) > share) continue;
      vec2 at = c + vec2(hash3(vec3(c, seed + 1.3)), hash3(vec3(c, seed + 6.1)));
      vec2 way = normalize(vec2(hash3(vec3(c, seed + 3.3)), hash3(vec3(c, seed + 7.7))) * 2.0 - 1.0 + vec2(1e-4, 0.0));
      float reach = mix(form.x, form.y, hash3(vec3(c, seed + 4.1)));
      vec2 q = p - at;
      float off = length(q - way * clamp(dot(q, way), -reach, reach));
      most = max(most, 1.0 - smoothstep(form.z * 0.5, form.z, off));
    }
  }
  return most;
}

// A slow cloud from 0 to 1: the grid's own numbers, run softly into each other.
float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}

// One pit of a new mirror's silvering in a cell of a grid, or none: how deep it is here, 1 in a large pit's core,
// 0 outside it. away is the way out of the ball at this place, fine the cells one pixel spans, own the ball's
// number. A pit lies on the glass: only how far across the glass a place stands from the pit's middle is asked,
// and a pit whose middle the glass passes by further than uPitLaw.w is not there at all (the last uPitCore.w of
// that is its edge), so a pit is not a paler cut of itself. Its width is its own (uPits.z at the most, uPitLaw.x
// of that at the least, most of them small: uPitLaw.y), and one finer than a pixel is left out. From its core it
// pales to nothing at its edge. A small pit is paler and flatter than a large one, as M2's are: under uPitPale.x
// of the largest width it is uPitPale.z as deep, from uPitPale.y on wholly deep; its core is uPitCore.x of its
// half width under uPitCore.y of the largest width and uPitLaw.z from uPitCore.z on. Its outline is pushed in and
// out by a cloud of a few lobes round it and a finer one (uPitRag). No pit is round: each is uPitLay.z times as
// long as wide, and of the small ones uPitForm.x are dashes, uPitLay.y to uPitForm.y times as long as wide (a
// dash gains uPitLay.w of that in length and loses the rest in width). All of a ball's pits lie nearly one way,
// along the rings round one line through the ball that is the ball's own; uPitLay.x is how far a pit strays from
// it. Some are split by a bare line across (uPitForm.z of them, uPitForm.w of the half width wide).
float pitAt(vec3 p, vec3 away, float share, float fine, float own) {
  vec3 cell = floor(p) + own;
  if (hash3(cell) > share) return 0.0;
  float rel = mix(uPitLaw.x, 1.0, pow(hash3(cell + 2.9), uPitLaw.y));
  float wide = uPits.z * rel;
  float shown = smoothstep(0.7, 1.4, 2.0 * wide / fine);
  if (shown <= 0.0) return 0.0;
  vec3 at = 0.5 + (0.5 - min(0.44, wide + 0.04)) * (2.0 * vec3(hash3(cell + 1.7), hash3(cell + 5.3), hash3(cell + 9.1)) - 1.0);
  vec3 d = fract(p) - at;
  float deep = abs(dot(d, away));
  if (deep >= uPitLaw.w) return 0.0;
  d -= away * dot(d, away);
  vec3 lay = vec3(hash3(vec3(own, 1.1, 2.3)), hash3(vec3(own, 4.7, 6.1)), hash3(vec3(own, 8.3, 9.7))) - 0.5;
  lay /= max(1e-3, length(lay));
  vec3 axis = cross(away, lay + uPitLay.x * (vec3(hash3(cell + 11.3), hash3(cell + 13.7), hash3(cell + 17.9)) - 0.5));
  axis /= max(1e-6, length(axis));
  float along = dot(d, axis);
  float large = smoothstep(uPitPale.x, uPitPale.y, rel);
  float lot = hash3(cell + 23.1);
  float longer = lot > 1.0 - uPitForm.x ? mix(uPitLay.y, uPitForm.y, (lot - (1.0 - uPitForm.x)) / uPitForm.x) : uPitLay.z;
  longer = mix(longer, uPitLay.z, large);
  vec2 oval = vec2(along / pow(longer, uPitLay.w), length(d - axis * along) * pow(longer, 1.0 - uPitLay.w));
  float lobe = 2.0 * cloud(d / wide * uPitRag.y + floor(p) + own + 3.1) - 1.0;
  // Near (the word nearpits) a pit is drawn wider about its own middle, and its depth and cores are the near ones.
  float nearer = 1.0 - smoothstep(uPitNear.x, uPitNear.y, fine);
  float r = length(oval) / (wide * mix(1.0, uPitNear.z, nearer)) + uPitRag.x * lobe + uPitRag.z * (2.0 * cloud(d / wide * uPitRag.w + floor(p) + own + 19.7) - 1.0);
  float depth = (1.0 - smoothstep(mix(mix(uPitCore.x, uPitNearCore.x, nearer), mix(uPitLaw.z, uPitNearCore.y, nearer), smoothstep(uPitCore.y, uPitCore.z, rel)), 1.0, r)) * mix(mix(uPitPale.z, uPitNear.w, nearer), 1.0, large);
  if (hash3(cell + 29.3) < uPitForm.z) depth *= smoothstep(0.0, uPitForm.w, abs(along / wide + 0.5 * lobe + 0.6 * (hash3(cell + 31.7) - 0.5)));
  return depth * shown * (1.0 - smoothstep(uPitLaw.w * (1.0 - uPitCore.w), uPitLaw.w, deep));
}

// The balls' gleam: what the crown gives back of the bulbs' light together where this ball hangs (main sets it).
vec3 firGlow = vec3(0.0);
// How small a copy of the shared picture a mirrored line reads so that no more than so many of its texels fall
// on one pixel: the halvings. A pixel's span of the line is the mean of its two ways, which is the same all over
// a round ball. The ball with a picture of its own reads it as it did.
float fineLod(vec3 way) {
  if (uOwn > 0.5) return 0.0;
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + log2(max(span * 0.3183098861837907, 1e-6)), 0.0, uLods);
}
// The word fineroom: the same of the fine picture, which has uFineMore halvings more.
float fineLodMore(vec3 way) {
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + uFineMore + log2(max(span * 0.3183098861837907, 1e-6)), 0.0, uLods + uFineMore);
}
// The room along a line from a place: the picture read toward where the line meets the room's walls.
vec3 room(vec3 from, vec3 way, float blur) {
  if (uOwn > 0.5) return textureLod(tRoom, way, blur).rgb;
  vec3 p = (uToBox * vec4(from, 1.0)).xyz;
  vec3 d = mat3(uToBox) * way;
  vec3 wall = mix(uBoxMin, uBoxMax, step(0.0, d));
  vec3 toward = mix(vec3(-1.0), vec3(1.0), step(0.0, d));
  vec3 t3 = (wall - p) * toward / max(abs(d), vec3(1e-6));
  float t = max(0.0, min(min(t3.x, t3.y), t3.z));
  vec3 seen = textureLod(tRoom, uFromBox * (p + d * t - uTakenAt), blur).rgb;
  if (uCrown.a <= 0.0) return seen;
  // The crown stands in the line's way for as long as the line runs inside its cone.
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = max(uCone.y * (uCone.x - s.y), 1e-4);
    // A step counts by the share of its own stride that runs between the cone's lower end and its point, so no
    // step falls out whole at either end: the soft band is the step's own length along the line.
    float stepEnd = s.y + e.y * stride;
    float stepTop = max(s.y, stepEnd);
    float stepLow = min(s.y, stepEnd);
    float stepShare = clamp((min(stepTop, uCone.x) - max(stepLow, uCone.z) + 1e-4) / (stepTop - stepLow + 1e-4), 0.0, 1.0);
    float within = stepShare * (1.0 - smoothstep(r * 0.85, r, length(s.xz)));
    inside += within * stride;
    at += stride;
    stride *= 1.45;
  }
  return mix(seen, uCrown.rgb + firGlow, 1.0 - exp(-uCrown.a * inside));
}
// The word fineroom: the same line read from the fine picture (the mirror's sharp read alone).
vec3 roomFine(vec3 from, vec3 way, float blur) {
  if (uOwn > 0.5) return textureLod(tRoom, way, blur).rgb;
  vec3 p = (uToBox * vec4(from, 1.0)).xyz;
  vec3 d = mat3(uToBox) * way;
  vec3 wall = mix(uBoxMin, uBoxMax, step(0.0, d));
  vec3 toward = mix(vec3(-1.0), vec3(1.0), step(0.0, d));
  vec3 t3 = (wall - p) * toward / max(abs(d), vec3(1e-6));
  float t = max(0.0, min(min(t3.x, t3.y), t3.z));
  vec3 seen = textureLod(tRoomFine, uFromBox * (p + d * t - uTakenAt), blur).rgb;
  if (uCrown.a <= 0.0) return seen;
  // The crown stands in the line's way for as long as the line runs inside its cone.
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = max(uCone.y * (uCone.x - s.y), 1e-4);
    // A step counts by the share of its own stride that runs between the cone's lower end and its point, so no
    // step falls out whole at either end: the soft band is the step's own length along the line.
    float stepEnd = s.y + e.y * stride;
    float stepTop = max(s.y, stepEnd);
    float stepLow = min(s.y, stepEnd);
    float stepShare = clamp((min(stepTop, uCone.x) - max(stepLow, uCone.z) + 1e-4) / (stepTop - stepLow + 1e-4), 0.0, 1.0);
    float within = stepShare * (1.0 - smoothstep(r * 0.85, r, length(s.xz)));
    inside += within * stride;
    at += stride;
    stride *= 1.45;
  }
  return mix(seen, uCrown.rgb + firGlow, 1.0 - exp(-uCrown.a * inside));
}

// The pressing of one tab of the crown: how high the sheet stands, 0 the field and 1 a boss's top. at: across the
// tab from -1 to 1 (slit to slit) and up it from 0 (its tip) to 1 (where the slits end). A leaf, a smaller one on
// either side of it and a bud under it.
float bosses(vec2 at) {
  float h = 1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.64)) / vec2(0.24, 0.2)));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((vec2(abs(at.x), at.y) - vec2(0.42, 0.5)) / vec2(0.16, 0.14)))));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.32)) / vec2(0.13, 0.1)))));
  return h;
}

// The light that falls on a matte face from its own side of the room: five soft reads, one the way the face looks
// and four leant from it all round, each weighed as a matte face takes it. So a face turned to a dark place still
// holds the light of the lamps beside that place, as a mirrored line does not.
vec3 fallsOn(vec3 from, vec3 n, float lod) {
  vec3 a = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
  vec3 c = cross(n, a);
  vec3 sum = room(from, n, lod);
  sum += uMatte.y * (room(from, n * uMatte.y + a * uMatte.x, lod) + room(from, n * uMatte.y - a * uMatte.x, lod) + room(from, n * uMatte.y + c * uMatte.x, lod) + room(from, n * uMatte.y - c * uMatte.x, lod));
  return sum / (1.0 + 4.0 * uMatte.y);
}

// The lit bulbs near this ball along a mirrored line: each a round point where the line passes it. A point
// narrower than uLights.z pixels is drawn that wide and as much dimmer.
vec3 bulbs(vec3 way) {
  if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  float px = uLights.z * length(fwidth(r));
  int row = int(vId + 0.5);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 16; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = a.w / far;
    float wide = max(size, px);
    float off = sqrt(max(0.0, 2.0 - 2.0 * dot(r, to / far)));
    float spot = (1.0 - smoothstep(0.6 * wide, wide, off)) * (size * size) / (wide * wide);
    if (spot > 0.0) sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * spot;
  }
  return sum * uLights.y;
}

// A wide gleam, as the satin lacquer's: the room about a mirrored line, thirteen reads of a small copy of the
// picture (the one at lod) weighed as a bell wide radians wide. The reads stand round the line on two rings, by
// a frame that turns evenly with the line everywhere but straight down.
vec3 wideRoom(vec3 from, vec3 way, float wide, float lod) {
  float a = 1.0 / (1.0 + max(way.y, -0.9999));
  float b = -way.x * way.z * a;
  vec3 side = vec3(1.0 - way.x * way.x * a, -way.x, b);
  vec3 up = vec3(b, -way.z, 1.0 - way.z * way.z * a);
  vec3 sum = room(from, way, lod);
  for (int i = 0; i < 6; i += 1) {
    float turn = 1.0471976 * float(i);
    sum += 0.7261 * room(from, normalize(way + 0.8 * wide * (side * cos(turn) + up * sin(turn))), lod);
    turn += 0.5235988;
    sum += 0.2780 * room(from, normalize(way + 1.6 * wide * (side * cos(turn) + up * sin(turn))), lod);
  }
  return sum / 7.0246;
}

// The lit bulbs near this ball in a wide gleam: each a bell wide radians wide about the mirrored line, with all
// of its light in it.
vec3 wideBulbs(vec3 way, float wide) {
  if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  int row = int(vId + 0.5);
  float twice = 2.0 * wide * wide;
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 16; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = a.w / far;
    float off = 2.0 - 2.0 * dot(r, to / far);
    sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * exp(-off / twice) * size * size / twice;
  }
  return sum * uLights.y;
}

// One flake of glitter at a place of the ball's own field. The field is the six sides of a cube round the ball,
// each cut into cells (so many to the ball's radius, a cell nearly as wide at a side's corner as in its middle),
// and each cell holds one flake: it lies somewhere in its cell, reaches as far as its neighbours let it, leans
// from the glass its own way (by a bell uGlitter.z wide) and is of its own brightness. The field is the ball's own
// and no clock, lens or pixel is in it, so a flake stays where it is on the glass and lies as it lies: what the
// lens does changes only what the flake mirrors. px: the width of a pixel there, in cells; the seam between two
// flakes is drawn that soft. Gives the flake's light (the room along its mirrored line, read from a small copy,
// and the bulbs near the ball), weighed by how much of the pixel the flake fills.
// What the flake drawn last gives of the lit bulbs alone (a part of what flake gives): a lit bulb in a flake is a
// point of light, and the flake's own clear face gives a share of it back uncoloured.
vec3 flakeBulbs;
vec3 flake(vec3 b, float cells, float px, vec3 n, vec3 side, vec3 up, vec3 eye, float seed) {
  vec3 a = abs(b);
  float face;
  vec2 q;
  if (a.x >= a.y && a.x >= a.z) { face = b.x > 0.0 ? 0.0 : 1.0; q = b.yz / a.x; }
  else if (a.y >= a.z) { face = b.y > 0.0 ? 2.0 : 3.0; q = b.zx / a.y; }
  else { face = b.z > 0.0 ? 4.0 : 5.0; q = b.xy / a.z; }
  vec2 p = (atan(q) * 0.6366198 + 0.5) * cells * 1.5707963;
  vec2 cell = floor(p);
  float near = 9.0;
  float next = 9.0;
  vec3 key = vec3(0.0);
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      vec3 k = vec3(c, face * 37.0 + seed);
      float d = length(p - c - 0.15 - 0.7 * vec2(hash3(k + 1.7), hash3(k + 5.3)));
      if (d < near) { next = near; near = d; key = k; }
      else if (d < next) next = d;
    }
  }
  // A seam this soft leaves the flakes 0.99 less 0.93 of its width of the glass, counted over a field of them;
  // the flake is weighed up by as much, so that the flakes together give the same light at every width.
  float seam = clamp(px, 0.08, 0.5);
  float fills = smoothstep(0.0, seam, next - near) / (0.99 - 0.93 * seam);
  float turn = 6.2831853 * hash3(key + 2.9);
  float lean = uGlitter.z * sqrt(-2.0 * log(1.0 - 0.98 * hash3(key + 7.3)));
  // A few flakes lie loose and lean much farther than the rest: in a dark place of the ball one of them finds a
  // lamp and stands alone as a glint (O1's dark places are sown with them).
  if (hash3(key + 11.9) < uGlitterLoose.x) lean *= uGlitterLoose.y;
  float lot = hash3(key + 9.1);
  vec3 way = reflect(-eye, normalize(n + lean * (side * cos(turn) + up * sin(turn))));
  lot *= lot;
  float gives = fills * (1.0 - uGlitterOf.w + 5.0 * uGlitterOf.w * lot * lot);
  flakeBulbs = gives * wideBulbs(way, uGlitterIs.y);
  return gives * room(vWorld, way, uLods - uGlitterIs.x) + flakeBulbs;
}

// The fine scratches on the side of a plain cup, as M1's has them: a few sheaves of straight hairlines, each sheaf
// at its own place round the cup and at its own slant, each line of its own length. at: the place on the side
// (the turn round the cup in radians, the height in cap radii). wide: the width a line is drawn with. x: how
// strongly a line shows there; y: under a half the sheaf is dark, over it bright.
vec2 scratches(vec2 at, float wide, float seed) {
  float n = uScratch.x;
  float cell = floor((at.x / 6.2831853 + 0.5) * n);
  vec2 best = vec2(0.0);
  for (int k = -1; k <= 1; k += 1) {
    float c = mod(cell + float(k), n);
    vec3 h = vec3(hash3(vec3(c, seed, 1.3)), hash3(vec3(c, seed, 4.1)), hash3(vec3(c, seed, 7.7)));
    float mid = ((c + 0.2 + 0.6 * h.x) / n - 0.5) * 6.2831853;
    float da = at.x - mid;
    da -= 6.2831853 * floor(da / 6.2831853 + 0.5);
    vec2 q = vec2(da, at.y - mix(uScratchIs.x, uScratchIs.y, 0.2 + 0.6 * h.y));
    float slant = (0.3 + 0.9 * h.z) * (h.x > 0.5 ? 1.0 : -1.0);
    vec2 along = vec2(cos(slant), sin(slant));
    float u = dot(q, along);
    float v = dot(q, vec2(-along.y, along.x));
    float line = floor(v / uScratch.y + 0.5);
    float lot = hash3(vec3(c * 17.0 + line, seed, 2.2));
    float lines = 1.0 + floor(uScratch.w * hash3(vec3(c, seed, 9.9)));
    float reach = mix(uScratchIs.z, uScratchIs.w, lot);
    float s = step(abs(line), lines) * step(lot, 0.8)
      * (1.0 - smoothstep(wide * 0.5, wide, abs(v - line * uScratch.y)))
      * (1.0 - smoothstep(reach * 0.7, reach, abs(u - (lot - 0.5) * reach)));
    if (s > best.x) best = vec2(s, hash3(vec3(c, seed, 5.5)));
  }
  return best;
}

// The scuffed patch of a plain cup, as M1 shows it: no stain but a knot of fine dark hairlines, most of them
// running up the cup, a few across them at a slant. p: the place from the patch's middle (the turn round the cup
// and the height, both in cap radii). wide: the width a line is drawn with. 1 on a line, 0 off it.
float scuffLines(vec2 p, float wide, float seed) {
  vec2 size = uScuff.xy;
  float most = 0.0;
  float pitch = 2.0 * size.x / uScuffIs.x;
  float cell = floor(p.x / pitch);
  for (int k = -1; k <= 1; k += 1) {
    float c = cell + float(k);
    if (abs((c + 0.5) * pitch) > size.x) continue;
    vec3 h = vec3(hash3(vec3(c, seed, 11.3)), hash3(vec3(c, seed, 14.1)), hash3(vec3(c, seed, 17.7)));
    float lean = (h.y - 0.5) * uScuffIs.w;
    float reach = size.y * mix(0.2, 0.9, h.z * h.z);
    vec2 q = p - vec2((c + 0.15 + 0.7 * h.x) * pitch, (hash3(vec3(c, seed, 19.9)) - 0.5) * 2.0 * (size.y - reach));
    vec2 along = vec2(sin(lean), cos(lean));
    float s = (1.0 - smoothstep(wide * 0.5, wide, abs(dot(q, vec2(along.y, -along.x)))))
      * (1.0 - smoothstep(reach * 0.75, reach, abs(dot(q, along))));
    most = max(most, s * (0.45 + 0.55 * hash3(vec3(c, seed, 23.1))));
  }
  for (int i = 0; i < 6; i += 1) {
    if (float(i) >= uScuffIs.y) break;
    vec3 h = vec3(hash3(vec3(float(i), seed, 31.3)), hash3(vec3(float(i), seed, 34.1)), hash3(vec3(float(i), seed, 37.7)));
    float slant = (0.45 + 0.6 * h.z) * (h.x > 0.5 ? 1.0 : -1.0);
    float reach = size.x * mix(0.35, 0.95, hash3(vec3(float(i), seed, 39.9)));
    vec2 q = p - (vec2(h.x, h.y) - 0.5) * size * 1.3;
    vec2 along = vec2(cos(slant), sin(slant));
    float s = (1.0 - smoothstep(wide * 0.5, wide, abs(dot(q, vec2(-along.y, along.x)))))
      * (1.0 - smoothstep(reach * 0.6, reach, abs(dot(q, along))));
    most = max(most, s);
  }
  return most;
}

void main() {
  // The ball's number comes to a pixel over a triangle, and may be a last place off from one pixel to the next. A
  // hash of it moves by a few hundredths with that last place, so a speck whose cell's hash lies that near its
  // share was there at one pixel and not at its neighbour, cut along the triangle; and a rule of the whole ball
  // (how worn it is) could say most at one pixel and none at the next. So the whole number the ball was given is
  // taken back out of it, and every seed of a hash is of that: the same at every pixel of the ball. The soft
  // clouds read the number as it comes: a last place moves them by nothing that is seen.
  float own = floor(vWhat.y / 0.37 + 0.5) * 0.37;
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vNormal);
  // How far the face turns from one pixel to the next: about 1 on a wire three pixels wide, 0.1 on one thirty wide.
  float turns = length(fwidth(n));
  if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {
    // A ribbed ball, or a quilted one: the face leans by its lobe's or its diamond's own slope, round the ball and
    // up it. A lobe or a diamond narrower than a few pixels is drawn smooth.
    vec3 unit = normalize(vField);
    bool ribbed = vShape.w > 0.0;
    vec3 lobe = ribbed ? ribLobe(unit, vShape.w, uRibs.xy) : quiltFace(unit, -vShape.w, uQuilt);
    float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
    float wide = waist / max(length(fwidth(unit)) * abs(vShape.w) / 6.2831853, 1e-6);
    float fine = ribbed ? smoothstep(uRibs.z, uRibs.w, wide) : smoothstep(uQuiltFine.x, uQuiltFine.y, wide);
    vec3 up = normalize(vShape.xyz);
    vec3 rise = up - n * dot(up, n);
    float tall = length(rise);
    if (tall > 1e-4 && fine > 0.0) {
      rise /= tall;
      vec3 round = cross(rise, n);
      vec3 leant = normalize(n + fine * (round * lobe.y + rise * lobe.z) / (1.0 - lobe.x));
      // A face that leans away from the eye is hidden by its own lobe: the nearest that is seen stands for it.
      float away = dot(leant, eye);
      if (dot(n, eye) > 0.0 && away < 0.02) leant = normalize(leant + eye * (0.02 - away));
      n = leant;
    }
  }
  vec3 col;
  // The balls' gleam: the glass mirrors the lit fir. The crown in the shared picture's place gives back a share of
  // the light of all the bulbs together where the ball hangs, in the lit needles' colour.
  if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow = vec3(0.08, 0.1, 0.035) * bulbFarAt((uToTree * vec4(vWorld, 1.0)).xyz);
  if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {
    // Glitter: the ball's lacquer under a coat of fine flakes (flake, above), brighter where the room is bright
    // about the mirrored line and a point of light where one flake mirrors a lamp or a bulb. A flake is never
    // drawn narrower than uGlitter.y pixels: where the finest cells would be, cells of twice the width take their
    // place, and so on, each grid running softly into the next as the ball goes off; past the coarsest the flakes
    // run into the wide gleam they make together. So nothing smaller than a pixel is drawn, and nothing crawls.
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    // How far the glass is turned from the lens here (1 less the cosine): the glass's own, before the drifts.
    float turned = 1.0 - dot(n, eye);
    // The flakes lie in drifts, not flat on the glass: slow clouds of the ball's own tilt them all one way over a
    // place, a wide drift and a lesser one in it. So the dark of the room stands in the ball in ragged places and
    // not as one round patch (O1 has none).
    vec3 dp = b * uGlitterDrift.x;
    vec3 drift = vec3(cloud(dp + vWhat.y), cloud(dp + vWhat.y + 17.3), cloud(dp + vWhat.y + 41.7)) - 0.5;
    drift += 0.5 * (vec3(cloud(dp * 2.7 + vWhat.y + 5.1), cloud(dp * 2.7 + vWhat.y + 23.9), cloud(dp * 2.7 + vWhat.y + 57.3)) - 0.5);
    n = normalize(n + uGlitterDrift.y * drift);
    // Toward the rim the flakes one sees are those turned to the lens (one that lies with the glass there is seen
    // edge on and shows nothing of itself): they mirror the room beside the ball and not the ground behind it, so
    // the rim is no darker than the middle (O1's is the lighter of the two).
    n = normalize(n + uGlitterDrift.z * smoothstep(uGlitterRim.z, 1.0, turned) * eye);
    vec3 way = reflect(-eye, n);
    // A frame on the glass that turns with the ball about its upright, so that a flake's lean is the ball's own.
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
    vec3 up = cross(n, side);
    // The width of a pixel on the glass, in the ball's radius: the mean of its two ways, so that a flake keeps
    // its own shape where the glass turns from the lens and is not drawn out along the rim.
    float px = sqrt(length(dFdx(b)) * length(dFdy(b)));
    float level = max(0.0, log2(max(uGlitter.x * uGlitter.y * px, 1e-6)));
    float low = min(floor(level), uGlitter.w);
    float into = level < uGlitter.w ? smoothstep(0.0, 1.0, level - low) : 0.0;
    float cells = uGlitter.x * exp2(-low);
    vec3 lit = flake(b, cells, px * cells, n, side, up, eye, own + 13.0 * low);
    vec3 points = flakeBulbs;
    if (into > 0.0) {
      lit = mix(lit, flake(b, 0.5 * cells, 0.5 * px * cells, n, side, up, eye, own + 13.0 * (low + 1.0)), into);
      points = mix(points, flakeBulbs, into);
    }
    // At the rim a flake is seen edge on and is narrower than a pixel whatever its cell: there too the flakes run
    // into their gleam.
    float off = max(smoothstep(uGlitter.w, uGlitter.w + 1.0, level), smoothstep(uGlitterRim.x, uGlitterRim.y, turned));
    // The flakes together: the room about the mirrored line, as wide as their leaning makes it. Most flakes are
    // finer than any that is drawn, and give this light with no grain; the drawn ones are the coarse few among
    // them, and stand over it by their share (uGlitterHue.w).
    float wide = 2.0 * uGlitter.z;
    vec3 all = wideRoom(vWorld, way, wide, uLods - 2.0) + wideBulbs(way, wide);
    lit = mix(all, lit, uGlitterHue.w * (1.0 - off));
    points *= uGlitterHue.w * (1.0 - off);
    // The flakes do not lie evenly: a slow cloud says where they are fewer.
    float thin = 1.0 - uGlitterIs.w * smoothstep(0.35, 0.8, cloud(b * uGlitterIs.z + vWhat.y));
    // Seen edge on, the flakes stand a little in one another's way.
    float edge = 1.0 - (1.0 - uGlitterRim.w) * smoothstep(uGlitterRim.z, 1.0, turned);
    vec3 soft = room(vWorld, n, uLods - 1.0);
    // The pale glitter: as the lacquer's own colour pales the flake's warm hue gives way to the lacquer's own
    // hue (a share of it over white), so a pale ball's flakes are of its colour. A strong colour (the red, the
    // gold) takes the warm hue whole, as it did.
    float paleMost = max(vLacquer.r, max(vLacquer.g, vLacquer.b));
    float strong = smoothstep(0.4, 0.65, 1.0 - min(vLacquer.r, min(vLacquer.g, vLacquer.b)) / max(paleMost, 1e-6));
    vec3 flakeHue = strong >= 1.0 ? uGlitterHue.rgb : mix(max(mix(vec3(1.0), vLacquer / max(paleMost, 1e-6), 1.2), vec3(0.0)), uGlitterHue.rgb, strong);
    vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * flakeHue;
    // The glitter shows a bright light paler (glitter.whiten), as the mirror and the satin do: what a flake gives
    // back is drawn to its own greatest part where it is bright, before the lacquer colours it.
    float whitenLit = max(lit.r, max(lit.g, lit.b));
    lit = mix(lit, vec3(whitenLit), 0.9 * smoothstep(0.2, 0.6, whitenLit));
    float whitenPoints = max(points.r, max(points.g, points.b));
    points = mix(points, vec3(whitenPoints), 0.9 * smoothstep(0.2, 0.6, whitenPoints));
    // The pale glitter's body (glitter.body): a pale ball's flakes show the room's light paler at every
    // brightness, by the share the ball's paleness gives, so a silver ball in a warm room is not a brown one. A
    // strong colour takes none of it.
    float bodyBy = 0.7 * (1.0 - strong);
    lit = mix(lit, vec3(max(lit.r, max(lit.g, lit.b))), bodyBy);
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), bodyBy);
    // A lit bulb in a flake: a share of it comes back uncoloured, so the brightest stand as white points (O1's glints).
    col = vLacquer * uGlitterOf.z * soft + uGlitterOf.x * thin * edge * (tint * lit + uGlitterDrift.w * max(vec3(0.0), vec3(1.0) - tint) * points);
  } else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {
    // Satin glass: a lacquer that scatters. It shows the room as a wide gleam about the mirrored line and as the
    // soft light that falls on it, both in the lacquer's colour; over them a little of the gleam in its own white,
    // more at a low angle. No line of the room is seen in it, and it wears none of the mirror's age.
    if (dot(n, eye) < 0.0) n = -n;
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    vec3 way = reflect(-eye, n);
    vec3 gleam = wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x);
    vec3 soft = room(vWorld, n, uLods - 1.0);
    // The satin shows the light it reads paler (satin.pale): a share of the gleam drawn to its own greatest part,
    // the body's share where the gleam is dim and the sheen's where it is bright; the soft light by the body's.
    float top = max(gleam.r, max(gleam.g, gleam.b));
    gleam = mix(gleam, vec3(top), mix(0.25, 0.9, smoothstep(0.2, 0.9, top)));
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), 0.25);
    float face = uSatin.z + (uSatin.w - uSatin.z) * pow(1.0 - facing, 5.0);
    col = vLacquer * (uSatin.x * gleam + uSatin.y * soft) + face * gleam;
    // The balls' gleam: over its wide gleam the satin carries each bulb as a small point where its mirrored line
    // passes the bulb, as the mirror does, a share of it uncoloured (the lacquer's own clear face).
    col += 0.6 * mix(vLacquer, vec3(1.0), 0.5) * bulbs(way);
  } else if (vWhat.x < 0.5) {
    // Mirror glass: the room, tinted by the lacquer; the bare face of the glass adds its own white at a low angle.
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    float k = uWave.y;
    vec3 g = vec3(sin(b.y * k + vWhat.y), sin(b.z * k * 1.31 + vWhat.y * 1.7), sin(b.x * k * 0.83 + vWhat.y * 2.3));
    n = normalize(n + uWave.x * (g - n * dot(g, n)));
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    float face = uGlass + (1.0 - uGlass) * pow(1.0 - facing, 5.0);
    vec3 way = reflect(-eye, n);
    // The finish Mercury is the mirror with its age laid over it: old silver is not clear, so a share of the room
    // is read from a soft copy; its thin places and its rim are the mirror's, by its own numbers.
    bool old = vWhat.z > 2.5;
    float finer = fineLod(way);
    float finerMore = fineLodMore(way);
    vec3 seen;
    // The word fineroom: the sharp read is of the fine picture in a frame that has one.
    if (uFineMore > 0.5 && uOwn < 0.5) {
      seen = roomFine(vWorld, way, finerMore);
    } else {
      seen = room(vWorld, way, finer);
    }
    // The soft copy is kept by itself: silver with its lacquer worn off reads the room from it alone.
    vec3 dim = old ? room(vWorld, way, max(uOldMilk.y, finer)) : seen;
    if (old) seen = mix(seen, dim, uOldMilk.x);
    seen += bulbs(way);
    // The mirror shows a bright light paler (mirror.pale): a share of what it reads is drawn to its own greatest
    // part before the lacquer colours it, the body's share where it is dim and the sheen's where it is bright.
    float paleTop = max(seen.r, max(seen.g, seen.b));
    seen = mix(seen, vec3(paleTop), mix(0.0, 0.9, smoothstep(0.2, 0.6, paleTop)));
    vec3 soft = room(vWorld, n, uLods - 2.0);
    // Toward the rim the ball is seen through more of its lacquer.
    vec3 rimIs = old ? uOldRim : uRim;
    float rim = 1.0 - smoothstep(0.0, rimIs.x, facing);
    // An old lacquer of a light colour lies thin and lets the silver through: O2's gold is a pale champagne on
    // its lamps. A deep one lies thick and covers: O3's red is deeper than a new mirror's and has no milk.
    // The turn reads how deep the asked colour is, not its hue alone: the ball's number carries it past its whole
    // (finishNumber), so a deep colour of a bright hue (Forest, a deep teal) lies thick.
    float light = smoothstep(uOldThin.x, uOldThin.y, dot(vLacquer, vec3(0.2126, 0.7152, 0.0722))) * clamp(1.0 - (vWhat.z - 3.0) / 0.4, 0.0, 1.0);
    vec3 lac = old ? mix(pow(vLacquer, vec3(uOldDeep.x)) * uOldDeep.y, mix(vLacquer, vec3(1.0), uOldThin.z), light) : vLacquer;
    vec3 tint = pow(lac, vec3(1.0 + rimIs.y * rim)) * mix(1.0, rimIs.z, rim);
    // The silvering is not even: slow clouds where it is thin.
    vec3 thin = old ? uOldWorn : uMottle;
    float m = 0.65 * cloud(b * thin.x + vWhat.y) + 0.35 * cloud(b * thin.x * 2.7 + vWhat.y * 1.3);
    vec3 silver = seen * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) + soft * thin.z * smoothstep(0.3, 0.9, m);
    // A speck smaller than a pixel is left out, so that a far ball does not glitter with them: all pits are gone
    // where a pixel spans 0.45 of a cell. The old silvering's fade from 0.12 on, as its looks were approved; a new
    // mirror's from uPitFar.x on, since each of its pits is left out by its own width besides (pitAt).
    float pitStep = length(fwidth(b * uPits.x));
    float pitFine = 1.0 - smoothstep(old ? 0.12 : uPitFar.x, old ? 0.45 : uPitFar.y, pitStep);
    // The pits stand in clusters, as M2 has them: a slow cloud says where they are many and where none.
    vec3 bp = vec3(0.6 * b.x + 0.8 * b.y, -0.48 * b.x + 0.36 * b.y + 0.8 * b.z, 0.64 * b.x - 0.48 * b.y + 0.6 * b.z);
    float pit = 0.0;
    if (pitFine > 0.0 && !old) {
      // A new mirror's pits stand in fields with bare places between (uPitFields: the cloud's bounds, how many of
      // its cells lie along a radius, and the share of the pits that stand in a bare place all the same).
      float field = uPitFields.w + (1.0 - uPitFields.w) * smoothstep(uPitFields.x, uPitFields.y, cloud(b * uPitFields.z + vWhat.y * 0.7));
      pit = pitFine * pitAt(bp * uPits.x, bp, uPits.y * field, pitStep, own);
    } else if (pitFine > 0.0) {
      // The old silvering keeps its pits as they were drawn when its looks were approved: their share of the
      // cells and their size are its own (uOldPitShare, uOldPits.w), and it reads none of a new mirror's but the cells.
      pit = pitFine * speck(bp * uPits.x, uOldPitShare * smoothstep(0.3, 0.75, cloud(b * 2.5 + vWhat.y * 0.7)), uOldPits.w, own);
    }
    col = seen * face + (1.0 - face) * silver * tint * mix(vec3(1.0), old ? uOldPits.rgb : mix(uPitKeeps, uPitNearKeeps, 1.0 - smoothstep(uPitNear.x, uPitNear.y, pitStep)), pit);
    // The balls' gleam: a new mirror's lacquer gives back a share of the soft light that falls on it from the lit
    // fir and the room, in its own colour, as the satin's and the glitter's do. Not the old silvering, and not the
    // ball with a picture of its own.
    if (!old && uOwn < 0.5) col += (1.0 - face) * 0.25 * vLacquer * soft;
    if (old) {
      // The old silvering. Over all a veil of the room's soft light in the lacquer's own colour: the milk of O2's
      // ball, which is why its mirrored dark is a gold and not a black.
      col += soft * vLacquer * uOldMilk.z * mix(uOldDeep.z, 1.0, light);
      // Spots where the silver is gone, at three widths, in clusters: each shows the lacquer in the room's soft
      // light, a little of it uncoloured. So a spot is dark on a mirrored lamp and pale on the mirrored dark. A
      // spot narrower than a pixel is left out.
      vec3 bq = vec3(0.8 * b.x - 0.6 * b.z, b.y, 0.6 * b.x + 0.8 * b.z);
      // They stand thickest along the edge of the silvering, where it flakes first.
      float flakes = 1.0 - smoothstep(uOldWall.x, uOldWall.x + uOldEdge.x, facing);
      float many = max(smoothstep(0.3, 0.7, cloud(b * 3.1 + vWhat.y * 1.9)), uOldEdge.y * flakes);
      float few = smoothstep(0.35, 0.7, cloud(b * 1.7 + vWhat.y * 2.7));
      vec3 fineOf = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldCells);
      float gone = fineOf.x * speck(bq * uOldCells.x, uOldShare.x * many, uOldSize.x, own + 21.0);
      // The wider two are ragged: their places are pushed about by a cloud a little finer than they are.
      vec3 rag = vec3(cloud(b * uOldCells.z * 2.3 + vWhat.y + 3.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 11.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 19.0)) - 0.5;
      vec3 ragMid = vec3(cloud(b * uOldCells.y * 2.3 + vWhat.y + 5.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 13.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 23.0)) - 0.5;
      gone = max(gone, fineOf.y * speck(bp * uOldCells.y + 0.5 * ragMid, uOldShare.y * many, uOldSize.y, own + 37.0));
      gone = max(gone, fineOf.z * speck(bq.zxy * uOldCells.z + 0.7 * rag, uOldShare.z * few, uOldSize.z, own + 53.0));
      col = mix(col, soft * pow(vLacquer, vec3(uOldGone.y)) * uOldGone.x, gone);
      // The worn lacquer of O1's fourth tile: the lacquer is gone in places and the silver stands bare there,
      // grey, dull, tarnished and grained. How much of it a ball has is a number of the ball: of that, one share
      // is one ragged place (where it lies is a number of the ball too), as wide as a round patch that fills
      // that share of the ball's face inside 0.85 of its radius; the rest is spread over the whole ball in
      // lesser patches and flecks, to the foot and round every side.
      // Its wear and where that lies are of the ball's whole number (own, at the head of main): the same at every
      // pixel of the ball.
      float wear = mix(uOldBare.x, uOldBare.y, hash3(vec3(own, 4.3, 5.1)));
      float much = wear / max(uOldBare.y, 1e-3);
      float reach = asin(sqrt(clamp(0.7225 * wear * uOldLeft.w, 0.0, 1.0)));
      float about = 6.2832 * hash3(vec3(own, 8.3, 3.3));
      float high = mix(uOldBareIs.z, uOldBareIs.w, hash3(vec3(own, 3.9, 6.5)));
      vec3 mid = vec3(cos(about) * sqrt(1.0 - high * high), high, sin(about) * sqrt(1.0 - high * high));
      float far = acos(clamp(dot(b, mid), -1.0, 1.0)) / max(reach, 1e-3);
      // Its edge is torn by clouds at three widths, so that islands of silver stand off it and bays of lacquer
      // reach into it. A cloud finer than two pixels to its cell is left out (its mean stands for it), so that a
      // far ball's place has a plainer edge and no weave of half seen cells.
      vec2 tornFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldBareIs.x * vec2(2.6, 6.5));
      float torn = uOldTears.x * cloud(b * uOldBareIs.x + vWhat.y + 40.0) + uOldTears.y * mix(0.5, cloud(b * uOldBareIs.x * 2.6 + vWhat.y + 47.0), tornFine.x) + uOldTears.z * mix(0.5, cloud(b * uOldBareIs.x * 6.5 + vWhat.y + 59.0), tornFine.y);
      float field = far + uOldBare.w * (2.0 * torn - 1.0);
      // The edge is as soft as the settings say and no narrower than a pixel, and never wider than a quarter of
      // the place's half width: the lacquer beyond it is whole.
      float edge = uOldBareIs.y + min(0.5 * fwidth(field), 0.25);
      float bare = step(1e-3, wear) * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, field));
      // How deep in the silver a pixel lies: none at the edge of its place, whole a way inside. The silver is
      // tarnished darkest along its edges.
      float deep = 1.0 - smoothstep(1.0 - uOldTarnish.x, 1.0, field);
      // The lesser patches, over the whole ball: where a slow cloud of the ball's own stands over a height that
      // falls as the ball is more worn (a ball not worn has none, by the step of its wear; one a little worn next
      // to none: the cloud seldom stands so high). The clouds that tear the place's edge tear theirs.
      float lesserFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldLesser.x * 2.3);
      float lay = 0.6 * cloud(b * uOldLesser.x + vWhat.y + 61.0) + 0.4 * mix(0.5, cloud(b * uOldLesser.x * 2.3 + vWhat.y + 67.0), lesserFine) + uOldLesser.w * (torn - 0.5);
      float over = mix(uOldLesser.y, uOldLesser.z, much);
      float layEdge = 0.012 + min(0.5 * fwidth(lay), 0.05);
      bare = max(bare, step(1e-3, wear) * smoothstep(over - layEdge, over + layEdge, lay));
      deep = max(deep, smoothstep(over, over + 0.14 * uOldTarnish.x, lay));
      // Flecks of silver over the whole ball at two widths, in clusters, as many as the ball is worn: the wider
      // pushed about by the widest spots' clouds, and each made ragged by the middle spots' clouds, which are
      // finer than a fleck: no fleck is a round dot. Where the share of cells is none, no cell is asked (one in
      // two thousand would answer).
      float clusters = much * smoothstep(0.3, 0.7, cloud(b * 2.1 + vWhat.y * 1.3 + 71.0));
      vec2 fleckFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldFleck.xz);
      float fleck = fleckFine.x * step(1e-3, clusters) * speck(bq.yzx * uOldFleck.x + uOldSilver.w * rag + uOldRagged.x * ragMid, uOldFleck.y * clusters, uOldIsles.z, own + 83.0);
      fleck = max(fleck, fleckFine.y * step(1e-3, clusters) * speck(bp.zxy * uOldFleck.z + uOldRagged.y * ragMid.yzx, uOldFleck.w * clusters, uOldIsles.z, own + 97.0));
      // The edge of the place and of every lesser patch is torn in fine flakes: flakes of silver stand off it and
      // flakes of lacquer are left along it inside, thickest at the edge and none a band away.
      float along = step(1e-3, wear) * max(1.0 - smoothstep(0.0, uOldIsles.w, abs(field - 1.0)), 1.0 - smoothstep(0.0, 0.14 * uOldIsles.w, abs(lay - over)));
      float flakeFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldIsles.x);
      fleck = max(fleck, flakeFine * step(1e-3, along) * speck(bp * uOldIsles.x + 0.5 * rag.yzx + uOldRagged.z * ragMid.zxy, uOldIsles.y * along, uOldIsles.z, own + 103.0));
      bare = max(bare, fleck);
      deep = max(deep, fleck);
      // Islands of lacquer are left in it, small and many, ragged as the spots are, and the flakes along its edge.
      // An island left in the bare silver is no mirror either: it is the lacquer lit by what falls on it, a
      // bright red on O1's red ball.
      float leftFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldLeft.x);
      float left = leftFine * speck(bq.zxy * uOldLeft.x + uOldSilver.w * rag.zxy, uOldLeft.y, uOldLeft.z, own + 89.0);
      left = max(left, flakeFine * step(1e-3, along) * speck(bq * uOldIsles.x + 0.5 * rag + uOldRagged.z * ragMid, uOldIsles.y * along, uOldIsles.z, own + 109.0));
      // The spots stay in it as they are. The bare silver is no mirror: it is a dull face, lit by what
      // falls on it from all its side of the room (as the crown's sheet is, so it is not black where it faces a
      // dark place), with a share of the soft copy, in its own grey, under the face of the glass.
      bare *= 1.0 - gone;
      if (bare > 0.0) {
        // The tarnish: darker and warmer toward the edges of the silver and in slow blotches inside it, and a
        // fine grain of dark places over all of it (left out where a grain is finer than a pixel: its mean stands
        // for it).
        float grainFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldGrain.x);
        // The grain is of single round dark places, one to a cell or none, each anywhere in its cell and of its
        // own size (no cloud, which draws it in soft patches); uOldGrain.w is their mean over a face.
        float grain = mix(uOldGrain.w, speck(bp * uOldGrain.x + vWhat.y + 113.0, 0.8, 0.7, own + 131.0), grainFine);
        float dark = max(1.0 - deep, uOldGrain.z * smoothstep(0.4, 0.75, cloud(bq * uOldGrain.y + vWhat.y + 127.0)));
        vec3 tarnish = mix(vec3(1.0), uOldWarm, max(dark, grain)) * (1.0 - uOldTarnish.y * dark) * (1.0 - uOldTarnish.z * grain);
        vec3 falls = fallsOn(vWorld, n, uLods - 1.0);
        // The bare silver is thin where the silvering is thin: the slow clouds darken it as they do the mirror.
        vec3 worn = uOldSilver.rgb * tarnish * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) * mix(falls, dim, uOldBare.z);
        col = mix(col, seen * face + (1.0 - face) * mix(worn, falls * vLacquer * uOldTarnish.w, left), bare);
      }
      // Chips where the lacquer is gone and the silver shows uncoloured: the white specks of O3's drop.
      float chipFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldChips.x);
      float chip = chipFine * speck(bp.yzx * uOldChips.x, uOldChips.y, uOldChips.z, own + 71.0);
      col = mix(col, (seen + soft) * uOldChips.w, chip);
      // The silvering stands inside a wall of clear glass: outside its edge the ball is the glass and its lacquer.
      // It mirrors the room as plain glass does and shows the lacquer in the room's soft light.
      col = mix(col, seen * face + soft * vLacquer * uOldWall.z, 1.0 - smoothstep(uOldWall.x - uOldWall.y, uOldWall.x, facing));
    }
    // The dust lies on the ball's upper side, thickest under the cap and thinned out a third of the way down. That
    // side is laid flat about the ball's top with its areas kept, so the specks lie as thick wherever the share says.
    vec2 lay = b.xz * sqrt(2.0 / max(1.0 + b.y, 0.2)) * uDust.x;
    float band = smoothstep(uDustAt.x, uDustAt.y, b.y);
    float lies = uDust.y * band * band;
    float dustFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)));
    float dust = dustFine * max(dustSpecks(lay, lies, uDust.z, own + 3.1), uHair.w * dustHairs(lay * uHair.x + 4.7, uHair.y * band, uHairIs, own + 8.7));
    col = mix(col, soft * uDust.w, dust);
  } else {
    // The pressed brass sheet, the brass wire of the loop, the steel wire of the hook. The sheet is dull: most of
    // its light is the room's soft light, it carries the fine marks of its press and the dark patches of its age.
    if (dot(n, eye) < 0.0) n = -n;
    bool sheet = vWhat.x < 1.5;
    bool steel = vWhat.x > 2.5;
    // The plain cup and the loop over it keep the brass they were taken in beside M1; the crown and its loop wear
    // the old brass of the tiles, and the crown's sheet is matte.
    bool cup = sheet && vWhat.x > 1.125;
    vec3 metal = steel ? uSteel.rgb : (abs(fract(vWhat.x + 0.5) - 0.75) < 0.125 ? uCup : uBrass);
    vec4 dull = cup ? vec4(uCupIs.y, uCupIs.z, uDull.z, uCupIs.w) : uDull;
    float rough = sheet ? (cup ? uCupIs.x : uBrassIs.x) : (steel ? uSteel.a : uBrassIs.y);
    float up = n.y;
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal *= uLoopKeeps;
    // The standing cap: the crown's wire is turned toward its own grey (O1's wire is the greyer).
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal = mix(metal, vec3(dot(metal, vec3(0.2126, 0.7152, 0.0722))), uCapCure.y);
    // The word capmetal, the crown's sheet: more of its light is a mirror's. The round its top turns over into its
    // side with is rubbed smooth, as a turned edge of sheet is: there the sheet is nearly all mirror and a narrow
    // one, so the lamp the round leans to stands in it as a line of light, and no lamp gives no line. No light is
    // added and none is multiplied: the line is the room's own picture read by the lean. A cap small in the picture
    // keeps the sheet's one metal, so a round thinner than a pixel does not glitter.
    if (sheet && !cup) {
      float up0 = dot(n, normalize(vShape.xyz));
      float capRound = smoothstep(uCapRound.x, uCapRound.y, up0) * (1.0 - smoothstep(uCapRound.z, uCapRound.w, up0)) * (1.0 - smoothstep(uCapFar.x, uCapFar.y, length(fwidth(vField))));
      dull.x = mix(uCapMetal.x, uCapMetal.z, capRound);
      rough = mix(uCapMetal.y, uCapMetal.w, capRound);
    }
    if (sheet) {
      float mark = sin(vField.y * uBrassIs.z + 3.0 * sin(atan(vField.z, vField.x) * 5.0 + vWhat.y));
      n = normalize(n + vec3(0.0, uBrassIs.w * mark, 0.0));
    }
    // The crown's skirt is cut into tabs (O1): thin slits from the tips nearly to the rim, each tab narrowed to a
    // point at its tip, flat, and pressed. All of it is a rule on the round sheet: no corner more. vField is the
    // cap's own place, in its radii, its height over the ball's top.
    float pressed = 1.0;
    if (sheet && !cup && vField.y < uTabs.z + 0.04 && uTabs.x > 0.5) {
      float out1 = length(vField.xz);
      float turnOf = atan(vField.z, vField.x) * uTabs.x / 6.2831853;
      // Across the tab: 0 at its middle, half a tab at the slit, in turns of a tab and then in cap radii.
      float g = fract(turnOf + 0.5) - 0.5;
      float half1 = 3.14159265 / uTabs.x * out1;
      float across = abs(g) * 2.0 * half1;
      float high = vField.y - uTabs.y;
      // How wide the tab is at this height: whole less the slit, narrowed to its point over the tip.
      float wide = mix(uTabsIs.y, half1 - uTabsIs.x, smoothstep(0.0, 1.0, clamp(high / uTabs.w, 0.0, 1.0)));
      // Over the slits' end the sheet is whole. d: how far inside the sheet this place is (under 0: in a cut).
      float d = vField.y > uTabs.z ? length(vec2(max(half1 - across - uTabsIs.x, 0.0), vField.y - uTabs.z)) : wide - across;
      float px = max(length(fwidth(vField)), 1e-5);
      float gap = 2.0 * (half1 - wide);
      // Between the points the sheet is cut through and the neck of glass shows; over them the slit is the dark
      // inside of the cap, where no light comes. A cut narrower than a pixel is a dark line as much fainter.
      if (d < 0.0 && high < 0.7 * uTabs.w && gap > 1.5 * px) discard;
      pressed *= 1.0 - uTabsIs.w * clamp(0.5 - d / px, 0.0, 1.0) * min(1.0, gap / px);
      // The cut's edge is a dark line where it is wide enough to be seen.
      pressed *= mix(1.0, 0.75 + 0.25 * smoothstep(0.0, 0.03, d), 1.0 - smoothstep(0.3, 1.0, px / 0.03));
      // A tab lies flat: the way it faces is turned toward its middle's.
      vec3 upright = vShape.xyz;
      vec3 along = normalize(cross(n, upright));
      // Under the rim's band the wall is round again: the tab's own look dies out there and at its edge.
      float tab = (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z, vField.y)) * smoothstep(0.0, 0.035, d);
      float lean = g * 6.2831853 / uTabs.x * uTabsIs.z * (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z + 0.04, vField.y));
      n = normalize(n * cos(lean) - along * sin(lean));
      // The pressing: a figure of four bosses raised from a field.
      // A pressing finer than a pixel is left out and its mean kept.
      vec2 at = vec2(g * 2.0, clamp(high / max(uTabs.z - uTabs.y, 1e-3), 0.0, 1.0));
      float fine = 1.0 - smoothstep(0.03, 0.09, px);
      vec2 e = vec2(0.03, 0.0);
      float h0 = bosses(at);
      vec2 slope = vec2(bosses(at + e.xy) - h0, bosses(at + e.yx) - h0) / e.x;
      n = normalize(n - tab * fine * uPress.x * (slope.x * along + slope.y * upright));
      // The field holds the dark and the bosses' tops are rubbed bright; 0.94 of a tab is field, and the mean is
      // kept, so that a cap too far for its pressing to be drawn is of the sheet's own colour.
      pressed *= mix(1.0, (1.0 - uPress.y * (1.0 - h0)) / (1.0 - uPress.y * 0.94), tab * fine);
      // Under its word the field between the bosses holds a dark of its own (O1's patina in the pressed places);
      // the bosses' tops keep their light, and it dies out with the pressing.
      pressed *= 1.0 - uCapCure.x * (1.0 - h0) * tab * fine;
    }
    if (sheet && !cup) {
      // The die's pebbling, all over the crown.
      float grainFine = 1.0 - smoothstep(0.2, 0.55, length(fwidth(vField)) * uPress.w);
      vec3 pebble = smoothstep(0.3, 0.7, vec3(cloud(vField * uPress.w + vWhat.y), cloud(vField * uPress.w + vWhat.y + 17.0), cloud(vField * uPress.w + vWhat.y + 31.0))) - 0.5;
      n = normalize(n + grainFine * uPress.z * pebble);
      // A pebble's top is rubbed bright and the pit beside it holds the dark: the mean is kept.
      pressed *= 1.0 + grainFine * uPress.z * 2.0 * pebble.x;
    }
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    // A wire is thinner than a few pixels: its edge, where the glancing light would be a whole bulb, is held back,
    // or the wire glitters in single pixels.
    float face = pow(1.0 - (sheet ? facing : max(facing, uSteelIs.z)), 5.0);
    vec3 light = room(vWorld, reflect(-eye, n), rough * uLods);
    float keeps = 1.0;
    if (sheet) {
      float worn = smoothstep(0.35, 0.75, cloud(vField * dull.z + vWhat.y));
      keeps = 1.0 - dull.y * worn;
      vec3 falls = cup ? room(vWorld, n, uLods - 1.0) : fallsOn(vWorld, n, uLods - 1.0);
      light = mix(light, falls * dull.w, dull.x) * keeps;
      face *= 1.0 - dull.x;
    } else {
      // A wire a few pixels wide turns half round within them, so one pixel would mirror the fire and the next the
      // dark fir: the thinner it is in the picture, the more of its light is the room's soft light (uThin), and a
      // wire seen close keeps its glint.
      float thin = smoothstep(uThin.x, uThin.y, turns);
      float share = steel ? max(uSteelIs.x, thin) : thin;
      // The word hookglint: a part of the steel's soft light is the room along the mirrored ray at a broad blur, so
      // a thin wire has a light side and a dark one; one broad look-up cannot glitter in single pixels.
      vec3 softly = room(vWorld, n, uLods - 1.0) * (steel ? uSteelIs.y : 1.0);
      if (steel) softly = mix(softly, room(vWorld, reflect(-eye, n), max(uLods - 1.0 - uHookGlint.y, 0.0)) * uSteelIs.y, uHookGlint.x * (1.0 - smoothstep(uHookLine.y, uHookLine.z, turns)));
      if (steel) softly *= mix(1.0, uHookGlint.w, thin);
      if (steel) share = max(uSteelIs.x * uHookGlint.z, thin);
      if (steel) light = room(vWorld, reflect(-eye, n), rough * uHookLine.x * uLods);
      light = mix(light, softly, share);
      face *= 1.0 - share;
    }
    keeps *= pressed;
    col = light * pressed * mix(metal, vec3(1.0), face);
    // The strand's bulbs light the brass and the wire near them, read from the pool. The ball with its own picture
    // reads none of it in its wire, its hook and its plain cup: its picture holds the bulbs, and a bulb reaches a
    // ball from one place only. Its crown's matte sheet alone takes a share of the pool there (uMatte.z): a bulb
    // in a small soft copy of a picture lights no matte sheet, and the picture holds the fir the bulbs light.
    float pooled = uOwn < 0.5 ? 1.0 : (sheet && !cup ? uMatte.z : 0.0);
    if (pooled > 0.0) {
      vec3 at = (uToTree * vec4(vWorld, 1.0)).xyz;
      vec3 lit = bulbFarAt(at) * uPoolMetal.z;
      if (uBulbPool.w > 0.5) {
        vec4 bulbTo[4];
        vec3 bulbLight[4];
        int bulbs = bulbsAt(at, bulbTo, bulbLight);
        vec3 nt = normalize(mat3(uToTree) * n);
        // A wire is thinner than a few pixels: it takes a bulb's light whatever way it faces, as the strand's own wire does.
        for (int i = 0; i < bulbs; i += 1) lit += bulbLight[i] * (sheet ? uPoolMetal.x + (1.0 - uPoolMetal.x) * max(dot(nt, bulbTo[i].xyz), 0.0) : uPoolMetal.y);
      }
      col += lit * metal * keeps * pooled;
    }
    if (sheet && vWhat.x > 1.125 && up < 0.6) {
      // The side of a plain cup: one scuffed patch, a faint haze under a knot of dark hairlines, and fine scratches
      // beside, some bright and some dark. A line thinner than a pixel is drawn a pixel wide and as much fainter,
      // and none at all from far off.
      vec2 at = vec2(atan(vField.z, vField.x), vField.y);
      float turned = at.x - (hash3(vec3(own, 3.3, 8.1)) - 0.5) * 6.2831853;
      turned -= 6.2831853 * floor(turned / 6.2831853 + 0.5);
      vec2 from = vec2(turned, at.y - 0.5 * (uScratchIs.x + uScratchIs.y));
      float haze = (1.0 - smoothstep(0.45, 1.0, length(from / uScuff.xy))) * smoothstep(0.2, 0.55, cloud(vField * 6.0 + vWhat.y * 0.9));
      col *= 1.0 - uScuffIs.z * haze;
      float px = length(fwidth(vField));
      float wide = max(uScratch.z, px);
      float fine = uScratch.z / wide * (1.0 - smoothstep(2.0, 5.0, px / uScratch.z));
      vec2 mark = scratches(at, wide, own) * vec2(fine, 1.0);
      col = mix(col, mark.y > 0.5 ? room(vWorld, n, uLods - 1.0) * metal * uScuff.w : col * uScuff.z, mark.x);
      col = mix(col, col * uScuff.z, fine * scuffLines(from, wide, own));
    }
    if (sheet) {
      // Dust lies on the cap's own top as on the shoulder.
      vec2 lay = vField.xz * uDust.x;
      float dust = (1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)))) * dustSpecks(lay, uDust.y * smoothstep(0.6, 0.9, up), uDust.z, own + 5.9);
      col = mix(col, room(vWorld, n, uLods - 2.0) * uDust.w, dust);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
