// The types of tools/ui-tiles-lib.mjs, for the tests.
export const TILE_FILE: RegExp;
export function slug(words: string): string;
export function hash8(bytes: Uint8Array): string;
export function tileName(row: { design: string; finish: string; colour: string }, bytes: Uint8Array): string;
export function lookName(look: string, bytes: Uint8Array): string;
export function webpSize(bytes: Uint8Array): { width: number; height: number } | null;
export function checkList(
  rows: readonly { design: string; finish: string; colour: string; file: string; px: number; bytes: number }[],
  folder: string,
  looks?: readonly { look: string; file: string; width: number; height: number; bytes: number }[],
): { faults: string[]; rows: number; files: number; bytes: number };
