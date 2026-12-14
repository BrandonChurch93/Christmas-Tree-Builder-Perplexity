// The types of tools/ui-rest-lib.mjs, for the tests.
export function stillBuffer(
  bytes1: { bytes: number; bufferBytes: number } | null,
  bytes4: { bytes: number; bufferBytes: number } | null,
  drawn1: { width: number; height: number } | null,
  drawn4: { width: number; height: number } | null,
): { ok: boolean; found: 'same' | 'less' | null; told: string };
