// Written by pipeline/rooms/pack_light.py: what the baked light sheets in public/world/rooms/ hold. Not edited by hand.
/** The plan the sheets were baked from (lightKey in ./lightSheet.ts); the page reads them only when its plan has this key. */
export const LIVING_LIGHT_KEY = "3.550,1.200|bookshelf left:0.900,2.500,0.400@0.450,1.250,0.200|hearth:1.500,2.700,0.500@1.650,1.350,0.250|firebox:0.750,0.650,0.040@1.650,0.500,0.520|hearth slab:1.800,0.160,0.550@1.650,0.080,0.775|mantel:1.600,0.100,0.220@1.650,1.380,0.610|bookshelf right:0.450,2.500,0.380@2.625,1.250,0.190|armchair:0.950,0.850,0.900@4.975,0.425,2.150|window:back:4.350,5.300,0.800,2.300";
export const LIVING_LIGHT_SIZE = 512;
/** Each layer's file and the light a full texel stands for: light = (texel squared) times range. */
export const LIVING_LIGHT = {
  fire: { file: 'living-light-fire.png', range: 27.674633 },
  tree: { file: 'living-light-tree.png', range: 2.760052 },
  lamps: { file: 'living-light-lamps.png', range: 55.734146 },
  window: { file: 'living-light-window.png', range: 1.117326 },
} as const;
