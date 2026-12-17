// Written by pipeline/rooms/pack_light.py: what the baked light sheets in public/world/rooms/ hold. Not edited by hand.
// The set small, which lies beside the first (livingLight.ts): 512 px a side, shrink 2, smooth 1.
/** The plan the sheets were baked from (lightKey in ./lightSheet.ts); the page reads them only when its plan has this key. */
export const LIVING_LIGHT_SMALL_KEY = "4.500,1.650|bookshelf left:2.690,2.700,0.400@1.345,1.350,0.200|hearth:1.390,2.700,0.520@3.385,1.350,0.260|firebox:0.910,0.770,0.040@3.355,0.495,0.540|hearth slab:1.470,0.100,0.380@3.435,0.050,0.710|mantel:1.610,0.150,0.220@3.375,1.335,0.630|bookshelf right:1.370,2.600,0.380@4.765,1.300,0.190|armchair:1.200,0.910,1.200@4.800,0.455,3.450|wood stack:0.500,0.300,0.350@2.500,0.150,1.095|fire tools:0.160,0.700,0.160@4.050,0.450,0.620|window:right:2.200,3.300,0.550,2.300|drape:right:1.740,2.240,0.015,2.500,0.015,0.040,0.200|drape:right:3.260,3.640,0.015,2.500,0.015,0.200,0.200|armchair as drawn:0.840,0.840,25.000,0.000,-0.047,0.085";
export const LIVING_LIGHT_SMALL_SIZE = 512;
/** Each layer's file and the light a full texel stands for: light = (texel squared) times range. */
export const LIVING_LIGHT_SMALL = {
  fire: { file: 'living-light-small-fire.png', range: 10.605214 },
  tree: { file: 'living-light-small-tree.png', range: 1.391989 },
  lamps: { file: 'living-light-small-lamps.png', range: 56.249660 },
  window: { file: 'living-light-small-window.png', range: 4.911757 },
} as const;
/** The tree's light come round the room (its layer as the sheet weighs it, less the light straight from the tree),
 * the mean on each drape's face. Measured by the pack from the bake's direct layer; no sheet holds it. */
export const LIVING_TREE_ROUND_SMALL = {
  'drape 1 face': 0.077729,
  'drape 2 face': 0.031388,
} as const;
