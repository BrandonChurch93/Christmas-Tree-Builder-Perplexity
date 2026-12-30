// The door for one ornament alone (kit/REQUESTS.md row 99; src/world/ornaments/door.ts and study.ts): what it
// answers to the words of an address, what it refuses, and how it frames what it draws. No picture is drawn here.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { DOOR_WHY, DOOR_WORDS, doorAnswer, doorAsk, doorLean, doorSeed, doorTilt, showLook, type DoorCatalogue } from '../src/world/ornaments/door';
import { ballFragment, buildRealBalls, wornShareOf } from '../src/world/ornaments/balls';
import { partFragment } from '../src/world/ornaments/parts';
import { boxSpace } from '../src/world/ornaments/roomSpace';
import { isReal } from '../src/world/ornaments/build';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { createBallStudy, createOneStudy } from '../src/world/ornaments/study';
import { finishedHex } from '../src/world/ornaments/ground';
import { ORNAMENT_WIDTH } from '../src/world/ornaments/standin';

const cat = config.catalogue as unknown as DoorCatalogue;
const D = ornamentSettings.door;
const answer = (words: string) => doorAnswer(doorAsk(words), cat);
const designs = cat.ornamentFamilies.flatMap((f) => f.designs);
/** The ground as the picture holds it: what the straight finish makes of the colour the scene was handed. */
const groundOf = (study: { scene: THREE.Scene }): string => {
  const c = study.scene.background as THREE.Color;
  return finishedHex([c.r, c.g, c.b]);
};

/** The finishes of the plain glass ball that are built today; the list grows by each. */
const BUILT_FINISHES = ['Mirror', 'Satin', 'Glitter', 'Mercury'];
/** The finishes of the ribbed ball that are built today: no ribbed ball in Glitter or in Mercury has been drawn and seen. */
const RIBBED_FINISHES = ['Mirror', 'Satin'];

