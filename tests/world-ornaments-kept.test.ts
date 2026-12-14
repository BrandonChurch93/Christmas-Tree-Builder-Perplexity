// Row 127: the materials kept from one list of ornaments to the next (src/world/ornaments/kept.ts). As the page
// does it at a ball hung, moved or taken off (src/scenes/blockout.ts, `swap`): the old ornaments are let go, then
// the new ones are made. A material let go takes its program with it; so the gate is that none is let go at such a
// change: the glass's, the hooks', the drawer's and the stand-ins' plain one are the same objects before and after,
// with the new list's numbers in the list the renderer holds. Nothing is drawn here: the count of programs on the
// live page is read by the halts' tool, not by this test.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { designFromTheme, familyOf, themeOrnamentCount } from '../src/app/design';
import { fillTree } from '../src/scenes/placing';
import { themeKinds } from '../src/scenes/themes';
import { aroundFor } from '../src/scenes/trees';
import { buildOrnaments, drawnCentre, type BuiltOrnaments, type OrnamentAsk } from '../src/world/ornaments/build';
import { keeper, ownTexts } from '../src/world/ornaments/kept';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';
import { growTree } from '../src/world/tree/grow';

const cat = config.catalogue as never;
const space = boxSpace('test', [-3, 0, -3], [3, 3, 3]);

/** Every material a part draws with, by its mesh's name. */
function materials(part: BuiltOrnaments): Map<string, THREE.Material> {
  const found = new Map<string, THREE.Material>();
  part.group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m) found.set(o.name, m);
  });
  return found;
}

/** How often any of these materials is let go from now on. */
function watch(list: Iterable<THREE.Material>): () => number {
  let times = 0;
  for (const m of new Set(list)) m.addEventListener('dispose', () => (times += 1));
  return () => times;
}

describe('the keeper of an ornament material', () => {
  const kind = ownTexts((ask) => new THREE.ShaderMaterial(ask));
  const texts = { vertexShader: 'void main() { gl_Position = vec4(0.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' };

  it('lends the same material again once it is let go, every name set anew in the same list', () => {
    const lend = keeper(kind);
    const a = lend({ ...texts, uniforms: { uOne: { value: 1 }, uOld: { value: 7 } } });
    const list = a.material.uniforms;
    const gone = watch([a.material]);
    a.free();
    a.free();
    // At rest it holds nothing of its last holder.
    expect(Object.keys(list)).toEqual([]);
    const b = lend({ ...texts, uniforms: { uOne: { value: 2 }, uNew: { value: 3 } } });
    expect(b.material).toBe(a.material);
    expect(b.material.uniforms).toBe(list);
    expect(Object.keys(list).sort()).toEqual(['uNew', 'uOne']);
    expect(list.uOne!.value).toBe(2);
    expect(gone()).toBe(0);
    b.free();
  });

  it('makes a material of its own for a holder that stands beside the first, and lets that one go', () => {
    const lend = keeper(kind);
    const a = lend({ ...texts, uniforms: { uOne: { value: 1 } } });
    const b = lend({ ...texts, uniforms: { uOne: { value: 2 } } });
    expect(b.material).not.toBe(a.material);
    const gone = [watch([a.material]), watch([b.material])];
    b.free();
    a.free();
    expect(gone.map((g) => g())).toEqual([0, 1]);
  });

  it('lets the kept one go only where the next holder has other words', () => {
    const lend = keeper(kind);
    const a = lend({ ...texts, uniforms: {} });
    const gone = watch([a.material]);
    a.free();
    const b = lend({ ...texts, fragmentShader: 'void main() { gl_FragColor = vec4(0.5); }', uniforms: {} });
    expect(b.material).not.toBe(a.material);
    expect(gone()).toBe(1);
    // The new one is the kept one from now on.
    b.free();
    const c = lend({ ...texts, fragmentShader: 'void main() { gl_FragColor = vec4(0.5); }', uniforms: {} });
    expect(c.material).toBe(b.material);
    c.free();
  });
});

