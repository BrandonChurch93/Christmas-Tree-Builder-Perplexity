// The end card's title: the words of `film.endTitle` on a clear sheet that stands square before the lens in the plane
// of focus, so the title is the sharp thing and the room behind it is blur (cut/SHOTS.md, S21). STAND-IN: plain
// letters in the page's own type; the real card comes with the look.
import * as exact from '../core/exact';
import * as THREE from 'three';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-end-card'] as const;

/** The title is this wide, as a share of the frame's width, and its sheet is this many times as wide as it is tall. */
export const CARD_WIDTH = 0.6;
export const CARD_SHAPE = 6;

export interface EndCard {
  mesh: THREE.Mesh;
  /** Stands the title before a camera, `ahead` metres from the lens, as landed as `shown` says (0 to 1). */
  place(camera: THREE.PerspectiveCamera, ahead: number, shown: number): void;
  dispose(): void;
}

/** The size of the title's sheet in metres, `ahead` metres before a lens of a field of view and a frame shape. */
export function cardSize(fovDeg: number, aspect: number, ahead: number): { width: number; height: number } {
  const width = 2 * ahead * exact.tan((fovDeg * Math.PI) / 360) * aspect * CARD_WIDTH;
  return { width, height: width / CARD_SHAPE };
}

export function buildEndCard(title: string): EndCard {
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  // The letters are drawn where there is a page to draw them on. Without one (a test) the sheet stays plain.
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1536;
    canvas.height = canvas.width / CARD_SHAPE;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff6e6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let size = canvas.height * 0.62;
      ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
      const wide = ctx.measureText(title).width;
      if (wide > canvas.width * 0.94) { size *= (canvas.width * 0.94) / wide; ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`; }
      ctx.fillText(title, canvas.width / 2, canvas.height / 2);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      material.map = map;
    }
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'the end title (stand-in)';
  mesh.userData = { standIn: true, part: 'title', title };
  mesh.renderOrder = 998;
  mesh.frustumCulled = false;
  const ahead3 = new THREE.Vector3();
  return {
    mesh,
    place(camera, ahead, shown) {
      const { width, height } = cardSize(camera.fov, camera.aspect, ahead);
      camera.getWorldDirection(ahead3);
      mesh.position.copy(camera.position).addScaledVector(ahead3, ahead);
      mesh.quaternion.copy(camera.quaternion);
      mesh.scale.set(width, height, 1);
      material.opacity = Math.min(1, Math.max(0, shown));
    },
    dispose() {
      material.map?.dispose();
      material.dispose();
      mesh.geometry.dispose();
    },
  };
}
