import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { BULB_FLOATS, WIRE_FLOATS, WIRE_WIDTH, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const M = lookSettings.lights.micro;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
});

/** The wire's mesh under the bulbs' mesh. */
function wireOf(mesh: THREE.Object3D): THREE.Mesh {
  const wire = mesh.children.find((c) => c.userData.part === 'strand-wire');
  expect(wire).toBeDefined();
  return wire as THREE.Mesh;
}

describe('the micro bulb as it is drawn', () => {
  it('draws the strand of 400 on the tall fir in 3 draws and under 15,000 triangles, the two leads of every bulb among them', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 7.5, SEED);
    const strand = windStrand(tree, config.catalogue.lightAmount.default, SEED);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    expect(bulbs.real).toBe(true);
    expect(bulbs.draws).toBe(3);
    expect(bulbs.triangles).toBeLessThan(15000);
    console.info(`7.5 ft, ${strand.count} bulbs: ${bulbs.draws} draws, ${bulbs.triangles} triangles`);
    // Every triangle told is in a shape that is drawn.
    const glass = (bulbs.mesh as THREE.InstancedMesh).geometry.index!.count / 3;
    const sockets = bulbs.mesh.children.find((c) => c.name === 'bulb sockets') as THREE.InstancedMesh;
    const wire = wireOf(bulbs.mesh);
    // The wire's list holds its two lighter levels after the whole wire: the run that is drawn is the count told.
    expect(bulbs.triangles).toBe((glass + sockets.geometry.index!.count / 3) * strand.count + wire.geometry.drawRange.count / 3);
    bulbs.dispose();
  });

  it('runs two leads from the wire into the foot of every socket', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const strand = windStrand(tree, 100, SEED);
    for (const fine of [false, true]) {
      const bulbs = buildBulbs(tree, strand, 'micro', [], { fine });
      const wire = wireOf(bulbs.mesh);
      const position = wire.geometry.getAttribute('position');
      const mark = wire.geometry.getAttribute('mark');
      const steps = fine ? M.leads.fineSteps : 1;
      // The points of the leads: under 0 along the wire, two a place, in order.
      const first: number[] = [];
      for (let i = 0; i < mark.count; i += 1) if (mark.getY(i) < 0) first.push(i);
      expect(first.length).toBe(strand.count * 2 * (steps + 1) * 2);
      const matrix = new THREE.Matrix4();
      const at = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const p = new THREE.Vector3();
      const q = new THREE.Vector3();
      const w = new THREE.Vector3();
      const foot = M.glass.length / 2 + M.socket.length;
      for (let b = 0; b < strand.count; b += 1) {
        (bulbs.mesh as THREE.InstancedMesh).getMatrixAt(b, matrix);
        at.setFromMatrixPosition(matrix);
        dir.set(matrix.elements[4]!, matrix.elements[5]!, matrix.elements[6]!).normalize();
        for (let lead = 0; lead < 2; lead += 1) {
          const from = first[(b * 2 + lead) * (steps + 1) * 2]!;
          const to = first[(b * 2 + lead) * (steps + 1) * 2 + steps * 2]!;
          // A lead is a share of the wire's width, is its bulb's along the strand, and starts inside the socket's foot.
          expect(Math.abs(mark.getX(from)) * WIRE_WIDTH).toBeCloseTo(M.leads.width, 6);
          expect(mark.getZ(from)).toBeCloseTo(strand.bulbs[b * BULB_FLOATS + 3]!, 6);
          p.fromBufferAttribute(position, from).sub(at);
          expect(-p.dot(dir), `bulb ${b} lead ${lead} along`).toBeCloseTo(foot - M.leads.inside, 5);
          expect(p.addScaledVector(dir, -p.dot(dir)).length(), `bulb ${b} lead ${lead} aside`).toBeLessThan(M.socket.radius * M.socket.foot);
          // It ends on the wire, no farther along it than its reach from where its bulb sits.
          q.fromBufferAttribute(position, to);
          let least = Infinity;
          for (let i = 0; i + 1 < strand.wirePoints; i += 1) {
            const o = i * WIRE_FLOATS;
            p.set(strand.wire[o]!, strand.wire[o + 1]!, strand.wire[o + 2]!);
            w.set(strand.wire[o + 3]!, strand.wire[o + 4]!, strand.wire[o + 5]!).sub(p);
            const f = Math.min(1, Math.max(0, w.lengthSq() > 0 ? q.clone().sub(p).dot(w) / w.lengthSq() : 0));
            least = Math.min(least, p.addScaledVector(w, f).distanceTo(q));
          }
          expect(least, `bulb ${b} lead ${lead} on the wire`).toBeLessThan(1e-5);
          // No lead is longer than its bulb stands off the wire and its reach along it, and a little for its bend.
          expect(q.distanceTo(at), `bulb ${b} lead ${lead} length`).toBeLessThan(lookSettings.lights.lay.leash + M.leads.reach + 0.01);
        }
      }
      bulbs.dispose();
    }
  });

  it('leaves the stand-in as it is with the word off, and gives no leads to a bulb that is not the micro bulb', () => {
    const tree = growTree('fraser', 6, SEED);
    const off = buildBulbs(tree, windStrand(tree, 100, SEED), 'micro', []);
    expect(off.real).toBe(false);
    expect(off.draws).toBe(1);
    expect(off.mesh.children.length).toBe(0);
    off.dispose();
    setLook('fraser', true);
    setLook('lights', true);
    const real = growTree('fraser', 6, SEED);
    const strand = windStrand(real, 100, SEED);
    const globes = buildBulbs(real, strand, 'globe', []);
    const mark = wireOf(globes.mesh).geometry.getAttribute('mark');
    for (let i = 0; i < mark.count; i += 1) expect(mark.getY(i)).toBeGreaterThanOrEqual(0);
    globes.dispose();
  });
});
