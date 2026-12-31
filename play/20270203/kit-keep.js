// The guitar one has built stays built in this browser, with its tuning and its faults, until another is finished (kit.md, "Built once, kept"). About 450
// characters of numbers, no name, nothing sent. The frame has no place of its own for such a thing yet; the guitars' pedals keep theirs the same way.
import { readGuitar } from './kit-core.js';
export const PLACE = 'kw-arcade-kit';
let here = null; // (a window that keeps nothing: for as long as the page stands)

export function createKeep(store = () => globalThis.localStorage) {
  try { here = readGuitar(store().getItem(PLACE)) || here; } catch { /* closed */ }
  return {
    get guitar() { return here; },
    set(guitar) { const read = readGuitar(guitar); if (!read) return false; here = read; try { store().setItem(PLACE, JSON.stringify(read)); } catch { /* closed or full: it holds for this visit */ } return true; },
    clear() { here = null; try { store().removeItem(PLACE); } catch { /* closed */ } },
  };
}
