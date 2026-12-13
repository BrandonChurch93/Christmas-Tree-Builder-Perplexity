// A REVIEW CONTROL (row 94 of kit/REQUESTS.md): the "Real units" switch of the live page. It leaves with the last
// stand-in. Off as the page opens with no look word; a press loads the page again in its own frame with look=all
// added, a second press with it taken off (src/app/realUnits.ts). The preloader stands while the units load, as on
// any load of the page.
//
// It is mounted by the live page alone (src/main.ts), never by the film's interface (src/ui/film.ts) and never on a
// capture page, so no film frame and no capture can hold it. It keeps no state and touches no saved copy.
import { unitsAddress, unitsOn } from '../app/realUnits';
import { copy } from './copy';

/** The little of the page's address the switch needs: where the page is, and the call that loads another address. */
export interface UnitsAddress {
  href: string;
  search: string;
  assign(address: string): void;
}

/** Puts the switch into the interface's root, under the bar of the top right corner. Returns its button. */
export function mountRealUnits(root: HTMLElement, at: UnitsAddress): HTMLButtonElement {
  const on = unitsOn(at.search);
  const holder = root.ownerDocument.createElement('div');
  holder.className = 'hud';
  holder.id = 'hud-review';
  const button = root.ownerDocument.createElement('button');
  button.type = 'button';
  button.className = 'pill review';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', String(on));
  button.dataset.review = 'units';
  button.append(root.ownerDocument.createElement('i'));
  const words = root.ownerDocument.createElement('span');
  words.textContent = copy.added.review.realUnits;
  button.append(words);
  // One press, one load: a second press while the page is on its way out does nothing.
  let gone = false;
  button.addEventListener('click', () => {
    if (gone) return;
    gone = true;
    at.assign(unitsAddress(at.href, !on));
  });
  holder.append(button);
  root.append(holder);
  return button;
}
