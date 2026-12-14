// The print: the photo of S20 as the approved Film Draft 02 shows it. The picture freezes, draws back onto a sheet
// of cream paper with a border, tilts a little and rises, and a gloss of light crosses it. The draft paints a copy
// of its picture on a flat canvas (references/drafts/film-draft-02/src/ui.js, `drawPhoto`); here the print is part of
// the scene, as the kit asks of a light effect (kit/03-METHOD.md): the paper and the dark ground it lies on are sheets
// standing in the plane of focus before the lens that took the photo, round the very frame that lens saw, and the
// camera that draws the film widens, rolls and shifts so that frame comes to lie where the draft puts the picture.
// Nothing is copied or painted: the picture in the print is the held scene itself, seen through the paper's window.
//
// Every measure and time is the draft's own number, in the draft's units (a frame 540 high, time in seconds since
// the photo), and tests/film-print.test.ts reads each against the draft's source. A STAND-IN: see the register.
import * as THREE from 'three';
import * as exact from '../core/exact';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-photo-print'] as const;

/** The draft's print, in the draft's own units: a frame 960 by 540, seconds since the photo. */
export const PRINT = {
  frame: { width: 960, height: 540 },
  /** The picture has drawn back onto its paper this long after the photo, in seconds. It eases out, by a cube. */
  settle: 0.45,
  /** The picture's size on the settled print, as a share of the frame. */
  scale: 0.84,
  /** The paper's border round the picture, and how much more paper lies under it. */
  border: 14,
  foot: 30,
  /** The print's middle rises this far above the frame's middle. */
  rise: 8,
  /** The print turns this far, in radians, its right side up. */
  tilt: 0.035,
  paper: '#F4ECDD',
  /** The ground the print lies on, as red, green and blue of 255. */
  ground: [11, 9, 7],
  gloss: {
    /** It starts this long after the photo and crosses in this long, in seconds. */
    from: 0.5,
    over: 1.1,
    /** Its middle travels from this far left of the print's middle to this far right of it. */
    travel: 760,
    /** The band leans this far, in radians, and is this wide to each side and this long to each end. */
    lean: 0.38,
    half: 130,
    reach: 900,
    /** Its strength at its brightest, half way across; it rises and falls as a half wave. */
    peak: 0.2,
    /** Across the band: where each step of the gradient lies, how much of the strength it has, and its colour. */
    stops: [0, 0.42, 0.5, 0.58, 1],
    shares: [0, 0.5, 1, 0.5, 0],
    edge: [255, 244, 224],
    core: [255, 250, 240],
  },
} as const;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

/** How far the picture has become a print, 0 to 1, `tau` seconds after the photo. */
export function printAmount(tau: number): number {
  return 1 - exact.pow(1 - clamp01(tau / PRINT.settle), 3);
}

/** A rectangle in the print's own measure: the draft's units from the picture's middle, x to the right, y down. */
export interface PrintRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface PrintShape {
  /** How far the picture has become a print, 0 to 1. */
  amount: number;
  /** The picture's size as a share of the frame. */
  scale: number;
  /** The turn in radians, the right side up. */
  tilt: number;
  /** How far the print's middle stands above the frame's middle, in the draft's units. */
  rise: number;
  picture: PrintRect;
  paper: PrintRect;
}

/**
 * The print `tau` seconds after the photo, on a frame of a shape (width over height). The draft's frame is 16:9; on
 * another shape the frame keeps the draft's height and takes the width its shape gives.
 */
export function printShape(tau: number, aspect: number): PrintShape {
  const k = printAmount(tau);
  const halfWidth = (PRINT.frame.height * aspect) / 2;
  const halfHeight = PRINT.frame.height / 2;
  const border = PRINT.border * k;
  return {
    amount: k,
    scale: lerp(1, PRINT.scale, k),
    tilt: PRINT.tilt * k,
    rise: PRINT.rise * k,
    picture: { left: -halfWidth, right: halfWidth, top: -halfHeight, bottom: halfHeight },
    paper: { left: -halfWidth - border, right: halfWidth + border, top: -halfHeight - border, bottom: halfHeight + border + PRINT.foot * k },
  };
}

/**
 * Where a point of the print lies in the frame as drawn: from the print's own measure (the draft's units from the
 * picture's middle, y down) to the draft's units from the frame's top left corner. The draft's own order: scaled,
 * turned, then moved to the frame's middle and up.
 */
