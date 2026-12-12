// Types for tools/lib/pictures.mjs, so the tests can import it.
export interface Picture { width: number; height: number; data: Uint8Array }
export interface Compared {
  verdict: 'exact' | 'dither' | 'differ';
  pixels: number | null;
  of: number | null;
  largest: number | null;
  rows: [number, number] | null;
  sizes?: [string, string];
}
export const DITHER_MOST_LEVEL: number;
export const DITHER_MOST_SHARE: number;
export function comparePictures(a: Picture, b: Picture): Compared;
export function decodePng(file: Buffer): Picture;
