// The under study (?study=under): one twig of the Fraser fir seen from a little under it, as the approved close
// picture M1 sees its twig, under this study's own lamp. Every value of it stands here. No other study, no lamp of
// the tree's views, of the spray or of the room, and no needle reads this file.
// What was read off M1 (references/approved/M1.jpg) by the picture:
//   the twig comes up from the lower left, toward the far side, to a node with a bud, and runs on to the right
//   across the picture, rising about 12 degrees; the needles are about a sixth of the picture's width long;
//   the brightest thing in the glass ball's mirror picture stands over the lens, so the lamp is on the lens's
//   side and above it, and it is broad (no hard shadow of a needle on the twig);
//   the steel hook's bright places read red over green 0.98 and blue over green 0.90 in linear light: the lamp's colour.
// The lights behind M1's twig, out of focus, are not drawn: the ground behind is the study scene's dark grey.
type Place = readonly [number, number, number];

export const UNDER_STUDY = {
  /**
   * The twig: each line one shoot alone, drawn as the tree draws a shoot (the forked growth's needles, paints and
   * stem). Where it starts (metres, the node at the origin), the way it points, its length. The first comes up to
   * the node from the lower left and from the lens's side, so its upper side is seen; the second runs on from the
   * node to the right over the lens, so its under side is seen.
   */
  twigs: [
    [-0.0514, -0.0571, 0.0856, 0.45, 0.5, -0.75, 0.115],
    [0, 0, 0, 0.978, 0.208, -0.1, 0.115],
  ] as readonly (readonly [number, number, number, number, number, number, number])[],
  /** The lens: 10 degrees under the place it looks at, 17 cm from it, M1's field and opening. */
  lens: { position: [0.0385, -0.0355, 0.167] as Place, target: [0.03, -0.006, 0] as Place, fov: 24, aperture: 0.002 },
  /**
   * The lamp: one broad light on the lens's side, 15 degrees over the level of the twig and a metre from it,
   * drawn as the four corners of a panel half a metre square, each with a quarter of the strength.
   */
  lamp: {
    at: [[-0.22, 0.494, 0.901], [0.28, 0.494, 0.901], [-0.22, 0.012, 1.031], [0.28, 0.012, 1.031]] as readonly Place[],
    colour: [3.72, 3.8, 3.42] as Place,
  },
  /** The little light from all round: from above and from below. */
  skyUp: [0.04, 0.04, 0.04] as Place,
  skyDown: [0.03, 0.03, 0.03] as Place,
} as const;
