import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan, WALL_THICKNESS } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The window's night (roomSettings.living.outside): a line of far trees with tall firs standing out of it, the
// snow on the ground rising to one side, and the haze of the snow in the air in drifts. All by rule on one sheet.
// And the falling flakes on theirs: unlike in size, form and light, a few as streaks, by the app's clock.
describe('the night outside the window', () => {
  const set = roomSettings.living.outside;
  const withUniform = (room: ReturnType<typeof buildLivingRoom>, name: string): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms[name]) found = m;
    });
    return found!;
  };

  it('hands the night its trees, its ground and its haze as the settings say them', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const u = withUniform(room, 'uFirs').uniforms;
    expect((u.uHigh!.value as THREE.Vector3).toArray()).toEqual(set.skyHigh);
    expect((u.uLow!.value as THREE.Vector3).toArray()).toEqual(set.skyLow);
    expect((u.uGround!.value as THREE.Vector3).toArray()).toEqual(set.ground);
    expect((u.uTreeLine!.value as THREE.Vector3).toArray()).toEqual([set.trees.line, set.trees.soft, set.trees.dark]);
    expect((u.uFirs!.value as THREE.Vector3[]).map((v) => v.toArray())).toEqual(set.trees.firs);
    expect(u.uBoughs!.value).toBe(set.trees.snow);
    expect((u.uGroundLay!.value as THREE.Vector3).toArray()).toEqual([set.groundLay.left, set.groundLay.right, set.groundLay.soft]);
    expect((u.uHazeLay!.value as THREE.Vector3).toArray()).toEqual([set.haze.high, set.haze.low, set.haze.uneven]);
    expect((u.uHazeGrain!.value as THREE.Vector3).toArray()).toEqual([set.haze.drifts[0], set.haze.drifts[1], set.haze.edge]);
    expect(u.uHazeMiddle!.value).toBe(set.haze.middle);
    room.dispose();
  });

  it('lets the night fall with height: lighter at the head of the view than at its foot, the last thing done to it', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const m = withUniform(room, 'uFirs');
    expect((m.uniforms.uNightFall!.value as THREE.Vector2).toArray()).toEqual([set.nightFall.head, set.nightFall.sill]);
    expect(set.nightFall.head).toBeGreaterThan(1);
    expect(set.nightFall.sill).toBeGreaterThan(0);
    expect(set.nightFall.sill).toBeLessThan(1);
    // The fall weighs the whole night, haze and all, by the height on the sheet, and nothing follows it but the
    // window's own level.
    const text = m.fragmentShader;
    const fall = text.indexOf('c *= mix(uNightFall.y, uNightFall.x, y);');
    expect(fall).toBeGreaterThan(text.indexOf('c = mix(c, uHaze'));
    expect(text.slice(fall)).toMatch(/^c \*= mix\(uNightFall\.y, uNightFall\.x, y\);\s*gl_FragColor = vec4\(c \* uWindow, 1\.0\);/);
    room.dispose();
  });

  it('stands four firs in the view, over the trees\' line and under the view\'s top edge, the first one in the hero lens\'s window', () => {
    expect(set.trees.firs.length).toBe(4);
    for (const [at, tall, wide] of set.trees.firs) {
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(1);
      expect(tall).toBeGreaterThan(0);
      expect(set.trees.line + tall).toBeLessThan(1);
      expect(wide).toBeGreaterThan(0.02);
      expect(wide).toBeLessThan(0.15);
    }
    // The hero lens sees the view from 0.27 to 0.56 across (read off a ruled sheet drawn in its place).
    expect(set.trees.firs[0]![0]).toBeGreaterThan(0.27);
    expect(set.trees.firs[0]![0]).toBeLessThan(0.56);
    // The trees' dark is not solid: the snow on the boughs and the falling snow leave some of the night in it.
    expect(set.trees.dark).toBeGreaterThan(0.3);
    expect(set.trees.dark).toBeLessThan(0.9);
    expect(set.trees.snow).toBeGreaterThanOrEqual(0);
    expect(set.trees.snow).toBeLessThan(1);
  });

  it('lays the snow on the ground under the trees\' line, rising to the right', () => {
    expect(set.groundLay.right).toBeGreaterThan(set.groundLay.left);
    expect(set.groundLay.right + set.groundLay.soft).toBeLessThan(set.trees.line);
    expect(set.groundLay.left).toBeGreaterThan(0);
    expect(set.groundLay.soft).toBeGreaterThan(0);
  });

  it('keeps the haze a share: uneven as it is, it never takes all of the night, and where its sum would go under none the rule\'s clamp holds it at none', () => {
    const most = Math.max(set.haze.high, set.haze.low) * (1 + set.haze.uneven);
    expect(most).toBeLessThanOrEqual(1);
    expect(set.haze.uneven).toBeGreaterThan(0);
    expect(set.haze.uneven).toBeLessThanOrEqual(1);
    expect(set.haze.edge).toBeGreaterThan(0);
    expect(set.haze.edge).toBeLessThanOrEqual(0.5);
    expect(set.haze.drifts[0]).toBeGreaterThan(0);
    expect(set.haze.drifts[1]).toBeGreaterThan(0);
    // The drifts are the fewer part: their edge lies over the noise's own middle, and a whole edge fits under 1.
    expect(set.haze.middle).toBeGreaterThanOrEqual(0.5);
    expect(set.haze.middle + set.haze.edge).toBeLessThan(1);
  });

  it('hands the flakes their sizes and their form as the settings say them, on the room\'s own clock', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const flakes = withUniform(room, 'uFlakeForm');
    const u = flakes.uniforms;
    expect((u.uFlakes!.value as THREE.Vector4[]).map((v) => v.toArray())).toEqual(set.flakes);
    expect((u.uFlakeForm!.value as THREE.Vector4).toArray()).toEqual([set.flakeForm.unlike, set.flakeForm.long, set.flakeForm.streaks, set.flakeForm.streak]);
    expect(u.uFall!.value).toBe(set.fall);
    // The fall is a function of the app's clock: the one the room's own surfaces take, and no other.
    expect(u.uTime).toBe(withUniform(room, 'uBrickLook').uniforms.uTime);
    expect(flakes.fragmentShader).toContain('uTime * speed');
    expect(flakes.fragmentShader.match(/uTime/g)!.length).toBe(2);
    room.dispose();
  });

  it('lays no more flakes than before, the near ones the fewest, and keeps each inside its own cell', () => {
    const laid = set.flakes.reduce((sum, [cells, share]) => sum + cells * cells * share, 0);
    expect(laid).toBeLessThan(771);
    const each = set.flakes.map(([cells, share]) => cells * cells * share);
    expect(each[0]!).toBeLessThan(each[1]!);
    expect(each[1]!).toBeLessThan(each[2]!);
    const f = set.flakeForm;
    expect(f.unlike).toBeGreaterThan(0);
    expect(f.unlike).toBeLessThanOrEqual(1);
    expect(f.long).toBeGreaterThan(1);
    expect(f.long).toBeLessThan(2);
    expect(f.streak).toBeGreaterThan(f.long);
    expect(f.streaks).toBeGreaterThan(0);
    expect(f.streaks).toBeLessThan(0.2);
    // The shader holds a flake's radius to 0.34 of its cell over its length, and its place to what is left of the
    // cell's half: so the longest streak ends inside the cell (its light is under a hundredth 1.4 radii out).
    for (const [, , radius] of set.flakes) {
      for (const long of [f.long, f.streak]) {
        const size = Math.min(radius * 2.05, 0.34 / long);
        expect(1.4 * size * long).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('lays the fine snow as a kind of its own behind the three sizes: many, small and faint, each with room to stray in its cell', () => {
    const [cells, share, radius, light] = set.fineSnow;
    // It is no size of flake: the three sizes stand as they stood, counted by themselves in the test above.
    expect(set.flakes.length).toBe(3);
    // Its count in a square metre: 1822 laid in the drawing kept (2025 cells at a share of 0.9), held under 1900.
    // Restated from 1114 held under 1200 on the lead's word (Decision (440) point 2): that number pinned the
    // drawing kept then and was no bound of the form. The bound of the form is the room to stray, below.
    expect(cells * cells * share).toBeLessThan(1900);
    expect(cells * cells * share).toBeGreaterThan(0);
    // Finer than the finest size: more cells in a metre and a smaller flake in metres.
    expect(cells).toBeGreaterThan(Math.max(...set.flakes.map((k) => k[0]!)));
    expect(radius / cells).toBeLessThan(Math.min(...set.flakes.map((k) => k[2]! / k[0]!)));
    // Its light stands under the least light of the three sizes, so it cannot grow into a fourth size of flake.
    expect(light).toBeGreaterThan(0);
    expect(light).toBeLessThan(Math.min(...set.flakes.map((k) => k[3]!)));
    // The cure of the rows: the room a fine flake has to stray in its cell. The surface's rule places a flake
    // within 2 * (0.5 - 1.4 * its size * its length) of the cell, each way. For the flake of the middle size
    // (0.45 + 1.6 * 0.25 of the radius) and the middle length that is 0.55 of the cell here, and is held at half
    // the cell or more. At a radius of 0.2 in cells of 64 a metre it was 0.36, and the fine snow stood in rows.
    const f = set.flakeForm;
    const middle = radius * (0.45 + 1.6 * 0.25);
    const stray = 2 * (0.5 - 1.4 * middle * (1 + (f.long - 1) / 2));
    expect(stray).toBeGreaterThanOrEqual(0.5);
    // And the longest of the fine flakes ends inside its cell, as the three sizes' do.
    for (const long of [f.long, f.streak]) expect(1.4 * Math.min(radius * 2.05, 0.34 / long) * long).toBeLessThanOrEqual(0.5);
    const room = buildLivingRoom(roomPlan('living'));
    const flakes = withUniform(room, 'uFlakeForm');
    expect((flakes.uniforms.uFineSnow!.value as THREE.Vector4).toArray()).toEqual(set.fineSnow);
    // It is laid by the three sizes' own rule on their own sheet, slower than the slowest of them, by the same clock.
    expect(flakes.fragmentShader).toContain('flakes(at, uFineSnow, uFall * 0.35, 13.0)');
    expect(flakes.fragmentShader).toContain('vec2 d = f - (h22(c + seed) - 0.5) * 2.0 * max(0.5 - 1.4 * size * longer, 0.0);');
    room.dispose();
  });

  it('breaks the haze into fine streaks along the fall, as a share of the haze that leaves its mean where it was', () => {
    const [across, up, deep] = set.haze.streaks;
    // Long along the fall: many across the view, few up it.
    expect(across).toBeGreaterThan(3 * up);
    expect(up).toBeGreaterThan(0);
    // No deeper than the drifts, and with the drifts the haze still never takes all of the night.
    expect(deep).toBeGreaterThan(0);
    expect(deep).toBeLessThanOrEqual(set.haze.uneven);
    expect(Math.max(set.haze.high, set.haze.low) * (1 + set.haze.uneven + deep)).toBeLessThanOrEqual(1);
    const room = buildLivingRoom(roomPlan('living'));
    const night = withUniform(room, 'uFirs');
    expect((night.uniforms.uHazeStreaks!.value as THREE.Vector3).toArray()).toEqual(set.haze.streaks);
    // Up and down alike round the haze's own level, and where a drift's dark and a streak's dark meet the haze
    // ends at none: the rule holds it there.
    expect(night.fragmentShader).toContain('uHazeStreaks.z * (2.0 * streaks - 1.0)');
    expect(night.fragmentShader).toContain('c = mix(c, uHaze, clamp(haze, 0.0, 1.0));');
    room.dispose();
  });

  it('is a still night: its sheet takes no clock, and draws no more than it did', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const night = withUniform(room, 'uFirs');
    expect(night.fragmentShader).not.toContain('uTime');
    expect(night.uniforms.uTime).toBeUndefined();
    expect(room.drawCalls).toBe(53);
    room.dispose();
  });
});

// The window's two sashes (roomSettings.living.sash): each a frame of its own with its bars, the upper one behind
// the lower, their rails meeting in the middle, a catch on the lower one's rail. Measured on the approved room's
// bars; the numbers stand in the settings' note.
describe('the window\'s two sashes', () => {
  const set = roomSettings.living;
  const sash = set.sash;

  it('hangs the upper sash behind the lower, both inside the wall, with the mirrored lights behind every bar\'s face', () => {
    expect(set.panes.rows % 2).toBe(0);
    for (const [back, front] of [sash.upper, sash.lower]) {
      expect(back).toBeGreaterThan(front);
      expect(front).toBeGreaterThan(0);
      expect(back).toBeLessThanOrEqual(WALL_THICKNESS);
      expect(sash.deep).toBeLessThanOrEqual(back - front);
    }
    expect(sash.upper[1]).toBeGreaterThanOrEqual(sash.lower[0]);
    expect(set.glassLights.glass).toBeGreaterThan(sash.upper[1]);
    expect(set.glassLights.glass).toBeGreaterThan(sash.lower[1]);
  });

  it('keeps a bar slimmer than any rail or stile, and the foot rail the tallest', () => {
    for (const other of [sash.stile, sash.top, sash.meeting, sash.bottom]) expect(sash.bar).toBeLessThan(other);
    expect(sash.bottom).toBeGreaterThan(sash.meeting);
    expect(sash.latch[1]).toBeLessThan(sash.meeting);
  });

  it('builds the frame, two sashes with their bars and the catch as boxes of dark paint, and draws no more', () => {
    const room = buildLivingRoom(roomPlan('living'));
    let paint: THREE.Mesh | undefined;
    room.group.traverse((o) => {
      if (o.name === 'window view (stand-in)') for (const c of o.children) if (c.name === 'darkPaint') paint = c as THREE.Mesh;
    });
    expect(paint).toBeDefined();
    const boxes = paint!.geometry.getAttribute('position').count / 36;
    const { across, rows } = set.panes;
    const sashBoxes = 4 + (across - 1) + (rows / 2 - 1);
    // Each pane's pale line is three thin boxes of the same mesh: along its left side, its foot and its head.
    const edgeBoxes = 3 * across * (rows / 2);
    // The frame's four, each sash's four, its bars and its panes' lines, the catch, the two brackets of the
    // drapes' rod, and the skirting board along the window's wall (Decision (813) point 6), in the same mesh.
    expect(boxes).toBe(4 + 2 * (sashBoxes + edgeBoxes) + 1 + 2 + 1);
    expect(room.drawCalls).toBe(53);
    room.dispose();
  });

  it('draws a pale line at each pane\'s left side, foot and head in the paint\'s own mesh, marked and not lit', () => {
    // Measured on the approved room at the hero lens, 2752 wide: 2 px broad where a bar is 9 to 11, its middle
    // 113, 176, 219 lit on a pane of 26, 58, 93. Ours at the same lens: 2 px, and its colour is in the settings.
    const edge = sash.edge;
    expect(edge.wide).toBeGreaterThan(0.002);
    expect(edge.wide).toBeLessThan(sash.bar / 3);
    expect(edge.deep).toBeLessThan(sash.deep);
    expect(edge.proud).toBeGreaterThan(0);
    expect(edge.proud).toBeLessThan(0.001);
    // Paler than the night behind it and blue as the night is.
    expect(edge.colour[2]).toBeGreaterThan(edge.colour[1]);
    expect(edge.colour[1]).toBeGreaterThan(edge.colour[0]);
    expect(edge.colour[2]).toBeGreaterThan(3 * set.outside.skyLow[2]);
    const room = buildLivingRoom(roomPlan('living'));
    let paint: THREE.Mesh | undefined;
    room.group.traverse((o) => {
      if (o.name === 'window view (stand-in)') for (const c of o.children) if (c.name === 'darkPaint') paint = c as THREE.Mesh;
    });
    const uv = paint!.geometry.getAttribute('uv');
    let marked = 0;
    for (let i = 0; i < uv.count; i++) if (uv.getX(i) > 1.5) marked += 1;
    expect(marked).toBe(36 * 2 * 3 * set.panes.across * (set.panes.rows / 2));
    const m = paint!.material as THREE.ShaderMaterial;
    expect(m.uniforms.uPaneEdge!.value.toArray()).toEqual([...edge.colour]);
    // The head's line and the foot's keep a share of the left line's light (Decision (438) point 1): the approved's
    // line is strong down a pane's left side alone. A strip's mark is 3 less its share, and the surface reads it so:
    // at a share of 1 the mark is 2 and the line's light is its colour times 1, as before.
    expect(edge.keeps.head).toBeGreaterThan(0);
    expect(edge.keeps.head).toBeLessThan(edge.keeps.foot);
    expect(edge.keeps.foot).toBeLessThan(1);
    const each = 36 * 2 * set.panes.across * (set.panes.rows / 2);
    const carrying = (mark: number): number => {
      let n = 0;
      for (let i = 0; i < uv.count; i++) if (Math.abs(uv.getX(i) - mark) < 1e-6) n += 1;
      return n;
    };
    expect(carrying(2)).toBe(each);
    expect(carrying(3 - edge.keeps.foot)).toBe(each);
    expect(carrying(3 - edge.keeps.head)).toBe(each);
    expect(m.fragmentShader).toContain('if (vUv.x > 1.5) { gl_FragColor = vec4(uPaneEdge * uWindow * (3.0 - vUv.x), 1.0); return; }');
    // No other dark paint in the room carries the mark.
    let others = 0;
    room.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh !== paint && (mesh.material as THREE.ShaderMaterial).name === 'room darkPaint') {
        const map = mesh.geometry.getAttribute('uv');
        for (let i = 0; i < map.count; i++) if (map.getX(i) > 1.5) others += 1;
      }
    });
    expect(others).toBe(0);
    room.dispose();
  });
});

