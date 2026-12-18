// A sheet that comes up keeps the fit it had when it went down. Seen by touch at 390 by 844 on the Ornaments step:
// lowered and raised, the four tiles stood 92 px wide and the fourth was cut at the edge until the next press,
// where they stand 81.8 px and whole. The probe's reading: fitted again at the raise, the tile's box was read
// 81.81 px wide with the factor off (as the old factor had left it) where 92 px was then drawn; the fit took the
// row for narrower than it was and left the factor near 1. Why the box is read so in that moment: not found.
// The fit is therefore not made again at a raise while the old factor is still on the content.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const body = (from: string, to: string): string => {
  const at = mount.indexOf(from);
  expect(at, from).toBeGreaterThan(0);
  const end = mount.indexOf(to, at);
  expect(end, to).toBeGreaterThan(at);
  return mount.slice(at, end);
};

// The fit of the row to the sheet's width, as fitSheet reckons it (src/ui/mount.ts).
const fit = (k: number, tw: number, n: number, width = 390, pad = 16, gap = 10): number => {
  const kFit = (width - pad * 2 - gap * (n - 1)) / (n * tw);
  return kFit < k && kFit >= k * 0.88 ? kFit - 0.002 : k;
};

describe('the fit of a sheet that comes up', () => {
  it('is why: fitted from a box read 81.81 px wide the four tiles are left 92 px wide and do not go in 390 px', () => {
    // A fresh fit: the tile read at its own 92 px.
    const fresh = fit(0.9998, 92, 4);
    expect(fresh).toBeCloseTo(0.8893, 4);
    expect(4 * 92 * fresh + 3 * 10 + 32).toBeLessThanOrEqual(390);
    // The fit at the raise as it was: the tile read as the old factor had left it.
    const stale = fit(0.9998, 81.81, 4);
    expect(stale).toBe(0.9998);
    expect(4 * 92 * stale + 3 * 10 + 32).toBeGreaterThan(390);
  });

  it('is not made again while the sheet is raised with its factor still on the content', () => {
    const fn = body('function fitSheet(): void {', "if (layout.layout !== 'sheet') return;");
    const keep = fn.indexOf("if (raised && content.style.getPropertyValue('--k')) return;");
    expect(keep).toBeGreaterThan(0);
    // Before the factor is taken off, so the old one stands.
    expect(keep).toBeLessThan(fn.indexOf("content.style.removeProperty('--k');"));
  });

  it('holds for the raise alone: the mark is set around the fit of setSheet and nowhere else', () => {
    const fn = body('function setSheet(down: boolean): void {', 'const SHEET_PULL');
    expect(fn.replace(/\s+/g, ' ')).toContain('if (!down) { // The sheet comes up with what stood in it when it went down, so the fit it had still holds (see fitSheet). raised = true; try { fit(); } finally { raised = false; } }');
    expect(mount.match(/\braised = true;/g)).toHaveLength(1);
    expect(mount.match(/\braised = false;/g)).toHaveLength(2); // where it is declared, and after the raise's fit
  });

  it('and whatever is drawn or fitted while the sheet is down takes the factor off, so a raise then fits afresh', () => {
    // fitSheet takes the factor off before it looks for rows; the rows of a lowered sheet have no boxes.
    const fn = body('function fitSheet(): void {', 'const room = ');
    expect(fn.indexOf("content.style.removeProperty('--k');")).toBeLessThan(fn.indexOf('if (!rows.length) return;'));
    // A window that changes is drawn again, and what is drawn is fitted.
    expect(body('const onResize = (): void => {', "app.addEventListener('click'").replace(/\s+/g, ' ')).toContain("drawn = ''; drawView(true);");
    expect(mount).toMatch(/content\.innerHTML = html;\s+pictures\.drawn\(\);\s+drawn = html;\s+drawnStep = s\.step;\s+fit\(\);/);
  });
});
