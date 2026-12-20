// The page's copy of the config. config/showcase.json is the kit's one source: beside what the page draws from, it
// holds the kit's own lines (where the repo is, who signs a commit, the hours, the caps, the notes). Those are for the
// tools and the tests. A visitor's browser is sent a copy without them: vite.config.ts swaps the file for
// pageCopy(file) when it builds or serves the page, and the test runner reads the whole file.

/** Top keys of config/showcase.json that only the kit's tools and tests read. The page's bundle is built without them. */
export const KIT_ONLY = [
  'repo', 'sharedRules', 'host', 'quality', 'sound', 'limits', 'intro', 'export',
  'units', 'settled', 'settledAll', 'notUsedKeys', 'keys',
] as const;

export type KitOnlyKey = (typeof KIT_ONLY)[number];

/**
 * The copy a visitor's browser is sent: the whole file less the kit's own keys and less the one note of the
 * catalogue that no page code reads (catalogue.roomSwap.state). It is marked pageCopy so loadConfig can tell it.
 * The file it is given is left as it was.
 */
export function pageCopy(full: object): Record<string, unknown> {
  const out = JSON.parse(JSON.stringify(full)) as Record<string, unknown>;
  for (const k of KIT_ONLY) delete out[k];
  const catalogue = out.catalogue as { roomSwap?: Record<string, unknown> } | undefined;
  if (catalogue && catalogue.roomSwap) delete catalogue.roomSwap.state;
  out.pageCopy = true;
  return out;
}

/** True of a copy made by pageCopy, false of the whole file. */
export function isPageCopy(config: unknown): boolean {
  return typeof config === 'object' && config !== null && (config as { pageCopy?: unknown }).pageCopy === true;
}
