// The parts of tools/ui-pass-route.mjs a test reads (kit/REQUESTS.md row 85).
export interface PassControl { within: 'rail' | 'panel' | 'tag' | 'page'; role: 'button' | 'switch' | 'slider'; name: string; exact?: boolean; group?: string; pick?: 'last' }
export interface PassExpect { path: string; is?: unknown; by?: number; more?: boolean; flips?: boolean; changes?: boolean }
export interface PassStep {
  id: string;
  part: string;
  says: string;
  kind: 'open' | 'press' | 'slider' | 'hang' | 'move' | 'copy' | 'remove' | 'save' | 'link' | 'fresh';
  control?: PassControl;
  expect?: PassExpect[];
  at?: number;
  hold: number;
  keeps: boolean;
}
export interface PassSize { name: string; screen: string; width: number; height: number; touch: boolean; level: 'high' | 'medium' | 'low' }
export interface PassRecorded { id: string; part: string; says: string; frame: number; frames: number; verdict: 'took' | 'did not take' | 'not built'; said?: string }
export const PARTS: string[];
export const HOLD: Record<string, number>;
export const AMOUNT_AT: number;
export function sizesOf(screens: Record<string, unknown>): Record<'desktop' | 'phone' | 'tablet', PassSize>;
export function othersThen<T>(list: readonly T[], first: T): T[];
export function routeFor(cat: unknown, copy: unknown): PassStep[];
export function valueAt(object: unknown, path: string): unknown;
export function judge(expect: PassExpect[], before: unknown, after: unknown): { took: boolean; said: string };
export function framesOf(seconds: number, fps: number): number;
export function clockAt(frame: number, fps: number): number;
export function planOf(steps: PassStep[], fps: number): { id: string; part: string; frames: number; more: boolean }[];
export function passVerdict(route: PassStep[], recorded: PassRecorded[]): { whole: boolean; summary: string; exit: 0 | 1 | 2 };
export function stepsMd(head: string[], recorded: PassRecorded[]): string;
