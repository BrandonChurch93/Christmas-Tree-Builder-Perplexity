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
uniform samplerCube tRoomFine; 
uniform float uFineMore;      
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
uniform vec3 uOldMilk;   
uniform vec3 uOldWorn;   
uniform vec3 uOldCells;  
uniform vec3 uOldShare;  
uniform vec3 uOldSize;   
uniform vec2 uOldGone;   
uniform vec3 uOldThin;   
uniform vec3 uOldDeep;   
uniform vec3 uOldWall;   
uniform vec2 uOldEdge;   
uniform vec4 uOldBare;   
uniform vec4 uOldBareIs; 
uniform vec4 uOldSilver; 
uniform vec4 uOldIsles;  
uniform vec4 uOldLeft;   
uniform vec4 uOldLesser; 
uniform vec4 uOldFleck;  
uniform vec4 uOldTarnish; 
uniform vec4 uOldGrain;  
uniform vec3 uOldWarm;   
uniform vec3 uOldTears;  
uniform vec3 uOldRagged; 
uniform vec4 uOldChips;  
uniform vec3 uOldRim;    
uniform vec4 uSatin;
uniform vec3 uSatinIs;
uniform vec4 uGlitter;   
uniform vec4 uGlitterIs; 
uniform vec4 uGlitterDrift; 
uniform vec4 uGlitterRim; 
uniform vec2 uGlitterLoose; 
uniform vec4 uGlitterHue; 
uniform vec4 uGlitterOf; 
uniform vec3 uBrass;
uniform vec4 uBrassIs;
uniform vec4 uTabs;     
uniform vec4 uTabsIs;   
uniform vec4 uPress;    
uniform float uLoopKeeps; // what the crown's loop keeps of the brass
uniform vec2 uCapCure; // the standing cap's cures: the dark of the crown's field, the grey of its wire
uniform vec4 uHookGlint; 
uniform vec3 uHookLine; // what the steel's mirror keeps of its roughness; the turns between which the broad glint dies out
uniform vec4 uCapMetal; 
uniform vec4 uCapRound; 
uniform vec2 uCapFar;   
uniform vec4 uDull;
uniform vec3 uCup;      
uniform vec4 uCupIs;    
uniform vec3 uMatte;    
uniform vec4 uScratch;
uniform vec4 uScratchIs;
uniform vec4 uScuff;
uniform vec4 uScuffIs;
uniform vec4 uSteel;
uniform vec3 uSteelIs;
uniform vec2 uThin;
uniform sampler2D tLights;
uniform vec3 uLights;
uniform vec3 uPoolMetal; 

precision highp sampler3D;
uniform sampler3D tBulbCells;
uniform sampler2D tBulbs;
uniform vec3 uBulbMin; 
uniform vec4 uBulbCells; 
uniform vec4 uBulbPool; 
uniform float uBulbThin; 
uniform sampler3D tBulbFar;
uniform vec3 uFarMin; 
uniform vec3 uFarInv; 
uniform vec4 uBulbFar; 
uniform vec4 uFarShape; 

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
    
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    float near = uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    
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
uniform vec2 uQuiltFine; 

uniform vec2 uRibsEnds; 
vec3 ribLobe(vec3 unit, float count, vec2 is) {
  float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
  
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


float speck(vec3 p, float share, float size, float seed) {
  vec3 cell = floor(p);
  if (hash3(cell + seed) > share) return 0.0;
  vec3 at = 0.25 + 0.5 * vec3(hash3(cell + seed + 1.7), hash3(cell + seed + 5.3), hash3(cell + seed + 9.1));
  float wide = size * (0.4 + 0.6 * hash3(cell + seed + 2.9));
  return 1.0 - smoothstep(wide * 0.6, wide, length(fract(p) - at));
}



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


float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}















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
  
  float nearer = 1.0 - smoothstep(uPitNear.x, uPitNear.y, fine);
  float r = length(oval) / (wide * mix(1.0, uPitNear.z, nearer)) + uPitRag.x * lobe + uPitRag.z * (2.0 * cloud(d / wide * uPitRag.w + floor(p) + own + 19.7) - 1.0);
  float depth = (1.0 - smoothstep(mix(mix(uPitCore.x, uPitNearCore.x, nearer), mix(uPitLaw.z, uPitNearCore.y, nearer), smoothstep(uPitCore.y, uPitCore.z, rel)), 1.0, r)) * mix(mix(uPitPale.z, uPitNear.w, nearer), 1.0, large);
  if (hash3(cell + 29.3) < uPitForm.z) depth *= smoothstep(0.0, uPitForm.w, abs(along / wide + 0.5 * lobe + 0.6 * (hash3(cell + 31.7) - 0.5)));
  return depth * shown * (1.0 - smoothstep(uPitLaw.w * (1.0 - uPitCore.w), uPitLaw.w, deep));
}


