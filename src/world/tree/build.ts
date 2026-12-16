// The tree a scene draws. One call for every species and every state of the build: the stand-in tree, with each real
// part taking its stand-in's place as the look settings switch it on (src/core/lookSettings.ts).
// Today the real parts are the Fraser fir's twigs (./fraser.ts) and the bark of its limbs (./limbs.ts), off by default.
import type * as THREE from 'three';
import { lookOn, lookSettings, setLookDetail } from '../../core/lookSettings';
import { buildFraserTwigs, sleeveFoot, type NeedleLight } from './fraser';
import type { GrownTree } from './grow';
import { barkFor } from './limbs';
import { poolOf } from '../lights/pool';
import type { RoomLight } from './roomLight';
import { buildStandInTree, type StandInTree } from './standin';
import { dropSpheres, type BallSphere } from './ballShade';
import { isReal, placeBall, type OrnamentAsk } from '../ornaments/build';
import { realOrnamentsOn } from '../ornaments/ornamentSettings';
import { ornamentWidth } from '../ornaments/standin';

/** What the scene tells the tree of one hung ornament: all of the dressing's own word for it but its colour. */
export type HungAsk = Pick<OrnamentAsk, 'at' | 'family' | 'design' | 'size' | 'finish'>;

// The hung balls as the fir reads them, kept for the tree that stands by each ball's own word: a ball hung or
// taken off asks the dressing's place of that ball alone. The places are the dressing's (placeBall), only read.
const spheresOf = new WeakMap<GrownTree, Map<string, readonly BallSphere[]>>();

/** How often the balls' shade was reckoned since the page began: once for each list of other balls (a test reads it). */
export const hungTold = { reckoned: 0 };

/**
 * The real balls of a list as spheres in the tree's own space, in the list's order: a ball one sphere, a drop two
 * (./ballShade). An ornament that is not a real ball, or whose hang point the tree has not, gives none.
 */
export function hungSpheres(tree: GrownTree, asks: readonly HungAsk[]): BallSphere[] {
  if (!realOrnamentsOn()) return [];
  let kept = spheresOf.get(tree);
  if (!kept) spheresOf.set(tree, (kept = new Map()));
  const out: BallSphere[] = [];
  for (const o of asks) {
    if (!(Number.isInteger(o.at) && o.at >= 0 && o.at < tree.hangCount) || !isReal(o)) continue;
    const key = `${o.at}:${o.design ?? ''}:${o.size}`;
    let spheres = kept.get(key);
    if (!spheres) {
      const ball = placeBall(tree, { ...o, colour: '#000000' });
      spheres = ball.drop ? dropSpheres(ball.centre, ball.radius, ornamentWidth(o.size)) : [[ball.centre[0], ball.centre[1], ball.centre[2], ball.radius]];
      kept.set(key, spheres);
    }
    out.push(...spheres);
  }
  return out;
}

/** The tree a scene holds: the stand-in's shape, and the detail a quality level asks of it. */
export interface BuiltTree extends StandInTree {
  /** The quality level's ask, from 0 to 1 (src/scenes/levels.ts, levelAsk): less detail keeps fewer close twigs. */
  setDetail(detail: number): void;
  /**
   * Where a topper's sleeve begins, in metres over the tree's foot in the tree's own frame, or nothing when no
   * topper stands on it. From that height up the real fir leaves undrawn what stands on the trunk's line: the
   * leader's wood, and every twig that begins on the trunk's line, with its needles, so nothing of the tree stands
   * inside the sleeve or through it. Only the drawing changes: the tree is grown whole, and its height, its hang
   * points, its outline and the strand laid on it do not know the topper. With no call the leader is whole. The
   * stand-in tree answers and does nothing.
   */
  setTopperFoot(height?: number | null): void;
  /**
   * The room's light apart from the tree's (kit/REQUESTS.md row 106), the name and the shape the trimmings have:
   * `lamps` the visitor's lamps as a share, `fire` the room's first switch, 1 on and 0 off. While the fire burns the
   * real fir draws the fire's own lamp no darker than lookSettings.fraser.fireLeast, however low the lamps stand, on
   * its needles and on its bark; every other lamp, the sky and the bulbs keep what setLevel says. The lamps' share
   * is held and not used: the level told by setLevel carries it already. With the fire at 0 the fire's lamp is out
   * on the fir: a fire that is not burning lights nothing. Until this is first called all is as the level says, to
   * the pixel. The stand-in tree answers and does nothing.
   */
  setRoomLight(room: RoomLight): void;
  /**
   * The ornaments that hang on the tree now, in the dressing's own order, told at each change of the dressing (the
   * look word `ballshade`, decision (755)): the real fir's needles take a shade from the real balls among them
   * (./ballShade). Without the word nothing is done, and nothing is asked of the dressing. Tells the shoots a ball
   * reached and the milliseconds the whole took, or null. A list of the same balls as the last is not reckoned
   * again: it answers the shoots reached then, and 0 milliseconds. The stand-in tree answers null and does nothing.
   */
  setHung(asks: readonly HungAsk[]): { reached: number; ms: number } | null;
}

