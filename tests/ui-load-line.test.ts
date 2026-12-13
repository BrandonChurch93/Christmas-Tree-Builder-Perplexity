// The one line of src/main.ts that hands a load of the scene to the interface (rows 76 and 78). A load that cannot
// say how far it is has share null: it is passed on as 'unmeasured', so its card shows the travelling piece and not
// a bar standing at nothing. A load that is over is passed on as null, whichever end it had.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');

describe('the line that hands a load to the interface', () => {
  it("passes a load with no share on as 'unmeasured', never as 0", () => {
    const lines = main.split('\n').filter((l) => l.includes('scene.loads ='));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("load.done ? null : load.share ?? 'unmeasured'");
    expect(lines[0]).not.toContain('?? 0');
  });
});
