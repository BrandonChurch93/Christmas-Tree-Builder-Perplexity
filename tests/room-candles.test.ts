import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The mantel's four candles (roomSettings.living.candles): a pillar of wax each, of its own size, in a clear glass
// with no lid, and a small flame over the wax. Stand-ins; their light on the stone is a rule in the room's shader.
describe('the mantel\'s candles', () => {
  const set = roomSettings.living.candles;
  const plan = roomPlan('living');
  const mantel = plan.boxes.find((b) => b.name === 'mantel')!;
  const top = mantel.at[1] + mantel.size[1] / 2;
  const meshes = (room: ReturnType<typeof buildLivingRoom>, name: string): THREE.Mesh[] => {
    const found: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.name === name) found.push(o as THREE.Mesh);
    });
    return found;
  };

  it('gives each candle a size of its own, and a glass that is wider and taller than its wax and its flame', () => {
    expect(set.along.length).toBe(4);
    expect(set.sticks.length).toBe(4);
    expect(set.glasses.length).toBe(4);
    for (let i = 0; i < 4; i++) {
      const [thick, tall] = set.sticks[i]!;
      const [wide, high] = set.glasses[i]!;
      expect(wide, `glass ${i}`).toBeGreaterThan(thick);
      // The flame's tip is inside the glass.
      expect(high, `glass ${i}`).toBeGreaterThan(tall + set.wick + set.blaze.tall / 2);
      // The flame's foot is over the wax, not in it.
      expect(set.wick - set.blaze.tall / 2, `flame ${i}`).toBeGreaterThanOrEqual(0);
      expect(set.blaze.wide, `flame ${i}`).toBeLessThan(thick);
    }
    // No two alike in height, as the approved has them.
    expect(new Set(set.sticks.map((s) => s[1])).size).toBe(4);
  });

  it('keeps each pair\'s light by its pair: the reach is under half the way between the pairs', () => {
    // Read at the corner lens on the second strip over the mantel: between the pairs the approved has 0.40 of
    // what it has over the pairs; ours had 0.59 at a reach of 0.24 m and has 0.53 at 0.19 m. A reach of half the way or more would light
    // the stone between the pairs as much as the stone by them.
    const between = (set.along[2]! - set.along[1]!) * mantel.size[0];
    expect(set.reach).toBeGreaterThan(0);
    expect(set.reach).toBeLessThan(between / 2);
    // The wall's stone takes the candles by a reach of its own (onStone.reach, a constant of the room's text):
    // it stands under the same bar, and the text carries the number the settings hold.
    expect(set.onStone.reach).toBeGreaterThan(0);
    expect(set.onStone.reach).toBeLessThan(between / 2);
    // The stone takes no more of a candle than all else does, a turned face keeps less than a face that looks
    // at the flame, and the mortar in its hollow keeps less than the stone.
    expect(set.onStone.share).toBeGreaterThan(0);
    expect(set.onStone.share).toBeLessThanOrEqual(1);
    expect(set.onStone.turned).toBeGreaterThanOrEqual(0);
    expect(set.onStone.turned).toBeLessThanOrEqual(0.3);
    expect(set.onStone.bed).toBeGreaterThan(0);
    expect(set.onStone.bed).toBeLessThan(1);
    const room = buildLivingRoom(plan);
    let reach = -1, colour: number[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms.uCandleReach) {
        reach = m.uniforms.uCandleReach.value as number;
        colour = (m.uniforms.uCandleCol!.value as THREE.Vector3).toArray();
      }
    });
    expect(reach).toBe(set.reach);
    const fixed = (v: number) => v.toFixed(4);
    const stone = `vec4(${fixed(set.onStone.turned)}, ${fixed(set.onStone.bed)}, ${fixed(set.onStone.share)}, ${fixed(set.onStone.reach)})`;
    let carried = 0;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms.uCandleReach) {
        expect(m.defines!.CANDLE_STONE, m.name).toBe(stone);
        carried++;
      }
    });
    expect(carried).toBeGreaterThan(0);
    colour.forEach((c, i) => expect(c).toBeCloseTo(set.colour[i]! * set.strength, 9));
    room.dispose();
  });

  it('tells the wall\'s stone apart inside the one rule: every other kind reads the candles\' own two numbers', () => {
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    // Only the fieldstone (13) and its mortar (19) are told apart in the turn, the reach and the share.
    expect(text).toContain('bool walled = uKind == 13 || uKind == 19;');
    // All else: a turned face keeps 0.3, the reach is the candles' own, the strength is taken whole. The wax
    // (21) alone is told apart after that, by a line of its own that the next test reads.
    expect(text).toContain('float turned = walled ? CANDLE_STONE.x : 0.3;');
    expect(text).toContain('float reach = walled ? CANDLE_STONE.w : uCandleReach;');
    expect(text).toContain('(walled ? CANDLE_STONE.z : 1.0)');
    // The stone's numbers are read nowhere else in the text, and are no uniform.
    expect(text.split('CANDLE_STONE.').length - 1).toBe(4);
    expect(text).not.toMatch(/uniform [a-z0-9]+ CANDLE_STONE/);
  });

  it('gives the wax its own shares of the candles and of the lamps, and a glow that falls from each stick\'s own rim', () => {
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    // The skin's share is taken on the wax alone, before the one line that lights every kind, and that line is not moved.
    const share = text.indexOf('if (uKind == 21) c *= WAX_TAKES.x;');
    const lights = text.indexOf('lit += c * uCandleCol * uCandleLit * shade * (walled ? CANDLE_STONE.z : 1.0) * (uKind == 19 ? CANDLE_STONE.y / uBedLight : 1.0);');
    expect(share).toBeGreaterThan(0);
    expect(lights).toBeGreaterThan(share);
    expect(text.slice(share, lights)).not.toContain('}');
    // The lamps' share is taken right after the lamps' own line, while the light is the lamps' alone: before the
    // fire, the window and the tree are added. With the lamps out that light is nothing, so that state is as it was.
    const lamps = text.indexOf('lit += (a + mix(uDown, uUp, n.y * 0.5 + 0.5)) * uLamps * inRoom; spec += s * uLamps * inRoom;');
    const ofLamps = text.indexOf('if (uKind == 21) lit *= WAX_TAKES.y;');
    const fire = text.indexOf('// Layer 2, the fire');
    expect(lamps).toBeGreaterThan(0);
    expect(ofLamps).toBeGreaterThan(lamps);
    expect(fire).toBeGreaterThan(ofLamps);
    expect(text.slice(lamps, ofLamps)).not.toMatch(/lit (\+|\*)?= (?!\(a \+ mix)/);
    // The glow is whole where the wax is no further from its flame than the stick's own top rim, and from there
    // it falls by the same share over each reach: no facing in it, and no kind but the wax reads it.
    expect(text).toContain('glow += exp(-max(length(uCandleAt[i] - p) - WAX_RIMS[i], 0.0) / uWaxLit.z);');
    // The wax's numbers are read nowhere else in the text, and are no uniforms: the rows of the text stay.
    expect(text.split('WAX_TAKES.').length - 1).toBe(2);
    expect(text.split('WAX_RIMS[').length - 1).toBe(1);
    expect(text).not.toMatch(/uniform [a-z0-9]+ WAX_(TAKES|RIMS|ROUND)/);
    // The wax takes the window's point and the tree's point round the stick (Decisions (609) 4 and (610) 3): a
    // line beside each layer's own line, for the wax alone, and no standing line altered. What comes round has
    // gone through the wax and takes its colour once more. It is a share of the point's light: no term stands
    // in it but the point's own colour over its distance, so it goes out with the point.
    expect(text).toContain('if (uKind == 21) lit += waxRound(uWinAt, uWinCol, 0.2, p, n) * inward * uWindow * inRoom;');
    expect(text).toContain('if (uKind == 21) lit += waxRound(uTreeAt, uTreeCol, 0.5, p, n) * uTreeOnThings * uTreeSeen * uTree * inRoom;');
    // And it stands where the candles are out (Decision (615) 3): it falls as the candles come up, by their own
    // step over the first little of the lamps' light, so with the lamps lit at any setting it is nothing and the
    // lit room is drawn as it was.
    expect(text).toContain('return uBase * col / (r2 + soft) * max(WAX_ROUND.y * clamp((t + WAX_ROUND.x) / (1.0 + WAX_ROUND.x), 0.0, 1.0) - max(t * 0.85 + 0.15, 0.0), 0.0) * (1.0 - smoothstep(0.0, WAX_ROUND.z, uLamps));');
    expect(text.split('waxRound(').length - 1).toBe(3);
    expect(text.split('WAX_ROUND.').length - 1).toBe(4);
    expect(text).toContain('lit += (a * inward + uWinBounce) * uWindow * inRoom; spec += s * inward * uWindow * inRoom * lap;');
    expect(text).toContain('lit += (a * uTreeOnThings * uTreeSeen + uTreeCol * uTreeBounce * gain.y) * uTree * inRoom * besideTree; spec += treeGleam;');
    const room = buildLivingRoom(plan);
    const wax = `vec2(${set.waxTakes.toFixed(4)}, ${set.waxOfLamps.toFixed(4)})`;
    const rimOf = (k: number) => Math.sqrt(set.sticks[k]![0] * set.sticks[k]![0] + set.wick * set.wick);
    const rims = `vec4(${[0, 1, 2, 3].map((k) => rimOf(k).toFixed(5)).join(', ')})`;
    let carried = 0, colour: number[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms.uWaxLit) {
        expect(m.defines!.WAX_TAKES, m.name).toBe(wax);
        expect(m.defines!.WAX_RIMS, m.name).toBe(rims);
        expect(m.defines!.WAX_ROUND, m.name).toBe(`vec3(${set.waxRound[0].toFixed(4)}, ${set.waxRound[1].toFixed(4)}, ${set.wake.toFixed(4)})`);
        colour = (m.uniforms.uWaxCol!.value as THREE.Vector3).toArray();
        carried++;
      }
    });
    expect(carried).toBeGreaterThan(0);
    expect(colour).toEqual(set.waxGlowColour);
    room.dispose();
    // A thin stick's rim stands nearer its flame than a thick one's: each stick has its own.
    expect(rimOf(2)).toBeLessThan(rimOf(0));
    // The shares are shares; the glow is deeper than the candles' own colour (less green and less blue to its
    // red), light gone through wax.
    expect(set.waxTakes).toBeGreaterThanOrEqual(0);
    expect(set.waxTakes).toBeLessThanOrEqual(1);
    expect(set.waxOfLamps).toBeGreaterThan(0);
    expect(set.waxOfLamps).toBeLessThan(1);
    // Round the stick: by the rule itself, what the wax takes over what a hard thing takes of one point. Never
    // less than nothing; nothing more on the face turned full to the point; something on the stick's side and
    // past it, where a hard thing takes nothing; and it falls all the way to the face turned away without a step.
    const [round, given] = set.waxRound;
    expect(round).toBeGreaterThan(0);
    expect(round).toBeLessThanOrEqual(1);
    expect(given).toBeGreaterThan(0);
    expect(given).toBeLessThanOrEqual(1);
    const more = (t: number) => Math.max(given * Math.min(Math.max((t + round) / (1 + round), 0), 1) - Math.max(t * 0.85 + 0.15, 0), 0);
    // The candles' own step, as the room's own code takes it (lightCandles): whole at the wake and over it.
    const candlesUp = (lampsNow: number) => { const up = Math.min(1, Math.max(0, lampsNow / set.wake)); return up * up * (3 - 2 * up); };
    expect(1 - candlesUp(0)).toBe(1);
    expect(1 - candlesUp(set.wake)).toBe(0);
    expect(1 - candlesUp(1)).toBe(0);
    expect(1 - candlesUp(set.wake / 2)).toBeCloseTo(0.5, 9);
    expect(more(1)).toBe(0);
    expect(more(0)).toBeGreaterThan(0.2);
    expect(more(-0.5)).toBeGreaterThan(0.1);
    for (let t = -1; t < 1; t += 0.01) {
      expect(more(t)).toBeGreaterThanOrEqual(0);
      expect(Math.abs(more(t + 0.01) - more(t))).toBeLessThan(0.01);
    }
    expect(set.waxGlowColour[1] / set.waxGlowColour[0]).toBeLessThan(set.colour[1] / set.colour[0]);
    expect(set.waxGlowColour[2] / set.waxGlowColour[0]).toBeLessThan(set.colour[2] / set.colour[0]);
    // By the rule itself, on every stick's side: the light the flame gives the wax at its top rim over what it
    // gives at its foot. The stick burns at its top, and the floor keeps its foot from falling dark: the fall is
    // no even tube and no stick with a black foot (Decision (604) 4 and 5: Evening within 2 to 6 with the room's
    // light in it, Dark no more than 8).
    const [floor, peak, reach] = set.waxGlow;
    for (let k = 0; k < 4; k++) {
      const [thick, tall] = set.sticks[k]!;
      const given = (down: number) => floor + peak * Math.exp(-Math.max(Math.sqrt(thick * thick + (set.wick + down) * (set.wick + down)) - rimOf(k), 0) / reach);
      // Whole at the rim, on every stick alike: no stick's top takes more than another's.
      expect(given(0)).toBeCloseTo(floor + peak, 9);
      expect(given(tall)).toBeLessThan(floor * 1.05);
      expect(given(0) / given(tall)).toBeGreaterThan(8);
    }
    expect(floor).toBeGreaterThan(0);
    expect(reach).toBeLessThan(Math.min(...set.sticks.map((k) => k[1])) / 4);
  });

  it('stands each pillar on the mantel\'s top and each flame over its own wax', () => {
    const room = buildLivingRoom(plan);
    room.group.updateMatrixWorld(true);
    const wax = meshes(room, 'room wax');
    const flames = meshes(room, 'candle flame');
    expect(wax.length).toBe(4);
    expect(flames.length).toBe(4);
    const lift = room.group.getWorldPosition(new THREE.Vector3()).y;
    for (let i = 0; i < 4; i++) {
      const [thick, tall] = set.sticks[i]!;
      const w = wax[i]!, f = flames[i]!;
      const at = w.getWorldPosition(new THREE.Vector3()), fa = f.getWorldPosition(new THREE.Vector3());
      expect(w.scale.toArray()).toEqual([thick, tall, thick]);
      // The pillar's foot is on the mantel's top; the flame's middle a wick over the pillar's top.
      expect(at.y - tall / 2 - lift).toBeCloseTo(top - (room.group.position.y - lift), 6);
      expect(fa.y - (at.y + tall / 2)).toBeCloseTo(set.wick, 6);
      expect(fa.x).toBeCloseTo(at.x, 6);
      expect(fa.z).toBeCloseTo(at.z, 6);
      expect(f.scale.toArray()).toEqual([set.blaze.wide, set.blaze.tall, set.blaze.wide]);
      // One shape for all four flames.
      expect(f.geometry).toBe(flames[0]!.geometry);
    }
    // The flame's shape: a drop of 6 sides and the two triangles of its glow's square, which alone carry a corner.
    const shape = flames[0]!.geometry;
    const halo = shape.getAttribute('aHalo').array as Float32Array;
    const corners = halo.length / 2;
    let square = 0;
    for (let k = 0; k < corners; k++) if (halo[k * 2] !== 0 || halo[k * 2 + 1] !== 0) square++;
    expect(square).toBe(6);
    expect(corners / 3).toBeLessThanOrEqual(62);
    room.dispose();
  });

  it('draws the four glasses as one mesh of walls with no lid and no floor', () => {
    const room = buildLivingRoom(plan);
    const glass = meshes(room, 'candle glass');
    expect(glass.length).toBe(1);
    const g = glass[0]!.geometry;
    const normal = g.getAttribute('normal').array as Float32Array;
    const up = g.getAttribute('aHalo').array as Float32Array;
    const at = g.getAttribute('position').array as Float32Array;
    // 14 sides, two triangles a side, four glasses.
    expect(at.length / 9).toBe(4 * 28);
    let low = Infinity, high = -Infinity;
    for (let k = 0; k < normal.length / 3; k++) {
      // A wall's normal lies flat: nothing looks up or down, so there is no lid and no floor.
      expect(normal[k * 3 + 1]).toBe(0);
      expect(up[k * 2] === 0 || up[k * 2] === 1).toBe(true);
      low = Math.min(low, at[k * 3 + 1]!);
      high = Math.max(high, at[k * 3 + 1]!);
    }
    expect(high - low).toBeCloseTo(Math.max(...set.glasses.map((s) => s[1])), 5);
    const m = glass[0]!.material as THREE.ShaderMaterial;
    expect(m.transparent).toBe(true);
    expect(m.depthWrite).toBe(false);
    expect(m.side).toBe(THREE.DoubleSide);
    expect((m.uniforms.uLook!.value as THREE.Vector4).toArray()).toEqual([set.glassLook.face, set.glassLook.edge, set.glassLook.strong, set.glassLook.dark]);
    // The rim is a thin line that shows by a share of its own; the thick foot is deeper and shows whole.
    expect((m.uniforms.uEnds!.value as THREE.Vector3).toArray()).toEqual([set.glassLook.lip, set.glassLook.foot, set.glassLook.lipShows]);
    expect(set.glassLook.lip).toBeLessThan(set.glassLook.foot);
    expect(set.glassLook.lipShows).toBeGreaterThan(0);
    expect(set.glassLook.lipShows).toBeLessThan(1);
    expect(m.fragmentShader).toContain('max(uEnds.z * smoothstep(1.0 - uEnds.x, 1.0 - 0.5 * uEnds.x, vHalo.x), 1.0 - smoothstep(0.5 * uEnds.y, uEnds.y, vHalo.x))');
    // Seen square on the glass is nearly clear, and it never hides what is in it.
    expect(set.glassLook.face).toBeLessThanOrEqual(0.05);
    expect(set.glassLook.face + set.glassLook.strong).toBeLessThanOrEqual(1);
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });

  it('puts the flames out with the lamps, and keeps the mantel\'s shade on the mantel\'s top', () => {
    const room = buildLivingRoom(plan);
    const flames = meshes(room, 'candle flame');
    room.setLamps(0);
    expect(flames.every((f) => !f.visible)).toBe(true);
    const glow = (meshes(room, 'candle glass')[0]!.material as THREE.ShaderMaterial).uniforms.uBurn as { value: number };
    expect(glow.value).toBe(0);
    room.setLamps(1);
    expect(flames.every((f) => f.visible)).toBe(true);
    expect(glow.value).toBe(1);
    room.dispose();
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    // A candle lights only what stands above the mantel's top, however tall its wax: the cut hangs on the beam.
    expect(text).toContain('smoothstep(-0.03, 0.02, p.y - uBeam.x - 0.5 * uBeam.y)');
    // The wax glows in a colour of its own, by no facing, and only while the candles burn.
    expect(text).toContain('lit += uWaxCol * (uWaxLit.x + uWaxLit.y * glow) * uCandleLit;');
    // A floor, the flame's own, that goes out with it (uCandleLit above); a stick is brightest by its flame, and
    // the glow falls over a reach far shorter than the stick.
    expect(roomSettings.living.candles.waxGlow).toEqual([0.4, 14, 0.01]);
    // The flame takes no random call and no timer.
    const from = text.indexOf('const CANDLE_VERTEX');
    const shaders = text.slice(from, text.indexOf('const v3 =', from));
    expect(shaders).not.toMatch(/random|Date|performance|setTimeout|setInterval/);
  });
});
