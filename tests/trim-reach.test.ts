// What the real trimmings hang on outside their own folder. Each line fails in plain words if the thing moves:
// the name of the scene's turning group, the order the scene builds the base and the gifts in, the builder that hands
// the stand-in with the word off, and the level number the scene tells a part.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { LOOK_OPENS_REAL, LOOK_PLAIN, lookSettings, setLook } from '../src/core/lookSettings';
import { topperSeat } from '../src/world/tree/build';
import { growTree } from '../src/world/tree/grow';
import { TRIM_LIGHT_GLSL, TURNED, trimLight } from '../src/world/trim/light';
import type { RealSkirt } from '../src/world/trim/realSkirt';
import { buildBase, buildGifts, buildTopper, topperBoxOf } from '../src/world/trim/build';
import type { RealStar } from '../src/world/trim/realStar';
import { glowOf } from '../src/world/trim/starMetal';
import { starOf } from '../src/world/trim/starShape';
import type { RealGifts } from '../src/world/trim/realGifts';
import { TOPPER_SHAPES, baseEdge, baseProfile, buildStandInBase, buildStandInTopper, packGifts, topperBox } from '../src/world/trim/standin';
import { realTrimOn, setLinenDeep, setTrimLook, trimFromAddress, trimOnPage, trimSettings } from '../src/world/trim/trimSettings';

const scene = readFileSync(new URL('../src/scenes/blockout.ts', import.meta.url), 'utf8');
const tree = { lowest: 0.32 };

afterEach(() => {
  setTrimLook(null);
  setLinenDeep(null);
});

