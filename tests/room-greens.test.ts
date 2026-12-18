import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { levelAsk } from '../src/scenes/levels';
import { buildFirShoots, type FraserTwigs } from '../src/world/tree/fraser';
import { buildLivingRoom, greensLight, greensOpen, greensTriangles, layGreens, LEVEL_LAMPS_OUT, type RoomQuality } from '../src/world/rooms/living';
import { roomPlan } from '../src/world/rooms/plan';
import { lampsRule, roomSettings } from '../src/world/rooms/roomSettings';

// The mantel's greens: with the fir's real needles on they are the fir's own shoots (buildFirShoots), laid by the
// room; with them off the stand-in sprigs stand as they did.

const plan = roomPlan('living');
const G = roomSettings.living.greens;
const QUALITIES: RoomQuality[] = ['high', 'medium', 'low'];
// The shoots on the beam (the rope, the body, the fringe), laid before the two tails.
const ROPE = G.edge + G.body + G.front;
const mantel = plan.boxes.find((b) => b.name === 'mantel')!;
const lo = [mantel.at[0] - mantel.size[0] / 2, mantel.at[1] - mantel.size[1] / 2, mantel.at[2] - mantel.size[2] / 2];
const hi = [mantel.at[0] + mantel.size[0] / 2, mantel.at[1] + mantel.size[1] / 2, mantel.at[2] + mantel.size[2] / 2];

interface Draw { n: number; triangles: number; level: number }

/** A renderer that draws nothing and writes down what the greens ask it to draw. */
function recorder() {
  const draws: Draw[] = [];
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1600, 893),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      // The level is read off the draw the fir hands the renderer, as the graphics card gets it.
      if (geometry.instanceCount > 0) draws.push({ n: geometry.instanceCount, triangles: geometry.index!.count / 3, level: material.uniforms.uLevel!.value as number });
    },
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, draws };
}

/** What the greens draw through a lens at `from` looking at `to`. */
function drawn(mesh: THREE.Object3D, from: readonly number[], to: readonly number[], fov = 30): Draw[] {
  const camera = new THREE.PerspectiveCamera(fov, 1600 / 893, 0.05, 60);
  camera.position.set(from[0]!, from[1]!, from[2]!);
  camera.lookAt(to[0]!, to[1]!, to[2]!);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const { renderer, draws } = recorder();
  let top: THREE.Object3D = mesh;
  while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const m = mesh as THREE.Mesh;
  m.onBeforeRender(renderer, new THREE.Scene(), camera, m.geometry, m.material as THREE.Material, null as never);
  return draws;
}

const sum = (draws: Draw[]): number => draws.reduce((s, d) => s + d.n * d.triangles, 0);