// The drapes' cloth (roomSettings.living.surfaces.linen) and the candles' wax, which wore the cloth's colour before
// and is a cream of its own now.
describe('the drapes\' cloth', () => {
  it('is a warm linen, and the candles\' sticks have a kind and a colour of their own', () => {
    const set = roomSettings.living;
    // The cloth was made a grey [0.398, 0.404, 0.438] to match the approved's mean colour in the drape's box. That
    // cure was wrong: by thirds of the drape, lit, the approved's blue share runs 0.163, 0.216, 0.326 from the far
    // edge to the window, a slope laid by the window's light and not one colour. The warm cloth gave 0.171, 0.185,
    // 0.192 and the grey 0.239, 0.260, 0.267, the least like. So the cloth is the warm linen again, and the slope
    // is the light's to make.
    const [r, g, b] = set.surfaces.linen;
    expect(set.surfaces.linen).toEqual([0.42, 0.375, 0.325]);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    // The wax is paler than the cloth in every channel: a candle with its flame out reads cream, not grey.
    expect(set.candles.wax).toEqual([0.8, 0.74, 0.6]);
    set.candles.wax.forEach((c, i) => expect(c).toBeGreaterThan(set.surfaces.linen[i]!));
    const room = buildLivingRoom(roomPlan('living'));
    const base = (name: string): number[] | undefined => {
      let found: number[] | undefined;
      room.group.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (m && !Array.isArray(m) && m.name === name) found = (m.uniforms.uBase!.value as THREE.Vector3).toArray();
      });
      return found;
    };
    expect(base('room linen')).toEqual(set.surfaces.linen);
    expect(base('room wax')).toEqual(set.candles.wax);
    // Two materials, so one can change and the other stay.
    expect(set.surfaces.linen).not.toBe(set.candles.wax);
    expect(room.drawCalls).toBe(53);
    room.dispose();
  });
});