describe('what the real trimmings reach for', () => {
  it('finds the turning group by the name the scene gives it', () => {
    const named = /turned\.name = '([^']+)'/.exec(scene);
    expect(named, 'src/scenes/blockout.ts no longer names its turning group in a line "turned.name = ..."; the skirt and the gifts find the tree\'s turn by that name (src/world/trim/light.ts, TURNED)').not.toBeNull();
    expect(named![1], 'the scene\'s turning group has another name than TURNED in src/world/trim/light.ts: the cloth would read the bulbs and the shade as if the tree had not turned').toBe(TURNED);
  });

  it('takes a place into the turned tree\'s frame, and leaves it where no such group stands', () => {
    const light = trimLight(tree);
    const root = new THREE.Scene();
    const turned = new THREE.Group();
    turned.name = TURNED;
    turned.rotation.y = 0.7;
    root.add(turned);
    root.updateMatrixWorld(true);
    light.before(root);
    const at = new THREE.Vector3(0.4, 0, 0.1).applyMatrix4(light.uniforms.uToTree!.value as THREE.Matrix4);
    const back = at.clone().applyMatrix4(turned.matrixWorld);
    expect(back.x).toBeCloseTo(0.4, 6);
    expect(back.z).toBeCloseTo(0.1, 6);
    expect(Math.abs(at.x - 0.4)).toBeGreaterThan(0.05);
    light.before(new THREE.Scene());
    expect((light.uniforms.uToTree!.value as THREE.Matrix4).equals(new THREE.Matrix4())).toBe(true);
    light.dispose();
  });

  it('takes the tree\'s turn by name where the scene hands it, and from then on does not search the scene (row 106)', () => {
    const light = trimLight(tree);
    const root = new THREE.Scene();
    const turned = new THREE.Group();
    turned.name = TURNED;
    turned.rotation.y = 0.7;
    root.add(turned);
    root.updateMatrixWorld(true);
    light.before(root);
    const found = (light.uniforms.uToTree!.value as THREE.Matrix4).clone();
    // The turn told gives the frame the group gave, to the last digits a picture can show.
    light.setTurn(0.7);
    const told = light.uniforms.uToTree!.value as THREE.Matrix4;
    for (let k = 0; k < 16; k += 1) expect(told.elements[k]).toBeCloseTo(found.elements[k]!, 12);
    // Once told, the group's own turn is not read again.
    turned.rotation.y = 2;
    root.updateMatrixWorld(true);
    light.before(root);
    for (let k = 0; k < 16; k += 1) expect(told.elements[k]).toBeCloseTo(found.elements[k]!, 12);
    light.setTurn(0);
    expect(told.equals(new THREE.Matrix4())).toBe(true);
    light.dispose();
    // Each real piece carries the name; a stand-in does not, so the scene leaves it as it was.
    setTrimLook(true);
    const skirt = buildBase(tree, 'Linen Skirt') as RealSkirt;
    const gifts = buildGifts(tree, packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 4, 20261210), ['#B58D62', '#B3121E']) as RealGifts;
    const star = buildTopper({ height: 2.286 }, 'Gold Star', 'Medium') as RealStar;
    for (const part of [skirt, gifts, star]) {
      const mesh = part.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
      part.setTurn!(0.7);
      const at = mesh.material.uniforms.uToTree!.value as THREE.Matrix4;
      for (let k = 0; k < 16; k += 1) expect(at.elements[k]).toBeCloseTo(found.elements[k]!, 12);
    }
    gifts.dispose();
    skirt.dispose();
    star.dispose();
    setTrimLook(false);
    expect((buildBase(tree, 'Linen Skirt') as Partial<RealSkirt>).setTurn).toBeUndefined();
  });

  it('draws no finer shape than the quality level it is told lets it, whole inside the call (row 106)', () => {
    expect(trimSettings.nearest).toEqual({ high: 0, medium: 0, low: 1 });
    setTrimLook(true);
    const skirt = buildBase(tree, 'Linen Skirt') as RealSkirt;
    const gifts = buildGifts(tree, packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210), ['#B58D62', '#B3121E']) as RealGifts;
    const star = buildTopper({ height: 2.286 }, 'Gold Star', 'Medium') as RealStar;
    for (const part of [skirt, gifts, star]) {
      const whole = part.triangles;
      // Told nothing, and told High or Medium, a piece draws its finest shape near.
      expect(part.drawn).toBe(0);
      part.setQuality!('high');
      part.setQuality!('medium');
      expect(part.drawn).toBe(0);
      expect(part.triangles).toBe(whole);
      // At Low the finest is left out at once: the count and the range drawn are the second shape's.
      part.setQuality!('low');
      expect(part.drawn).toBe(1);
      expect(part.triangles).toBeLessThan(whole);
      for (const mesh of part.group.children as THREE.Mesh[]) {
        if (!mesh.name.includes('shade')) expect(mesh.geometry.drawRange.count).toBeLessThan(mesh.geometry.getIndex()!.count);
      }
      // Back at High the finest comes back with the next picture that is wide enough, not before.
      part.setQuality!('high');
      expect(part.drawn).toBe(1);
    }
    // Said by level, the cloth with its floor shade, the eight gifts on it and the Medium star: 53,448 triangles at
    // the finest shape (High and Medium, near), 19,992 at Low, and five draw calls at every level. (47,432 until the
    // broad bow became the bow, decision (751), point 3: 504 triangles more a bow at the finest shape, eight bows.)
    // (51,464 until the boxes' edges were made rounder, decision (812), point 5 (a): 248 triangles more a gift at the
    // finest shape, 240 of the box and 8 of the ribbon, eight gifts: 8,496 became 10,480.)
    expect([skirt.shapes[0] + skirt.floorTriangles, gifts.shapes[0], star.shapes[0]]).toEqual([42832, 10480, 136]);
    expect([skirt.shapes[1] + skirt.floorTriangles, gifts.shapes[1], star.shapes[1]]).toEqual([17872, 2032, 88]);
    expect(skirt.meshes + gifts.meshes + star.meshes).toBe(5);
    gifts.dispose();
    skirt.dispose();
    star.dispose();
  });

  it('keeps the fire\'s own lamp lit under low lamps where the scene hands the fire by name, and all else at the one level (row 106)', () => {
    const light = trimLight(tree);
    const up = light.uniforms.uLampUp!.value as number[];
    const F = trimSettings.light.fire;
    // Told a level only, every lamp is drawn at it: the picture of a scene that hands no fire is as it was.
    light.setLevel(0.28);
    expect(up).toEqual([1, 1, 1, 1]);
    // The fire lit and the lamps out: the fire's lamp alone stands at its own level, the others at the room's.
    light.setRoomLight({ lamps: 0, fire: 1 });
    expect(up[0]).toBeCloseTo(F / 0.28, 12);
    expect(up.slice(1)).toEqual([1, 1, 1]);
    // From the page's Evening lamps up the fire's lamp is at the room's level as before, to the last bit.
    light.setLevel(0.731);
    expect(up).toEqual([1, 1, 1, 1]);
    light.setLevel(1);
    expect(up).toEqual([1, 1, 1, 1]);
    // The fire off: all at the one level again, as on the fir.
    light.setLevel(0.28);
    light.setRoomLight({ lamps: 0, fire: 0 });
    expect(up).toEqual([1, 1, 1, 1]);
    light.dispose();
    // The lamp raised is the one the room's rig names the fire; the shader multiplies each lamp by its own number.
    expect(lookSettings.roomLight.living.lights[0]!.name).toBe('fire');
    expect(TRIM_LIGHT_GLSL).toContain('mix(uTrimShade.z, 1.0, lit[i]) * uLampUp[i])');
    // The cloth and the gifts carry the name; the star does not, and its light is as it was. The cloth is asked as it
    // was, by a hand: with its cure it holds the fire's lamp at a number of its own, set as it is drawn
    // (tests/trim-linen-deep.test.ts).
    setTrimLook(true);
    setLinenDeep(false);
    const skirt = buildBase(tree, 'Linen Skirt') as RealSkirt;
    const gifts = buildGifts(tree, packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 4, 20261210), ['#B58D62', '#B3121E']) as RealGifts;
    const star = buildTopper({ height: 2.286 }, 'Gold Star', 'Medium') as RealStar;
    for (const part of [skirt, gifts]) {
      const mesh = part.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
      part.setRoomLight!({ lamps: 0, fire: 1 });
      part.setLevel(0.28);
      expect((mesh.material.uniforms.uLampUp!.value as number[])[0]).toBeCloseTo(F / 0.28, 12);
    }
    expect((star as Partial<RealSkirt>).setRoomLight).toBeUndefined();
    gifts.dispose();
    skirt.dispose();
    star.dispose();
  });

  it('lays the crown\'s shade out to the drip line of the tree it is handed, and none under a tree that says no reach', () => {
    const shaded = trimLight({ lowest: 0.32, reach: 0.74 });
    const crown = shaded.uniforms.uTrimCrown!.value as THREE.Vector3;
    expect(crown.z, 'the crown\'s shade no longer ends at the reach of the tree\'s lowest tier (GrownTree.reach): src/world/trim/light.ts reads it by that name').toBeCloseTo(0.74 * trimSettings.light.crown.to, 6);
    expect(crown.x).toBeLessThan(1);
    expect(crown.y).toBeLessThan(crown.z);
    shaded.dispose();
    const bare = trimLight(tree);
    expect((bare.uniforms.uTrimCrown!.value as THREE.Vector3).z).toBe(0);
    bare.dispose();
  });

  it('is built on the same tree before the gifts are', () => {
    const base = scene.indexOf('swap(base,');
    const gifts = scene.indexOf('swap(gifts,');
    expect(base, 'src/scenes/blockout.ts no longer swaps the base in a line "swap(base, ..."').toBeGreaterThan(-1);
    expect(gifts, 'src/scenes/blockout.ts no longer swaps the gifts in a line "swap(gifts, ..."').toBeGreaterThan(-1);
    expect(base, 'the scene now builds the gifts before the base: the gifts would stand on the cloth of the tree before').toBeLessThan(gifts);
    expect(scene, 'the scene no longer hands the base\'s door the tree itself: the cloth reads the tree\'s bulbs and shade from it').toMatch(/build(StandIn)?Base\(tree, bs\.base\)/);
    expect(scene, 'the scene no longer packs the gifts on the same tree and base as the skirt').toContain('packGifts(tree, baseEdge(baseProfile(bs.base, tree)), bs.gifts, config.seed)');
  });

  it('hands the stand-in with the word off, and the real skirt only for a base that has one', () => {
    setTrimLook(false);
    const plain = buildBase(tree, 'Linen Skirt');
    expect(plain.group.userData.standIn).toBe(true);
    expect(plain.group.name).toBe('base (stand-in)');
    expect(plain.triangles).toBe(96);
    plain.dispose();
    setTrimLook(true);
    // The stand-in's own door is not moved by the word: it hands the stand-in still.
    const still = buildStandInBase(tree, 'Linen Skirt');
    expect(still.group.userData.standIn).toBe(true);
    still.dispose();
    for (const base of ['Velvet Skirt', 'Basket Collar', 'Zinc Collar', 'Wood Crate', 'Fur and Gifts']) {
      const other = buildBase(tree, base);
      expect(other.group.userData.standIn, `${base} has no real piece yet and is its stand-in`).toBe(true);
      other.dispose();
    }
    const real = buildBase(tree, 'Linen Skirt') as RealSkirt;
    expect(real.group.userData.standIn).toBeUndefined();
    expect(real.group.userData.real).toBe(true);
    // Two draws: the cloth, and the shade of its edge on the room's floor.
    expect(real.meshes).toBe(2);
    expect(real.group.children.length).toBe(2);
    expect(real.group.children[1]!.name).toBe('base shade on the floor');
    const S = trimSettings.skirt.shapes;
    expect(real.shapes).toEqual(S.map((q) => q.rings * q.spokes * 2 + q.spokes * 4));
    expect(real.floorTriangles).toBe(2 * trimSettings.floor.rim.spokes);
    expect(real.triangles).toBe(real.shapes[0] + real.floorTriangles);
    real.dispose();
  });

  it('reads the word from the address', () => {
    expect(trimFromAddress('?look=trim')).toBe(true);
    expect(trimFromAddress('?look=fraser,room,trim')).toBe(true);
    expect(trimFromAddress('?look=all')).toBe(true);
    expect(trimFromAddress('?look=fraser,room')).toBe(false);
    expect(trimFromAddress('')).toBe(false);
  });

  it('reads the page\'s look through the flip\'s one call, so a page with no look word follows the constant', () => {
    // Decision (336): the trimmings' reader asks lookSearch (src/core/lookSettings.ts), not the address itself.
    // While the constant says no, a page is read as its address is written. The constant is the lead's to turn
    // (decision (439), point 3): this test follows it and does not pin it.
    expect(trimOnPage('')).toBe(LOOK_OPENS_REAL);
    expect(trimOnPage('?look=all')).toBe(true);
    expect(trimOnPage('', false)).toBe(false);
    // Once it says yes: a live page with no look word draws the real trimmings; plain names the stand-ins; a page
    // that carries a look word, and a capture, autopilot or probe page, is read as written.
    expect(trimOnPage('', true)).toBe(true);
    expect(trimOnPage('?level=high', true)).toBe(true);
    expect(trimOnPage('?look=', true)).toBe(true);
    expect(trimOnPage(`?look=${LOOK_PLAIN}`, true)).toBe(false);
    expect(trimOnPage('?look=fraser,room', true)).toBe(false);
    expect(trimOnPage('?look=trim', true)).toBe(true);
    for (const mode of ['capture', 'autopilot', 'probe']) expect(trimOnPage(`?mode=${mode}`, true), mode).toBe(false);
    expect(trimOnPage('?mode=capture&look=all', true)).toBe(true);
    // The page's own switch asks the same call: with a page to read, the address decides; a tool's word comes first.
    vi.stubGlobal('location', { search: '?look=trim' });
    try {
      setTrimLook(null);
      expect(realTrimOn()).toBe(true);
      setTrimLook(false);
      expect(realTrimOn()).toBe(false);
      vi.stubGlobal('location', { search: '?look=plain' });
      setTrimLook(null);
      expect(realTrimOn()).toBe(false);
      setTrimLook(true);
      expect(realTrimOn()).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      setTrimLook(null);
    }
    // And the reader's code names the address nowhere but through that call.
    const code = readFileSync('src/world/trim/trimSettings.ts', 'utf8');
    expect(code).not.toMatch(/location\./);
    expect(code).toContain('return trimFromAddress(lookSearch(search, opensReal));');
  });

  it('takes the scene\'s level number, and the gifts that stand on it', () => {
    setTrimLook(true);
    const real = buildBase(tree, 'Linen Skirt') as RealSkirt;
    const mesh = real.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    real.setLevel(0.4);
    expect(mesh.material.uniforms.uLevel!.value).toBe(0.4);
    const before = mesh.geometry;
    const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 4, 20261210);
    real.setGifts(gifts);
    expect(mesh.material.uniforms.uGiftCount!.value).toBe(4);
    expect(mesh.geometry).not.toBe(before);
    expect(mesh.geometry.getAttribute('position').count).toBe(before.getAttribute('position').count);
    const first = (mesh.material.uniforms.uGifts!.value as THREE.Vector4[])[0]!;
    expect([first.x, first.y]).toEqual([gifts[0]!.x, gifts[0]!.z]);
    real.dispose();
  });

  it('hands the stand-in gifts with the word off, and the real ones with it on: two draws and the shade on the floor, three shapes', () => {
    const packed = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210);
    const pair = ['#B58D62', '#B3121E'] as const;
    setTrimLook(false);
    const plain = buildGifts(tree, packed, pair);
    expect(plain.group.userData.standIn).toBe(true);
    expect(plain.count).toBe(8);
    plain.dispose();
    setTrimLook(true);
    const real = buildGifts(tree, packed, pair) as RealGifts;
    expect(real.group.userData.standIn).toBeUndefined();
    expect(real.group.userData.real).toBe(true);
    expect(real.count).toBe(8);
    // No real cloth lies under this tree here, so every gift lays its shade on the floor: one sheet, two triangles each.
    expect(real.meshes).toBe(3);
    expect(real.group.children.length).toBe(3);
    // 1,310 a gift at the finest shape: 1,062 until the edges were made rounder (decision (812), point 5 (a): 248
    // more), 558 until the broad bow became the bow (784 triangles a bow where it had 280).
    expect(real.shapes).toEqual([8 * 1310 + 16, 8 * 254 + 16, 8 * 190 + 16]);
    expect(real.triangles).toBe(real.shapes[0]);
    expect(real.group.children[2]!.name).toBe('gift shade on the floor');
    for (const mesh of real.group.children.slice(0, 2) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]) {
      real.setLevel(0.3);
      expect(mesh.material.uniforms.uLevel!.value).toBe(0.3);
      expect(mesh.geometry.drawRange.count).toBeGreaterThan(0);
      expect(mesh.geometry.drawRange.count).toBeLessThan(mesh.geometry.getIndex()!.count);
    }
    real.dispose();
    const none = buildGifts(tree, [], pair) as RealGifts;
    expect(none.count).toBe(0);
    expect(none.group.children.length).toBe(0);
    none.dispose();
  });

  it('tells the cloth under the same tree where the gifts stand, and takes them off it only while they are still its own', () => {
    setTrimLook(true);
    const pair = ['#B58D62', '#B3121E'] as const;
    const skirt = buildBase(tree, 'Linen Skirt') as RealSkirt;
    const four = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 4, 20261210);
    const six = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 6, 20261210);
    const first = buildGifts(tree, four, pair);
    expect(skirt.gifts).toBe(four);
    // The boxes stand on the cloth: no corner under its upper face.
    const boxes = first.group.children[0] as THREE.Mesh;
    const at = boxes.geometry.getAttribute('position');
    let lowest = Infinity;
    for (let i = 0; i < at.count; i += 1) lowest = Math.min(lowest, at.getY(i));
    expect(lowest).toBeCloseTo(trimSettings.skirt.thick, 6);
    // The scene builds the next gifts before it lets the last go: the cloth keeps the next ones.
    const second = buildGifts(tree, six, pair);
    expect(skirt.gifts).toBe(six);
    first.dispose();
    expect(skirt.gifts).toBe(six);
    second.dispose();
    expect(skirt.gifts.length).toBe(0);
    // Under another tree nothing is told.
    const other = buildGifts({ lowest: 0.32 }, four, pair);
    expect(skirt.gifts.length).toBe(0);
    other.dispose();
    skirt.dispose();
  });

  it('hands the stand-in topper and its box with the word off, and the real star and its own box only for a topper that has one', () => {
    const fir = { height: 2.286 };
    setTrimLook(false);
    const plain = buildTopper(fir, 'Gold Star', 'Medium');
    expect(plain.group.userData.standIn).toBe(true);
    expect(plain.group.name).toBe('topper (stand-in)');
    expect(plain.setGlow).toBeUndefined();
    plain.dispose();
    for (const size of ['Small', 'Medium', 'Large']) expect(topperBoxOf(fir, 'Gold Star', size)).toEqual(topperBox(fir, 'Gold Star', size));
    setTrimLook(true);
    const still = buildStandInTopper(fir, 'Gold Star', 'Medium');
    expect(still.group.userData.standIn).toBe(true);
    still.dispose();
    for (const topper of Object.keys(TOPPER_SHAPES)) {
      if (trimSettings.real.toppers.includes(topper)) continue;
      const other = buildTopper(fir, topper, 'Medium');
      expect(other.group.userData.standIn, `${topper} has no real piece yet and is its stand-in`).toBe(true);
      other.dispose();
      expect(topperBoxOf(fir, topper, 'Medium')).toEqual(topperBox(fir, topper, 'Medium'));
    }
    expect(trimSettings.real.toppers).toEqual(['Gold Star']);
    const real = buildTopper(fir, 'Gold Star', 'Medium') as RealStar;
    expect(real.group.userData.standIn).toBeUndefined();
    expect(real.group.userData).toMatchObject({ part: 'topper', topper: 'Gold Star', size: 'Medium', real: true });
    // One draw: the star and its sleeve are one mesh of one metal.
    expect(real.meshes).toBe(1);
    expect(real.group.children.length).toBe(1);
    expect(real.shapes).toEqual([136, 88, 72]);
    expect(real.triangles).toBe(136);
    // The group stands at the tree's foot as the stand-in's does (the scene lifts it whole), the star at the leader's tip.
    expect(real.group.position.y).toBe(0);
    expect(real.group.children[0]!.position.y).toBe(fir.height);
    const m = starOf('Medium');
    const box = topperBoxOf(fir, 'Gold Star', 'Medium');
    expect(box.bottom).toBeCloseTo(fir.height + m.sleeveFoot, 9);
    expect(box.top).toBeCloseTo(fir.height + m.top, 9);
    expect(box.width).toBeCloseTo(0.284, 3);
    expect(box.depth).toBeCloseTo(0.081, 6);
    // Every corner of the star lies in the box that is told of it.
    const at = (real.group.children[0] as THREE.Mesh).geometry.getAttribute('position');
    for (let i = 0; i < at.count; i += 1) {
      expect(at.getY(i) + fir.height).toBeGreaterThanOrEqual(box.bottom - 1e-6);
      expect(at.getY(i) + fir.height).toBeLessThanOrEqual(box.top + 1e-6);
      expect(Math.abs(at.getX(i))).toBeLessThanOrEqual(box.width / 2 + 1e-6);
      expect(Math.abs(at.getZ(i))).toBeLessThanOrEqual(box.depth / 2 + 1e-6);
    }
    real.dispose();
  });

  it('stands the real star\'s sleeve at the height the tree\'s door hands on the real fir, and at its own seat on every other tree (row 118)', () => {
    setTrimLook(true);
    for (const size of ['Small', 'Medium', 'Large']) {
      const m = starOf(size);
      for (const ft of [6, 7.5]) {
        const fir = growTree('fraser', ft, 20261210);
        const own = { bottom: fir.height + m.sleeveFoot, top: fir.height + m.top, width: m.width, depth: m.depth };
        // The stand-in fir, another species and a tree of which only the height is known: today's seat.
        expect(topperSeat(fir)).toBeNull();
        expect(topperBoxOf(fir, 'Gold Star', size)).toEqual(own);
        expect(topperBoxOf({ height: fir.height }, 'Gold Star', size)).toEqual(own);
        expect(topperBoxOf({ height: 0 }, 'Gold Star', size).bottom).toBe(m.sleeveFoot);
        setLook('fraser', true);
        try {
          const noble = growTree('noble', ft, 20261210);
          expect(topperBoxOf(noble, 'Gold Star', size).bottom).toBe(noble.height + m.sleeveFoot);
          expect(topperBoxOf({ height: fir.height }, 'Gold Star', size)).toEqual(own);
          // The real fir, grown with the word on: the sleeve's foot at the door's height, the star whole above
          // it, the box the one drawn.
          const real_ = growTree('fraser', ft, 20261210);
          const seat = topperSeat(real_)!;
          expect(seat).toBeCloseTo(ft === 6 ? 1.74 : 2.165, 3);
          const box = topperBoxOf(real_, 'Gold Star', size);
          expect(box.bottom).toBeCloseTo(seat, 12);
          expect(box.top - box.bottom).toBeCloseTo(m.top - m.sleeveFoot, 12);
          expect([box.width, box.depth]).toEqual([m.width, m.depth]);
          const real = buildTopper(real_, 'Gold Star', size) as RealStar;
          const mesh = real.group.children[0] as THREE.Mesh;
          expect(real.group.position.y).toBe(0);
          const at = mesh.geometry.getAttribute('position');
          let low = Infinity;
          let high = -Infinity;
          for (let i = 0; i < at.count; i += 1) {
            low = Math.min(low, at.getY(i) + mesh.position.y);
            high = Math.max(high, at.getY(i) + mesh.position.y);
          }
          expect(low).toBeCloseTo(box.bottom, 6);
          expect(high).toBeCloseTo(box.top, 6);
          real.dispose();
        } finally {
          setLook('fraser', false);
        }
      }
    }
  });

  it('reads the glow from the one level the scene tells the topper, until the scene hands it by name', () => {
    // The line this reading hangs on: the room's level, or 0.95 at least while the star glows, times one and the burst.
    expect(scene).toContain('topper.part?.setLevel(moment.topper?.topperGlow ? Math.max(dressed, TOPPER_GLOW_LEVEL) * (1 + starBurst) : dressed)');
    expect(scene).toContain('const dressed = Math.min(1, treeLevel + DRESSED_LIFT);');
    // The scene lifts the topper's group whole.
    expect(scene).toContain('topper.part.group.position.y = starAbove');
    expect(glowOf(0.4)).toEqual({ room: 0.4, glow: 0 });
    expect(glowOf(0.95)).toEqual({ room: 0.95, glow: 0 });
    expect(glowOf(1)).toEqual({ room: 1, glow: 0 });
    const burst = glowOf(0.95 * 1.8);
    expect(burst.room).toBe(1);
    expect(burst.glow).toBeCloseTo(0.71, 9);
    setTrimLook(true);
    const real = buildTopper({ height: 2.286 }, 'Gold Star', 'Medium') as RealStar;
    const u = ((real.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    real.setLevel(1.5);
    expect(u.uLevel!.value).toBe(1);
    expect(u.uGlow!.value.w).toBe(0.5);
    // Once the scene hands the share, the level is the room's alone.
    real.setGlow(1);
    real.setLevel(0.3);
    expect(u.uLevel!.value).toBe(0.3);
    expect(u.uGlow!.value.w).toBe(1);
    real.setGlow(0);
    expect(u.uGlow!.value.w).toBe(0);
    // The burst's burning of ridges and core is by the share over 1 alone, about the star's own middle.
    const fragment = ((real.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).fragmentShader;
    expect(fragment).toContain('float over = max(uGlow.a - 1.0, 0.0);');
    expect(fragment).toContain('* over) * (1.0 - vPiece);');
    expect(u.uBurnAt!.value.x).toBe(starOf('Medium').centre);
    expect(u.uBurn!.value.w).toBeCloseTo(trimSettings.star.glow.burn.reach * 0.27, 12);
    real.setGlow(2.5);
    expect(u.uGlow!.value.w).toBe(2.5);
    real.dispose();
  });
});
