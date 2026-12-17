// The room past its open front (row 82 of kit/REQUESTS.md): from a line behind every lens on, what stands there is
// lit by rule at the level of the room's own bare plaster, and the wall that closes the room carries one mesh of
// joinery, pictures and a window for the tree's mirror balls.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstViewCamera } from '../src/scenes/blockout';
import { inPlan, ROOM_PLANS, ROOM_SIZE, roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { lightSheet } from '../src/world/rooms/lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_SIZE } from '../src/world/rooms/livingLight';
import { LIVING_LIGHT_NEAR } from '../src/world/rooms/livingLightNear';
import { roomSettings } from '../src/world/rooms/roomSettings';

const { width, depth, height } = ROOM_SIZE;
const set = roomSettings.living;
const plan = ROOM_PLANS.living;

/** The pixels of a shipped sheet: 8 bits a channel, red, green and blue, rows from the top. */
function sheetPixels(file: string): { side: number; at: (x: number, y: number) => [number, number, number] } {
  const b = readFileSync(join(__dirname, '..', 'public', 'world', 'rooms', file));
  let w = 0;
  let h = 0;
  const packed: Buffer[] = [];
  for (let o = 8; o < b.length;) {
    const long = b.readUInt32BE(o);
    const name = b.toString('ascii', o + 4, o + 8);
    const body = b.subarray(o + 8, o + 8 + long);
    if (name === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      // 8 bits, colour type 2 (red, green, blue), not interlaced: what pack_light.py writes.
      expect([body[8], body[9], body[12]], file).toEqual([8, 2, 0]);
    } else if (name === 'IDAT') {
      packed.push(body);
    }
    o += 12 + long;
  }
  const lines = inflateSync(Buffer.concat(packed));
  const row = w * 3;
  const px = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    const kind = lines[y * (row + 1)]!;
    for (let i = 0; i < row; i++) {
      const v = lines[y * (row + 1) + 1 + i]!;
      const left = i >= 3 ? px[y * row + i - 3]! : 0;
      const over = y > 0 ? px[(y - 1) * row + i]! : 0;
      const corner = y > 0 && i >= 3 ? px[(y - 1) * row + i - 3]! : 0;
      let guess = 0;
      if (kind === 1) guess = left;
      else if (kind === 2) guess = over;
      else if (kind === 3) guess = (left + over) >> 1;
      else if (kind === 4) {
        const p = left + over - corner;
        const [a, c, d] = [Math.abs(p - left), Math.abs(p - over), Math.abs(p - corner)];
        guess = a <= c && a <= d ? left : c <= d ? over : corner;
      }
      px[y * row + i] = (v + guess) & 255;
    }
  }
  expect(w, file).toBe(h);
  return { side: w, at: (x, y) => [px[y * row + x * 3]!, px[y * row + x * 3 + 1]!, px[y * row + x * 3 + 2]!] };
}

