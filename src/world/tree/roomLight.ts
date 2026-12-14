// The room's light on the fir apart from the one level: the fire by name (kit/REQUESTS.md row 106, setRoomLight),
// the name and the shape the trimmings at the fir's foot take it by (src/world/trim/light.ts).
// The needles and the bark each draw the room's four lamps times one level. Once a scene has told the fire by name,
// the fire's own lamp (the one the rig names `fire`) follows the fire: while it burns the lamp is drawn no darker
// than lookSettings.fraser.fireLeast, however low the lamps stand, and with the fire out the lamp is out too, so no
// fire that is not burning lights the fir. Every other lamp and the sky keep the one level. Until the first call
// all is as the level says. The drawing's code is not touched: the lamp's colour is handed so many times as
// strong, and at 1 time it is the colour as it stood, to the last bit.
import type * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import type { NeedleLight } from './fraser';

/** The room's light apart from the tree's, as a scene hands it: the visitor's lamps as a share, the fire 1 on and 0 off. */
export interface RoomLight {
  lamps: number;
  fire: number;
}

export interface FireLamp {
  /** The level the drawing is at: told with every setLevel. */
  setLevel(level: number): void;
  setRoomLight(room: RoomLight): void;
  /**
   * How many times the level the fire's lamp is drawn at. Until setRoomLight is first called: 1. After it: the
   * fire's share (0 out, 1 burning), times more than 1 while the room is darker than the fire is.
   */
  up(): number;
}

/**
 * The fire's lamp among the four colours a drawing holds (`colours`, in the rig's order). A rig that names no fire
 * has none, and both calls leave it as it stands.
 */
export function fireLamp(light: NeedleLight, colours: readonly THREE.Vector3[]): FireLamp {
  const fireAt = light.lights.findIndex((l) => l.name === 'fire');
  const own = fireAt >= 0 ? light.lights[fireAt]!.colour : null;
  let level = 1;
  let fire = 0;
  // Whether a scene has told the fire by name yet: until then the lamp is as the level says.
  let told = false;
  let up = 1;
  const fit = (): void => {
    if (!own) return;
    up = told ? fire * (level > 0 ? Math.max(1, lookSettings.fraser.fireLeast / level) : 1) : 1;
    colours[fireAt]!.set(own[0] * up, own[1] * up, own[2] * up);
  };
  return {
    setLevel(to) {
      level = to;
      fit();
    },
    setRoomLight(room) {
      fire = Number.isFinite(room.fire) ? Math.min(1, Math.max(0, room.fire)) : 0;
      told = true;
      fit();
    },
    up: () => up,
  };
}
