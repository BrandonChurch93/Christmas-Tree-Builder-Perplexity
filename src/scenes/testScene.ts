// STAND-IN. The Phase 0 test scene: as heavy as the heaviest planned design, and nothing more.
// A tree's worth of instanced needle twigs at the High budget, 400 bulbs lighting the needles through a
// 3D glow texture, 160 mirror ornaments reflecting a stand-in room, one shadowed key light, post on.
// Nothing here is the look. It exists so the render budget is measured on the real load (kit/08, Phase 0, step 8).
import * as THREE from 'three';
import type { FrameSource } from '../core/renderer';
import { stream } from '../core/random';

export const TEST_SCENE_STANDINS = ['needle twigs', 'bulbs', 'mirror ornaments', 'room', 'environment map'];

export interface TestSceneCounts {
  twigs: [number, number, number];
  bulbs: number;
  ornaments: number;
  triangles: number;
  meshes: number;
}

export interface TestScene extends FrameSource {
  counts: TestSceneCounts;
  /** The parts of this scene that are stand-ins, by name. */
  standIns: readonly string[];
  /** Camera for stills: where it stands, what it looks at, lens. Null follows the test move. */
  fixedCamera: { position: [number, number, number]; target: [number, number, number]; fov: number; aperture: number; focus?: number } | null;
  dispose(): void;
}

const TREE_HEIGHT = 2.29; // 7.5 ft
const TREE_RADIUS = 0.78;
const FIRST_BRANCH = 0.28;

function treeRadiusAt(h: number): number {
  const k = Math.max(0, 1 - (h - FIRST_BRANCH) / (TREE_HEIGHT - FIRST_BRANCH));
  return TREE_RADIUS * Math.pow(k, 0.82) + 0.02;
}

