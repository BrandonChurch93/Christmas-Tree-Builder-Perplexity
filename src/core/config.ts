// The one source of every number, id, name and path the kit sets (kit/05-ARCHITECTURE.md, The config).
// validateConfig returns every problem it finds; loadConfig throws on the first run that has any.
import raw from '../../config/showcase.json';
import { isPageCopy } from './pageConfig';
import type { KitOnlyKey } from './pageConfig';

/** The whole file, as the kit's tools and the tests read it. */
export type FullConfig = typeof raw;
/**
 * What the page's code may read. The page's bundle carries a copy without the kit's own keys (./pageConfig.ts,
 * vite.config.ts), so a read of one of them from the page is a type error here and never a blank at a visitor's.
 */
export type Config = Omit<FullConfig, KitOnlyKey>;
export type FormatName = keyof Config['formats'];
export type TierName = keyof Config['tiers'];
export type LevelName = 'high' | 'medium' | 'low';

export interface ValidateOptions {
  /** Given a path from the repo root, says whether the file exists. Omitted in the browser. */
  approvedExists?: (file: string) => boolean;
}

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Every dotted path that must exist. A missing one is a startup failure. */
const REQUIRED: string[] = [
  'name', 'slug', 'pageTitle', 'productTitle', 'seed',
  'repo.url', 'repo.branch', 'repo.maxFileMb', 'repo.author',
  'host.maxShippedMb', 'host.maxFileMb', 'host.firstLoadMaxMb',
  'quality.aim', 'quality.minimum', 'sound.elevenLabsCap',
  'limits.tries', 'limits.toolRetries', 'limits.statusMaxGapMinutes', 'limits.statusPictures',
  'limits.statusPictureLongEdge', 'limits.chunkMinutes', 'limits.minFreeDiskGb', 'limits.minPsnrDb',
  'screens.desktop', 'screens.laptop', 'screens.tabletLandscape', 'screens.tabletPortrait', 'screens.phone',
  'formats.preview.width', 'formats.preview.height', 'formats.hd.width', 'formats.hd.height',
  'formats.uhd.width', 'formats.uhd.height', 'formats.square.width', 'formats.square.height',
  'formats.tall.width', 'formats.tall.height',
  'tiers.look.samples', 'tiers.preview.samples', 'tiers.final.samples',
  'levels.high.maxTriangles', 'levels.high.maxDrawCalls', 'levels.high.maxTextureMb', 'levels.high.pixelRatioMax',
  'levels.medium.maxTriangles', 'levels.medium.maxDrawCalls', 'levels.medium.maxTextureMb', 'levels.medium.pixelRatioMax',
  'levels.low.maxTriangles', 'levels.low.maxDrawCalls', 'levels.low.maxTextureMb', 'levels.low.pixelRatioMax',
  'levels.probeFrames', 'levels.stepDownBelowFps', 'levels.targetFps',
  'film.fps', 'film.bpm', 'film.beatsPerBar', 'film.bars', 'film.seconds', 'film.frames', 'film.shutterDegrees',
  'film.landmarks.firstBulbFrame', 'film.landmarks.grooveFrame', 'film.landmarks.dropFrame',
  'film.landmarks.lightsOutFrame', 'film.landmarks.photoSnapFrame', 'film.landmarks.endCardFrame',
  'film.endTitle', 'film.shotsFile', 'film.cuesFile',
  'export.files.withPrompt', 'export.files.withoutPrompt', 'export.files.portfolioLoop',
  'export.files.portfolioScreenshot', 'export.files.preview', 'export.files.screenshot',
  'export.nextPreview', 'export.nextScreenshot',
  'defaults.species', 'defaults.heightFt', 'defaults.snow', 'defaults.room', 'defaults.theme', 'defaults.preloader',
  'catalogue.species', 'catalogue.heightsFt', 'catalogue.snow', 'catalogue.bulbs', 'catalogue.lightColours',
  'catalogue.lightAmount.min', 'catalogue.lightAmount.max', 'catalogue.lightAmount.step', 'catalogue.lightAmount.default',
  'catalogue.candleAmount.min', 'catalogue.candleAmount.max', 'catalogue.candleAmount.step', 'catalogue.candleAmount.default',
  'typefaces.display', 'typefaces.interface',
  'catalogue.lightMotions', 'catalogue.ornamentFamilies', 'catalogue.finishes', 'catalogue.colours',
  'catalogue.ornamentSizes', 'catalogue.ornamentMax', 'catalogue.garlands', 'catalogue.garlandDrapes',
  'catalogue.garlandRows', 'catalogue.toppers', 'catalogue.topperSizes', 'catalogue.bases', 'catalogue.gifts',
  'catalogue.papers', 'catalogue.rooms', 'catalogue.themes', 'catalogue.steps', 'catalogue.photoFrames',
  'units', 'keys', 'notUsedKeys',
];

