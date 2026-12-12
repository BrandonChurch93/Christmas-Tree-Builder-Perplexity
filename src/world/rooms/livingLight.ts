// Written by pipeline/rooms/pack_light.py: what the baked light sheets in public/world/rooms/ hold. Not edited by hand.
/** The plan the sheets were baked from (lightKey in ./lightSheet.ts); the page reads them only when its plan has this key. */
export const LIVING_LIGHT_KEY = "4.500,1.650|bookshelf left:2.740,2.700,0.400@1.370,1.350,0.200|hearth:1.760,2.700,0.520@3.620,1.350,0.260|firebox:1.200,0.660,0.040@3.620,0.550,0.540|hearth slab:1.780,0.210,0.380@3.510,0.105,0.710|mantel:1.840,0.150,0.220@3.620,1.335,0.630|bookshelf right:0.950,2.600,0.380@4.975,1.300,0.190|armchair:1.200,0.800,1.200@4.800,0.400,3.450|wood stack:0.500,0.300,0.350@2.700,0.150,1.095|fire tools:0.160,0.700,0.160@4.280,0.560,0.620|window:right:2.200,3.300,0.550,2.300|drape:right:1.740,2.240,0.015,2.500,0.015,0.040,0.200|drape:right:3.260,3.640,0.015,2.500,0.015,0.200,0.200";
export const LIVING_LIGHT_SIZE = 512;
/** Each layer's file and the light a full texel stands for: light = (texel squared) times range. */
export const LIVING_LIGHT = {
  fire: { file: 'living-light-fire.png', range: 26.157497 },
  tree: { file: 'living-light-tree.png', range: 1.418321 },
  lamps: { file: 'living-light-lamps.png', range: 55.100380 },
  window: { file: 'living-light-window.png', range: 4.712507 },
} as const;
