export interface LiveSize { name: string; width: number; height: number }
export interface LiveTheme { id: string; name: string; species: string; heightFt: number; room: string; ornaments: number; lights: number }
export interface LiveDesign { species: string; heightFt: number; room: string; ornaments: number; lights: number }
export interface LiveExpected {
  first: LiveTheme;
  pressed: LiveTheme;
  dressed: { first: LiveDesign; pressed: LiveDesign };
  sizes: (LiveSize & { layout: string; sheet: string; remPx: number })[];
}
export const SIZE_KEYS: readonly (readonly [string, string])[];
export function sizesOf(config: unknown): LiveSize[];
export function themesToCheck(config: unknown): { first: LiveTheme; pressed: LiveTheme };
export function expectedAtSizes(config: unknown, rules: { pickLayout: (width: number, height: number) => { layout: string; size: string; remPx: number }; themeDesign: (...args: never[]) => unknown }): LiveExpected;
export function showsTheme(said: LiveDesign | null | undefined, theme: LiveDesign): boolean;
export function inWords(d: LiveDesign | null | undefined): string;
export function withoutAddresses(text: unknown): string;