/** One twig: a stem along +X with needles all round it. `needleTris` is 4, 2 or 1 triangles a needle. */
function twigGeometry(needles: number, needleTris: 4 | 2 | 1, stemSides: number, seedName: string, seed: number): THREE.BufferGeometry {
  const rng = stream(seed, seedName);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const len = 0.13;
  const push = (p: THREE.Vector3, n: THREE.Vector3, shade: number) => {
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    col.push(0.55 * shade, 1.0 * shade, 0.6 * shade);
  };
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, n: THREE.Vector3, sa: number, sb: number, sc: number) => {
    push(a, n, sa);
    push(b, n, sb);
    push(c, n, sc);
  };
  const n = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const faceNormal = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => n.copy(ab.subVectors(b, a)).cross(ac.subVectors(c, a)).normalize().clone();

  // Stem.
  for (let s = 0; s < stemSides; s++) {
    const a0 = (s / stemSides) * Math.PI * 2;
    const a1 = ((s + 1) / stemSides) * Math.PI * 2;
    const r0 = 0.0016;
    const r1 = 0.0008;
    const p00 = new THREE.Vector3(0, Math.cos(a0) * r0, Math.sin(a0) * r0);
    const p01 = new THREE.Vector3(0, Math.cos(a1) * r0, Math.sin(a1) * r0);
    const p10 = new THREE.Vector3(len, Math.cos(a0) * r1, Math.sin(a0) * r1);
    const p11 = new THREE.Vector3(len, Math.cos(a1) * r1, Math.sin(a1) * r1);
    const fn = faceNormal(p00, p10, p01);
    tri(p00, p10, p01, fn, 0.5, 0.5, 0.5);
    tri(p01, p10, p11, fn, 0.5, 0.5, 0.5);
  }

  // Needles: flat blades leaving the stem, swept toward the tip, mostly out to the sides and upward.
  const axis = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < needles; i++) {
    const t = (i + rng.next()) / needles;
    const around = rng.range(-0.62, 0.62) * Math.PI + (rng.next() < 0.5 ? 0 : Math.PI) + Math.PI / 2;
    const sweep = rng.range(0.75, 1.1);
    const nl = rng.range(0.014, 0.021) * (1 - 0.35 * t * t);
    const w = 0.00085;
    const out = new THREE.Vector3(0, Math.cos(around), Math.sin(around));
    const dir = new THREE.Vector3().copy(axis).multiplyScalar(Math.cos(sweep)).addScaledVector(out, Math.sin(sweep)).normalize();
    const side = new THREE.Vector3().crossVectors(dir, out).normalize();
    const base = new THREE.Vector3(t * len, 0, 0);
    const mid = base.clone().addScaledVector(dir, nl * 0.5);
    const tip = base.clone().addScaledVector(dir, nl);
    const l = mid.clone().addScaledVector(side, w);
    const r = mid.clone().addScaledVector(side, -w);
    const shade = rng.range(0.82, 1.08);
    if (needleTris === 1) {
      const bl = base.clone().addScaledVector(side, w);
      const br = base.clone().addScaledVector(side, -w);
      tri(bl, br, tip, faceNormal(bl, br, tip), 0.7 * shade, 0.7 * shade, 1.1 * shade);
    } else if (needleTris === 2) {
      tri(base, r, l, faceNormal(base, r, l), 0.7 * shade, 0.9 * shade, 0.9 * shade);
      tri(l, r, tip, faceNormal(l, r, tip), 0.9 * shade, 0.9 * shade, 1.1 * shade);
    } else {
      // A shallow roof shape, so the blade catches light across its width.
      const ridge = new THREE.Vector3().crossVectors(side, dir).normalize();
      const midUp = mid.clone().addScaledVector(ridge, w * 0.6);
      tri(base, midUp, l, faceNormal(base, midUp, l), 0.7 * shade, 0.95 * shade, 0.85 * shade);
      tri(base, r, midUp, faceNormal(base, r, midUp), 0.7 * shade, 0.85 * shade, 0.95 * shade);
      tri(l, midUp, tip, faceNormal(l, midUp, tip), 0.85 * shade, 0.95 * shade, 1.1 * shade);
      tri(midUp, r, tip, faceNormal(midUp, r, tip), 0.95 * shade, 0.85 * shade, 1.1 * shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

function countTriangles(root: THREE.Object3D): { triangles: number; meshes: number } {
  let triangles = 0;
  let meshes = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++;
    const g = m.geometry;
    const per = g.index ? g.index.count / 3 : g.attributes.position!.count / 3;
    const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
    triangles += per * inst;
  });
  return { triangles: Math.round(triangles), meshes };
}

export function createTestScene(renderer: THREE.WebGLRenderer, seed: number): TestScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.012, 0.009, 0.007);
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 40);
  const disposables: { dispose(): void }[] = [];

  // ---- Bulbs: where they are decides the glow texture, so they come first. ----
  const BULBS = 400;
  const rb = stream(seed, 'test-bulbs');
  const bulbPos: THREE.Vector3[] = [];
  const bulbPhase: number[] = [];
  const bulbRate: number[] = [];
  const turns = 11;
  for (let i = 0; i < BULBS; i++) {
    const u = (i + 0.5) / BULBS;
    // More bulbs low down, where the tree is wide: equal steps along the spiral's length.
    const h = FIRST_BRANCH + 0.04 + (TREE_HEIGHT - FIRST_BRANCH - 0.12) * (1 - Math.sqrt(1 - u * 0.985));
    const ang = u * turns * Math.PI * 2 * (0.55 + 0.45 * u) + rb.range(-0.08, 0.08);
    const r = treeRadiusAt(h) * rb.range(0.74, 0.97);
    bulbPos.push(new THREE.Vector3(Math.cos(ang) * r, h + rb.range(-0.025, 0.025), Math.sin(ang) * r));
    bulbPhase.push(rb.range(0, Math.PI * 2));
    bulbRate.push(rb.range(0.6, 1.7));
  }
  const warm = new THREE.Color(1.0, 0.62, 0.3);

  // ---- The glow texture: light from every bulb, stored on a grid the needles look up. ----
  const GX = 40;
  const GY = 56;
  const GZ = 40;
  const gMin = new THREE.Vector3(-TREE_RADIUS - 0.25, 0, -TREE_RADIUS - 0.25);
  const gSize = new THREE.Vector3((TREE_RADIUS + 0.25) * 2, TREE_HEIGHT + 0.25, (TREE_RADIUS + 0.25) * 2);
  const glowData = new Uint16Array(GX * GY * GZ * 4);
  {
    const soft = 0.035 * 0.035;
    let o = 0;
    for (let z = 0; z < GZ; z++) {
      const pz = gMin.z + ((z + 0.5) / GZ) * gSize.z;
      for (let y = 0; y < GY; y++) {
        const py = gMin.y + ((y + 0.5) / GY) * gSize.y;
        for (let x = 0; x < GX; x++) {
          const px = gMin.x + ((x + 0.5) / GX) * gSize.x;
          let e = 0;
          for (let b = 0; b < BULBS; b++) {
            const p = bulbPos[b]!;
            const dx = px - p.x;
            const dy = py - p.y;
            const dz = pz - p.z;
            e += 1 / (dx * dx + dy * dy + dz * dz + soft);
          }
          e *= 0.0011;
          glowData[o++] = THREE.DataUtils.toHalfFloat(Math.min(e * warm.r, 60000));
          glowData[o++] = THREE.DataUtils.toHalfFloat(Math.min(e * warm.g, 60000));
          glowData[o++] = THREE.DataUtils.toHalfFloat(Math.min(e * warm.b, 60000));
          glowData[o++] = THREE.DataUtils.toHalfFloat(1);
        }
      }
    }
  }
  const glowTex = new THREE.Data3DTexture(glowData, GX, GY, GZ);
  glowTex.format = THREE.RGBAFormat;
  glowTex.type = THREE.HalfFloatType;
  glowTex.minFilter = THREE.LinearFilter;
  glowTex.magFilter = THREE.LinearFilter;
  glowTex.wrapS = glowTex.wrapT = glowTex.wrapR = THREE.ClampToEdgeWrapping;
  glowTex.unpackAlignment = 1;
  glowTex.needsUpdate = true;
  disposables.push(glowTex);
  const glowUniforms = { uGlowTex: { value: glowTex }, uGlowMin: { value: gMin }, uGlowSize: { value: gSize }, uGlowLevel: { value: 1 } };

  /** Lets a standard material be lit by the bulbs through the glow texture. */
  const litByBulbs = (mat: THREE.MeshStandardMaterial) => {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, glowUniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCtbWorld;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 ctbWorld = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            ctbWorld = instanceMatrix * ctbWorld;
          #endif
          vCtbWorld = (modelMatrix * ctbWorld).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vCtbWorld;
          uniform highp sampler3D uGlowTex;
          uniform vec3 uGlowMin;
          uniform vec3 uGlowSize;
          uniform float uGlowLevel;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 ctbUvw = clamp((vCtbWorld - uGlowMin) / uGlowSize, 0.0, 1.0);
          outgoingLight += diffuseColor.rgb * texture(uGlowTex, ctbUvw).rgb * uGlowLevel;
          #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => 'ctb-lit-by-bulbs';
    return mat;
  };

  // ---- The stand-in room, and the environment the mirror ornaments reflect. ----
  const room = new THREE.Group();
  const floorMat = litByBulbs(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.16, 0.085, 0.045), roughness: 0.55, metalness: 0 }));
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.17, 0.14), roughness: 0.9, metalness: 0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallMat);
  back.position.set(0, 1.6, -2.4);
  back.receiveShadow = true;
  const left = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-3.2, 1.6, 0);
  left.receiveShadow = true;
  const fireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.0, 0.18) });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), fireMat);
  fire.rotation.y = Math.PI / 2;
  fire.position.set(-3.19, 0.45, 0.6);
  const windowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.035, 0.06, 0.14) });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), windowMat);
  win.position.set(1.9, 1.55, -2.39);
  room.add(floor, back, left, fire, win);
  scene.add(room);
  disposables.push(floor.geometry, back.geometry, left.geometry, fire.geometry, win.geometry, floorMat, wallMat, fireMat, windowMat);

  const envScene = new THREE.Scene();
  {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.04, 0.032), side: THREE.BackSide }));
    shell.position.y = 1.6;
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 5, 1.1) }));
    f2.rotation.y = Math.PI / 2;
    f2.position.set(-4.4, 0.5, 0.6);
    const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.8, 1.6) }));
    w2.position.set(1.9, 1.55, -4.4);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 7, 3.6) }));
    lamp.position.set(3.2, 1.3, 2.6);
    envScene.add(shell, f2, w2, lamp);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 18, 8) }), 60);
    const m = new THREE.Matrix4();
    const rd = stream(seed, 'test-env');
    for (let i = 0; i < 60; i++) {
      const a = rd.range(0, Math.PI * 2);
      const h = rd.range(0.4, 2.1);
      const r = treeRadiusAt(h) + 1.9;
      m.makeTranslation(Math.cos(a) * r, h, Math.sin(a) * r);
      dots.setMatrixAt(i, m);
    }
    envScene.add(dots);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(envScene, 0.015, 0.1, 30);
  pmrem.dispose();
  envScene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  disposables.push(envRT);

  // ---- Light. One shadowed key from the fire side, a dim fill from the window. ----
  const key = new THREE.SpotLight(new THREE.Color(1.0, 0.56, 0.26), 9, 12, 0.5, 0.6, 1.6);
  key.position.set(-3.0, 1.1, 1.4);
  key.target.position.set(0, 1.0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1.2;
  key.shadow.camera.far = 7;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.004;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(new THREE.Color(0.35, 0.5, 0.95), 0.35);
  fill.position.set(2.2, 2.4, -1.5);
  scene.add(fill);
  scene.add(new THREE.HemisphereLight(new THREE.Color(0.2, 0.17, 0.15), new THREE.Color(0.06, 0.035, 0.02), 0.9));

  // ---- The tree: a trunk and three levels of twig. ----
  const tree = new THREE.Group();
  const trunkMat = litByBulbs(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.09, 0.055, 0.035), roughness: 0.9 }));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.055, TREE_HEIGHT, 10, 1), trunkMat);
  trunk.position.y = TREE_HEIGHT / 2;
  trunk.castShadow = true;
  tree.add(trunk);
  disposables.push(trunk.geometry, trunkMat);

  const needleMat = litByBulbs(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(0.045, 0.085, 0.05), roughness: 0.5, metalness: 0, vertexColors: true, side: THREE.DoubleSide }),
  );
  disposables.push(needleMat);
  const levels: { needles: number; tris: 4 | 2 | 1; sides: number; count: number; inner: number; outer: number }[] = [
    { needles: 64, tris: 4, sides: 5, count: 5600, inner: 0.8, outer: 1.0 },
    { needles: 40, tris: 2, sides: 3, count: 6000, inner: 0.5, outer: 0.84 },
    { needles: 16, tris: 1, sides: 0, count: 8000, inner: 0.16, outer: 0.6 },
  ];
  const rt = stream(seed, 'test-twigs');
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qa = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const twigCounts: number[] = [];
  levels.forEach((lv, li) => {
    const geo = twigGeometry(lv.needles, lv.tris, lv.sides, `test-twig-${li}`, seed);
    const mesh = new THREE.InstancedMesh(geo, needleMat, lv.count);
    for (let i = 0; i < lv.count; i++) {
      // Height by rejection, so twigs are spread evenly over the cone's skin.
      let h = 0;
      for (let k = 0; k < 40; k++) {
        h = rt.range(FIRST_BRANCH, TREE_HEIGHT - 0.02);
        if (rt.next() < treeRadiusAt(h) / (TREE_RADIUS + 0.02)) break;
      }
      const ang = rt.range(0, Math.PI * 2);
      const r = treeRadiusAt(h) * rt.range(lv.inner, lv.outer);
      p.set(Math.cos(ang) * r, h, Math.sin(ang) * r);
      // The twig's +X is turned to point outward, tipped up a little, then yawed and rolled at random.
      e.set(rt.range(-Math.PI, Math.PI), 0, rt.range(0.08, 0.6), 'XYZ');
      q.setFromEuler(e);
      qa.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -ang + rt.range(-0.7, 0.7));
      q.premultiply(qa);
      const sc = rt.range(0.8, 1.3);
      s.set(sc, sc, sc);
      mtx.compose(p, q, s);
      mesh.setMatrixAt(i, mtx);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = li < 2;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    tree.add(mesh);
    twigCounts.push(lv.count);
    disposables.push(geo);
  });
  scene.add(tree);

  // ---- Bulbs. ----
  const bulbGeo = new THREE.SphereGeometry(0.0062, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, BULBS);
  const bulbCol = new THREE.Color();
  for (let i = 0; i < BULBS; i++) {
    mtx.makeTranslation(bulbPos[i]!.x, bulbPos[i]!.y, bulbPos[i]!.z);
    bulbs.setMatrixAt(i, mtx);
    bulbs.setColorAt(i, bulbCol.copy(warm).multiplyScalar(26));
  }
  bulbs.frustumCulled = false;
  scene.add(bulbs);
  disposables.push(bulbGeo, bulbMat);

  // ---- Mirror ornaments. ----
  const ORNAMENTS = 160;
  const ro = stream(seed, 'test-ornaments');
  const ornGeo = new THREE.SphereGeometry(1, 32, 20);
  const ornMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.035 });
  const ornaments = new THREE.InstancedMesh(ornGeo, ornMat, ORNAMENTS);
  const tints = [new THREE.Color(0.75, 0.05, 0.05), new THREE.Color(0.95, 0.72, 0.32), new THREE.Color(0.9, 0.9, 0.92), new THREE.Color(0.6, 0.04, 0.04)];
  for (let i = 0; i < ORNAMENTS; i++) {
    const u = (i + ro.next()) / ORNAMENTS;
    const h = FIRST_BRANCH + 0.1 + (TREE_HEIGHT - FIRST_BRANCH - 0.35) * (1 - Math.sqrt(1 - u * 0.97));
    const ang = i * 2.399963 + ro.range(-0.2, 0.2);
    const r = treeRadiusAt(h) * ro.range(0.93, 1.03);
    const rad = ro.range(0.03, 0.045);
    p.set(Math.cos(ang) * r, h - 0.03, Math.sin(ang) * r);
    s.set(rad, rad, rad);
    mtx.compose(p, q.identity(), s);
    ornaments.setMatrixAt(i, mtx);
    ornaments.setColorAt(i, ro.pick(tints));
  }
  ornaments.castShadow = true;
  ornaments.receiveShadow = true;
  ornaments.frustumCulled = false;
  scene.add(ornaments);
  disposables.push(ornGeo, ornMat);

  const { triangles, meshes } = countTriangles(scene);
  const target = new THREE.Vector3();
  let focus = 4;

  const api: TestScene = {
    scene,
    camera,
    counts: { twigs: [twigCounts[0]!, twigCounts[1]!, twigCounts[2]!], bulbs: BULBS, ornaments: ORNAMENTS, triangles, meshes },
    standIns: TEST_SCENE_STANDINS,
    fixedCamera: null,
    setTime(t: number) {
      const fc = api.fixedCamera;
      if (fc) {
        camera.position.set(...fc.position);
        target.set(...fc.target);
        camera.fov = fc.fov;
      } else {
        // The test move: a slow arc round the tree with a gentle push in.
        const az = 0.42 + 0.5 * Math.sin(t * 0.22);
        const dist = 4.6 - 0.5 * Math.sin(t * 0.17);
        camera.position.set(Math.sin(az) * dist, 1.32 + 0.12 * Math.sin(t * 0.13), Math.cos(az) * dist);
        target.set(0, 1.12, 0);
        camera.fov = 32;
      }
      camera.lookAt(target);
      focus = fc?.focus ?? Math.max(0.2, camera.position.distanceTo(target) - 0.55);
      // A soft twinkle, so every sample has something to move.
      for (let i = 0; i < BULBS; i++) {
        const k = 1 + 0.22 * Math.sin(t * bulbRate[i]! * 2.4 + bulbPhase[i]!);
        bulbs.setColorAt(i, bulbCol.copy(warm).multiplyScalar(26 * k));
      }
      bulbs.instanceColor!.needsUpdate = true;
    },
    lens() {
      return { aperture: api.fixedCamera ? api.fixedCamera.aperture : 0.006, focus };
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  api.setTime(0);
  return api;
}
