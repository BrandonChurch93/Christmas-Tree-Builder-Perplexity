// The end card (cut/SHOTS.md, S21), as the approved Film Draft 02 has it: a dark card that fills the frame, a small
// spaced line in gold, the title thin in the product's display face, a short gold rule, and one line under it.
// Every measure and colour below is the draft's own, read off its source (references/drafts/film-draft-02/src/ui.js,
// drawCard), in the draft's units: a frame 960 wide and 540 tall. The words are handed in (src/film/cut.ts,
// endCardWords); none is written here. The card stands square before the lens in the plane of focus.
// STAND-IN for what the look still owes the card: the soft lights that drift behind the title and the glint that runs
// through the words (the Light line of S21) are not drawn, and the rule does not draw itself in.
import * as exact from '../core/exact';
import * as THREE from 'three';
import type { CardWords } from '../film/cut';
import { DISPLAY_FALLBACK, DISPLAY_FAMILY, UI_FAMILY, fontOf } from '../ui/fonts';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-end-card'] as const;

/** The card is this wide as a share of the frame's width, and as tall as the frame: it fills it. */
export const CARD_WIDTH = 1;

/** The draft's card, in the draft's units. `y` is the line the letters stand on, from the top of the frame. */
export const CARD = {
  frame: { width: 960, height: 540 },
  ground: '#0B0907',
  ink: '#F4ECDD',
  gold: '#D9AE6A',
  /**
   * The warm glow behind the words: round, from `from` to `to` out from `at`, in the gold. The draft lets it swell
   * between 0.70 and 1.00 of a strength of 0.2 with the Fade; the card holds the middle of that swell, 0.85.
   */
  glow: { at: { x: 480, y: 280 }, from: 10, to: 440, strength: 0.2 * 0.85 },
  kicker: { y: 214, size: 9.5, spacing: 4.5, weight: 500 },
  title: { y: 290, size: 66, weight: 400 },
  rule: { y: 316, width: 60, thick: 1.5 },
  subLine: { y: 348, size: 13, weight: 400, ink: 0.82 },
} as const;

/** The longer side of the card's picture in points: as fine as the title was drawn before (1536 points over 0.6 of the frame). */
export const CARD_POINTS = 2560;

const UI_FALLBACK = 'system-ui, sans-serif';

export interface EndCard {
  mesh: THREE.Mesh;
  /** Stands the card before a camera, `ahead` metres from the lens, as landed as `shown` says (0 to 1). */
  place(camera: THREE.PerspectiveCamera, ahead: number, shown: number): void;
  dispose(): void;
}

/** The size of the card in metres, `ahead` metres before a lens of a field of view and a frame shape: the whole frame. */
export function cardSize(fovDeg: number, aspect: number, ahead: number): { width: number; height: number } {
  const width = 2 * ahead * exact.tan((fovDeg * Math.PI) / 360) * aspect * CARD_WIDTH;
  return { width, height: width / aspect };
}

/**
 * Where the draft's card lies on a picture of another size: its measures grow by one number, the lesser of the two
 * the frame allows, and its middle stays the picture's middle. On a frame of the draft's own shape it fills it; on any
 * other the ground and the glow go on to the edges and the words keep their shape.
 */
export function cardLayout(width: number, height: number): { scale: number; x(draftX: number): number; y(draftY: number): number } {
  const scale = Math.min(width / CARD.frame.width, height / CARD.frame.height);
  return {
    scale,
    x: (draftX) => width / 2 + (draftX - CARD.frame.width / 2) * scale,
    y: (draftY) => height / 2 + (draftY - CARD.frame.height / 2) * scale,
  };
}

