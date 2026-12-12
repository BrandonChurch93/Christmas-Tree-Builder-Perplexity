// The record of a drawn shot names the build it was drawn from (distRevision in tools/lib/browser.mjs). A copy of
// dist/ does not know its revision: the command states it, and a note beside the copy may say in words where the copy
// was built. Held here with no browser.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'ctb-revision-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function revision(env: Record<string, string>): { hash: string | null; said: string; builtAt?: string } {
  const clean = { ...process.env };
  delete clean.CTB_DIST;
  delete clean.CTB_DIST_REVISION;
  const out = execFileSync(process.execPath, ['-e', "import('./tools/lib/browser.mjs').then((m) => console.log(JSON.stringify(m.distRevision())))"], { cwd: process.cwd(), env: { ...clean, ...env }, encoding: 'utf8' });
  return JSON.parse(out);
}

describe('the build a drawn shot names in its record', () => {
  it('is unknown for a copy of dist/ when the command does not state it', () => {
    const copy = join(dir, 'plain');
    mkdirSync(copy);
    const r = revision({ CTB_DIST: copy });
    expect(r.hash).toBeNull();
    expect(r.said).toMatch(/^unknown/);
  });

  it('is the stated revision for a copy, and says that it is stated', () => {
    const copy = join(dir, 'stated');
    mkdirSync(copy);
    const r = revision({ CTB_DIST: copy, CTB_DIST_REVISION: 'abc1234' });
    expect(r.hash).toBe('abc1234');
    expect(r.said).toMatch(/^stated for the copy/);
    expect(r.builtAt).toBeUndefined();
  });

  it('carries the words of the note beside the copy: where it was built, and why the revision named is right', () => {
    const copy = join(dir, 'noted');
    mkdirSync(copy);
    writeFileSync(`${copy}.revision.json`, JSON.stringify({ builtAt: 'def5678', said: 'built at def5678; no file a build reads differs from abc1234' }));
    const r = revision({ CTB_DIST: copy, CTB_DIST_REVISION: 'abc1234' });
    expect(r.hash).toBe('abc1234');
    expect(r.builtAt).toBe('def5678');
    expect(r.said).toMatch(/^stated for the copy/);
    expect(r.said).toContain('built at def5678; no file a build reads differs from abc1234');
  });
});