describe("the mantel's greens", () => {
  it('are the stand-in sprigs while the fir is switched off', () => {
    expect(lookSettings.fraser.real).toBe(false);
    const room = buildLivingRoom(plan);
    const garland = room.group.getObjectByName('garland') as THREE.Mesh;
    expect(garland.geometry.getAttribute('position').count / 3).toBe(2496);
    expect(garland.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    room.dispose();
  });

  it('are laid the same twice, every way at unit length, no tip inside the beam, the right tail above the tree', () => {
    const a = layGreens(plan, lo, hi);
    expect(Array.from(layGreens(plan, lo, hi))).toEqual(Array.from(a));
    expect(a.length).toBe(7 * (ROPE + G.tails[0] + G.tails[1]));
    let lowestRight = Infinity;
    let lowestLeft = Infinity;
    for (let i = 0; i < a.length; i += 7) {
      const way = Math.hypot(a[i + 3]!, a[i + 4]!, a[i + 5]!);
      expect(way).toBeCloseTo(1, 5);
      expect(a[i + 6]!).toBeGreaterThanOrEqual(G.long[0] * 0.8 - 1e-6);
      expect(a[i + 6]!).toBeLessThanOrEqual(G.long[1] + 1e-6);
      // The tip, in the plan's measure.
      const tip = [a[i]! + plan.tree[0] + a[i + 3]! * a[i + 6]!, a[i + 1]! + a[i + 4]! * a[i + 6]!, a[i + 2]! + plan.tree[1] + a[i + 5]! * a[i + 6]!];
      const inside = tip[0]! > lo[0]! && tip[0]! < hi[0]! && tip[1]! < hi[1]! - 1e-6 && tip[1]! > lo[1]! && tip[2]! < hi[2]! - 1e-6 && tip[2]! > lo[2]!;
      expect(inside, `shoot ${i / 7}`).toBe(false);
      if (i / 7 >= ROPE + G.tails[0]) lowestRight = Math.min(lowestRight, tip[1]!);
      else if (i / 7 >= ROPE) lowestLeft = Math.min(lowestLeft, tip[1]!);
    }
    // The right tail stays above 1 m, where the tree's rings reach 0.64 m: it hangs no lower than the stand-in's.
    expect(G.drop[1]).toBeLessThanOrEqual(roomSettings.living.garland.tail[1]);
    expect(lowestRight).toBeGreaterThanOrEqual(hi[1]! - G.drop[1] - 1e-6);
    expect(lowestRight).toBeGreaterThan(1);
    // The left tail ends where its drop ends, clear of the floor and of the wood stack under it.
    expect(lowestLeft).toBeGreaterThanOrEqual(hi[1]! - G.drop[0] - 1e-6);
    expect(lowestLeft).toBeLessThan(hi[1]! - G.drop[0] + 0.02);
    const stack = plan.boxes.find((b) => b.name === 'wood stack')!;
    expect(lowestLeft).toBeGreaterThan(stack.at[1] + stack.size[1] / 2 + 0.3);
  });

  it('keep every shoot out of the beam, the breast, the bookcases and the candle glasses, along its whole length', () => {
    const a = layGreens(plan, lo, hi);
    const C = roomSettings.living.candles;
    const solid = plan.boxes.filter((b) => b.name === 'hearth' || b.name === 'bookshelf left' || b.name === 'bookshelf right');
    expect(solid.length).toBe(3);
    for (let i = 0; i < a.length; i += 7) {
      for (let k = 1; k <= 6; k++) {
        const at = [a[i]! + plan.tree[0] + (a[i + 3]! * a[i + 6]! * k) / 6, a[i + 1]! + (a[i + 4]! * a[i + 6]! * k) / 6, a[i + 2]! + plan.tree[1] + (a[i + 5]! * a[i + 6]! * k) / 6];
        const where = `shoot ${i / 7} at ${k} sixths`;
        expect(at[0]! > lo[0]! && at[0]! < hi[0]! && at[1]! < hi[1]! - 1e-6 && at[1]! > lo[1]! && at[2]! < hi[2]! - 1e-6, where).toBe(false);
        for (const b of solid) {
          const within = Math.abs(at[0]! - b.at[0]) < b.size[0] / 2 && Math.abs(at[1]! - b.at[1]) < b.size[1] / 2 && Math.abs(at[2]! - b.at[2]) < b.size[2] / 2;
          expect(within, `${where} in ${b.name}`).toBe(false);
        }
        C.along.forEach((f, c) => {
          const dx = at[0]! - (lo[0]! + f * (hi[0]! - lo[0]!));
          const dz = at[2]! - ((lo[2]! + hi[2]!) / 2 + C.out);
          const r = C.glasses[c]![0];
          expect(at[1]! < hi[1]! + C.glasses[c]![1] && dx * dx + dz * dz < r * r, `${where} in glass ${c}`).toBe(false);
        });
      }
    }
  });

  it('hangs the fringe before the face of the beam, close to straight down, and lays the rest across the hero line', () => {
    const a = layGreens(plan, lo, hi);
    const from = G.edge + G.body;
    for (let n = from; n < from + G.front; n++) {
      const i = n * 7;
      // Before the face, between the pairs, pointing down within the lean.
      expect(a[i + 2]! + plan.tree[1]).toBeGreaterThan(hi[2]!);
      const f = (a[i]! + plan.tree[0] - lo[0]!) / (hi[0]! - lo[0]!);
      expect(f).toBeGreaterThan(G.swag.from - 0.01);
      expect(f).toBeLessThan(G.swag.to + 0.01);
      expect(-a[i + 4]!).toBeGreaterThanOrEqual(Math.cos((G.swag.lean * Math.PI) / 180) - 1e-6);
      expect(Math.abs(a[i + 5]!)).toBeLessThanOrEqual(0.3);
      // It ends no lower under the beam's top than the swag's deepest.
      expect(a[i + 1]! + a[i + 4]! * a[i + 6]!).toBeGreaterThanOrEqual(hi[1]! - G.swag.drop[1] - 1e-6);
    }
    // The top line is low before each candle and highest between the pairs.
    const C = roomSettings.living.candles;
    const topAt = (f: number): number => {
      for (let i = 1; i < G.top.length; i++) {
        if (f <= G.top[i]![0]) {
          const k = (f - G.top[i - 1]![0]) / (G.top[i]![0] - G.top[i - 1]![0] || 1);
          return G.top[i - 1]![1] + (G.top[i]![1] - G.top[i - 1]![1]) * k;
        }
      }
      return G.top[G.top.length - 1]![1];
    };
    for (const f of C.along) expect(topAt(f), `before the candle at ${f}`).toBe(G.low);
    expect(Math.max(...G.top.map((t) => t[1]))).toBe(topAt(0.38));
    expect(G.top[0]![0]).toBe(0);
    expect(G.top[G.top.length - 1]![0]).toBe(1);
  });

  it('sits on the beam: the rope starts at the front edge, the left end is made of many shoots, no run of the fringe hangs alike', () => {
    const a = layGreens(plan, lo, hi);
    // The rope's feet stand before the face of the beam at its top edge, so no stone shows under it.
    for (let n = 0; n < G.edge; n++) {
      expect(a[n * 7 + 2]! + plan.tree[1], `rope shoot ${n}`).toBeGreaterThan(hi[2]!);
      expect(a[n * 7 + 1]!).toBeGreaterThanOrEqual(hi[1]! + G.inset.edgeLift[0] - 1e-6);
      expect(a[n * 7 + 1]!).toBeLessThanOrEqual(hi[1]! + G.inset.edgeLift[1] + 1e-6);
    }
    expect(G.inset.edgeLift[1]).toBeLessThanOrEqual(0.004);
    // The mass at the left end: a tenth of the body's shoots or more on the first share of the beam.
    let atEnd = 0;
    for (let n = G.edge; n < G.edge + G.body; n++) if ((a[n * 7]! + plan.tree[0] - lo[0]!) / (hi[0]! - lo[0]!) < G.inset.endTo) atEnd += 1;
    expect(atEnd).toBeGreaterThanOrEqual(G.body / 10);
    // The fringe: both leans are there, and no three neighbours share a length (within 4 mm) and a lean (within 3 degrees).
    const from = G.edge + G.body;
    const hang: { len: number; lean: number }[] = [];
    for (let n = from; n < from + G.front; n++) hang.push({ len: a[n * 7 + 6]!, lean: (Math.asin(a[n * 7 + 3]!) * 180) / Math.PI });
    expect(hang.filter((h) => h.lean > 3).length).toBeGreaterThanOrEqual(G.front / 4);
    expect(hang.filter((h) => h.lean < -3).length).toBeGreaterThanOrEqual(G.front / 4);
    for (let n = 2; n < hang.length; n++) {
      const alike = (p: { len: number; lean: number }, q: { len: number; lean: number }): boolean => Math.abs(p.len - q.len) < 0.004 && Math.abs(p.lean - q.lean) < 3;
      expect(alike(hang[n - 2]!, hang[n - 1]!) && alike(hang[n - 1]!, hang[n]!), `fringe shoots ${n - 2} to ${n}`).toBe(false);
    }
  });

  it("stand in the tree's own light, the fire's colour alone scaled", () => {
    const own = lookSettings.roomLight.living;
    const light = greensLight();
    expect(light.skyUp).toEqual(own.skyUp);
    expect(light.skyDown).toEqual(own.skyDown);
    expect(light.lights.length).toBe(own.lights.length);
    own.lights.forEach((l, i) => {
      const mine = light.lights[i]!;
      expect(mine.name).toBe(l.name);
      expect(mine.at).toEqual(l.at);
      if (l.name === 'fire') expect(mine.colour).toEqual(l.colour.map((c) => c * G.fire));
      else expect(mine).toBe(l);
    });
    expect(G.fire).toBeGreaterThan(0);
    expect(G.fire).toBeLessThan(1);
  });

  it('take a share of their light by how open each shoot stands to the room, with no chance in it (Decision (513))', () => {
    const O = G.open;
    const one = (foot: number[], way: number[]): number[] => [...foot, ...way, 0.1];
    const r = Math.SQRT1_2;
    // A shoot alone: all of the light where it points up and out, the rest and what its way leaves where it
    // points down and back.
    expect(greensOpen(new Float32Array(one([0, 1, 0], [0, r, r])))[0]).toBeCloseTo(1, 6);
    expect(greensOpen(new Float32Array(one([0, 1, 0], [0, -r, -r])))[0]).toBeCloseTo(O.rest + (1 - O.rest) * (1 - O.way), 6);
    // Two alike, one 3 cm over the other: the lower takes less, the upper loses nothing. The same before and
    // behind. Farther apart than `within`, neither knows of the other.
    const pair = (off: number[]): Float32Array => greensOpen(new Float32Array([...one([0, 1, 0], [1, 0, 0]), ...one([off[0]!, 1 + off[1]!, off[2]!], [1, 0, 0])]));
    const alone = greensOpen(new Float32Array(one([0, 1, 0], [1, 0, 0])))[0]!;
    for (const off of [[0, 0.03, 0], [0, 0, 0.03]]) {
      const [under, over] = pair(off);
      expect(under!, String(off)).toBeLessThan(alone - 0.05);
      expect(over!, String(off)).toBeCloseTo(alone, 6);
    }
    expect([...pair([0, O.within * 1.01, 0])]).toEqual([alone, alone]);
    // The greens as laid: every share between the rest and 1, the same at every asking, the rope along the
    // front edge more open than the body behind it, and the body more than the tails that hang under the ends.
    const bough = layGreens(plan, lo, hi);
    const share = greensOpen(bough);
    expect(share.length).toBe(bough.length / 7);
    expect([...greensOpen(bough)]).toEqual([...share]);
    for (const v of share) {
      expect(v).toBeGreaterThanOrEqual(O.rest);
      expect(v).toBeLessThanOrEqual(1);
    }
    const middle = (from: number, to: number): number => [...share.slice(from, to)].sort((a, b) => a - b)[(to - from) >> 1]!;
    const rope = middle(0, G.edge), body = middle(G.edge, G.edge + G.body), tails = middle(ROPE, share.length);
    expect(rope).toBeGreaterThan(body);
    expect(body).toBeGreaterThan(tails);
    // Smooth by place: of two shoots whose middles lie within 1 cm and whose ways lie within 15 degrees, none
    // takes twice the other's share, so no speckle comes of it.
    let worst = 1;
    const at = (i: number, k: number): number => bough[i * 7 + k]! + bough[i * 7 + 3 + k]! * bough[i * 7 + 6]! * 0.5;
    for (let i = 0; i < share.length; i++) for (let j = i + 1; j < share.length; j++) {
      const d = Math.hypot(at(j, 0) - at(i, 0), at(j, 1) - at(i, 1), at(j, 2) - at(i, 2));
      const turn = bough[i * 7 + 3]! * bough[j * 7 + 3]! + bough[i * 7 + 4]! * bough[j * 7 + 4]! + bough[i * 7 + 5]! * bough[j * 7 + 5]!;
      if (d < 0.01 && turn > Math.cos(15 * Math.PI / 180)) worst = Math.max(worst, share[i]! / share[j]!, share[j]! / share[i]!);
    }
    expect(worst).toBeLessThan(2);
  });

  it("keeps each level's detail as the scene works it out", () => {
    for (const q of QUALITIES) expect(G.detail[q], q).toBe(levelAsk(config.levels as never, q).detail);
  });

  describe('with the Fraser fir switched on', () => {
    beforeAll(() => setLook('fraser', true));
    afterAll(() => setLook('fraser', false));

    /** The most triangles one shoot alone costs at each make, measured on the door's own draws. */
    const measured = (): { full: number; lighter: number; thin: number; far: number } => {
      const greens = buildFirShoots(layGreens(plan, lo, hi), greensLight())!;
      const at = (set: (g: FraserTwigs) => void): number => {
        greens.setAllNear(false);
        greens.setAllFar(false);
        greens.setAllMake(null);
        set(greens);
        const draws = drawn(greens.mesh, [0, 1.3, 5], [-1.2, 1.3, -0.4]);
        expect(draws.length).toBeGreaterThan(0);
        return Math.max(...draws.map((d) => d.triangles));
      };
      const got = { full: at((g) => g.setAllNear(true)), lighter: at((g) => g.setAllMake(1)), thin: at((g) => g.setAllMake(3)), far: at((g) => g.setAllFar(true)) };
      greens.dispose();
      return got;
    };

    it('counts one shoot alone at each make as the door draws it', () => {
      expect(G.shoot).toEqual(measured());
    });

    it('draws the fir\'s shoots in place of the sprigs, counted at each level at the larger of the ruled make and the door\'s worst, inside the room\'s bound', () => {
      const shoots = ROPE + G.tails[0] + G.tails[1];
      const one = measured();
      const F = lookSettings.fraser;
      const plain = buildLivingRoom(plan);
      setLook('fraser', false);
      const standIn = buildLivingRoom(plan);
      setLook('fraser', true);
      for (const q of QUALITIES) {
        plain.setQuality(q);
        standIn.setQuality(q);
        const ruled = shoots * one[G.ruled[q]];
        // The most a close lens draws by the fir's own caps at this level's detail; at Low every shoot is a far card.
        const keep = F.detailLeast + (1 - F.detailLeast) * levelAsk(config.levels as never, q).detail;
        const full = Math.min(shoots, Math.round(F.fullMost * keep));
        const lighter = Math.min(shoots - full, Math.max(0, Math.round(F.midMost * keep) - full));
        const thin = Math.min(shoots - full - lighter, Math.round(F.thinMost * keep));
        const worst = q === 'low' ? shoots * one.far : full * one.full + lighter * one.lighter + thin * one.thin + (shoots - full - lighter - thin) * one.far;
        const counted = Math.max(ruled, worst);
        expect(greensTriangles(shoots, q), q).toBe(counted);
        expect(plain.triangles, q).toBe(standIn.triangles - 2496 + counted);
        expect(plain.triangles, q).toBeLessThan(config.levels[q].maxTriangles / 10);
      }
      const garland = plain.group.getObjectByName('garland') as THREE.Mesh;
      expect(garland.userData.part).toBe('fraser-twigs');
      // The sprigs' one draw gives way to the handle's mesh and a draw for each of the fir's two models of a shoot alone.
      expect(plain.drawCalls).toBe(standIn.drawCalls - 1 + 1 + F.plainVariants);
      plain.dispose();
      standIn.dispose();
    });

    it('draws every shoot once: far cards from the hero\'s distance at every level, and at Low and at Medium far cards from close too', () => {
      const room = buildLivingRoom(plan);
      const shoots = ROPE + G.tails[0] + G.tails[1];
      const garland = room.group.getObjectByName('garland')!;
      const at = new THREE.Vector3();
      room.group.updateMatrixWorld(true);
      garland.localToWorld(at.set(mantel.at[0] - plan.tree[0], mantel.at[1] + 0.1, mantel.at[2] - plan.tree[1] + 0.1));
      const far = [at.x * 0.2, 1.4, at.z + 5];
      const close = [at.x + 0.1, at.y + 0.1, at.z + 0.5];
      for (const q of QUALITIES) {
        room.setQuality(q);
        const hero = drawn(garland, far, [at.x, at.y, at.z]);
        expect(hero.reduce((s, d) => s + d.n, 0), q).toBe(shoots);
        expect(sum(hero), q).toBe(shoots * G.shoot.far);
        expect(hero.length, q).toBeLessThanOrEqual(lookSettings.fraser.plainVariants);
        const near = drawn(garland, close, [at.x, at.y, at.z], 50);
        expect(sum(near), q).toBeLessThanOrEqual(greensTriangles(shoots, q));
        // Decisions (1394) and (1428): under fraser.needleFromDetail (Low and Medium) no shoot rides in a needle make,
        // so from close too a shoot of the greens is the far card; at or over it (High) a near shoot is more than the card.
        if (levelAsk(config.levels as never, q).detail < lookSettings.fraser.needleFromDetail) expect(Math.max(...near.map((d) => d.triangles)), q).toBe(G.shoot.far);
        else expect(Math.max(...near.map((d) => d.triangles)), q).toBeGreaterThan(G.shoot.far);
      }
      room.dispose();
    });

    it("takes the share of the room's light that reaches the beam, with the lamps and with no lift from the fire; the tree's level and the look's light are not touched", () => {
      expect(G.reach).toEqual({ lit: 0.462, out: 0.226 });
      const look = JSON.stringify(lookSettings.roomLight.living);
      // A fir of the scene's own, at a level of its own.
      const tree = buildFirShoots(layGreens(plan, lo, hi))!;
      tree.setLevel(0.73);
      const room = buildLivingRoom(plan);
      const garland = room.group.getObjectByName('garland')!;
      const levelOf = (mesh: THREE.Object3D): number[] => [...new Set(drawn(mesh, [0, 1.3, 5], [-1.2, 1.3, -0.4]).map((d) => d.level))];
      expect(levelOf(garland)).toEqual([G.reach.lit]);
      room.setLevel(LEVEL_LAMPS_OUT);
      expect(levelOf(garland)).toEqual([G.reach.out]);
      // The fire, burning or not, changes nothing.
      room.setSwitches([false, true]);
      expect(levelOf(garland)).toEqual([G.reach.out]);
      room.setSwitches([true, true]);
      room.setLevel(1);
      room.setSwitches([false, true]);
      expect(levelOf(garland)).toEqual([G.reach.lit]);
      room.setLamps(0.5);
      const [half] = levelOf(garland);
      expect(half).toBeCloseTo(G.reach.out + (G.reach.lit - G.reach.out) * Math.pow(0.5, lampsRule.curve), 6);
      expect(levelOf(tree.mesh)).toEqual([0.73]);
      expect(JSON.stringify(lookSettings.roomLight.living)).toBe(look);
      room.dispose();
      tree.dispose();
    });

    it("takes the tree's detail from the scene by setDetail, in place of the settings' number, whichever call comes first", () => {
      const shoots = ROPE + G.tails[0] + G.tails[1];
      const room = buildLivingRoom(plan);
      const garland = room.group.getObjectByName('garland')!;
      const at = new THREE.Vector3();
      room.group.updateMatrixWorld(true);
      garland.localToWorld(at.set(mantel.at[0] - plan.tree[0], mantel.at[1] + 0.1, mantel.at[2] - plan.tree[1] + 0.1));
      const near = (): number => sum(drawn(garland, [at.x + 0.1, at.y + 0.1, at.z + 0.5], [at.x, at.y, at.z], 50));
      room.setQuality('high');
      const whole = room.triangles;
      const wholeNear = near();
      room.setDetail(0);
      expect(room.triangles).toBe(whole - greensTriangles(shoots, 'high') + greensTriangles(shoots, 'high', 0));
      // The count never grows with less detail (at High the ruled make is the larger at any detail).
      expect(room.triangles).toBeLessThanOrEqual(whole);
      const least = near();
      expect(least).toBeLessThan(wholeNear);
      expect(least).toBeLessThanOrEqual(greensTriangles(shoots, 'high', 0));
      // The level told again does not put the settings' number back.
      room.setQuality('high');
      expect(near()).toBe(least);
      room.setDetail(1);
      expect(near()).toBe(wholeNear);
      expect(room.triangles).toBe(whole);
      room.dispose();
    });
  });

  it('answers setDetail with the fir switched off and changes nothing', () => {
    const room = buildLivingRoom(plan);
    const before = room.triangles;
    room.setDetail(0.2);
    expect(room.triangles).toBe(before);
    room.dispose();
  });
});