describe('the ornaments at a change of their list', () => {
  beforeAll(() => {
    setLook('fraser', true);
    setOrnamentLook(true);
  });
  afterAll(() => {
    setOrnamentLook(null);
    setLook('fraser', false);
  });

  const tree = growTree('fraser', 7.5, config.seed);
  const theme = config.defaults.theme;
  const base = { ...designFromTheme(theme, cat, config.defaults as never), species: 'fraser', heightFt: 7.5 };
  const around = aroundFor(base as never, config.seed);
  const filled = fillTree(tree, around, cat, [], themeKinds(theme, config.defaults as never), themeOrnamentCount(theme, cat), config.seed);
  const all: OrnamentAsk[] = filled.map((o) => ({ ...o, family: familyOf(o.design, cat), colour: '#b08d3c' })) as never;
  // One ball asked in a design that is not built keeps its stand-in, so the stand-ins' plain material is in the part.
  const first: OrnamentAsk[] = all.map((o, i) => (i === 0 ? { ...o, design: 'Snow Scene' } : o));
  const taken = new Set(first.map((o) => o.at));
  let free = 0;
  while (taken.has(free)) free += 1;
  const changes: [string, OrnamentAsk[]][] = [
    ['a ball hung', [...first, { ...first[1]!, at: free }]],
    ['that ball moved', [...first, { ...first[1]!, at: free + 1 }]],
    ['that ball taken off', first],
    ['the stand-in moved', first.map((o, i) => (i === 0 ? { ...o, at: free } : o))],
  ];

  /** A renderer that draws nothing and writes down the material of every batch it is handed, by the batch's name. */
  function drawnWith(part: BuiltOrnaments): Map<string, THREE.ShaderMaterial> {
    const drawn = new Map<string, THREE.ShaderMaterial>();
    let target: unknown = null;
    const r = {
      info: { render: { calls: 0, triangles: 0 } },
      coordinateSystem: THREE.WebGLCoordinateSystem,
      getRenderTarget: () => target,
      setRenderTarget: (t: unknown) => { target = t; },
      getActiveCubeFace: () => 0,
      getActiveMipmapLevel: () => 0,
      getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
      render: () => {},
      renderBufferDirect: (_camera: THREE.Camera, _scene: unknown, _geometry: unknown, material: THREE.ShaderMaterial, mesh: THREE.Mesh) => {
        drawn.set(mesh.name, material);
      },
    } as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    scene.add(part.group);
    scene.updateMatrixWorld(true);
    let drawer: THREE.Mesh | null = null;
    part.group.traverse((o) => {
      if (o.name === 'glass balls') drawer = o as THREE.Mesh;
    });
    part.setWhole(true);
    part.setTime(2);
    // Before one ball, from the room and from far off: every level of the balls is drawn in one of the three.
    const c = drawnCentre(tree, first[1]!);
    const out = Math.hypot(c[0], c[2]);
    for (const far of [0.25, 3, 14]) {
      const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 40);
      lens.position.set(c[0] * (1 + far / out), c[1], c[2] * (1 + far / out));
      lens.lookAt(c[0], c[1], c[2]);
      lens.updateMatrixWorld(true);
      drawer!.onBeforeRender(r, scene, lens, drawer!.geometry, drawer!.material as THREE.Material, null as never);
    }
    scene.remove(part.group);
    return drawn;
  }

  it('lets no material go and makes none: the glass, the hooks, the drawer and the plain one stay', () => {
    let part = buildOrnaments(tree, first, space);
    const before = materials(part);
    // In the scene: the mesh that draws the balls, and the stand-in with its pin on the plain material.
    expect([...before.keys()].sort()).toEqual(['glass balls', 'ornament pins (stand-in)', 'ornaments glass (stand-in)']);
    expect(new Set(before.values()).size).toBe(2);
    // Out of the scene: the batches of glass and of hooks, as they are handed to the renderer.
    const batches = drawnWith(part);
    expect([...batches.keys()].sort()).toEqual([
      'glass ball with its own picture', 'glass balls level 0', 'glass balls level 1', 'glass balls level 2',
      'ornament hook with its own picture', 'ornament hooks level 0', 'ornament hooks level 1', 'ornament hooks level 2',
    ]);
    expect(new Set(batches.values()).size).toBe(8);
    const gone = watch([...before.values(), ...batches.values()]);
    try {
      for (const [name, list] of changes) {
        const lists = new Map([...batches].map(([batch, m]) => [batch, m.uniforms.tList!.value as THREE.Texture]));
        part.dispose();
        part = buildOrnaments(tree, list, space);
        const after = materials(part);
        expect([...after.keys()].sort(), name).toEqual([...before.keys()].sort());
        for (const [mesh, material] of after) expect(material, `${name}: ${mesh}`).toBe(before.get(mesh));
        const again = drawnWith(part);
        expect([...again.keys()].sort(), name).toEqual([...batches.keys()].sort());
        for (const [batch, material] of again) {
          expect(material, `${name}: ${batch}`).toBe(batches.get(batch));
          // The new list's own numbers stand in the kept material: its list of balls is a new one.
          expect(material.uniforms.tList!.value, `${name}: ${batch}`).not.toBe(lists.get(batch));
        }
        expect(gone(), name).toBe(0);
      }
    } finally {
      part.dispose();
    }
    expect(gone()).toBe(0);
    // At rest a kept material holds nothing of the list that was let go.
    for (const material of batches.values()) expect(Object.keys(material.uniforms)).toEqual([]);
  });

  it('gives a second part that stands beside the first materials of its own, let go with it', () => {
    const a = buildOrnaments(tree, first, space);
    const b = buildOrnaments(tree, first, space);
    const kept = new Set([...materials(a).values(), ...drawnWith(a).values()]);
    const own = [...materials(b).values(), ...drawnWith(b).values()];
    for (const material of own) expect(kept.has(material)).toBe(false);
    const gone = [watch(kept), watch(own)];
    b.dispose();
    a.dispose();
    expect(gone.map((g) => g())).toEqual([0, new Set(own).size]);
  });
});
