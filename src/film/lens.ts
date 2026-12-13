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
