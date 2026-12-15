export const WHOLE_WORD: string;
export const NEEDS_WHOLE: string;
export function wholeQuery(query?: string): string;
export const PLAIN_WORD: string;
export function plainQuery(query?: string): string;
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
