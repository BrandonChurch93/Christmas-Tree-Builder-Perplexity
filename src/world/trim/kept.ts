// A material kept from piece to piece, as the beads' glass is kept from garland to garland (./beadGlass.ts).
//
// The page lets a piece go before it makes the next one: at a theme change the star, the cloth and the gifts are
// let go and made anew. A material let go takes its program with it, and the next piece's first frame then waits
// for the same program to be made again (MEASURED on the page at a theme change: the star's 267 to 279 ms, the
// paper's and the ribbon's about 40 ms each). So one material is kept for each kind and lent to one piece at a
// time, its numbers set anew at each lending. A second piece of the kind that stands while the first still holds
// the kept material gets a material of its own, let go with it, as before.
//
// It holds only for a kind whose program is one and the same for every piece: the same two texts and the same
// sides. What differs from piece to piece must be in the numbers.
import type * as THREE from 'three';

/** A material lent to one piece. */
export interface Lent {
  readonly material: THREE.ShaderMaterial;
  /** The piece is let go. The kept material stays for the next piece; one made for this piece alone goes. */
  free(): void;
}

/**
 * The keeper of one kind's material. `make` makes a material over a list of numbers; the keeper hands the kept one
 * with the new piece's numbers in it, or a new one where the kept one is still held.
 */
export function keeper(make: (uniforms: Record<string, THREE.IUniform>) => THREE.ShaderMaterial): (uniforms: Record<string, THREE.IUniform>) => Lent {
  let kept: THREE.ShaderMaterial | null = null;
  let lent = false;
  return (uniforms) => {
    let material: THREE.ShaderMaterial;
    if (lent) material = make(uniforms);
    else {
      lent = true;
      if (kept) {
        // The same list the renderer holds, with this piece's numbers in it: every name is set anew.
        for (const name of Object.keys(kept.uniforms)) delete kept.uniforms[name];
        Object.assign(kept.uniforms, uniforms);
      } else kept = make(uniforms);
      material = kept;
    }
    let gone = false;
    return {
      material,
      free() {
        if (gone) return;
        gone = true;
        if (material === kept) lent = false;
        else material.dispose();
      },
    };
  };
}