export function printToFrame(shape: PrintShape, aspect: number, x: number, y: number): { x: number; y: number } {
  const c = exact.cos(shape.tilt);
  const s = exact.sin(shape.tilt);
  // A turn with the right side up, where y runs down.
  return {
    x: (PRINT.frame.height * aspect) / 2 + shape.scale * (x * c + y * s),
    y: PRINT.frame.height / 2 - shape.rise + shape.scale * (-x * s + y * c),
  };
}

/**
 * Where a place of the photo as it was taken lies in the frame as drawn, both as shares of the frame from its top
 * left corner. `placeInFilmFrame` (src/film/cameras.ts) speaks of the photo as taken; this carries it to the print.
 */
export function printPlace(tau: number, aspect: number, x: number, y: number): { x: number; y: number } {
  const width = PRINT.frame.height * aspect;
  const at = printToFrame(printShape(tau, aspect), aspect, (x - 0.5) * width, (y - 0.5) * PRINT.frame.height);
  return { x: at.x / width, y: at.y / PRINT.frame.height };
}

/** The lens that draws the print, from the lens that took the photo. */
export interface PrintLens {
  /** Vertical field of view in degrees: wider, so the photo's frame is smaller in it. */
  fov: number;
  /** The camera's roll about the way it looks, in radians, for three.js `rotateZ` after `lookAt`. */
  roll: number;
  /** The shift of the lens's picture in the frame (src/core/shift.ts). */
  shift: [number, number];
}

/**
 * The lens that sees the photo's frame where the print puts it: the taking lens stays where it stands and looks where
 * it looked; its field widens by the print's scale, it rolls by the print's tilt, and its picture is shifted so the
 * point it looks straight at lies where the print puts that point of the photo.
 */
export function printLens(tau: number, aspect: number, taken: { fov: number; shift: readonly [number, number] }): PrintLens {
  const shape = printShape(tau, aspect);
  const fov = (2 * exact.atan(exact.tan((taken.fov * Math.PI) / 360) / shape.scale) * 180) / Math.PI;
  // The point the taking lens looks straight at stands at 0.5 + shift in the photo.
  const at = printPlace(tau, aspect, 0.5 + taken.shift[0], 0.5 + taken.shift[1]);
  // The picture turns with its right side up when the camera rolls the other way.
  return { fov, roll: -shape.tilt, shift: [at.x - 0.5, at.y - 0.5] };
}

/** The gloss `tau` seconds after the photo: how far across it is (0 to 1) and how strong; null before and after. */
export function printGloss(tau: number): { across: number; strength: number } | null {
  const G = PRINT.gloss;
  const u = clamp01((tau - G.from) / G.over);
  if (!(u > 0 && u < 1)) return null;
  return { across: u, strength: G.peak * exact.sin(Math.PI * u) };
}

/** A corner of a piece of the gloss: where it is in the print's own measure, and how much light it adds there. */
export interface GlossCorner {
  x: number;
  y: number;
  /** Red, green and blue of 255, each already times the strength there: what is added to the picture. */
  light: [number, number, number];
}

/**
 * The gloss as it lies on the print: the leaning band cut to the paper, in the print's own measure. The band is four
 * strips between the gradient's five steps; each is cut to the paper's rectangle, and each corner carries the light
 * the gradient gives where it stands. Empty when the gloss is not on the print.
 */
