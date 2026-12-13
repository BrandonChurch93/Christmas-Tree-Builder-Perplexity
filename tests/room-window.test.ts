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

  it('keeps the haze a share: uneven as it is, it never takes all of the night nor less than none', () => {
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

  it('is a still night: its sheet takes no clock, and draws no more than it did', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const night = withUniform(room, 'uFirs');
    expect(night.fragmentShader).not.toContain('uTime');
    expect(night.uniforms.uTime).toBeUndefined();
    expect(room.drawCalls).toBe(54);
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
    // The frame's four, each sash's four, its bars and its panes' lines, the catch, and the two brackets of the
    // drapes' rod.
    expect(boxes).toBe(4 + 2 * (sashBoxes + edgeBoxes) + 1 + 2);
    expect(room.drawCalls).toBe(54);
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
    expect(m.fragmentShader).toContain('if (vUv.x > 1.5) { gl_FragColor = vec4(uPaneEdge * uWindow, 1.0); return; }');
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
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });
});