function at(root: unknown, path: string): unknown {
  let v: unknown = root;
  for (const part of path.split('.')) {
    if (!isObj(v) || !(part in v)) return undefined;
    v = v[part];
  }
  return v;
}

function ids(list: unknown, what: string, problems: string[]): Set<string> {
  const out = new Set<string>();
  if (!Array.isArray(list)) {
    problems.push(`${what} is not a list`);
    return out;
  }
  list.forEach((item, i) => {
    const id = isObj(item) ? item.id : undefined;
    if (!isStr(id)) problems.push(`${what}[${i}] has no id`);
    else if (out.has(id)) problems.push(`${what} repeats the id "${id}"`);
    else out.add(id);
  });
  return out;
}

function names(list: unknown, what: string, problems: string[]): Set<string> {
  const out = new Set<string>();
  if (!Array.isArray(list)) {
    problems.push(`${what} is not a list`);
    return out;
  }
  list.forEach((item, i) => {
    const name = Array.isArray(item) ? item[0] : item;
    if (!isStr(name)) problems.push(`${what}[${i}] has no name`);
    else if (out.has(name)) problems.push(`${what} repeats "${name}"`);
    else out.add(name);
  });
  return out;
}

/** Checks a config object. Returns every problem found, in plain words. An empty list means it is sound. */
export function validateConfig(input: unknown, opts: ValidateOptions = {}): string[] {
  const problems: string[] = [];
  if (!isObj(input)) return ['the config is not an object'];
  const cfg = input;

  for (const path of REQUIRED) {
    const v = at(cfg, path);
    if (v === undefined || v === null || v === '') problems.push(`missing key: ${path}`);
  }
  if (problems.length) return problems; // Nothing below is safe to read until the shape is whole.

  const c = cfg as unknown as FullConfig;

  // Names: every name is the project name (kit/shared/HOUSE-RULES.md, Project names).
  if (c.pageTitle !== c.name) problems.push(`pageTitle "${c.pageTitle}" is not the project name "${c.name}"`);
  for (const [k, v] of Object.entries(c.export.files)) {
    if (!String(v).startsWith(`${c.name} - `)) problems.push(`export.files.${k} does not start with the project name`);
  }
  if (!Number.isInteger(c.seed)) problems.push('seed is not a whole number');

  // Quality: the aim and minimum are fixed; hours is Brandon's pick and may still be empty.
  if (c.quality.aim !== 9) problems.push('quality.aim is not 9');
  if (c.quality.minimum !== 7) problems.push('quality.minimum is not 7');
  const hours = (c.quality as Json).hours;
  if (hours !== null && hours !== undefined) {
    if (!isNum(hours) || hours < 12 || hours % 12 !== 0) problems.push('quality.hours is set but is not 12, 24, 36 or a later extension in 12s');
    if (!isStr((c.quality as Json).hoursPickedOn)) problems.push('quality.hours is set without quality.hoursPickedOn');
  }
  if (c.sound.elevenLabsCap < 0) problems.push('sound.elevenLabsCap is below 0');

  // Formats, tiers, levels.
  for (const [k, f] of Object.entries(c.formats)) {
    if (!Number.isInteger(f.width) || !Number.isInteger(f.height) || f.width < 16 || f.height < 16) problems.push(`formats.${k} has a bad size`);
    if (f.width % 2 || f.height % 2) problems.push(`formats.${k} has an odd side, which H.264 yuv420p cannot hold`);
  }
  for (const [k, t] of Object.entries(c.tiers)) {
    if (!Number.isInteger(t.samples) || t.samples < 1) problems.push(`tiers.${k}.samples is not a whole number of at least 1`);
  }
  if (!(c.tiers.look.samples <= c.tiers.preview.samples && c.tiers.preview.samples <= c.tiers.final.samples)) problems.push('tiers are not in rising order: look, preview, final');
  const lv = c.levels;
  if (!(lv.high.maxTriangles >= lv.medium.maxTriangles && lv.medium.maxTriangles >= lv.low.maxTriangles)) problems.push('levels are not in falling order: high, medium, low');

  // Film: bars, seconds and frames must agree, and every landmark must sit on a beat.
  const f = c.film;
  const seconds = (f.bars * f.beatsPerBar * 60) / f.bpm;
  if (Math.abs(seconds - f.seconds) > 1e-9) problems.push(`film.seconds is ${f.seconds} but ${f.bars} bars at ${f.bpm} beats a minute last ${seconds}`);
  if (f.frames !== Math.round(f.seconds * f.fps) || !Number.isInteger(f.seconds * f.fps)) problems.push(`film.frames is ${f.frames} but ${f.seconds} s at ${f.fps} frames a second is ${f.seconds * f.fps}`);
  const framesPerBeat = (f.fps * 60) / f.bpm;
  if (!Number.isInteger(framesPerBeat)) problems.push(`a beat is ${framesPerBeat} frames, which is not a whole number`);
  let last = -1;
  for (const [k, v] of Object.entries(f.landmarks)) {
    if (!Number.isInteger(v) || v < 0 || v >= f.frames) problems.push(`film.landmarks.${k} (${v}) is outside the film`);
    else if (Number.isInteger(framesPerBeat) && v % framesPerBeat !== 0) problems.push(`film.landmarks.${k} (${v}) is off the beat grid`);
    if (v <= last) problems.push(`film.landmarks.${k} (${v}) is not after the landmark before it`);
    last = v;
  }
  if (f.shutterDegrees <= 0 || f.shutterDegrees > 360) problems.push('film.shutterDegrees is outside 0 to 360');

  // The approved pictures.
  const keys = c.keys as unknown as Record<string, { file?: string; title?: string }>;
  const keyNames = new Set(Object.keys(keys));
  for (const [k, entry] of Object.entries(keys)) {
    if (!isObj(entry) || !isStr(entry.file)) problems.push(`keys.${k} has no file`);
    else if (opts.approvedExists && !opts.approvedExists(entry.file)) problems.push(`keys.${k}: approved picture is missing: ${entry.file}`);
  }
  const needKey = (k: unknown, where: string) => {
    if (!isStr(k) || !keyNames.has(k)) problems.push(`${where} names the key "${String(k)}", which does not exist`);
  };
  for (const k of Object.keys(c.notUsedKeys)) needKey(k, 'notUsedKeys');

  // The catalogue.
  const cat = c.catalogue;
  const species = ids(cat.species, 'catalogue.species', problems);
  const snow = ids(cat.snow, 'catalogue.snow', problems);
  const bulbs = ids(cat.bulbs, 'catalogue.bulbs', problems);
  const lightColours = ids(cat.lightColours, 'catalogue.lightColours', problems);
  const motions = ids(cat.lightMotions, 'catalogue.lightMotions', problems);
  const rooms = ids(cat.rooms, 'catalogue.rooms', problems);
  const themes = ids(cat.themes, 'catalogue.themes', problems);
  ids(cat.ornamentFamilies, 'catalogue.ornamentFamilies', problems);
  const garlands = names(cat.garlands, 'catalogue.garlands', problems);
  const drapes = names(cat.garlandDrapes, 'catalogue.garlandDrapes', problems);
  const toppers = names(cat.toppers, 'catalogue.toppers', problems);
  const bases = names(cat.bases, 'catalogue.bases', problems);
  names(cat.finishes, 'catalogue.finishes', problems);
  names(cat.colours, 'catalogue.colours', problems);
  names(cat.papers, 'catalogue.papers', problems);
  names(cat.steps, 'catalogue.steps', problems);
  const heights = new Set<number>(cat.heightsFt);

  for (const s of cat.species) for (const k of s.keys) needKey(k, `species ${s.id}`);
  const designs = new Set<string>();
  for (const fam of cat.ornamentFamilies) {
    needKey(fam.key, `ornament family ${fam.id}`);
    for (const d of fam.designs) {
      if (designs.has(d)) problems.push(`ornament design "${d}" appears twice`);
      designs.add(d);
    }
  }
  for (const [name, hex] of cat.colours) if (!/^#[0-9A-Fa-f]{6}$/.test(String(hex))) problems.push(`colour "${name}" has a bad hex value`);
  for (const r of cat.rooms) needKey(r.key, `room ${r.id}`);

  const la = cat.lightAmount;
  if (!(la.min <= la.default && la.default <= la.max) || (la.default - la.min) % la.step !== 0) problems.push('catalogue.lightAmount.default is off its own range or step');
  // The amount slider's stops (src/ui/amount.ts): 0, which is no lights, then lightAmount for a strand bulb; candleAmount
  // for the Candle bulb. Every theme's amount sits on a stop of its own bulb, so the slider can show it.
  const ca = cat.candleAmount;
  if (!(ca.step > 0) || !(ca.min <= ca.default && ca.default <= ca.max) || (ca.default - ca.min) % ca.step !== 0 || (ca.max - ca.min) % ca.step !== 0) {
    problems.push('catalogue.candleAmount.default is off its own range or step');
  }
  const onStop = (n: number, r: { min: number; max: number; step: number }): boolean => r.step > 0 && n >= r.min && n <= r.max && (n - r.min) % r.step === 0;
  for (const t of cat.themes) {
    const ok = t.bulb === 'candle' ? onStop(t.lights, ca) : t.lights === 0 || onStop(t.lights, la);
    if (!ok) problems.push(`theme ${t.id}: ${t.lights} lights is not a stop of the amount slider for the ${t.bulb} bulb`);
  }
  for (const face of ['display', 'interface'] as const) {
    if (!isStr(c.typefaces[face]) || /['";]/.test(c.typefaces[face])) problems.push(`typefaces.${face} is not the plain name of a typeface`);
  }

  for (const t of cat.themes) {
    const w = `theme ${t.id}`;
    needKey(t.key, w);
    if (!species.has(t.species)) problems.push(`${w} names the species "${t.species}", which does not exist`);
    if (!heights.has(t.heightFt)) problems.push(`${w} names the height ${t.heightFt}, which is not offered`);
    if (!snow.has(t.snow)) problems.push(`${w} names the snow level "${t.snow}", which does not exist`);
    if (!rooms.has(t.room)) problems.push(`${w} names the room "${t.room}", which does not exist`);
    if (!bulbs.has(t.bulb)) problems.push(`${w} names the bulb "${t.bulb}", which does not exist`);
    if (!lightColours.has(t.colour)) problems.push(`${w} names the light colour "${t.colour}", which does not exist`);
    if (!motions.has(t.motion)) problems.push(`${w} names the light motion "${t.motion}", which does not exist`);
    // A theme may have no garland (1950s Vintage, approved picture S4): then both are null.
    if (t.garland === null || t.drape === null) {
      if (t.garland !== t.drape) problems.push(`${w} has a garland without a drape, or a drape without a garland`);
    } else {
      if (!garlands.has(t.garland)) problems.push(`${w} names the garland "${t.garland}", which is outside the catalogue`);
      if (!drapes.has(t.drape)) problems.push(`${w} names the drape "${t.drape}", which is outside the catalogue`);
    }
    if (!toppers.has(t.topper)) problems.push(`${w} names the topper "${t.topper}", which is outside the catalogue`);
    if (!bases.has(t.base)) problems.push(`${w} names the base "${t.base}", which is outside the catalogue`);
    if (!Number.isInteger(t.ornaments) || t.ornaments < 0 || t.ornaments > cat.ornamentMax) problems.push(`${w} has ${t.ornaments} ornaments, outside 0 to ${cat.ornamentMax}`);
    // A theme may have no lights at all (S4), and clip-on candles are counted singly, not by the strand's step (S3).
    const onGrid = t.lights >= la.min && (t.lights - la.min) % la.step === 0;
    if (!Number.isInteger(t.lights) || t.lights < 0 || t.lights > la.max) problems.push(`${w} has ${t.lights} lights, outside 0 to ${la.max}`);
    else if (t.lights !== 0 && !onGrid && t.bulb !== 'candle') problems.push(`${w} has ${t.lights} lights, off the strand's range or step`);
  }

  // Defaults.
  const d = c.defaults;
  if (!species.has(d.species)) problems.push(`defaults.species "${d.species}" does not exist`);
  if (!heights.has(d.heightFt)) problems.push(`defaults.heightFt ${d.heightFt} is not offered`);
  if (!snow.has(d.snow)) problems.push(`defaults.snow "${d.snow}" does not exist`);
  if (!rooms.has(d.room)) problems.push(`defaults.room "${d.room}" does not exist`);
  if (!themes.has(d.theme)) problems.push(`defaults.theme "${d.theme}" does not exist`);

  // Units.
  const unitIds = ids(c.units, 'units', problems);
  const used = new Set<string>();
  for (const u of c.units) {
    if (!Number.isInteger(u.phase) || u.phase < 0 || u.phase > 7) problems.push(`unit ${u.id} has a phase outside 0 to 7`);
    for (const k of u.keys) {
      needKey(k, `unit ${u.id}`);
      used.add(k);
    }
  }
  if (unitIds.size === 0) problems.push('there are no units');
  for (const k of keyNames) {
    if (!used.has(k) && !(k in c.notUsedKeys)) problems.push(`the key "${k}" belongs to no unit and is not listed in notUsedKeys`);
  }

  return problems;
}

/**
 * The validated config. Throws, loudly, with every problem listed.
 *
 * In a visitor's browser the file is the page's copy (./pageConfig.ts). The whole file was checked by this same
 * check when that copy was made (vite.config.ts), and the keys the check asks for are not in the copy, so the page
 * takes it as it is. The test is one the build settles, so the check itself is left out of the page's code.
 */
export function loadConfig(opts: ValidateOptions = {}): Config {
  if (!import.meta.env.SSR) return raw;
  if (isPageCopy(raw)) throw new Error('config: the kit was handed the page copy of config/showcase.json; it reads the whole file');
  const problems = validateConfig(raw, opts);
  if (problems.length) throw new Error(`config/showcase.json is not sound:\n- ${problems.join('\n- ')}`);
  return raw;
}

export const rawConfig: unknown = raw;
