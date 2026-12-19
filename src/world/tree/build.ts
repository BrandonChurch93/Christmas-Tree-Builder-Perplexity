// The tree a scene draws. One call for every species and every state of the build: the stand-in tree, with each real
// part taking its stand-in's place as the look settings switch it on (src/core/lookSettings.ts).
// Today the real parts are the Fraser fir's twigs (./fraser.ts) and the bark of its limbs (./limbs.ts), off by default.
import type * as THREE from 'three';
import { lookOn, lookSettings, setLookDetail } from '../../core/lookSettings';
import { buildFraserTwigs, highTwigged, nearTwigged, sleeveFoot, type NeedleLight } from './fraser';
import type { GrownTree } from './grow';
import { barkFor } from './limbs';
import { poolOf } from '../lights/pool';
import type { RoomLight } from './roomLight';
import { buildStandInTree, splitLimbs, type StandInTree } from './standin';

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
  if (!(tree.species === 'fraser' && lookSettings.fraser.real)) return Object.assign(standIn, { setDetail(detail: number) { setLookDetail(detail); }, setTopperFoot() {}, setRoomLight() {} });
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
  // The trial word neartwig (lookSettings.ts, THE CARD UNDER AND THE TWIG PAINTED): where it acts the limbs are
  // drawn as two meshes, the tubes a shoot lies along in their paint, and the whole mesh is not drawn; elsewhere
  // the whole mesh alone, as without the word.
  const parts = limbs && bark.nearTwig ? splitLimbs(tree, limbs, bark.nearTwig.material, lookOn('twigslim') ? lookSettings.fraser.twigSlim.widest : null) : null;
  if (parts && limbs) {
    const pool = poolOf(tree);
    const paint = bark.nearTwig!.paint;
    parts.old.onBeforeRender = () => pool.sync();
    parts.shoot.onBeforeRender = () => {
      pool.sync();
      paint();
    };
    standIn.group.add(parts.old, parts.shoot);
  }
  // The trial word hightwig (lookSettings.ts, THE TWIG PAINTED AT HIGH ON A LIVE PAGE): at High the two meshes
  // are drawn in a frame the page's live loop marked and the whole mesh in every other, a kept frame first of all.
  // Which it is is said before each picture of the scene is begun, so every picture of a frame draws one of the
  // two and never both. One teller a scene, the newest tree's, as the fir's count has (fraser.ts, farHook).
  let asked = 1;
  const show = (scene: THREE.Scene | null, camera: THREE.Camera | null = null): void => {
    if (!parts || !limbs) return;
    // The word restlimb (lookSettings.ts, THE LIMBS AT A LOWER LEVEL'S FINEST REST): the frame's own picture
    // at the finest rest takes High's ask here too, as its needles do, where fraser.highClothe.lowerRest is on.
    const ask = scene !== null && camera !== null && lookOn('restlimb') && lookSettings.fraser.highClothe.lowerRest > 0 && real.finest(scene, camera) ? 1 : asked;
    const acts = nearTwigged(ask) || (scene !== null && highTwigged(ask, real.live(scene)));
    // The word lowlimb (lookSettings.ts, THE LIMBS AND STEMS AT LOW'S REST): under the near band the frame's own
    // picture of a marked rest takes High's ask for its limbs, as the fir's stems take High's paint there. With the
    // word lowmove a marked move does too: the fir says which frames (fraser.ts, lowFrame).
    const low = !acts && scene !== null && camera !== null && lookOn('lowlimb') && real.lowRest(scene, camera) && highTwigged(1, real.live(scene));
    const two = acts || low;
    limbs.visible = !two;
    parts.old.visible = two;
    parts.shoot.visible = two;
  };
  // What the teller laid on a scene and on the fir's way into one is taken off again when the fir is disposed of.
  let unlearn: (() => void) | null = null;
  if (parts && limbs && lookOn('hightwig')) {
    let hooked: THREE.Scene | null = null;
    const hook = (scene: THREE.Scene): void => {
      if (hooked === scene) return;
      hooked = scene;
      scene.userData.treeLimbsShow = show;
      if (scene.userData.treeLimbsHook === true) return;
      scene.userData.treeLimbsHook = true;
      const before = scene.onBeforeRender;
      scene.onBeforeRender = function (this: THREE.Object3D, ...told) {
        before.apply(this, told);
        const tell = this.userData.treeLimbsShow as ((scene: THREE.Scene, camera: THREE.Camera | null) => void) | undefined;
        if (tell) tell(this as THREE.Scene, (told[2] as THREE.Camera | undefined) ?? null);
      };
    };
    for (const mesh of [limbs, parts.old, parts.shoot]) {
      const own = mesh.onBeforeRender;
      mesh.onBeforeRender = function (this: THREE.Object3D, ...told) {
        hook(told[1]);
        own.apply(this, told);
      };
    }
    // The scene is learned when the fir is laid into it, before any picture of it is drawn (decision (1597), point
    // 4a): the first picture of a new fir is told its kind like every later one, so no picture shows the tubes bare
    // and the next one painted. Where the fir is laid under a part that is in no scene yet, the scene is learned
    // when that part is laid in. The meshes' own telling above stays, for a fir carried into a scene another way.
    const group = standIn.group;
    let waits: THREE.Object3D | null = null;
    const learn = (): void => {
      waits?.removeEventListener('added', learn);
      waits = null;
      let top: THREE.Object3D = group;
      while (top.parent) top = top.parent;
      if ((top as THREE.Scene).isScene === true) hook(top as THREE.Scene);
      else if (top !== group) {
        waits = top;
        top.addEventListener('added', learn);
      }
    };
    group.addEventListener('added', learn);
    unlearn = () => {
      group.removeEventListener('added', learn);
      waits?.removeEventListener('added', learn);
      waits = null;
      if (hooked && hooked.userData.treeLimbsShow === show) delete hooked.userData.treeLimbsShow;
      hooked = null;
    };
  }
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
      asked = detail;
      show(null);
    },
    setTopperFoot(height) {
      const foot = height === undefined || height === null || !Number.isFinite(height) ? null : height;
      real.setTopperFoot(foot);
      bark.setTopperFoot(foot);
    },
    dispose() {
      unlearn?.();
      standIn.dispose();
      parts?.old.geometry.dispose();
      parts?.shoot.geometry.dispose();
      bark.dispose();
      real.dispose();
    },
  };
}
