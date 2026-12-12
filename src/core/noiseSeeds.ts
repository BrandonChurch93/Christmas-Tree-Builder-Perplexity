/**
 * The noise of the finished picture: which fields of noise a frame draws its grain and its dither from.
 * Every frame has fields of its own, so no frame shares a field with the frame before or after it, and the
 * loop's last frame does not differ from the others in that.
 */

/** How many fields of noise one frame takes: two for the grain, two for the dither. */
export const NOISE_FIELDS_PER_FRAME = 4;

/** The seeds of a frame's fields: the grain takes the first two, the dither the last two. */
export function frameNoiseSeeds(frame: number): readonly [number, number, number, number] {
  const first = frame * NOISE_FIELDS_PER_FRAME + 1;
  return [first, first + 1, first + 2, first + 3];
}

/** The same rule written for the shader: the seed of a frame's field (1 to 4), the frame held in the unsigned f. */
export function noiseSeedGlsl(field: 1 | 2 | 3 | 4): string {
  return `f * ${NOISE_FIELDS_PER_FRAME}u + ${field}u`;
}
