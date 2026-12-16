// The types of tools/ui-pictures-lib.mjs, for the tests.
export interface PicturesCounted {
  all: number;
  waiting: number;
  inSight: number;
}
export interface PictureRead {
  classList: { contains(name: string): boolean };
  getClientRects(): { length: number };
}
export function picturesWaiting(doc?: { querySelectorAll(selector: string): Iterable<PictureRead> }): PicturesCounted;
