import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The bounced light a steep side of the chimney's stones takes (baked.sideBounce).
describe('the bounced light on the steep sides of the chimney\'s stones', () => {
  const plan = roomPlan('living');

  it('hands the stones the settings\' one number, and the surface reads it on the breast and the cheeks alone, by the turn from the wall\'s face', () => {
    const room = buildLivingRoom(plan);
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    const m = stones!.material as THREE.ShaderMaterial;
    expect(roomSettings.living.baked.sideBounce).toBe(8);
    expect(m.uniforms.uSideBounce!.value).toBe(roomSettings.living.baked.sideBounce);
    const lines = m.fragmentShader.split('\n').filter((l) => l.includes('uSideBounce') && !l.includes('uniform'));
    expect(lines.length).toBe(1);
    const line = lines[0]!;
    // Pieces 5 to 7 are the breast and its two cheeks; a face that lies as its wall does takes none.
    expect(line).toContain('piece >= 5 && piece <= 7');
    expect(line).toContain('1.0 - max(dot(n, face), 0.0)');
    // The three bounces the settings hold, each by its own layer's strength: no lamp's light and no new source.
    for (const term of ['uFireBounce * uFire', 'uWinBounce * uWindow', 'uTreeBounce * gain.y * uTree']) expect(line, term).toContain(term);
    expect(line).not.toContain('uLamps');
    room.dispose();
  });
});
