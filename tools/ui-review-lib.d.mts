export const WHOLE_WORD: string;
export const NEEDS_WHOLE: string;
export function wordsLost(search: string, sayings: Record<string, string | null>): string[];
export function wordNotKept(lost: string[]): string;
export function keptWords(
  cap: { page: { evaluate: (read: () => string) => Promise<string> }; close: () => Promise<void> },
  sayings: Record<string, string | null>,
  stop?: (line: string) => void,
): Promise<void>;
export function wholeQuery(query?: string): string;
export const PLAIN_WORD: string;
export function plainQuery(query?: string): string;
export const STEADY_FRAMES: number;
export const STEADY_DEG: number;
export function steadyAt(turns: readonly number[], asked: number, within: number): number;
export function steadyFailed(asked: number, read: number, frames: number, doing: string): string;
export function pressSaid(at: number, got: { x: number; y: number; by: number } | null): string;
export function unitsPressedOn(from: string, to: string): boolean;
export function unitsPressedOff(start: string, back: string): { ok: boolean; written: string };
export interface BuildKind {
  controls: boolean;
  list: boolean;
  kind: 'review' | 'release' | 'mixed';
}
export function buildKind(js: string): BuildKind;
export function buildWords(kind: BuildKind): string;
export interface OpenedPage {
  page: { evaluate<T>(run: () => T): Promise<T> };
  close(): Promise<void>;
}
export function openWhole<O extends { query?: string; mode?: string }, C extends OpenedPage>(
  open: (options: O) => Promise<C>,
  options?: { whole?: boolean; stop?: (line: string) => void },
): (options?: O) => Promise<C>;
export interface RoomCountHeard { t: number; done?: unknown; of?: unknown }
export function roomCountAt(counts: readonly RoomCountHeard[] | null | undefined, t: number): { done: number; of: number } | null;
export function roomMost(counts: readonly RoomCountHeard[] | null | undefined, t: number, marks: { faces: number; light: number }): number;
export function numberPastRoom(n: number, t: number, counts: readonly RoomCountHeard[] | null | undefined, marks: { faces: number; light: number }, lightIn: number): string | null;
export interface FilmStateRead { shot: string; step: unknown; picked: { id: string | null } | null }
export interface FilmPick { frame: number; kind: 'takes' | 'first'; shot: string; card: string; left: string | null }
export function filmPickFrame(stateAt: (frame: number) => FilmStateRead | null, frames: number): FilmPick | null;
