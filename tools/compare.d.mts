// The parts of tools/compare.mjs a test reads (kit/REQUESTS.md row 84).
export interface CompareView { id: string; key?: string; size?: [number, number]; note?: string; asked?: boolean }
export interface CompareSize { width: number; height: number }
export interface CompareBox extends CompareSize { x: number; y: number }
export interface CompareLayout extends CompareSize { head: number; foot: number; nameSize: number; underSize: number; under: number; approved: CompareBox; ours: CompareBox }
export interface CompareRow { key: string; there: boolean; file?: string; said?: string; why?: string }
export interface CompareTool {
  command: string;
  file: string;
  views: () => Promise<CompareView[]>;
  ask: (asked: { ids: string[]; tier: string; scale: number; dir: string; look: string | null }) => string[];
  picture: (dir: string, id: string) => string;
  size: string | null;
}
export const FORMAT: string;
export const TIER: string;
export const UNIT_TOOLS: Record<string, CompareTool>;
export function pickView(views: CompareView[], key: string): CompareView | null;
export function fitInside(size: [number, number], format: CompareSize): CompareSize & { scale: number };
export function atFormat(drawn: CompareSize, format: CompareSize): boolean;
export function pairLayout(ours: CompareSize, approved: CompareSize): CompareLayout;
export function whenSaid(date: string | number | Date | null): string;
export function pairWords(pair: {
  key: string;
  approved: { commit: string | null; date: string | null };
  view: CompareView;
  tool: { command: string };
  drawn: CompareSize & { tier: string; look?: string | null; at: string; revision?: { hash: string | null; changedSince?: boolean } };
}): { approvedName: string; approvedUnder: string; oursName: string; oursUnder: string };
export function compareVerdict(unit: string, rows: CompareRow[]): { lines: string[]; summary: string; exit: 0 | 1 };
export function runCompare(args: string[]): Promise<number>;
