// What every scene gives the frame interface, so the test scene and the blockout stand behind the same door.
import type { FrameSource } from '../core/renderer';
import type { Design } from '../app/design';
import type { View } from '../app/view';

/** A camera for a still: where it stands, what it looks at, its lens. */
export interface StillCamera {
  position: [number, number, number];
  target: [number, number, number];
  /** Vertical field of view in degrees. */
  fov: number;
  aperture: number;
  focus?: number;
}

export interface AppScene extends FrameSource {
  counts: { triangles: number };
  /** The parts of this scene that are stand-ins, by name. */
  standIns: readonly string[];
  /** Camera for stills. Null follows the scene's own camera. */
  fixedCamera: StillCamera | null;
  /** The design the scene shows. Scenes that are not built from a design leave it out. */
  readonly design?: Design;
  /** Shows a design. Scenes that are not built from a design leave it out. */
  setDesign?(design: Design): void;
  /** The view the scene shows. Scenes that are not built from a design leave it out. */
  readonly view?: View;
  /** Shows a view: the tree's turn, the camera, lights out. Scenes that are not built from a design leave it out. */
  setView?(view: View): void;
  dispose(): void;
}