vec3 firGlow = vec3(0.0);



float fineLod(vec3 way) {
  if (uOwn > 0.5) return 0.0;
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + log2(max(span * 0.3183098861837907, 1e-6)), 0.0, uLods);
}

float fineLodMore(vec3 way) {
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + uFineMore + log2(max(span * 0.3183098861837907, 1e-6)), 0.0, uLods + uFineMore);
}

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
  
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = max(uCone.y * (uCone.x - s.y), 1e-4);
    
    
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
  
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = max(uCone.y * (uCone.x - s.y), 1e-4);
    
    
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




float bosses(vec2 at) {
  float h = 1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.64)) / vec2(0.24, 0.2)));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((vec2(abs(at.x), at.y) - vec2(0.42, 0.5)) / vec2(0.16, 0.14)))));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.32)) / vec2(0.13, 0.1)))));
  return h;
}




vec3 fallsOn(vec3 from, vec3 n, float lod) {
  vec3 a = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
  vec3 c = cross(n, a);
  vec3 sum = room(from, n, lod);
  sum += uMatte.y * (room(from, n * uMatte.y + a * uMatte.x, lod) + room(from, n * uMatte.y - a * uMatte.x, lod) + room(from, n * uMatte.y + c * uMatte.x, lod) + room(from, n * uMatte.y - c * uMatte.x, lod));
  return sum / (1.0 + 4.0 * uMatte.y);
}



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
  
  
  float seam = clamp(px, 0.08, 0.5);
  float fills = smoothstep(0.0, seam, next - near) / (0.99 - 0.93 * seam);
  float turn = 6.2831853 * hash3(key + 2.9);
  float lean = uGlitter.z * sqrt(-2.0 * log(1.0 - 0.98 * hash3(key + 7.3)));
  
  
  if (hash3(key + 11.9) < uGlitterLoose.x) lean *= uGlitterLoose.y;
  float lot = hash3(key + 9.1);
  vec3 way = reflect(-eye, normalize(n + lean * (side * cos(turn) + up * sin(turn))));
  lot *= lot;
  float gives = fills * (1.0 - uGlitterOf.w + 5.0 * uGlitterOf.w * lot * lot);
  flakeBulbs = gives * wideBulbs(way, uGlitterIs.y);
  return gives * room(vWorld, way, uLods - uGlitterIs.x) + flakeBulbs;
}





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
  
  
  
  
  
  
  float own = floor(vWhat.y / 0.37 + 0.5) * 0.37;
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vNormal);
  
  float turns = length(fwidth(n));
  if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {
    
    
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
      
      float away = dot(leant, eye);
      if (dot(n, eye) > 0.0 && away < 0.02) leant = normalize(leant + eye * (0.02 - away));
      n = leant;
    }
  }
  vec3 col;
  
  
  if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow = vec3(0.08, 0.1, 0.035) * bulbFarAt((uToTree * vec4(vWorld, 1.0)).xyz);
  if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {
    
    
    
    
    
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    
    float turned = 1.0 - dot(n, eye);
    
    
    
    vec3 dp = b * uGlitterDrift.x;
    vec3 drift = vec3(cloud(dp + vWhat.y), cloud(dp + vWhat.y + 17.3), cloud(dp + vWhat.y + 41.7)) - 0.5;
    drift += 0.5 * (vec3(cloud(dp * 2.7 + vWhat.y + 5.1), cloud(dp * 2.7 + vWhat.y + 23.9), cloud(dp * 2.7 + vWhat.y + 57.3)) - 0.5);
    n = normalize(n + uGlitterDrift.y * drift);
    
    
    
    n = normalize(n + uGlitterDrift.z * smoothstep(uGlitterRim.z, 1.0, turned) * eye);
    vec3 way = reflect(-eye, n);
    
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
    vec3 up = cross(n, side);
    
    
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
    
    
    float off = max(smoothstep(uGlitter.w, uGlitter.w + 1.0, level), smoothstep(uGlitterRim.x, uGlitterRim.y, turned));
    
    
    
    float wide = 2.0 * uGlitter.z;
    vec3 all = wideRoom(vWorld, way, wide, uLods - 2.0) + wideBulbs(way, wide);
    lit = mix(all, lit, uGlitterHue.w * (1.0 - off));
    points *= uGlitterHue.w * (1.0 - off);
    
    float thin = 1.0 - uGlitterIs.w * smoothstep(0.35, 0.8, cloud(b * uGlitterIs.z + vWhat.y));
    
    float edge = 1.0 - (1.0 - uGlitterRim.w) * smoothstep(uGlitterRim.z, 1.0, turned);
    vec3 soft = room(vWorld, n, uLods - 1.0);
    
    
    
    float paleMost = max(vLacquer.r, max(vLacquer.g, vLacquer.b));
    float strong = smoothstep(0.4, 0.65, 1.0 - min(vLacquer.r, min(vLacquer.g, vLacquer.b)) / max(paleMost, 1e-6));
    vec3 flakeHue = strong >= 1.0 ? uGlitterHue.rgb : mix(max(mix(vec3(1.0), vLacquer / max(paleMost, 1e-6), 1.2), vec3(0.0)), uGlitterHue.rgb, strong);
    vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * flakeHue;
    
    
    float whitenLit = max(lit.r, max(lit.g, lit.b));
    lit = mix(lit, vec3(whitenLit), 0.9 * smoothstep(0.2, 0.6, whitenLit));
    float whitenPoints = max(points.r, max(points.g, points.b));
    points = mix(points, vec3(whitenPoints), 0.9 * smoothstep(0.2, 0.6, whitenPoints));
    
    
    
    float bodyBy = 0.7 * (1.0 - strong);
    lit = mix(lit, vec3(max(lit.r, max(lit.g, lit.b))), bodyBy);
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), bodyBy);
    
    col = vLacquer * uGlitterOf.z * soft + uGlitterOf.x * thin * edge * (tint * lit + uGlitterDrift.w * max(vec3(0.0), vec3(1.0) - tint) * points);
  } else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {
    
    
    
    if (dot(n, eye) < 0.0) n = -n;
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    vec3 way = reflect(-eye, n);
    vec3 gleam = wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x);
    vec3 soft = room(vWorld, n, uLods - 1.0);
    
    
    float top = max(gleam.r, max(gleam.g, gleam.b));
    gleam = mix(gleam, vec3(top), mix(0.25, 0.9, smoothstep(0.2, 0.9, top)));
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), 0.25);
    float face = uSatin.z + (uSatin.w - uSatin.z) * pow(1.0 - facing, 5.0);
    col = vLacquer * (uSatin.x * gleam + uSatin.y * soft) + face * gleam;
    
    
    col += 0.6 * mix(vLacquer, vec3(1.0), 0.5) * bulbs(way);
  } else if (vWhat.x < 0.5) {
    
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    float k = uWave.y;
    vec3 g = vec3(sin(b.y * k + vWhat.y), sin(b.z * k * 1.31 + vWhat.y * 1.7), sin(b.x * k * 0.83 + vWhat.y * 2.3));
    n = normalize(n + uWave.x * (g - n * dot(g, n)));
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    float face = uGlass + (1.0 - uGlass) * pow(1.0 - facing, 5.0);
    vec3 way = reflect(-eye, n);
    
    
    bool old = vWhat.z > 2.5;
    float finer = fineLod(way);
    float finerMore = fineLodMore(way);
    vec3 seen;
    
    if (uFineMore > 0.5 && uOwn < 0.5) {
      seen = roomFine(vWorld, way, finerMore);
    } else {
      seen = room(vWorld, way, finer);
    }
    
    vec3 dim = old ? room(vWorld, way, max(uOldMilk.y, finer)) : seen;
    if (old) seen = mix(seen, dim, uOldMilk.x);
    seen += bulbs(way);
    
    
    float paleTop = max(seen.r, max(seen.g, seen.b));
    seen = mix(seen, vec3(paleTop), mix(0.0, 0.9, smoothstep(0.2, 0.6, paleTop)));
    vec3 soft = room(vWorld, n, uLods - 2.0);
    
    vec3 rimIs = old ? uOldRim : uRim;
    float rim = 1.0 - smoothstep(0.0, rimIs.x, facing);
    
    
    
    
    float light = smoothstep(uOldThin.x, uOldThin.y, dot(vLacquer, vec3(0.2126, 0.7152, 0.0722))) * clamp(1.0 - (vWhat.z - 3.0) / 0.4, 0.0, 1.0);
    vec3 lac = old ? mix(pow(vLacquer, vec3(uOldDeep.x)) * uOldDeep.y, mix(vLacquer, vec3(1.0), uOldThin.z), light) : vLacquer;
    vec3 tint = pow(lac, vec3(1.0 + rimIs.y * rim)) * mix(1.0, rimIs.z, rim);
    
    vec3 thin = old ? uOldWorn : uMottle;
    float m = 0.65 * cloud(b * thin.x + vWhat.y) + 0.35 * cloud(b * thin.x * 2.7 + vWhat.y * 1.3);
    vec3 silver = seen * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) + soft * thin.z * smoothstep(0.3, 0.9, m);
    
    
    
    float pitStep = length(fwidth(b * uPits.x));
    float pitFine = 1.0 - smoothstep(old ? 0.12 : uPitFar.x, old ? 0.45 : uPitFar.y, pitStep);
    
    vec3 bp = vec3(0.6 * b.x + 0.8 * b.y, -0.48 * b.x + 0.36 * b.y + 0.8 * b.z, 0.64 * b.x - 0.48 * b.y + 0.6 * b.z);
    float pit = 0.0;
    if (pitFine > 0.0 && !old) {
      
      
      float field = uPitFields.w + (1.0 - uPitFields.w) * smoothstep(uPitFields.x, uPitFields.y, cloud(b * uPitFields.z + vWhat.y * 0.7));
      pit = pitFine * pitAt(bp * uPits.x, bp, uPits.y * field, pitStep, own);
    } else if (pitFine > 0.0) {
      
      
      pit = pitFine * speck(bp * uPits.x, uOldPitShare * smoothstep(0.3, 0.75, cloud(b * 2.5 + vWhat.y * 0.7)), uOldPits.w, own);
    }
    col = seen * face + (1.0 - face) * silver * tint * mix(vec3(1.0), old ? uOldPits.rgb : mix(uPitKeeps, uPitNearKeeps, 1.0 - smoothstep(uPitNear.x, uPitNear.y, pitStep)), pit);
    
    
    
    if (!old && uOwn < 0.5) col += (1.0 - face) * 0.25 * vLacquer * soft;
    if (old) {
      
      
      col += soft * vLacquer * uOldMilk.z * mix(uOldDeep.z, 1.0, light);
      
      
      
      vec3 bq = vec3(0.8 * b.x - 0.6 * b.z, b.y, 0.6 * b.x + 0.8 * b.z);
      
      float flakes = 1.0 - smoothstep(uOldWall.x, uOldWall.x + uOldEdge.x, facing);
      float many = max(smoothstep(0.3, 0.7, cloud(b * 3.1 + vWhat.y * 1.9)), uOldEdge.y * flakes);
      float few = smoothstep(0.35, 0.7, cloud(b * 1.7 + vWhat.y * 2.7));
      vec3 fineOf = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldCells);
      float gone = fineOf.x * speck(bq * uOldCells.x, uOldShare.x * many, uOldSize.x, own + 21.0);
      
      vec3 rag = vec3(cloud(b * uOldCells.z * 2.3 + vWhat.y + 3.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 11.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 19.0)) - 0.5;
      vec3 ragMid = vec3(cloud(b * uOldCells.y * 2.3 + vWhat.y + 5.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 13.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 23.0)) - 0.5;
      gone = max(gone, fineOf.y * speck(bp * uOldCells.y + 0.5 * ragMid, uOldShare.y * many, uOldSize.y, own + 37.0));
      gone = max(gone, fineOf.z * speck(bq.zxy * uOldCells.z + 0.7 * rag, uOldShare.z * few, uOldSize.z, own + 53.0));
      col = mix(col, soft * pow(vLacquer, vec3(uOldGone.y)) * uOldGone.x, gone);
      
      
      
      
      
      
      
      float wear = mix(uOldBare.x, uOldBare.y, hash3(vec3(own, 4.3, 5.1)));
      float much = wear / max(uOldBare.y, 1e-3);
      float reach = asin(sqrt(clamp(0.7225 * wear * uOldLeft.w, 0.0, 1.0)));
      float about = 6.2832 * hash3(vec3(own, 8.3, 3.3));
      float high = mix(uOldBareIs.z, uOldBareIs.w, hash3(vec3(own, 3.9, 6.5)));
      vec3 mid = vec3(cos(about) * sqrt(1.0 - high * high), high, sin(about) * sqrt(1.0 - high * high));
      float far = acos(clamp(dot(b, mid), -1.0, 1.0)) / max(reach, 1e-3);
      
      
      
      vec2 tornFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldBareIs.x * vec2(2.6, 6.5));
      float torn = uOldTears.x * cloud(b * uOldBareIs.x + vWhat.y + 40.0) + uOldTears.y * mix(0.5, cloud(b * uOldBareIs.x * 2.6 + vWhat.y + 47.0), tornFine.x) + uOldTears.z * mix(0.5, cloud(b * uOldBareIs.x * 6.5 + vWhat.y + 59.0), tornFine.y);
      float field = far + uOldBare.w * (2.0 * torn - 1.0);
      
      
      float edge = uOldBareIs.y + min(0.5 * fwidth(field), 0.25);
      float bare = step(1e-3, wear) * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, field));
      
      
      float deep = 1.0 - smoothstep(1.0 - uOldTarnish.x, 1.0, field);
      
      
      
      float lesserFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldLesser.x * 2.3);
      float lay = 0.6 * cloud(b * uOldLesser.x + vWhat.y + 61.0) + 0.4 * mix(0.5, cloud(b * uOldLesser.x * 2.3 + vWhat.y + 67.0), lesserFine) + uOldLesser.w * (torn - 0.5);
      float over = mix(uOldLesser.y, uOldLesser.z, much);
      float layEdge = 0.012 + min(0.5 * fwidth(lay), 0.05);
      bare = max(bare, step(1e-3, wear) * smoothstep(over - layEdge, over + layEdge, lay));
      deep = max(deep, smoothstep(over, over + 0.14 * uOldTarnish.x, lay));
      
      
      
      
      float clusters = much * smoothstep(0.3, 0.7, cloud(b * 2.1 + vWhat.y * 1.3 + 71.0));
      vec2 fleckFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldFleck.xz);
      float fleck = fleckFine.x * step(1e-3, clusters) * speck(bq.yzx * uOldFleck.x + uOldSilver.w * rag + uOldRagged.x * ragMid, uOldFleck.y * clusters, uOldIsles.z, own + 83.0);
      fleck = max(fleck, fleckFine.y * step(1e-3, clusters) * speck(bp.zxy * uOldFleck.z + uOldRagged.y * ragMid.yzx, uOldFleck.w * clusters, uOldIsles.z, own + 97.0));
      
      
      float along = step(1e-3, wear) * max(1.0 - smoothstep(0.0, uOldIsles.w, abs(field - 1.0)), 1.0 - smoothstep(0.0, 0.14 * uOldIsles.w, abs(lay - over)));
      float flakeFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldIsles.x);
      fleck = max(fleck, flakeFine * step(1e-3, along) * speck(bp * uOldIsles.x + 0.5 * rag.yzx + uOldRagged.z * ragMid.zxy, uOldIsles.y * along, uOldIsles.z, own + 103.0));
      bare = max(bare, fleck);
      deep = max(deep, fleck);
      
      
      
      float leftFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldLeft.x);
      float left = leftFine * speck(bq.zxy * uOldLeft.x + uOldSilver.w * rag.zxy, uOldLeft.y, uOldLeft.z, own + 89.0);
      left = max(left, flakeFine * step(1e-3, along) * speck(bq * uOldIsles.x + 0.5 * rag + uOldRagged.z * ragMid, uOldIsles.y * along, uOldIsles.z, own + 109.0));
      
      
      
      bare *= 1.0 - gone;
      if (bare > 0.0) {
        
        
        
        float grainFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldGrain.x);
        
        
        float grain = mix(uOldGrain.w, speck(bp * uOldGrain.x + vWhat.y + 113.0, 0.8, 0.7, own + 131.0), grainFine);
        float dark = max(1.0 - deep, uOldGrain.z * smoothstep(0.4, 0.75, cloud(bq * uOldGrain.y + vWhat.y + 127.0)));
        vec3 tarnish = mix(vec3(1.0), uOldWarm, max(dark, grain)) * (1.0 - uOldTarnish.y * dark) * (1.0 - uOldTarnish.z * grain);
        vec3 falls = fallsOn(vWorld, n, uLods - 1.0);
        
        vec3 worn = uOldSilver.rgb * tarnish * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) * mix(falls, dim, uOldBare.z);
        col = mix(col, seen * face + (1.0 - face) * mix(worn, falls * vLacquer * uOldTarnish.w, left), bare);
      }
      
      float chipFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldChips.x);
      float chip = chipFine * speck(bp.yzx * uOldChips.x, uOldChips.y, uOldChips.z, own + 71.0);
      col = mix(col, (seen + soft) * uOldChips.w, chip);
      
      
      col = mix(col, seen * face + soft * vLacquer * uOldWall.z, 1.0 - smoothstep(uOldWall.x - uOldWall.y, uOldWall.x, facing));
    }
    
    
    vec2 lay = b.xz * sqrt(2.0 / max(1.0 + b.y, 0.2)) * uDust.x;
    float band = smoothstep(uDustAt.x, uDustAt.y, b.y);
    float lies = uDust.y * band * band;
    float dustFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)));
    float dust = dustFine * max(dustSpecks(lay, lies, uDust.z, own + 3.1), uHair.w * dustHairs(lay * uHair.x + 4.7, uHair.y * band, uHairIs, own + 8.7));
    col = mix(col, soft * uDust.w, dust);
  } else {
    
    
    if (dot(n, eye) < 0.0) n = -n;
    bool sheet = vWhat.x < 1.5;
    bool steel = vWhat.x > 2.5;
    
    
    bool cup = sheet && vWhat.x > 1.125;
    vec3 metal = steel ? uSteel.rgb : (abs(fract(vWhat.x + 0.5) - 0.75) < 0.125 ? uCup : uBrass);
    vec4 dull = cup ? vec4(uCupIs.y, uCupIs.z, uDull.z, uCupIs.w) : uDull;
    float rough = sheet ? (cup ? uCupIs.x : uBrassIs.x) : (steel ? uSteel.a : uBrassIs.y);
    float up = n.y;
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal *= uLoopKeeps;
    
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal = mix(metal, vec3(dot(metal, vec3(0.2126, 0.7152, 0.0722))), uCapCure.y);
    
    
    
    
    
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
    
    
    
    float pressed = 1.0;
    if (sheet && !cup && vField.y < uTabs.z + 0.04 && uTabs.x > 0.5) {
      float out1 = length(vField.xz);
      float turnOf = atan(vField.z, vField.x) * uTabs.x / 6.2831853;
      
      float g = fract(turnOf + 0.5) - 0.5;
      float half1 = 3.14159265 / uTabs.x * out1;
      float across = abs(g) * 2.0 * half1;
      float high = vField.y - uTabs.y;
      
      float wide = mix(uTabsIs.y, half1 - uTabsIs.x, smoothstep(0.0, 1.0, clamp(high / uTabs.w, 0.0, 1.0)));
      
      float d = vField.y > uTabs.z ? length(vec2(max(half1 - across - uTabsIs.x, 0.0), vField.y - uTabs.z)) : wide - across;
      float px = max(length(fwidth(vField)), 1e-5);
      float gap = 2.0 * (half1 - wide);
      
      
      if (d < 0.0 && high < 0.7 * uTabs.w && gap > 1.5 * px) discard;
      pressed *= 1.0 - uTabsIs.w * clamp(0.5 - d / px, 0.0, 1.0) * min(1.0, gap / px);
      
      pressed *= mix(1.0, 0.75 + 0.25 * smoothstep(0.0, 0.03, d), 1.0 - smoothstep(0.3, 1.0, px / 0.03));
      
      vec3 upright = vShape.xyz;
      vec3 along = normalize(cross(n, upright));
      
      float tab = (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z, vField.y)) * smoothstep(0.0, 0.035, d);
      float lean = g * 6.2831853 / uTabs.x * uTabsIs.z * (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z + 0.04, vField.y));
      n = normalize(n * cos(lean) - along * sin(lean));
      
      
      vec2 at = vec2(g * 2.0, clamp(high / max(uTabs.z - uTabs.y, 1e-3), 0.0, 1.0));
      float fine = 1.0 - smoothstep(0.03, 0.09, px);
      vec2 e = vec2(0.03, 0.0);
      float h0 = bosses(at);
      vec2 slope = vec2(bosses(at + e.xy) - h0, bosses(at + e.yx) - h0) / e.x;
      n = normalize(n - tab * fine * uPress.x * (slope.x * along + slope.y * upright));
      
      
      pressed *= mix(1.0, (1.0 - uPress.y * (1.0 - h0)) / (1.0 - uPress.y * 0.94), tab * fine);
      
      
      pressed *= 1.0 - uCapCure.x * (1.0 - h0) * tab * fine;
    }
    if (sheet && !cup) {
      
      float grainFine = 1.0 - smoothstep(0.2, 0.55, length(fwidth(vField)) * uPress.w);
      vec3 pebble = smoothstep(0.3, 0.7, vec3(cloud(vField * uPress.w + vWhat.y), cloud(vField * uPress.w + vWhat.y + 17.0), cloud(vField * uPress.w + vWhat.y + 31.0))) - 0.5;
      n = normalize(n + grainFine * uPress.z * pebble);
      
      pressed *= 1.0 + grainFine * uPress.z * 2.0 * pebble.x;
    }
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    
    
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
      
      
      
      float thin = smoothstep(uThin.x, uThin.y, turns);
      float share = steel ? max(uSteelIs.x, thin) : thin;
      
      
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
    
    
    
    
    float pooled = uOwn < 0.5 ? 1.0 : (sheet && !cup ? uMatte.z : 0.0);
    if (pooled > 0.0) {
      vec3 at = (uToTree * vec4(vWorld, 1.0)).xyz;
      vec3 lit = bulbFarAt(at) * uPoolMetal.z;
      if (uBulbPool.w > 0.5) {
        vec4 bulbTo[4];
        vec3 bulbLight[4];
        int bulbs = bulbsAt(at, bulbTo, bulbLight);
        vec3 nt = normalize(mat3(uToTree) * n);
        
        for (int i = 0; i < bulbs; i += 1) lit += bulbLight[i] * (sheet ? uPoolMetal.x + (1.0 - uPoolMetal.x) * max(dot(nt, bulbTo[i].xyz), 0.0) : uPoolMetal.y);
      }
      col += lit * metal * keeps * pooled;
    }
    if (sheet && vWhat.x > 1.125 && up < 0.6) {
      
      
      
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
      
      vec2 lay = vField.xz * uDust.x;
      float dust = (1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)))) * dustSpecks(lay, uDust.y * smoothstep(0.6, 0.9, up), uDust.z, own + 5.9);
      col = mix(col, room(vWorld, n, uLods - 2.0) * uDust.w, dust);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
