// Makes a folder of shader pairs from texts/: each part of the ball's one fragment text alone, as the app would send
// it (a finish part draws the glass of the balls of that finish and nothing else, the metal part the caps, loops and
// hooks), then finer splits, mixes of two or three parts, and the whole text as the control.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.CTB_TEXTS || 'texts';
const out = process.argv[2] || 'pairs2';
const vsBall = readFileSync(join(dir, 'ball_vs.glsl'), 'utf8');
const vsHook = readFileSync(join(dir, 'hook_vs.glsl'), 'utf8');
const fs0 = readFileSync(join(dir, 'ball_fs.glsl'), 'utf8');

const R = (from, to) => (t) => {
  if (t.split(from).length !== 2) throw new Error(`not exactly once: ${from.slice(0, 70)}`);
  return t.replace(from, () => to);
};
const pipe = (...f) => (t) => f.reduce((x, g) => g(x), t);

const C1 = 'if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {';
const C2 = '} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {';
const C3 = '} else if (vWhat.x < 0.5) {';
const P1 = 'if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {';
const P2 = 'if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow';
const OLD = 'bool old = vWhat.z > 2.5;';
const SHEET = 'bool sheet = vWhat.x < 1.5;';
const STEEL = 'bool steel = vWhat.x > 2.5;';
const CUP = 'bool cup = sheet && vWhat.x > 1.125;';
const GLITTER = 'vWhat.z > 1.5 && vWhat.z < 2.5';
const SATIN = 'vWhat.z > 0.5 && vWhat.z < 1.5';

const chain = (c1, c2, c3) => pipe(R(C1, `if (${c1}) {`), R(C2, `} else if (${c2}) {`), R(C3, `} else if (${c3}) {`));
const glassOnly = pipe(R(P1, 'if (abs(vShape.w) > 0.5) {'), R(P2, 'if (uOwn < 0.5 && uCrown.a > 0.0) firGlow'));
const metalOnly = pipe(R(P1, 'if (false) {'), R(P2, 'if (false) firGlow'));
const glitter = pipe(glassOnly, chain('true', 'false', 'false'));
const satin = pipe(glassOnly, chain('false', 'true', 'false'));
const glass = pipe(glassOnly, chain('false', 'false', 'true'));
const metal = pipe(metalOnly, chain('false', 'false', 'false'));
const set = (line, name, value) => R(line, `const bool ${name} = ${value};`);

// The vertex text of a part: every corner that is not of the part goes outside the picture, so no triangle of
// another part is drawn (a triangle's three corners are of one material and one ball).
const END = '  gl_Position = projectionMatrix * viewMatrix * world;\n}';
const keep = (rule) => R(END, `  gl_Position = projectionMatrix * viewMatrix * world;\n  if (!(${rule})) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n}`);
const K = {
  glitter: 'mat < 0.5 && b.w > 1.5 && b.w < 2.5',
  satin: 'mat < 0.5 && b.w > 0.5 && b.w < 1.5',
  glass: 'mat < 0.5 && !(b.w > 1.5 && b.w < 2.5) && !(b.w > 0.5 && b.w < 1.5)',
  glassNew: 'mat < 0.5 && !(b.w > 1.5 && b.w < 2.5) && !(b.w > 0.5 && b.w < 1.5) && !(b.w > 2.5)',
  glassOld: 'mat < 0.5 && b.w > 2.5',
  metal: '!(mat < 0.5)',
  sheet: '!(mat < 0.5) && mat < 1.5',
  wire: '!(mat < 1.5)',
};

const PAIRS = [
  // As the app would send them: four programs for a ball and one for a hook.
  ['a1_glitter', keep(K.glitter)(vsBall), glitter(fs0)],
  ['a2_satin', keep(K.satin)(vsBall), satin(fs0)],
  ['a3_glass', keep(K.glass)(vsBall), glass(fs0)],
  ['a4_metal_ball', keep(K.metal)(vsBall), pipe(metal, set(STEEL, 'steel', 'false'))(fs0)],
  ['a5_metal_hook', vsHook, pipe(metal, set(SHEET, 'sheet', 'false'), set(STEEL, 'steel', 'true'), set(CUP, 'cup', 'false'))(fs0)],
  // Finer splits, should a part of the five stand too near the edge.
  ['b1_glass_new', keep(K.glassNew)(vsBall), pipe(glass, set(OLD, 'old', 'false'))(fs0)],
  ['b2_glass_old', keep(K.glassOld)(vsBall), pipe(glass, set(OLD, 'old', 'true'))(fs0)],
  ['b3_metal_sheet', keep(K.sheet)(vsBall), pipe(metal, set(SHEET, 'sheet', 'true'), set(STEEL, 'steel', 'false'))(fs0)],
  ['b4_metal_wire', keep(K.wire)(vsBall), pipe(metal, set(SHEET, 'sheet', 'false'), set(STEEL, 'steel', 'false'), set(CUP, 'cup', 'false'))(fs0)],
  // The metal part as it stands in the one text, on a ball and on a hook.
  ['c1_metal_whole_ball', vsBall, metal(fs0)],
  ['c2_metal_whole_hook', vsHook, metal(fs0)],
  // Mixes, to see where the edge lies.
  ['p1_glitter_satin', vsBall, pipe(glassOnly, chain(GLITTER, 'true', 'false'))(fs0)],
  ['p2_glass_satin', vsBall, pipe(glassOnly, chain('false', SATIN, 'true'))(fs0)],
  ['p3_glass_glitter', vsBall, pipe(glassOnly, chain(GLITTER, 'false', 'true'))(fs0)],
  ['p4_three_finishes', vsBall, pipe(glassOnly, chain(GLITTER, SATIN, 'true'))(fs0)],
  // The control: the one text as it stands.
  ['z9_whole_ball', vsBall, fs0],
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [name, vs, fs] of PAIRS) {
  writeFileSync(join(out, `${name}_vs.glsl`), vs);
  writeFileSync(join(out, `${name}_fs.glsl`), fs);
}
console.log(`${PAIRS.length} pairs in ${out}`);
