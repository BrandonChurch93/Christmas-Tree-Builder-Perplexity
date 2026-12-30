// The parts of the balls' one drawing (the mend of Dec 29, 2026: the white page on Windows).
//
// The balls are drawn by one text that holds every finish of the glass (Glitter, Satin, and the mirror's with
// Mercury) and the metal of cap, loop and hook, each behind a question the drawing asks of every pixel. Chrome and
// Edge on Windows hand that text to Microsoft's shader compiler (D3DCompiler_47.dll, through ANGLE's Direct3D 11),
// and the compiler runs out of stack on it and takes the browser's graphics process with it: the page stands white.
// MEASURED Dec 29 on a hosted Windows machine with Chrome 159 (GitHub run 52640631794): exception 0xc00000fd inside
// D3DCompiler_47.dll, a recursion 21,745 calls deep, before any graphics driver runs; the whole text fails there on
// a stack of 256 MB too, and every part below compiles on one of 256 KB.
//
// So the same text is sent in parts, and nothing in it is written anew: each part is the whole text with the
// questions of the other parts answered where they stand (`if (false)`), which lets the compiler drop what the
// part never draws. A part's own corners are the only ones drawn with it: the ball's corners that are not of the
// part are put outside the picture, and each batch lists the balls of one part alone. A pixel is therefore drawn
// by the same arithmetic as before, in a program that holds one branch of it.
//
// The words here are exact: a part is made by replacing a line found once in the whole text, and a line that is
// not found (a text changed without this file) stops the build of the balls with a word that says which.

/** The parts of a ball's body: the three that draw its glass, by its finish, and the one that draws cap and loop. */
export const BALL_PARTS = ['glitter', 'satin', 'glass', 'metal'] as const;
export type BallPart = (typeof BALL_PARTS)[number];
/** A part of the drawing: one of a ball's, or the hook's wire. */
export type Part = BallPart | 'hook';
/** The three parts that draw glass. */
export type GlassPart = Exclude<BallPart, 'metal'>;

/** What a batch of each part is called after its level, and in a record. */
export const PART_NAMES: Record<BallPart, string> = {
  glitter: 'Glitter glass',
  satin: 'Satin glass',
  glass: 'Mirror and Mercury glass',
  metal: 'cap and loop',
};

/**
 * The part that draws a ball's glass, by the number of its finish (balls.ts, `finishNumber`, as the drawing reads
 * it: a float of 32 bits). The bounds are the drawing's own (`vWhat.z > 1.5 && vWhat.z < 2.5` for Glitter,
 * `vWhat.z > 0.5 && vWhat.z < 1.5` for Satin, any other for the mirror's glass, which Mercury wears too).
 */
export function glassPartOf(finish: number): GlassPart {
  const z = Math.fround(finish);
  if (z > 1.5 && z < 2.5) return 'glitter';
  if (z > 0.5 && z < 1.5) return 'satin';
  return 'glass';
}

// The questions of the fragment text, as they stand in balls.ts (`frag`).
const GLITTER_ASKED = 'if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {';
const SATIN_ASKED = '} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {';
const GLASS_ASKED = '} else if (vWhat.x < 0.5) {';
const SHAPED_ASKED = 'if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {';
const GLOW_ASKED = 'if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow';
const SHEET_SAID = 'bool sheet = vWhat.x < 1.5;';
const STEEL_SAID = 'bool steel = vWhat.x > 2.5;';
const CUP_SAID = 'bool cup = sheet && vWhat.x > 1.125;';
// The end of the ball's vertex text (balls.ts, `VERT_BALL`).
const PLACED = '  gl_Position = projectionMatrix * viewMatrix * world;\n}';

/** The corners a part of the ball draws, as the vertex text asks it: `mat` is the corner's material, `b.w` the ball's finish. */
export const PART_CORNERS: Record<BallPart, string> = {
  glitter: 'mat < 0.5 && b.w > 1.5 && b.w < 2.5',
  satin: 'mat < 0.5 && b.w > 0.5 && b.w < 1.5',
  glass: 'mat < 0.5 && !(b.w > 1.5 && b.w < 2.5) && !(b.w > 0.5 && b.w < 1.5)',
  metal: '!(mat < 0.5)',
};

