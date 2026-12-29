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

attribute vec4 wire;
uniform vec2 uWire;
uniform vec3 uTwist;
void main() {
  int id = ballId();
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  vec4 f = texelFetch(tBalls, ivec2(3, id), 0);
  vec3 along = texelFetch(tBalls, ivec2(4, id), 0).xyz;
  vec3 across = texelFetch(tBalls, ivec2(5, id), 0).xyz;
  vec3 side = cross(across, along);
  // The shank's true length is added to the line, and the pair goes on twisting along it.
  float turn = wire.z + position.z * (f.w - uTwist.y - uTwist.z) * uTwist.x;
  vec3 out1 = side * wire.x + along * wire.y;
  vec3 strand = cos(turn) * out1 + sin(turn) * across;
  vec3 round = cos(wire.w) * out1 + sin(wire.w) * across;
  vec3 local = f.xyz + side * position.x + along * (position.y + position.z * f.w) + strand * uWire.x + round * uWire.y;
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * round;
  vField = position;
  vLacquer = b.rgb;
  // 3: the hook's own wire, which is steel; the loop's wire (2) is brass.
  vWhat = vec3(3.0, c.w, b.w);
  vLocal = local;
  vId = float(id);
  vShape = vec4(0.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
