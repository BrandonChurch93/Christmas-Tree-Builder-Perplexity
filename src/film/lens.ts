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