function count(text: string, line: string): number {
  return text.split(line).length - 1;
}

/** The text with a line that stands in it exactly once replaced. */
function once(text: string, line: string, by: string): string {
  const n = count(text, line);
  if (n !== 1) throw new Error(`the balls' drawing holds the line "${line}" ${n} times, not once: its parts (parts.ts) cannot be made`);
  return text.replace(line, () => by);
}

/** The same for a line that stands in the text only under a word (the balls' gleam): once, or not at all. */
function onceOrNever(text: string, line: string, by: string): string {
  return count(text, line) === 0 ? text : once(text, line, by);
}

const fragments = new Map<string, Map<Part, string>>();
const vertices = new Map<string, Map<BallPart, string>>();

/**
 * The fragment text of one part, made from the whole text (balls.ts, `frag`). Kept by the whole text, so the same
 * text is handed back for every batch of a part and the graphics card makes one program of it.
 */
export function partFragment(whole: string, part: Part): string {
  let kept = fragments.get(whole);
  if (!kept) fragments.set(whole, (kept = new Map()));
  const have = kept.get(part);
  if (have !== undefined) return have;
  const glass = part === 'glitter' || part === 'satin' || part === 'glass';
  // What only the glass asks: its ribs and diamonds, and the fir's glow in it.
  let text = once(whole, SHAPED_ASKED, glass ? 'if (abs(vShape.w) > 0.5) {' : 'if (false) {');
  text = onceOrNever(text, GLOW_ASKED, glass ? 'if (uOwn < 0.5 && uCrown.a > 0.0) firGlow' : 'if (false) firGlow');
  // The three finishes of the glass, each answered; what is left over, where all three say no, is the metal.
  text = once(text, GLITTER_ASKED, `if (${part === 'glitter'}) {`);
  text = once(text, SATIN_ASKED, `} else if (${part === 'satin'}) {`);
  text = once(text, GLASS_ASKED, `} else if (${part === 'glass'}) {`);
  // The metal's own three: a ball wears no steel, and a hook is steel and nothing else.
  if (part === 'metal') text = once(text, STEEL_SAID, 'const bool steel = false;');
  if (part === 'hook') {
    text = once(text, SHEET_SAID, 'const bool sheet = false;');
    text = once(text, STEEL_SAID, 'const bool steel = true;');
    text = once(text, CUP_SAID, 'const bool cup = false;');
  }
  kept.set(part, text);
  return text;
}

/**
 * The vertex text of one part of the ball, made from the whole one (balls.ts, `VERT_BALL`): every corner that is
 * not the part's own is put outside the picture, so no triangle of another part is drawn. A triangle's three
 * corners are of one material and of one ball (ballShape.ts makes each skin of one material), so none is drawn in
 * part. The hook's vertex text is its own already and needs no rule.
 */
export function partVertex(whole: string, part: BallPart): string {
  let kept = vertices.get(whole);
  if (!kept) vertices.set(whole, (kept = new Map()));
  const have = kept.get(part);
  if (have !== undefined) return have;
  const text = once(whole, PLACED, `  gl_Position = projectionMatrix * viewMatrix * world;\n  if (!(${PART_CORNERS[part]})) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n}`);
  kept.set(part, text);
  return text;
}

/** A run of a shape's triangles: where it starts in the list of corners' numbers and how many numbers it takes. */
export interface Run {
  start: number;
  count: number;
}

/**
 * Where the glass's triangles and the metal's stand in a ball's shape, when the shape lists every triangle of the
 * glass before the first of the metal (ballShape.ts does): the two runs, so that a part is handed its own
 * triangles alone and the graphics card works no corner twice. Null where the list is not so ordered; the parts
 * are then drawn from the whole list and the vertex text's rule alone keeps each to its own.
 */
export function runsOf(mat: ArrayLike<number>, index: ArrayLike<number>): { glass: Run; metal: Run } | null {
  let first = index.length;
  for (let i = 0; i < index.length; i += 1) {
    if (mat[index[i]!]! >= 0.5) {
      first = i;
      break;
    }
  }
  if (first % 3 !== 0) return null;
  for (let i = first; i < index.length; i += 1) if (mat[index[i]!]! < 0.5) return null;
  return { glass: { start: 0, count: first }, metal: { start: first, count: index.length - first } };
}
