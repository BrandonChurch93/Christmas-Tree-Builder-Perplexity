// Lens arithmetic shared by the film cameras, the app camera and the shot sheet (cut/SHOTS.md).
// Focal lengths are stated for a 36 mm wide sensor, the way a camera operator would say them.

export const SENSOR_WIDTH_MM = 36;

/** Vertical field of view in degrees for a focal length at a frame shape (width divided by height). */
export function verticalFovDeg(focalMm: number, aspect: number): number {
  const sensorHeight = SENSOR_WIDTH_MM / aspect;
  return (2 * Math.atan(sensorHeight / (2 * focalMm)) * 180) / Math.PI;
}

/** Horizontal field of view in degrees for a focal length. It does not depend on the frame shape. */
export function horizontalFovDeg(focalMm: number): number {
  return (2 * Math.atan(SENSOR_WIDTH_MM / (2 * focalMm)) * 180) / Math.PI;
}

/** The lens opening in millimetres for a focal length and an f-stop. The sampler spreads its lens points over it. */
export function apertureDiameterMm(focalMm: number, fStop: number): number {
  return focalMm / fStop;
}

/**
 * How much of a face of a mirror ball's own picture of the room one pixel of the frame sees in the middle of the
 * ball, as a share of the face's width: the lens `far` metres from the middle of a ball of this radius, with this
 * upright field of view in a frame this many pixels high. A ray one pixel aside meets the glass (far - radius)
 * times the pixel's angle aside; the glass's face turns by that over the radius, and the mirrored ray by twice
 * that and the pixel's own angle. A face is a right angle wide and is seen least finely in its middle, where its
 * width is 2 in the measure the small angle is in. One over the share is the number of pixels a face needs for one
 * of its squares to be no wider than a pixel of the frame.
 */
export function ownFaceShare(far: number, radius: number, fovDeg: number, heightPx: number): number {
  const pixel = (2 * Math.tan((fovDeg * Math.PI) / 360)) / heightPx;
  return (((2 * Math.max(far - radius, 0)) / radius + 1) * pixel) / 2;
}

// The film's focus blur, bounded (decision (784), point 3, of Dec 16). The sampler draws a frame's focus blur as so
// many copies of the scene, one from each of its points on the lens. A copy is sharp, so a blur many times wider
// than the copies stand apart is no blur: it is the scene drawn that many times over, as streaks, hatching and a
// lattice of dots (a 100 mm lens at f/2.8, 12 cm from the needles, throws a far bulb over a disc a quarter of the
// frame wide, and 32 copies of it stand 65 pixels apart at 1920). So a close shot's opening is bounded: neither a
// far point nor the shot's own subject is blurred by more than a share of the frame's width (a radius), and a frame
// of the final tier takes as many lens points as stand no further apart than LENS_APART (lensSamples), up to
// LENS_TAPS. The share is the shot's own in the cut (CutLens.blur, inside BLUR_LEAST to BLUR_MOST: decision (787),
// point 4); a shot the cut gives none keeps its lens's opening. The address's word `blur` puts one share over every
// shot instead, for a trial (0 takes the focus blur away), and `taps` beside it the most points.
let blurMost: number | null = null;

/** The least and the most share of the frame's width a shot's blur may be bounded to in the cut. */
export const BLUR_LEAST = 0.0167;
export const BLUR_MOST = 0.03;

/** How far apart a frame's lens points may stand in the picture, as a share of the frame's width: 3.5 pixels of 1920. */
export const LENS_APART = 3.5 / 1920;

/** The most lens points a frame takes, when the address names no `taps`: every bounded close shot takes them all. */
export const LENS_TAPS = 256;

/** Sets one bound over every shot's focus blur by hand, a share of the frame's width; null gives each shot its own again. */
export function setFilmBlur(share: number | null): void {
  blurMost = share !== null && Number.isFinite(share) && share >= 0 ? share : null;
}

/** The one bound over every shot's focus blur, a share of the frame's width (a radius); null when each shot has its own. */
export function filmBlur(): number | null {
  return blurMost;
}

/**
 * What an address says of the film's lens: `blur`, the bound as a share of the frame's width from 0 (no focus blur
 * at all) to 0.25, and `taps`, the most lens points a frame takes, a whole number from 1 to 1024 (LENS_TAPS when
 * left out). No `blur`, or one that is no such number: null and null.
 */
export function filmLensFromAddress(search: string): { blur: number | null; taps: number | null } {
  const words = new URLSearchParams(search);
  const said = words.get('blur');
  const blur = said === null || said.trim() === '' ? NaN : Number(said);
  if (!(Number.isFinite(blur) && blur >= 0 && blur <= 0.25)) return { blur: null, taps: null };
  const taps = Number(words.get('taps') ?? LENS_TAPS);
  return { blur, taps: Number.isInteger(taps) && taps >= 1 && taps <= 1024 ? taps : LENS_TAPS };
}

/**
 * The widest blur an opening makes of the two things a shot's blur is judged by, as a share of the frame's width
 * (a radius): a point far away, and the point `subject` metres from the lens (the shot's aim) while the focus is
 * elsewhere. `aperture` is the opening's radius in metres, `focus` the distance in focus, `fovDeg` the upright
 * field of view at the frame shape `aspect`.
 */
export function blurShare(aperture: number, focus: number, subject: number, fovDeg: number, aspect: number): number {
  const wide = 2 * aspect * Math.tan((fovDeg * Math.PI) / 360);
  const away = Math.max(1 / focus, subject > 0 ? Math.abs(1 / subject - 1 / focus) : 0);
  return (aperture * away) / wide;
}

/** The opening under the film's bound: the same opening where its blur is inside the bound or there is no bound. */
export function boundedAperture(aperture: number, focus: number, subject: number, fovDeg: number, aspect: number, most: number | null = blurMost): number {
  if (most === null || !(aperture > 0)) return aperture;
  const share = blurShare(aperture, focus, subject, fovDeg, aspect);
  return share > most ? (aperture * most) / share : aperture;
}

/**
 * The lens points a frame needs for its blur to be a blur: so many that on a disc `share` of the frame's width in
 * radius they stand no further apart than LENS_APART (pi times the square of the one over the other), and no more
 * than `taps`.
 */
export function lensSamples(share: number, taps: number): number {
  if (!(share > 0)) return 1;
  return Math.max(1, Math.min(taps, Math.ceil(Math.PI * (share / LENS_APART) ** 2 - 1e-9)));
}