export function printGlossPieces(tau: number, aspect: number): GlossCorner[][] {
  const gloss = printGloss(tau);
  if (!gloss) return [];
  const G = PRINT.gloss;
  const paper = printShape(tau, aspect).paper;
  // The travel is the draft's on its own frame, and as much of another frame's width as that is of the draft's.
  const reach = (G.travel * PRINT.frame.height * aspect) / PRINT.frame.width;
  const middle = lerp(-reach, reach, gloss.across);
  const c = exact.cos(G.lean);
  const s = exact.sin(G.lean);
  /** Across the band, from its middle line, and along it: to the print's own measure. A lean where y runs down. */
  const place = (across: number, along: number): { x: number; y: number } => ({ x: middle + across * c - along * s, y: across * s + along * c });
  const lightAt = (step: number): [number, number, number] => {
    const colour = G.stops[step] === 0.5 ? G.core : G.edge;
    const a = gloss.strength * G.shares[step]!;
    return [colour[0] * a, colour[1] * a, colour[2] * a];
  };
  const pieces: GlossCorner[][] = [];
  for (let i = 0; i + 1 < G.stops.length; i += 1) {
    const from = lerp(-G.half, G.half, G.stops[i]!);
    const to = lerp(-G.half, G.half, G.stops[i + 1]!);
    const a = lightAt(i);
    const b = lightAt(i + 1);
    const corner = (across: number, along: number): GlossCorner => ({ ...place(across, along), light: across === from ? a : b });
    let piece: GlossCorner[] = [corner(from, -G.reach), corner(to, -G.reach), corner(to, G.reach), corner(from, G.reach)];
    // Cut to the paper, one side at a time. A corner made by a cut takes the light of its place on the cut edge.
    const sides: ((p: GlossCorner) => number)[] = [(p) => p.x - paper.left, (p) => paper.right - p.x, (p) => p.y - paper.top, (p) => paper.bottom - p.y];
    for (const inside of sides) {
      const kept: GlossCorner[] = [];
      for (let j = 0; j < piece.length; j += 1) {
        const p = piece[j]!;
        const q = piece[(j + 1) % piece.length]!;
        const dp = inside(p);
        const dq = inside(q);
        if (dp >= 0) kept.push(p);
        if ((dp >= 0) !== (dq >= 0)) {
          const t = dp / (dp - dq);
          kept.push({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), light: [lerp(p.light[0], q.light[0], t), lerp(p.light[1], q.light[1], t), lerp(p.light[2], q.light[2], t)] });
        }
      }
      piece = kept;
      if (piece.length < 3) break;
    }
    if (piece.length >= 3) pieces.push(piece);
  }
  return pieces;
}

export interface PhotoPrint {
  /** The print's sheets: the ground, the paper and the gloss. */
  group: THREE.Group;
  /**
   * Stands the print before the camera that took the photo, `ahead` metres from the lens (the plane of focus), as it
   * is `tau` seconds after the photo. The camera is as it took the photo: placed and aimed, not yet rolled. `aspect`
   * is the shape of the frame drawn (width over height) and `shift` the taking lens's. Returns the lens that draws
   * the print; the scene gives it to its camera.
   */
  place(camera: THREE.PerspectiveCamera, aspect: number, ahead: number, shift: readonly [number, number], tau: number): PrintLens;
  dispose(): void;
}

/** The ground reaches this far beyond the picture, in the draft's units: past any frame the print's lens can see. */
const GROUND_REACH = 6000;
/**
 * The blend of the gloss's sheet, with the material's `blending` at CustomBlending: the picture's colour gains the
 * gloss's light times the sheet's alpha, as the library's adding blend gives it, and the picture's alpha gains
 * nothing and stays what it was, so a mark kept in the alpha stands under the band while it crosses. The same five
 * factors as the flash's sheet (FLASH_BLEND, src/scenes/blockout.ts, row 136), written here because the scene reads
 * this file and this file does not read the scene; tests/film-print.test.ts holds the two equal.
 */
