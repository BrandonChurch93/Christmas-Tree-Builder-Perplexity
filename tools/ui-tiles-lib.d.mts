// The types of tools/ui-tiles-lib.mjs, for the tests.
export const TILE_FILE: RegExp;
export function slug(words: string): string;
export function hash8(bytes: Uint8Array): string;
export function tileName(row: { design: string; finish: string; colour: string }, bytes: Uint8Array): string;
export function lookName(look: string, bytes: Uint8Array): string;
export function garlandName(garland: string, bytes: Uint8Array): string;
export function webpSize(bytes: Uint8Array): { width: number; height: number } | null;
export function checkList(
  rows: readonly { design: string; finish: string; colour: string; file: string; px: number; bytes: number }[],
  folder: string,
  looks?: readonly { look: string; file: string; width: number; height: number; bytes: number }[],
  garlands?: readonly { garland: string; file: string; px: number; bytes: number }[],
): { faults: string[]; rows: number; files: number; bytes: number };
export const TINT_SOLID: number;
export function tintBy(dots: ArrayLike<number>, over: ArrayLike<number>): number[] | null;
export function tintRule(hex: string, overHex: string, p: number, q: number): number[];
export function tintFit(rows: readonly { hex: string; by: readonly number[] }[], overHex: string): { p: number; q: number; miss: number; worst: number } | null;
export const RAMP_AT: number[];
export const RAMP_BAND: number;
export function rampStops(dots: ArrayLike<number>, top?: number): { at: number[]; colours: number[][] } | null;
export function rampRule(hex: string, a: readonly number[], b: readonly number[]): number[][];
export function rampFit(rows: readonly { hex: string; colours: readonly (readonly number[])[] }[]): { a: number[]; b: number[]; miss: number; worst: number } | null;
export const PART_FLOOR: number;
export const PART_UNDER: number;
export function dropSmallParts(cover: Float32Array, side: number, under: number, floor?: number): { parts: number; dropped: number; dots: number };
