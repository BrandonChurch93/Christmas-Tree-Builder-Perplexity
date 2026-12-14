// A material kept from one list of ornaments to the next (row 127), as the trimmings keep theirs
// (../trim/kept.ts).
//
// The page lets the old ornaments go before it makes the new ones (src/scenes/blockout.ts, `swap`): at a ball
// hung, moved or taken off, and wherever the hang rule moves a ball out of a garland's way. A material let go takes
// its program with it, and the first frame of the new list then waits while the same words are made into the same
// program again (MEASURED on the live page by the trimmings' builder: one frame of 3.56 to 11.50 s, three programs
// made again each time, the glass ball's, the hook's and the stand-in's plain one). So a material is kept for each
// kind and lent to one holder at a time, set anew at each lending. A second holder of the kind that stands while
// the first still holds the kept material gets a material of its own, let go with it, as before.
//
// A kept material is let go only where the next holder's does not fit it (other words, other switches): then the
// new one is kept in its place.
import type * as THREE from 'three';

/** A material lent to one holder. */
export interface Lent<M extends THREE.Material> {
  readonly material: M;
  /** The holder is let go. The kept material stays for the next one; one made for this holder alone goes. */
  free(): void;
}

/** What a keeper is told about one kind of material. */
export interface Kind<M extends THREE.Material, A> {
  /** A new material for this ask. */
  make(ask: A): M;
  /** Whether the kept material would be made into the same program as one made for this ask. */
  fits(kept: M, ask: A): boolean;
  /** The kept material is set for this ask, in place. */
  set(kept: M, ask: A): void;
  /** The kept material is at rest: what it held of its last holder is dropped. */
  rest?(kept: M): void;
}

/** The keeper of one kind's material: it hands the kept one set for the ask, or a new one where the kept one is held. */
export function keeper<M extends THREE.Material, A>(kind: Kind<M, A>): (ask: A) => Lent<M> {
  let kept: M | null = null;
  let lent = false;
  return (ask) => {
    let material: M;
    if (lent) material = kind.make(ask);
    else {
      lent = true;
      if (kept && kind.fits(kept, ask)) kind.set(kept, ask);
      else {
        kept?.dispose();
        kept = kind.make(ask);
      }
      material = kept;
    }
    let gone = false;
    return {
      material,
      free() {
        if (gone) return;
        gone = true;
        if (material === kept) {
          lent = false;
          kind.rest?.(material);
        } else material.dispose();
      },
    };
  };
}

/** What a material with its own two texts is made of. */
export interface Texts {
  vertexShader: string;
  fragmentShader: string;
  uniforms: Record<string, THREE.IUniform>;
}

/**
 * The kind of a material with its own two texts: it fits where both texts are the same, and its numbers are set
 * in the very list the renderer holds, every name anew. At rest the list is empty, so nothing of the last holder
 * is held by it.
 */
export function ownTexts(make: (ask: Texts) => THREE.ShaderMaterial): Kind<THREE.ShaderMaterial, Texts> {
  const empty = (kept: THREE.ShaderMaterial): void => {
    for (const name of Object.keys(kept.uniforms)) delete kept.uniforms[name];
  };
  return {
    make,
    fits: (kept, ask) => kept.vertexShader === ask.vertexShader && kept.fragmentShader === ask.fragmentShader,
    set(kept, ask) {
      empty(kept);
      Object.assign(kept.uniforms, ask.uniforms);
    },
    rest: empty,
  };
}