export const GLOSS_BLEND = {
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

/** The most triangles the gloss can need: four strips, each a piece of at most eight corners. */
const GLOSS_TRIANGLES = 4 * 6;

/** Four bars round a window: all that lies inside `outer` and outside `inner`, as two triangles each, y up. */
function barsInto(into: Float32Array, outer: PrintRect, inner: PrintRect): void {
  const bars: PrintRect[] = [
    { left: outer.left, right: outer.right, top: outer.top, bottom: inner.top },
    { left: outer.left, right: outer.right, top: inner.bottom, bottom: outer.bottom },
    { left: outer.left, right: inner.left, top: inner.top, bottom: inner.bottom },
    { left: inner.right, right: outer.right, top: inner.top, bottom: inner.bottom },
  ];
  let n = 0;
  const put = (x: number, y: number): void => { into[n] = x; into[n + 1] = -y; into[n + 2] = 0; n += 3; };
  for (const b of bars) {
    put(b.left, b.bottom); put(b.right, b.bottom); put(b.right, b.top);
    put(b.left, b.bottom); put(b.right, b.top); put(b.left, b.top);
  }
}

export function buildPhotoPrint(): PhotoPrint {
  const sheet = (name: string, order: number, material: THREE.MeshBasicMaterial, corners: number): THREE.Mesh => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners * 3), 3));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    return mesh;
  };
  // Drawn over everything of the scene and under the end card (998) and the dip and the flash (999). The sheets are
  // of one kind with those two, so the order among them is theirs to keep: drawn last, the ground first.
  const flat = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
  const groundMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, ...flat });
  const paperMaterial = new THREE.MeshBasicMaterial({ color: PRINT.paper, ...flat });
  const glossMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, blending: THREE.CustomBlending, ...GLOSS_BLEND, ...flat });
  const ground = sheet('the ground under the print (stand-in)', 990, groundMaterial, 24);
  const paper = sheet('the paper of the print (stand-in)', 991, paperMaterial, 24);
  const gloss = sheet('the gloss on the print (stand-in)', 992, glossMaterial, GLOSS_TRIANGLES * 3);
  gloss.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GLOSS_TRIANGLES * 9), 3));
  const group = new THREE.Group();
  group.name = 'the print (stand-in)';
  group.userData = { standIn: true, part: 'print' };
  group.add(ground, paper, gloss);
  const ahead3 = new THREE.Vector3();
  const right3 = new THREE.Vector3();
  const up3 = new THREE.Vector3();
  const tint = new THREE.Color();
  return {
    group,
    place(camera, aspect, ahead, shift, tau) {
      const shape = printShape(tau, aspect);
      // One of the draft's units in metres, in the plane the print stands in: the taking lens's frame is 540 high.
      const unit = (2 * ahead * exact.tan((camera.fov * Math.PI) / 360)) / PRINT.frame.height;
      // The photo's middle in that plane. The point the lens looks straight at stands at 0.5 + shift in the photo, so
      // the middle lies that far the other way: left of it by the shift across, above it by the shift down.
      camera.updateMatrixWorld(true);
      camera.getWorldDirection(ahead3);
      right3.setFromMatrixColumn(camera.matrixWorld, 0);
      up3.setFromMatrixColumn(camera.matrixWorld, 1);
      group.position.copy(camera.position).addScaledVector(ahead3, ahead)
        .addScaledVector(right3, -shift[0] * PRINT.frame.height * aspect * unit)
        .addScaledVector(up3, shift[1] * PRINT.frame.height * unit);
      group.quaternion.copy(camera.quaternion);
      group.scale.set(unit, unit, unit);

      const far: PrintRect = { left: -GROUND_REACH, right: GROUND_REACH, top: -GROUND_REACH, bottom: GROUND_REACH };
      const groundAt = ground.geometry.getAttribute('position') as THREE.BufferAttribute;
      barsInto(groundAt.array as Float32Array, far, shape.picture);
      groundAt.needsUpdate = true;
      // The draft lays the ground over a black frame as strongly as the print has formed: its colour times that.
      groundMaterial.color.setRGB((PRINT.ground[0] * shape.amount) / 255, (PRINT.ground[1] * shape.amount) / 255, (PRINT.ground[2] * shape.amount) / 255, THREE.SRGBColorSpace);
      const paperAt = paper.geometry.getAttribute('position') as THREE.BufferAttribute;
      barsInto(paperAt.array as Float32Array, shape.paper, shape.picture);
      paperAt.needsUpdate = true;

      const pieces = printGlossPieces(tau, aspect);
      const glossAt = gloss.geometry.getAttribute('position') as THREE.BufferAttribute;
      const glossLight = gloss.geometry.getAttribute('color') as THREE.BufferAttribute;
      let n = 0;
      const put = (p: GlossCorner): void => {
        // The draft adds its values to the finished picture. Here the light is added in the scene, before the film's
        // finish: as much light as shows the draft's value on a black ground. On a lit part of the picture it adds
        // less than the draft does.
        tint.setRGB(p.light[0] / 255, p.light[1] / 255, p.light[2] / 255, THREE.SRGBColorSpace);
        glossAt.setXYZ(n, p.x, -p.y, 0);
        glossLight.setXYZ(n, tint.r, tint.g, tint.b);
        n += 1;
      };
      for (const piece of pieces) for (let j = 1; j + 1 < piece.length; j += 1) { put(piece[0]!); put(piece[j]!); put(piece[j + 1]!); }
      gloss.geometry.setDrawRange(0, n);
      gloss.visible = n > 0;
      glossAt.needsUpdate = true;
      glossLight.needsUpdate = true;
      return printLens(tau, aspect, { fov: camera.fov, shift });
    },
    dispose() {
      for (const mesh of [ground, paper, gloss]) mesh.geometry.dispose();
      groundMaterial.dispose();
      paperMaterial.dispose();
      glossMaterial.dispose();
    },
  };
}
