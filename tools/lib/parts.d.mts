// Types for tools/lib/parts.mjs, so the tests can import it.
export interface RegisterGroup { id: string; name: string; unit: string; method?: string }
export interface RegisterPart {
  id: string;
  name: string;
  group: string;
  unit: string;
  state: string;
  files: string[];
  standInHash: string | null;
  note?: string;
  tried?: string;
}
export interface Register { about?: string; groups: RegisterGroup[]; parts: RegisterPart[] }
export interface KitRow { name: string; unit: string; method: string }
export interface Flags { ids: string[]; unreadable: boolean }
export interface CheckIo {
  exists(path: string): boolean;
  read(path: string): string;
  flagged: Map<string, Flags>;
  rows: KitRow[];
  units: string[];
  earlier?: Register[];
  unitsBuilt?: string[];
}
export interface CheckResult {
  problems: string[];
  missing: string[];
  counts: { parts: number; groups: number; 'stand-in': number; built: number; fallback: number; missing: number };
}
export const STATES: string[];
export function flagsIn(text: string): Flags;
export function withoutFlags(text: string): string;
export function hashFiles(files: string[], read: (path: string) => string): string;
export function kitRows(methodText: string): KitRow[];
export function checkRegister(register: Register, io: CheckIo): CheckResult;