describe('the room past its open front', () => {
  it('takes its level from the room\'s own bare plaster: each layer\'s number is the mean of the shipped sheet over the left wall', () => {
    const room = buildLivingRoom(plan);
    const u = ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    const fireAt = (u.uFireAt!.value as THREE.Vector3).toArray();
    const reach = (u.uFireReach!.value as THREE.Vector3).toArray();
    const sheet = lightSheet(plan);
    const wall = sheet.regions.find((g) => g.name === 'left')!;
    expect(wall.holes.length).toBe(0);
    const n = LIVING_LIGHT_SIZE;
    const [x0, x1] = [Math.ceil((wall.sheet[0] / sheet.side) * n), Math.floor(((wall.sheet[0] + depth) / sheet.side) * n)];
    const [y0, y1] = [Math.ceil((wall.sheet[1] / sheet.side) * n), Math.floor(((wall.sheet[1] + height) / sheet.side) * n)];
    const smooth = (a: number, b: number, x: number): number => {
      const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    // Both sets of sheets (the second since Decision (813) point 3): the first with its own numbers, the second,
    // which the room reads with the window's word on, with its own.
    for (const [files, levels] of [[LIVING_LIGHT, set.beyond.level], [LIVING_LIGHT_NEAR, set.beyond.levelNear]] as const)
    for (const layer of ['fire', 'tree', 'lamps', 'window'] as const) {
      const px = sheetPixels(files[layer].file);
      expect(px.side).toBe(n);
      const sum = [0, 0, 0];
      let count = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        // The sheet's rows run up from its foot; the file's run down from its top.
        const texel = px.at(x, n - 1 - y);
        // Where the texel's middle lies on the wall: along it from the back wall, and up from the floor.
        const along = ((x + 0.5) / n) * sheet.side - wall.sheet[0];
        const up = ((y + 0.5) / n) * sheet.side - wall.sheet[1];
        const way = Math.sqrt(fireAt[0]! * fireAt[0]! + (up - fireAt[1]!) * (up - fireAt[1]!) + (along - fireAt[2]!) * (along - fireAt[2]!));
        const keeps = layer === 'fire' ? reach[2]! + (1 - reach[2]!) * (1 - smooth(reach[0]!, reach[1]!, way)) : 1;
        for (let c = 0; c < 3; c++) sum[c]! += (texel[c]! / 255) * (texel[c]! / 255) * files[layer].range * keeps;
        count += 1;
      }
      expect(count).toBeGreaterThan(15000);
      const level = levels[layer];
      for (let c = 0; c < 3; c++) {
        const mean = sum[c]! / count;
        expect(Math.abs(level[c]! - mean) / mean, `${files[layer].file} ${c}: the sheet's mean is ${mean.toFixed(5)}`).toBeLessThan(0.005);
      }
    }
    // The page is handed those numbers and the line they begin at.
    expect((u.uFar!.value as THREE.Vector2).toArray()).toEqual([set.beyond.from, set.beyond.ease]);
    // The window's word is on (Decision (813)), so the room is handed the second set's; set off, the first's.
    expect(set.windowNearer.on).toBe(true);
    const handed = (r: typeof room): number[][] => ((((r.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uFarLevel!.value) as THREE.Vector3[]).map((v) => v.toArray());
    expect(handed(room)).toEqual([set.beyond.levelNear.fire, set.beyond.levelNear.tree, set.beyond.levelNear.lamps, set.beyond.levelNear.window].map((v) => [...v]));
    room.dispose();
    const word = set.windowNearer as { on: boolean };
    word.on = false;
    try {
      const rule = buildLivingRoom(plan);
      expect(handed(rule)).toEqual([set.beyond.level.fire, set.beyond.level.tree, set.beyond.level.lamps, set.beyond.level.window].map((v) => [...v]));
      rule.dispose();
    } finally {
      word.on = true;
    }
    // The second set's window layer is the lower: the broad drape covers more of the glass.
    expect(set.beyond.levelNear.window[1] / set.beyond.level.window[1]).toBeCloseTo(0.716, 3);
  });

  it('begins behind every lens: no frame of the film and no first view shows a place of the shell past the line', () => {
    const from = set.beyond.from;
    expect(from).toBeGreaterThan(depth);
    expect(from + set.beyond.ease).toBeLessThanOrEqual(depth + set.beyondFront);
    const far = depth + set.beyondFront;
    /** The farthest place of the shell, from the back wall, that a lens shows: rays over the whole frame. */
    const farthest = (p: readonly number[], t: readonly number[], fov: number, aspect: number): number => {
      const f = [t[0]! - p[0]!, t[1]! - p[1]!, t[2]! - p[2]!];
      const fl = Math.sqrt(f[0]! * f[0]! + f[1]! * f[1]! + f[2]! * f[2]!);
      const F = f.map((v) => v / fl);
      const rl = Math.sqrt(F[2]! * F[2]! + F[0]! * F[0]!) || 1;
      const R = [-F[2]! / rl, 0, F[0]! / rl];
      const U = [R[1]! * F[2]! - R[2]! * F[1]!, R[2]! * F[0]! - R[0]! * F[2]!, R[0]! * F[1]! - R[1]! * F[0]!];
      const tv = Math.tan((fov * Math.PI) / 360);
      const th = tv * aspect;
      let most = -Infinity;
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
        const d = [0, 1, 2].map((k) => F[k]! + (R[k]! * i * th) / 10 - (U[k]! * j * tv) / 10);
        // Where the ray leaves the shell: the nearest of the floor, the ceiling, the side walls, the back and the far wall.
        let best = Infinity;
        let z = p[2]!;
        for (const [axis, at] of [[1, 0], [1, height], [0, 0], [0, width], [2, 0], [2, far]] as const) {
          if (Math.abs(d[axis]!) < 1e-9) continue;
          const k = (at - p[axis]!) / d[axis]!;
          if (k > 1e-6 && k < best) { best = k; z = p[2]! + d[2]! * k; }
        }
        most = Math.max(most, z);
      }
      return most;
    };
    const config = raw as unknown as Config;
    const tl = buildTimeline(shots as unknown as ShotsFile, config);
    const driver = createFilmDriver(config, tl);
    let seen = -Infinity;
    let lens = -Infinity;
    for (const shot of tl.shots) {
      for (let frame = shot.startFrame; frame <= shot.endFrame; frame++) {
        const f = driver(frame / config.film.fps);
        const room = roomPlan(f.moment.room.room);
        const p = inPlan(room, f.camera.position);
        lens = Math.max(lens, p[2]);
        seen = Math.max(seen, farthest(p, inPlan(room, f.camera.target), f.camera.fov, 16 / 9));
      }
    }
    expect(lens).toBeLessThan(from);
    expect(seen).toBeLessThan(from);
    // The first view, landscape and upright, for the shortest and the tallest tree.
    for (const tall of [1.5, 2.4]) {
      const c = firstViewCamera(tall);
      for (const aspect of [16 / 9, 9 / 16]) {
        expect(farthest(inPlan(plan, c.position), inPlan(plan, c.target), c.fov, aspect), `first view, tree ${tall}`).toBeLessThan(from);
      }
    }
  });

  it('dresses the far wall with one mesh of some 300 triangles that keeps to the wall', () => {
    const room = buildLivingRoom(plan);
    const piece = room.group.getObjectByName('far wall dressing (stand-in)');
    expect(piece).toBeDefined();
    expect(piece!.children.length).toBe(1);
    const mesh = piece!.children[0] as THREE.Mesh;
    const at = mesh.geometry.getAttribute('position');
    const colour = mesh.geometry.getAttribute('color');
    expect(at.count / 3).toBeGreaterThan(200);
    expect(at.count / 3).toBeLessThanOrEqual(320);
    const wall = depth + set.beyondFront;
    let [nearest, deepest, low, high, left, right, pane] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity, 0];
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]];
      nearest = Math.min(nearest, z); deepest = Math.max(deepest, z);
      low = Math.min(low, y); high = Math.max(high, y);
      left = Math.min(left, x); right = Math.max(right, x);
      // The pane's corners carry the night's colours with 2 added; every other corner a colour a surface can have.
      if (colour.getX(i) > 1.5) {
        pane += 1;
        expect(colour.getX(i)).toBeLessThan(3);
        expect(z).toBeCloseTo(wall - 0.005, 5);
      } else {
        expect(Math.max(colour.getX(i), colour.getY(i), colour.getZ(i))).toBeLessThanOrEqual(1);
      }
    }
    expect(pane).toBe(18);
    // Nothing nearer than 8.85 m from the back wall, nothing in the wall, nothing outside the room's own width and height.
    expect(nearest).toBeGreaterThanOrEqual(8.85);
    expect(nearest).toBeCloseTo(wall - set.farWall.proud, 5);
    expect(deepest).toBeLessThanOrEqual(wall + 1e-6);
    expect(low).toBeGreaterThanOrEqual(-1e-6);
    expect(high).toBeLessThan(height);
    expect(left).toBeGreaterThanOrEqual(-1e-6);
    expect(right).toBeLessThanOrEqual(width + 1e-6);
    // It is behind the line the light by rule begins at, so it is lit at the far half's level like the wall it hangs on.
    expect(nearest).toBeGreaterThan(set.beyond.from + set.beyond.ease);
    // One draw more than the room had (53), and no more; the tree's lights mirrored in the window's glass are one
    // further draw of their own (55); the mantel's checks, a draw of their own, are no longer drawn (54).
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });

  it('lights by rule only past the line, and only once the sheets are in', () => {
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    expect(text).toContain('if (uBaked > 0.5 && p.z > uFar.x) {');
    expect(text).toContain('float farShare = smoothstep(uFar.x, uFar.x + uFar.y, p.z);');
    // The level takes the walls' fall toward the ceiling as the baked room does (Decision (278) point 2), so no
    // step is added under the ceiling where the baked room ends; on every face but a wall's plaster the share is 1.
    expect(text).toContain('lit = mix(lit, level * wallFall, farShare);');
  });
});