/**
 * The lowest place a topper's sleeve may begin on a tree, in metres over the tree's foot, or nothing for a tree
 * that is not the real fir (the stand-in keeps its own seat). On the real fir it is the height of the real strand's
 * last turn, the top whorl and the lay's share of the leader over it, and over that what the wire and its last
 * bulb need. One rule whichever strand is drawn, so no bulb moves when a topper comes.
 */
export function topperSeat(tree: Pick<GrownTree, 'species' | 'height' | 'highest'>): number | null {
  if (!(tree.species === 'fraser' && lookSettings.fraser.real)) return null;
  return sleeveFoot(tree);
}

/**
 * The whole tree, behind the same shape the stand-in has. With every switch off it is the stand-in itself, and
 * setDetail moves nothing of it (it tells the look the level alone). With the Fraser fir switched on, the stand-in's blades give way to real needles and its
 * limbs are drawn with bark in the room's light. `light` is the light the tree stands in: the living room's unless said.
 */
export function buildTree(tree: GrownTree, light: NeedleLight = lookSettings.roomLight.living): BuiltTree {
  const standIn = buildStandInTree(tree);
  if (!(tree.species === 'fraser' && lookSettings.fraser.real)) return Object.assign(standIn, { setDetail(detail: number) { setLookDetail(detail); }, setTopperFoot() {}, setHung() { return null; }, setRoomLight() {} });
  const blades = standIn.group.getObjectByName('tree twigs (stand-in)') as THREE.Mesh | undefined;
  const bladeTriangles = blades ? (blades.geometry.index?.count ?? 0) / 3 : 0;
  if (blades) standIn.group.remove(blades);
  const real = buildFraserTwigs(tree, lookSettings.fraser.modelSeed, light);
  standIn.group.add(real.mesh);
  const bark = barkFor(tree, light, real.shade);
  const limbs = standIn.group.getObjectByName('tree limbs (stand-in)') as THREE.Mesh | undefined;
  if (limbs) {
    limbs.material = bark.material;
    limbs.name = 'tree limbs';
    // The bark reads the strand's bulbs as they are this frame.
    const pool = poolOf(tree);
    limbs.onBeforeRender = () => pool.sync();
  }
  // The balls the shade was last reckoned for, by their own words, and the shoots they reached.
  let hungKey: string | null = null;
  let hungReached = 0;
  return {
    group: standIn.group,
    triangles: standIn.triangles - bladeTriangles + real.trianglesFar,
    setLevel(level) {
      bark.setLevel(level);
      real.setLevel(level);
    },
    setRoomLight(room) {
      bark.setRoomLight(room);
      real.setRoomLight(room);
    },
    setDetail(detail) {
      // The look is told the level's detail too: the word mildsmooth under all acts at High alone (decision (723)).
      setLookDetail(detail);
      real.setDetail(detail);
    },
    setTopperFoot(height) {
      const foot = height === undefined || height === null || !Number.isFinite(height) ? null : height;
      real.setTopperFoot(foot);
      bark.setTopperFoot(foot);
    },
    setHung(asks) {
      if (!lookOn('ballshade')) {
        hungKey = null;
        return null;
      }
      // A list that names the balls last reckoned for is not reckoned again (decision (782), point 1): while a change
      // of design plays the scene tells a new list each frame, and the shade is reckoned only where a ball of it
      // is another. A ball's colour casts no other shade and is no part of the key.
      const key = `${realOrnamentsOn()}|${JSON.stringify(lookSettings.fraser.ballShade)}|${asks.map((o) => `${o.at}:${o.family}:${o.design ?? ''}:${o.size}:${o.finish}`).join(',')}`;
      if (key === hungKey) return { reached: hungReached, ms: 0 };
      const from = typeof performance !== 'undefined' ? performance.now() : 0;
      const done = real.setBalls(hungSpheres(tree, asks));
      if (!done) return null;
      hungKey = key;
      hungReached = done.reached;
      hungTold.reckoned += 1;
      return { reached: done.reached, ms: (typeof performance !== 'undefined' ? performance.now() : 0) - from };
    },
    dispose() {
      standIn.dispose();
      bark.dispose();
      real.dispose();
    },
  };
}
