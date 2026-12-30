#version 300 es

#define attribute in
#define varying out
#define texture2D texture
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
#define HAS_NORMAL
#define DOUBLE_SIDED
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform mat3 normalMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
#ifdef USE_INSTANCING
	attribute mat4 instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
	attribute vec3 instanceColor;
#endif
#ifdef USE_INSTANCING_MORPH
	uniform sampler2D morphTexture;
#endif
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
#ifdef USE_UV1
	attribute vec2 uv1;
#endif
#ifdef USE_UV2
	attribute vec2 uv2;
#endif
#ifdef USE_UV3
	attribute vec2 uv3;
#endif
#ifdef USE_TANGENT
	attribute vec4 tangent;
#endif
#if defined( USE_COLOR_ALPHA )
	attribute vec4 color;
#elif defined( USE_COLOR )
	attribute vec3 color;
#endif
#ifdef USE_SKINNING
	attribute vec4 skinIndex;
	attribute vec4 skinWeight;
#endif



uniform sampler2D tBalls;
uniform sampler2D tList;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;
varying vec3 vLocal;
varying float vId;
varying vec4 vShape; // the ball's own upright in the world, and its shape: how many ribs it wears, minus how many diamonds round, 0 for a smooth ball
int ballId() {
  return int(texelFetch(tList, ivec2(gl_InstanceID % 64, gl_InstanceID / 64), 0).r + 0.5);
}

attribute vec3 capPos;
attribute vec3 capPlain;
attribute vec3 normalPlain;
attribute float mat;
uniform vec4 uRibs; // how deep a crease lies, the share of a lobe that is a plain round, and the pixels of a lobe drawn smooth and in full
uniform float uRibsIn; // 1 where this level's corners are enough to draw the lobes in, else 0
uniform vec3 uQuilt; // how deep a furrow lies, and the two heights between which the quilting runs out
uniform float uQuiltIn; // 1 where this level's corners are enough to draw the diamonds in, else 0
uniform vec4 uDrop; // a drop's outline: half its greatest width and where its widest place lies over its middle, in half heights; the share of its shoulder over which it turns; its top's half width, in cap radii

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


vec4 dropOutline(float y, vec4 is) {
  if (y <= 0.0) {
    // The foot: the ball's own lower half, as wide as the drop and as deep as the drop is under its widest place.
    float deep = 1.0 + is.y;
    float waist = sqrt(max(1.0 - y * y, 0.0));
    return vec4(is.x * waist, is.y + deep * y, normalize(vec2(waist / is.x, y / deep)));
  }
  // The shoulder and the neck: upright at the widest place, turning in over the first share of the height (the
  // slope grows as a smooth step does), then straight to the top.
  float tall = 1.0 - is.y;
  float x = min(y / is.z, 1.0);
  float run = -1.0 / (1.0 - 0.5 * is.z);
  float fallen = y < is.z ? is.z * x * x * x * (1.0 - 0.5 * x) : 0.5 * is.z + (y - is.z);
  float slope = run * x * x * (3.0 - 2.0 * x);
  float reach = is.x - is.w;
  return vec4(is.w + reach * (1.0 + run * fallen), is.y + tall * y, normalize(vec2(1.0, -reach * slope / tall)));
}

void main() {
  int id = ballId();
  vec4 a = texelFetch(tBalls, ivec2(0, id), 0);
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  float plain = texelFetch(tBalls, ivec2(4, id), 0).w;
  float shape = texelFetch(tBalls, ivec2(5, id), 0).w;
  vec3 cp = mix(capPos, capPlain, plain);
  vec3 n = mix(normal, normalPlain, plain);
  // A ribbed ball's glass is drawn in by its lobes, a quilted one's by its diamonds: crests and points stay on the round.
  bool drop = shape > 999.5;
  float drawnIn = 1.0;
  if (mat < 0.5 && shape > 0.5 && !drop) drawnIn = 1.0 - uRibsIn * ribLobe(position, shape, uRibs.xy).x;
  if (mat < 0.5 && shape < -0.5) drawnIn = 1.0 - uQuiltIn * quiltFace(position, -shape, uQuilt).x;
  // Where the corner is on the glass, in radii of the ball from its middle: its own place on a ball.
  vec3 q = position;
  // A drop is the ball's own corners, each ring moved to the drop's outline; the ball's radius is half the drop's
  // height. The neck's corners stand in the cap and keep their place.
  if (mat < 0.5 && drop && dot(capPos, capPos) < 1e-12) {
    vec4 o = dropOutline(position.y, vec4(uDrop.xyz, uDrop.w * c.x / a.w));
    float waist = sqrt(max(1.0 - position.y * position.y, 0.0));
    vec2 round = waist > 1e-6 ? position.xz / waist : vec2(0.0);
    q = vec3(round.x * o.x, o.y, round.y * o.x);
    n = normalize(vec3(round.x * o.z, o.w, round.y * o.z));
  }
  vec3 p = q * (a.w * drawnIn) + cp * c.x;
  // The ball is turned about its own upright so that its loop stands across its hook.
  vec3 local = a.xyz + vec3(c.y * p.x - c.z * p.z, p.y, c.z * p.x + c.y * p.z);
  vec3 turned = vec3(c.y * n.x - c.z * n.z, n.y, c.z * n.x + c.y * n.z);
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * turned;
  vField = mat < 0.5 ? q + cp * (c.x / a.w) : cp;
  vLacquer = b.rgb;
  // The sheet of a plain cup is told apart from the crown's (1.25 for 1): it alone wears M1's scratches and scuff.
  // The loop's wire over a plain cup is told the same way (2.25 for 2): it is of the cup's brass.
  vWhat = vec3(mat > 0.5 && mat < 2.5 ? mat + 0.25 * plain : mat, c.w, b.w);
  vLocal = local;
  vId = float(id);
  // A drop wears neither ribs nor diamonds: the glass's own drawing reads it as smooth.
  vShape = vec4(normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)), drop ? 0.0 : shape);
  gl_Position = projectionMatrix * viewMatrix * world;
  if (!(mat < 0.5 && !(b.w > 1.5 && b.w < 2.5) && !(b.w > 0.5 && b.w < 1.5))) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