/** Draws the card on a canvas of a frame's shape. The letters are in the faces the page has loaded (src/ui/fonts.ts). */
function drawCard(canvas: HTMLCanvasElement, words: CardWords): void {
  // Drawn in the page's own memory, not on the graphics card: letters drawn there came out a shade apart at four
  // points of the title between two fresh loads of the same frame, and a film frame is the same picture on every run.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const { width, height } = canvas;
  const at = cardLayout(width, height);
  const s = at.scale;
  ctx.globalAlpha = 1;
  ctx.fillStyle = CARD.ground;
  ctx.fillRect(0, 0, width, height);
  const g = CARD.glow;
  // The gold as the three numbers its name spells, so the glow can be drawn at a strength.
  const hex = Number.parseInt(CARD.gold.slice(1), 16);
  const rgb = `${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255}`;
  const glow = ctx.createRadialGradient(at.x(g.at.x), at.y(g.at.y), g.from * s, at.x(g.at.x), at.y(g.at.y), g.to * s);
  glow.addColorStop(0, `rgba(${rgb},${g.strength})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  // The small line over the title: the project's name in capitals, spaced wide, in gold.
  ctx.font = `${fontOf({ family: UI_FAMILY, weight: CARD.kicker.weight }, CARD.kicker.size * s)}, ${UI_FALLBACK}`;
  spaced.letterSpacing = `${CARD.kicker.spacing * s}px`;
  ctx.fillStyle = CARD.gold;
  ctx.fillText(words.kicker.toUpperCase(), at.x(CARD.frame.width / 2), at.y(CARD.kicker.y));
  spaced.letterSpacing = '0px';
  // The title, thin, in the display face.
  ctx.font = `${fontOf({ family: DISPLAY_FAMILY, weight: CARD.title.weight }, CARD.title.size * s)}, ${DISPLAY_FALLBACK}`;
  ctx.fillStyle = CARD.ink;
  ctx.fillText(words.title, at.x(CARD.frame.width / 2), at.y(CARD.title.y));
  // The rule.
  ctx.fillStyle = CARD.gold;
  ctx.fillRect(at.x(CARD.frame.width / 2 - CARD.rule.width / 2), at.y(CARD.rule.y), CARD.rule.width * s, CARD.rule.thick * s);
  // The line under it.
  if (words.subLine) {
    ctx.font = `${fontOf({ family: UI_FAMILY, weight: CARD.subLine.weight }, CARD.subLine.size * s)}, ${UI_FALLBACK}`;
    ctx.fillStyle = CARD.ink;
    ctx.globalAlpha = CARD.subLine.ink;
    ctx.fillText(words.subLine, at.x(CARD.frame.width / 2), at.y(CARD.subLine.y));
    ctx.globalAlpha = 1;
  }
}

export function buildEndCard(words: CardWords): EndCard {
  // Without a page to draw letters on (a test) the card is its plain dark ground.
  const material = new THREE.MeshBasicMaterial({ color: typeof document === 'undefined' ? CARD.ground : 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'the end card (stand-in)';
  mesh.userData = { standIn: true, part: 'title', title: words.title, kicker: words.kicker, subLine: words.subLine };
  mesh.renderOrder = 998;
  mesh.frustumCulled = false;
  const ahead3 = new THREE.Vector3();
  // The shape of the frame the card's picture was drawn for, as width over height times a thousand, whole.
  let drawnFor = 0;
  const drawFor = (aspect: number): void => {
    const shape = Math.round(aspect * 1000);
    if (shape === drawnFor || typeof document === 'undefined' || !(aspect > 0)) return;
    drawnFor = shape;
    const canvas = document.createElement('canvas');
    canvas.width = aspect >= 1 ? CARD_POINTS : Math.max(1, Math.round(CARD_POINTS * aspect));
    canvas.height = aspect >= 1 ? Math.max(1, Math.round(CARD_POINTS / aspect)) : CARD_POINTS;
    drawCard(canvas, words);
    material.map?.dispose();
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    material.map = map;
    material.needsUpdate = true;
  };
  return {
    mesh,
    place(camera, ahead, shown) {
      drawFor(camera.aspect);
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