describe('the door for one ornament alone', () => {
  it('reads its five words from an address as they are written; a word with nothing after it is left out', () => {
    expect(DOOR_WORDS).toEqual(['design', 'finish', 'colour', 'size', 'ground']);
    expect(doorAsk('?mode=capture&scene=study&study=one&design=Snow%20Scene&finish=Mirror&colour=Ice+Blue&size=Small&ground=1c1c1f')).toEqual({ design: 'Snow Scene', finish: 'Mirror', colour: 'Ice Blue', size: 'Small', ground: '1c1c1f' });
    expect(doorAsk('?study=one&finish=Mirror&colour=&size')).toEqual({ design: null, finish: 'Mirror', colour: null, size: null, ground: null });
    expect(doorAsk('')).toEqual({ design: null, finish: null, colour: null, size: null, ground: null });
  });

  it('draws the plain glass ball in each finish that is built, in every colour and size of the catalogue, and says what it drew', () => {
    expect(cat.colours.length).toBe(10);
    expect(cat.ornamentSizes).toEqual(['Small', 'Medium', 'Large']);
    for (const finish of BUILT_FINISHES) {
      for (const [colour, hex] of cat.colours) {
        for (const size of cat.ornamentSizes) {
          expect(answer(`?finish=${finish}&colour=${encodeURIComponent(colour)}&size=${size}&ground=F4EFE6`), `${finish} ${colour} ${size}`).toEqual({
            built: true,
            drew: { design: null, family: 'glass', finish, colour, hex, size, ground: 'F4EFE6' },
          });
        }
      }
    }
    // No size named: Medium. No ground named: the door's own. A ground in small letters is told in capitals.
    expect(answer('?finish=Mirror&colour=Gold')).toEqual({ built: true, drew: { design: null, family: 'glass', finish: 'Mirror', colour: 'Gold', hex: '#C9A24B', size: 'Medium', ground: D.ground } });
    expect(answer('?finish=Mirror&colour=Gold&ground=a0b1c2')).toMatchObject({ built: true, drew: { ground: 'A0B1C2' } });
    expect([D.size, D.plain, /^[0-9A-F]{6}$/.test(D.ground)]).toEqual(['Medium', 'glass', true]);
  });

  it('refuses every word it does not hold, naming the word and the reason, and never draws another ornament in its place', () => {
    const ok = '&finish=Mirror&colour=Red';
    // Not built yet: each of the catalogue's forty designs but the two that are the smooth ball, the ribbed one,
    // the quilted one and the drop, and each finish but the built ones.
    expect(designs.length).toBe(40);
    const smooth = ornamentSettings.built.map((b) => b.design).filter((d) => d !== null);
    expect(smooth).toEqual(['Mercury', 'Matte', 'Ribbed', 'Quilted', 'Teardrop']);
    for (const design of designs) {
      if (smooth.includes(design)) continue;
      expect(answer(`?design=${encodeURIComponent(design)}${ok}`), design).toEqual({ built: false, word: 'design', why: DOOR_WHY.notBuilt });
    }
    expect(cat.finishes.length).toBe(8);
    for (const finish of cat.finishes) {
      if (BUILT_FINISHES.includes(finish)) continue;
      expect(answer(`?finish=${finish}&colour=Red`), finish).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    }
    // Not of the catalogue: a name it does not hold, and a name spelled another way.
    expect(answer(`?design=Pineapple${ok}`)).toEqual({ built: false, word: 'design', why: DOOR_WHY.none });
    expect(answer(`?design=ribbed${ok}`)).toEqual({ built: false, word: 'design', why: DOOR_WHY.none });
    expect(answer('?finish=mirror&colour=Red')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.none });
    expect(answer('?finish=Mirror&colour=Teal')).toEqual({ built: false, word: 'colour', why: DOOR_WHY.none });
    expect(answer('?finish=Mirror&colour=%23B3121E')).toEqual({ built: false, word: 'colour', why: DOOR_WHY.none });
    expect(answer('?finish=Mirror&colour=Red&size=Huge')).toEqual({ built: false, word: 'size', why: DOOR_WHY.none });
    // A finish and a colour are always named.
    expect(answer('?colour=Red')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.missing });
    expect(answer('?finish=Mirror')).toEqual({ built: false, word: 'colour', why: DOOR_WHY.missing });
    // A ground is six digits.
    for (const ground of ['red', 'FFF', '%231C1C1F', '1C1C1F00', 'GGGGGG']) expect(answer(`?finish=Mirror&colour=Red&ground=${ground}`), ground).toEqual({ built: false, word: 'ground', why: DOOR_WHY.ground });
    // The first word that fails is the one named, in the order design, finish, colour, size, ground.
    expect(answer('?design=Pineapple&finish=Wax&colour=Teal&size=Huge&ground=x')).toMatchObject({ word: 'design' });
    expect(answer('?finish=Wax&colour=Teal&size=Huge&ground=x')).toMatchObject({ word: 'finish' });
    expect(answer('?finish=Mirror&colour=Teal&size=Huge&ground=x')).toMatchObject({ word: 'colour' });
    expect(answer('?finish=Mirror&colour=Red&size=Huge&ground=x')).toMatchObject({ word: 'size' });
  });

  it('keeps one list of what is built, for the fir and the door: rows of the catalogue, today the smooth glass ball (plain, Mercury and Matte) and the quilted one in Mirror, Satin and Glitter, the ribbed one in Mirror and in Satin, and the drop in Mirror, Satin and Glitter', () => {
    expect(ornamentSettings.built).toEqual([
      { family: 'glass', design: null, finishes: BUILT_FINISHES },
      { family: 'glass', design: 'Mercury', finishes: BUILT_FINISHES },
      { family: 'glass', design: 'Matte', finishes: BUILT_FINISHES },
      { family: 'glass', design: 'Ribbed', finishes: RIBBED_FINISHES },
      { family: 'glass', design: 'Quilted', finishes: BUILT_FINISHES },
      { family: 'shaped', design: 'Teardrop', finishes: BUILT_FINISHES },
    ]);
    // The designs drawn to a drop are built ones too.
    for (const design of ornamentSettings.drop.designs) expect(ornamentSettings.built.some((b) => b.design === design), design).toBe(true);
    // The designs that wear ribs are built ones, and those that wear the quilting.
    for (const design of [...ornamentSettings.ribs.designs, ...ornamentSettings.quilt.designs]) expect(ornamentSettings.built.some((b) => b.design === design), design).toBe(true);
    // One list (the lead's ruling of 10:30 AM MT, Dec 13): the settings hold no second list of what is real.
    expect('real' in ornamentSettings).toBe(false);
    for (const row of ornamentSettings.built) {
      const family = cat.ornamentFamilies.find((f) => f.id === row.family);
      expect(family, row.family).toBeDefined();
      if (row.design !== null) expect(family!.designs).toContain(row.design);
      for (const finish of row.finishes) expect(cat.finishes).toContain(finish);
    }
  });

  it('draws a built design as it draws the plain ball, and the fir draws real exactly where the door answers built', () => {
    // The designs Mercury and Matte are the smooth ball, Ribbed the ball with its ribs and Quilted the ball with
    // its diamonds: the door draws each in the finishes its row holds.
    for (const design of ['Mercury', 'Matte', 'Ribbed', 'Quilted']) for (const finish of design === 'Ribbed' ? RIBBED_FINISHES : BUILT_FINISHES) {
      expect(answer(`?design=${design}&finish=${finish}&colour=Red`), `${design} ${finish}`).toMatchObject({ built: true, drew: { design, family: 'glass', finish, colour: 'Red' } });
    }
    // The Teardrop is the ball's glass drawn to a drop, of the shaped family, in the four built finishes.
    for (const finish of BUILT_FINISHES) {
      expect(answer(`?design=Teardrop&finish=${finish}&colour=Burgundy`), `Teardrop ${finish}`).toMatchObject({ built: true, drew: { design: 'Teardrop', family: 'shaped', finish, colour: 'Burgundy' } });
      expect(isReal({ family: 'shaped', design: 'Teardrop', finish })).toBe(true);
    }
    // The ribbed ball in Glitter is not: refused at the finish, and a stand-in in the fir.
    expect(answer('?design=Ribbed&finish=Glitter&colour=Red')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    expect(isReal({ family: 'glass', design: 'Ribbed', finish: 'Glitter' })).toBe(false);
    // The design Mercury is not the finish Mercury: the smooth ball stands in the old silvering as in every other.
    expect(answer('?design=Mercury&finish=Mercury&colour=Gold')).toMatchObject({ built: true, drew: { design: 'Mercury', family: 'glass', finish: 'Mercury', colour: 'Gold' } });
    expect(answer('?design=Ribbed&finish=Mercury&colour=Gold')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    // Every design and every finish of every family, and the plain ball of each: the fir's answer is the door's.
    let real = 0;
    let asked = 0;
    for (const family of cat.ornamentFamilies) {
      for (const design of [null, ...family.designs]) for (const finish of cat.finishes) {
        asked += 1;
        const fir = isReal({ family: family.id, design, finish });
        // The door knows a plain ball of the glass family alone: no design named is its plain ball.
        const door = design === null
          ? family.id === ornamentSettings.door.plain && doorAnswer({ design: null, finish, colour: 'Red', size: null, ground: null }, cat).built
          : doorAnswer({ design, finish, colour: 'Red', size: null, ground: null }, cat).built;
        expect(fir, `${family.id} ${design ?? 'plain'} ${finish}`).toBe(door);
        if (fir) real += 1;
      }
    }
    expect(asked).toBe((40 + cat.ornamentFamilies.length) * cat.finishes.length);
    // Five rows of four finishes and one of two, and nothing else in the catalogue.
    expect(real).toBe(22);
    // A design that is not built keeps its stand-in in the fir, in a finish that is built too.
    for (const design of ['Starry Night', 'Snow Scene']) for (const finish of BUILT_FINISHES) expect(isReal({ family: 'glass', design, finish }), `${design} ${finish}`).toBe(false);
    for (const design of ['Spire', 'Onion']) for (const finish of BUILT_FINISHES) expect(isReal({ family: 'shaped', design, finish }), `${design} ${finish}`).toBe(false);
    // A built design is real in its own family alone: the Teardrop named of the glass family is no real one.
    expect(isReal({ family: 'glass', design: 'Teardrop', finish: 'Mirror' })).toBe(false);
    // An ornament with no finish named is no real one.
    expect(isReal({ family: 'glass', design: 'Mercury' })).toBe(false);
  });

  it('names a show look for each of the 40 designs, in the catalogue\'s words and order, each read from its family\'s approved picture', () => {
    const show = ornamentSettings.show;
    expect(show.map((r) => r.design)).toEqual(designs);
    expect(show.length).toBe(40);
    const families = config.catalogue.ornamentFamilies;
    for (const r of show) {
      expect(cat.finishes, r.design).toContain(r.finish);
      expect(cat.colours.map((c) => c[0]), r.design).toContain(r.colour);
      expect(cat.ornamentSizes, r.design).toContain(r.size);
      expect(r.key, r.design).toBe(families.find((f) => f.designs.includes(r.design))!.key);
      expect(r.sheet.length, r.design).toBeGreaterThan(10);
      expect(showLook(r.design)).toEqual({ finish: r.finish, colour: r.colour, size: r.size });
    }
    // The plain ball has no show look, and a name the catalogue does not hold has none.
    expect(showLook(null)).toBeNull();
    expect(showLook('Pineapple')).toBeNull();
  });

  it('draws a named design in its show look where the address leaves a word out, and tells it back; a word that is written stands', () => {
    // The Quilted ball is built in Mirror, Satin and Glitter. Pearl is not built today, so the list of the day it
    // is built is handed in.
    const built = [...ornamentSettings.built.filter((b) => b.design !== 'Quilted'), { family: 'glass', design: 'Quilted', finishes: ['Mirror', 'Pearl'] }];
    const on = (words: string) => doorAnswer(doorAsk(words), cat, built);
    const quilted = showLook('Quilted')!;
    expect(quilted).toEqual({ finish: 'Mirror', colour: 'Silver', size: 'Medium' });
    expect(on('?design=Quilted')).toEqual({ built: true, drew: { design: 'Quilted', family: 'glass', finish: 'Mirror', colour: 'Silver', hex: '#C5CAD0', size: 'Medium', ground: D.ground } });
    expect(on('?design=Quilted&finish=Pearl&size=Large')).toMatchObject({ built: true, drew: { finish: 'Pearl', colour: 'Silver', size: 'Large' } });
    expect(on('?design=Quilted&colour=Red')).toMatchObject({ built: true, drew: { finish: 'Mirror', colour: 'Red' } });
    // A finish the built row does not hold is refused though it is written; the plain ball still needs its words.
    expect(on('?design=Quilted&finish=Glitter')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    expect(on('?colour=Red')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.missing });
    // With the settings' own list the same address is drawn in the show look, Glitter is drawn where it is
    // written, and Pearl is refused at the finish. A design that is not built is refused at the design.
    expect(answer('?design=Quilted')).toEqual({ built: true, drew: { design: 'Quilted', family: 'glass', finish: 'Mirror', colour: 'Silver', hex: '#C5CAD0', size: 'Medium', ground: D.ground } });
    expect(answer('?design=Quilted&finish=Glitter&colour=Red')).toMatchObject({ built: true, drew: { design: 'Quilted', finish: 'Glitter', colour: 'Red' } });
    expect(answer('?design=Quilted&finish=Pearl')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    expect(answer('?design=Snow%20Scene')).toEqual({ built: false, word: 'design', why: DOOR_WHY.notBuilt });
    // The Ribbed ball is built, in Mirror and Satin. Its show look's finish is Pearl, which is not: with no finish
    // written it is refused at the finish, and with a built one written it is drawn in its show look's colour.
    expect(showLook('Ribbed')).toEqual({ finish: 'Pearl', colour: 'Champagne', size: 'Medium' });
    expect(answer('?design=Ribbed')).toEqual({ built: false, word: 'finish', why: DOOR_WHY.notBuilt });
    expect(answer('?design=Ribbed&finish=Satin')).toEqual({ built: true, drew: { design: 'Ribbed', family: 'glass', finish: 'Satin', colour: 'Champagne', hex: '#E2CEA5', size: 'Medium', ground: D.ground } });
    // The Teardrop is built in its show look's own finish, Mercury: drawn whole with no word written.
    expect(showLook('Teardrop')).toEqual({ finish: 'Mercury', colour: 'Burgundy', size: 'Medium' });
    expect(answer('?design=Teardrop')).toMatchObject({ built: true, drew: { design: 'Teardrop', family: 'shaped', finish: 'Mercury', colour: 'Burgundy', size: 'Medium' } });
    expect(answer('?design=Teardrop&finish=Mirror')).toMatchObject({ built: true, drew: { design: 'Teardrop', family: 'shaped', finish: 'Mirror', colour: 'Burgundy', size: 'Medium' } });
  });

  it('lays the marks of its ball by one number, and in Mercury a show look whose approved picture is not worn by a number of its own', () => {
    const D = ornamentSettings.door;
    const most = ornamentSettings.mercury.bare.share[1];
    // The plain ball, and every design in a finish that is not Mercury: the door's one number, the most worn of
    // all, so that Mercury Red stands beside O1's fourth tile.
    expect(doorSeed({ design: null, finish: 'Mercury' })).toBe(D.seed);
    expect(doorSeed({ design: 'Teardrop', finish: 'Mirror' })).toBe(D.seed);
    expect(doorSeed({ design: 'Ribbed', finish: 'Mercury' })).toBe(D.seed);
    expect(wornShareOf({ seed: D.seed })).toBeGreaterThan(0.95 * most);
    // THE GATE: a show look that is laid by its own number is one of the settings' show list, and its worn
    // lacquer takes under a twentieth of the most (and is not at the hash's seam, where single and double part).
    for (const [design, seed] of Object.entries(D.shown)) {
      expect(ornamentSettings.show.some((row) => row.design === design), design).toBe(true);
      expect(doorSeed({ design, finish: 'Mercury' }), design).toBe(seed);
      expect(wornShareOf({ seed }), design).toBeLessThan(0.05 * most);
      expect(wornShareOf({ seed }), design).toBeGreaterThan(0.005 * most);
    }
    // The Glitter: a number of its own in every design, since its drifts are laid by the ball's number and the
    // door's one number leaves a dark mark above the middle. Of the same quarter as the door's, so that the hook
    // and the loop keep their turn; and no other finish is moved by it.
    expect(doorSeed({ design: null, finish: 'Glitter' })).toBe(D.glitter);
    expect(doorSeed({ design: 'Teardrop', finish: 'Glitter' })).toBe(D.glitter);
    expect(D.glitter).not.toBe(D.seed);
    expect(D.glitter % 4).toBe(D.seed % 4);
    for (const finish of ['Mirror', 'Satin', 'Matte', 'Mercury']) expect(doorSeed({ design: null, finish }), finish).toBe(D.seed);
  });

  it('tilts the flakes of its Glitter ball by a number of its own, lower than the room\'s, and keeps the room\'s where it names none', () => {
    const D = ornamentSettings.door;
    const room = ornamentSettings.glitter.drift.tilt;
    /** The drifts a group of balls hands its batches when it is drawn (cells, tilt, faces, glint): the renderer draws nothing and keeps what it is handed. */
    const drifts = (root: THREE.Object3D): number[] => {
      const seen: number[][] = [];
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
        renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
          seen.push((material.uniforms.uGlitterDrift!.value as THREE.Vector4).toArray());
        },
      } as unknown as THREE.WebGLRenderer;
      const scene = new THREE.Scene();
      root.updateMatrixWorld(true);
      const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
      lens.position.set(0, 0.5, 3);
      lens.updateMatrixWorld(true);
      const drawer = root.getObjectByName('glass balls')!.children[0] as THREE.Mesh;
      drawer.onBeforeRender(r, scene, lens, drawer.geometry, drawer.material as THREE.Material, null as never);
      expect(seen.length).toBeGreaterThan(0);
      for (const one of seen) expect(one).toEqual(seen[0]);
      return seen[0]!;
    };
    // The setting: a tilt of its own, under the room's; a door that names none hands nothing on.
    expect(doorTilt()).toBe(D.tilt);
    expect(D.tilt).toBeGreaterThan(0);
    expect(D.tilt).toBeLessThan(room);
    expect(doorTilt({})).toBe(undefined);
    expect(doorTilt({ tilt: Number.NaN })).toBe(undefined);
    // The door's ball is drawn by it, and by nothing else of the drifts that is not the room's.
    const S = ornamentSettings.glitter;
    expect(drifts(createOneStudy('?finish=Glitter&colour=Red').scene)).toEqual([S.drift.cells, D.tilt, S.faces, S.glint]);
    // Balls built with no word of it (every ball of the fir) keep the room's tilt; a word of it is taken as it is.
    const ball = { centre: [0, 1, 0] as [number, number, number], radius: 0.03, capRadius: 0.011, plainCap: false, colour: [0.6, 0.1, 0.1] as [number, number, number], stem: null, seed: 1, finish: 'Glitter' };
    const ask = { crown: null, pictureAt: [0, 1, 0] as [number, number, number], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) };
    expect(drifts(buildRealBalls([ball], ask).group)).toEqual([S.drift.cells, room, S.faces, S.glint]);
    expect(drifts(buildRealBalls([ball], { ...ask, glitterTilt: 0.2 }).group)).toEqual([S.drift.cells, 0.2, S.faces, S.glint]);
    expect(new Set(Object.values(D.shown)).size).toBe(Object.keys(D.shown).length);
  });

  it('leans the flakes of its Glitter ball by a lean and a copy of its own, the first drawing\'s, and leaves the room\'s as they stand', () => {
    const D = ornamentSettings.door;
    const S = ornamentSettings.glitter;
    /** What a group of balls hands its batches when it is drawn: the flakes' lean, the halvings of their copy of the room, and the program they are drawn by. */
    const handed = (root: THREE.Object3D): { lean: number; copy: number; program: string } => {
      const seen: { lean: number; copy: number; program: string }[] = [];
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
        renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
          seen.push({ lean: (material.uniforms.uGlitter!.value as THREE.Vector4).z, copy: (material.uniforms.uGlitterIs!.value as THREE.Vector4).x, program: material.fragmentShader });
        },
      } as unknown as THREE.WebGLRenderer;
      const scene = new THREE.Scene();
      root.updateMatrixWorld(true);
      const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
      lens.position.set(0, 0.5, 3);
      lens.updateMatrixWorld(true);
      const drawer = root.getObjectByName('glass balls')!.children[0] as THREE.Mesh;
      drawer.onBeforeRender(r, scene, lens, drawer.geometry, drawer.material as THREE.Material, null as never);
      expect(seen.length).toBeGreaterThan(0);
      for (const one of seen) expect([one.lean, one.copy]).toEqual([seen[0]!.lean, seen[0]!.copy]);
      return seen[0]!;
    };
    // The room's own lean and its read, pinned as they stand (the decision of 6:49 AM MT, Dec 16): the door's are beside them, not in their place.
    expect([S.lean, S.copy]).toEqual([0.19, 5]);
    expect([D.lean, D.copy]).toEqual([0.3, 6]);
    // The setting: each word alone; a door that names none, or no number, hands nothing on.
    expect(doorLean()).toEqual({ glitterLean: D.lean, glitterCopy: D.copy });
    expect(doorLean({})).toEqual({});
    expect(doorLean({ lean: 0.25 })).toEqual({ glitterLean: 0.25 });
    expect(doorLean({ lean: Number.NaN, copy: 4 })).toEqual({ glitterCopy: 4 });
    expect(doorLean({ lean: -0.1, copy: Number.POSITIVE_INFINITY })).toEqual({});
    // The door's ball is drawn by them.
    const door = handed(createOneStudy('?finish=Glitter&colour=Red').scene);
    expect([door.lean, door.copy]).toEqual([D.lean, D.copy]);
    // Balls built with no word of them (every ball of a room and of the film) keep the room's; a word is taken as it is.
    const ball = { centre: [0, 1, 0] as [number, number, number], radius: 0.03, capRadius: 0.011, plainCap: false, colour: [0.6, 0.1, 0.1] as [number, number, number], stem: null, seed: 1, finish: 'Glitter' };
    const ask = { crown: null, pictureAt: [0, 1, 0] as [number, number, number], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) };
    const room = handed(buildRealBalls([ball], ask).group);
    expect([room.lean, room.copy]).toEqual([S.lean, S.copy]);
    const told = handed(buildRealBalls([ball], { ...ask, glitterLean: 0.25, glitterCopy: 4 }).group);
    expect([told.lean, told.copy]).toEqual([0.25, 4]);
    // By the program's text: the two numbers are read in the flake's own function and in the Glitter's branch,
    // the flake is called from that branch alone, and so no ball of another finish is drawn by them. Since the
    // mend of Dec 29 a ball's glass is drawn by its finish's own part of the one text (src/world/ornaments/parts.ts):
    // the Glitter ball's program is the Glitter's part, and the branches are read in the whole text it is made of.
    expect(room.program).toBe(partFragment(ballFragment(), 'glitter'));
    const text = ballFragment();
    const flakeAt = text.indexOf('vec3 flake(');
    const flakeEnd = text.indexOf('\n}\n', flakeAt);
    const branchAt = text.indexOf('if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {');
    const branchEnd = text.indexOf('} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {', branchAt);
    expect(flakeAt).toBeGreaterThan(0);
    expect(flakeEnd).toBeGreaterThan(flakeAt);
    expect(branchAt).toBeGreaterThan(flakeEnd);
    expect(branchEnd).toBeGreaterThan(branchAt);
    const within = (at: number): boolean => (at > flakeAt && at < flakeEnd) || (at > branchAt && at < branchEnd);
    const reads = (word: RegExp): number[] => [...text.matchAll(word)].map((m) => m.index!).filter((at) => !/^\s*(\/\/|uniform )/.test(text.slice(text.lastIndexOf('\n', at) + 1, at + 1)));
    const lean = reads(/uGlitter\.[xyzw]*z/g);
    const copy = reads(/uGlitterIs\.[xyzw]*x/g);
    expect(lean.length).toBe(2);
    expect(copy.length).toBe(1);
    for (const at of [...lean, ...copy]) expect(within(at)).toBe(true);
    // Never the whole vector handed on, which would carry the two numbers out of the branch unseen.
    expect(reads(/uGlitter(Is)?\b(?!\.)/g)).toEqual([]);
    const calls = reads(/\bflake\(/g).filter((at) => at !== flakeAt + 'vec3 '.length);
    expect(calls.length).toBeGreaterThan(0);
    for (const at of calls) expect(at > branchAt && at < branchEnd).toBe(true);
    // The door and a room are drawn by one program: the door's numbers are handed, not written into it.
    expect(door.program).toBe(room.program);
  });

  it('frames every size alike: the box round ball, cap and loop takes 80 per cent of the frame\'s shorter side, in its middle, through a lens of 8 degrees straight on', () => {
    expect([D.fov, D.fill]).toEqual([8, 0.8]);
    for (const size of cat.ornamentSizes) {
      const study = createOneStudy(`?finish=Mirror&colour=Red&size=${size}`);
      expect(study.door).toMatchObject({ built: true, drew: { size } });
      const radius = ORNAMENT_WIDTH[size]! / 2;
      const capRadius = ornamentSettings.cap.width[size]! / 2;
      const top = radius + capRadius * (ornamentSettings.cap.tall + ornamentSettings.loop.over + ornamentSettings.loop.ring + ornamentSettings.loop.wire);
      for (const aspect of [1, 16 / 9, 0.5]) {
        study.camera.aspect = aspect;
        study.setTime(0);
        const c = study.camera;
        // Straight on and level: the lens stands on the ball's own line to the front, at the height of the box's middle.
        expect([c.position.x, c.position.y]).toEqual([0, (top - radius) / 2]);
        expect(c.fov).toBe(8);
        const way = new THREE.Vector3();
        c.getWorldDirection(way);
        expect([way.x, way.y, way.z].map((v) => Math.round(v * 1e9) / 1e9 + 0)).toEqual([0, 0, -1]);
        // The frame at the ball's middle plane, and the box in it.
        const tall = 2 * c.position.z * Math.tan((8 * Math.PI) / 360);
        const shorter = Math.min(tall, tall * aspect);
        expect((top + radius) / shorter, `${size} at ${aspect}`).toBeCloseTo(0.8, 9);
        // The box is taller than wide for every size, so its height is its longer side.
        expect(top + radius).toBeGreaterThan(2 * radius);
      }
      // No hook is drawn, and the ball stands at the middle of the scene.
      expect(study.lens()).toMatchObject({ aperture: 0 });
      study.dispose();
    }
  });

  it('shows its studio to the ball alone and its ground to the lens alone', () => {
    const study = createOneStudy('?finish=Mirror&colour=Gold&ground=F4EFE6');
    const lens = new THREE.Layers();
    // The door's own studio: its room, its paper, its three lamps and the lens's stand.
    const names = [
      'door wall left', 'door wall right', 'door ceiling', 'door floor', 'door wall behind the lens', 'door paper',
      ...ornamentSettings.doorStudio.lamps.map((l) => `door lamp ${l.name}`),
      'door stand body', 'door stand column', 'door stand foot 0', 'door stand foot 1', 'door stand foot 2',
    ];
    expect(ornamentSettings.doorStudio.lamps.length).toBe(3);
    for (const name of names) {
      const part = study.scene.getObjectByName(name)!;
      expect(part, name).toBeDefined();
      // On the studio's layer and not on the lens's.
      expect(part.layers.test(lens), name).toBe(false);
      expect(part.layers.mask, name).toBe(1 << D.studio);
    }
    // Nothing that can be drawn stands in the lens's sight but the ornament.
    study.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.layers.test(lens)) return;
      let top: THREE.Object3D = o;
      while (top.parent && top.parent !== study.scene) top = top.parent;
      expect(top.type, o.name).toBe('Group');
      expect(top.name, o.name).not.toBe('door stand');
    });
    expect(study.camera.layers.mask).toBe(1);
    // Each lamp has a hot middle that falls to its edge (the lead's word of 11:22 AM MT, Dec 13): its brightest
    // place stands inside the sheet, at its own light or just under, and from the middle to each edge it only
    // falls. The sheet is cut clean (the lead's word of 1:07 PM MT, Dec 13): nothing runs out at its edge, where
    // it keeps the share the settings name or more, and its dimmest place is still brighter than the brightest
    // wall, so every edge of it shows against the room.
    const room = ornamentSettings.doorStudio;
    for (const lamp of room.lamps) {
      const mesh = study.scene.getObjectByName(`door lamp ${lamp.name}`) as THREE.Mesh;
      const tones = mesh.geometry.getAttribute('color');
      const [nu, nv] = [48, 32];
      expect(tones.count, lamp.name).toBe((nu + 1) * (nv + 1));
      const red = (i: number, j: number): number => tones.getX(j * (nu + 1) + i);
      let most = 0;
      let at: [number, number] = [0, 0];
      let rim = 0;
      let least = Infinity;
      for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) {
        if (red(i, j) > most) { most = red(i, j); at = [i, j]; }
        if (i === 0 || j === 0 || i === nu || j === nv) rim = Math.max(rim, red(i, j));
        least = Math.min(least, red(i, j));
      }
      expect(most, lamp.name).toBeLessThanOrEqual(lamp.light[0]);
      expect(most, lamp.name).toBeGreaterThan(0.95 * lamp.light[0]);
      expect(rim, lamp.name).toBeLessThan(most);
      expect(least, lamp.name).toBeGreaterThanOrEqual(lamp.low * lamp.light[0] - 1e-6);
      expect(least, lamp.name).toBeGreaterThan(1.3 * room.wall.high[0]);
      expect(at[0] > 2 && at[0] < nu - 2 && at[1] > 2 && at[1] < nv - 2, lamp.name).toBe(true);
      // The hot middle is where the settings say: within one square of it.
      expect(Math.abs((at[0] / nu) * 2 - 1 - lamp.hot[0]), lamp.name).toBeLessThanOrEqual(2 / nu);
      expect(Math.abs((at[1] / nv) * 2 - 1 - lamp.hot[1]), lamp.name).toBeLessThanOrEqual(2 / nv);
      for (let i = at[0]; i < nu; i += 1) expect(red(i + 1, at[1]), `${lamp.name} across ${i}`).toBeLessThanOrEqual(red(i, at[1]));
      for (let i = at[0]; i > 0; i -= 1) expect(red(i - 1, at[1]), `${lamp.name} across ${i}`).toBeLessThanOrEqual(red(i, at[1]));
      for (let j = at[1]; j < nv; j += 1) expect(red(at[0], j + 1), `${lamp.name} up ${j}`).toBeLessThanOrEqual(red(at[0], j));
      for (let j = at[1]; j > 0; j -= 1) expect(red(at[0], j - 1), `${lamp.name} up ${j}`).toBeLessThanOrEqual(red(at[0], j));
      expect(lamp.low, lamp.name).toBeGreaterThan(0);
      expect(lamp.low, lamp.name).toBeLessThan(0.1);
    }
    expect(room.soft.keeps).toBe(1);
    // The room between the lamps is dim, not black: its walls give back light at the floor too.
    expect(room.wall.low[0]).toBeGreaterThan(0.02);
    expect(room.wall.high[0]).toBeLessThan(0.1);
    // The side lamps stand past the ball's own plane, so that the glass is lit to its rim: seen from the ball,
    // each reaches more than 130 degrees round from the lens's line.
    for (const lamp of room.lamps.filter((l) => !l.flat)) {
      const mesh = study.scene.getObjectByName(`door lamp ${lamp.name}`) as THREE.Mesh;
      const places = mesh.geometry.getAttribute('position');
      let round = 0;
      for (let k = 0; k < places.count; k += 1) {
        const far = Math.hypot(places.getX(k), places.getY(k), places.getZ(k));
        round = Math.max(round, (Math.acos(places.getZ(k) / far) * 180) / Math.PI);
      }
      expect(round, lamp.name).toBeGreaterThan(130);
    }
    // The stand is thin and near the doorway's own tone: no figure of its own.
    expect(room.stand.column).toBeLessThanOrEqual(0.012);
    expect(Math.max(...room.stand.tone)).toBeLessThan(room.wall.low[0]);
    // The ground is what the lens sees behind the ornament: in the picture, the very colour asked for. The door's
    // finish is the straight one, which is what that sum is of.
    expect(study.straight).toBe(true);
    expect(groundOf(study)).toBe('F4EFE6');
    // The paper the ball shows behind itself is that ground.
    const paper = (study.scene.getObjectByName('door paper') as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(paper.color.equals(study.scene.background as THREE.Color)).toBe(true);
    // The stand is where the lens stands.
    study.setTime(0);
    expect(study.scene.getObjectByName('door stand')!.position.distanceTo(study.camera.position)).toBeLessThan(1e-9);
    // The study of the ball beside O1 keeps its own studio, in the lens's sight, as it was.
    const beside = createBallStudy(['ball', 'C9A24B', 'Medium']);
    for (const name of ['study round', 'study lamp', 'study strip']) expect(beside.scene.getObjectByName(name)!.layers.mask, name).toBe(1);
    expect(beside.scene.getObjectByName('door floor')).toBeUndefined();
    expect(beside.straight).toBeUndefined();
    beside.dispose();
    study.dispose();
  });

  it('takes new words in the page that stands, and draws the ground alone for a word it refuses', () => {
    const study = createOneStudy('?finish=Mirror&colour=Red&size=Small&ground=101010');
    const drawn = (): number => study.scene.children.filter((c) => c.name === 'real balls' || c.type === 'Group').length;
    expect(study.door.built).toBe(true);
    expect(drawn()).toBe(1);
    expect(study.counts.triangles).toBeGreaterThan(0);
    // Refused: nothing of an ornament stands, the ground is the one asked for, and the answer says the word.
    expect(study.setDoor('?design=Snow%20Scene&finish=Mirror&colour=Red&ground=202020')).toEqual({ built: false, word: 'design', why: DOOR_WHY.notBuilt });
    expect(study.door).toEqual({ built: false, word: 'design', why: DOOR_WHY.notBuilt });
    expect(drawn()).toBe(0);
    expect(study.counts.triangles).toBe(0);
    expect(groundOf(study)).toBe('202020');
    // A ground that is no ground: the door's own.
    study.setDoor('?finish=Mirror&colour=Red&ground=zz');
    expect(groundOf(study)).toBe(D.ground);
    // Asked again for what is built: one ornament stands, not two.
    expect(study.setDoor('?finish=Mirror&colour=Navy&size=Large')).toMatchObject({ built: true, drew: { colour: 'Navy', size: 'Large', ground: D.ground } });
    expect(drawn()).toBe(1);
    study.setDoor('?finish=Mirror&colour=Blush');
    expect(drawn()).toBe(1);
    expect(study.door).toMatchObject({ built: true, drew: { colour: 'Blush', size: 'Medium' } });
    study.dispose();
  });
});
