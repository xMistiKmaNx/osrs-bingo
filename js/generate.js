// Random board generation.
import { DIFFICULTIES } from './tiles.js';

export const MIN_SIZE = 3;
export const MAX_SIZE = 7;
const WEIGHTS = { easy: 25, medium: 25, hard: 20, elite: 15, master: 8, grandmaster: 7 };

/** Free centre only applies to odd sizes. */
export function hasFreeCentre(size, freeCentre) {
  return Boolean(freeCentre) && size % 2 === 1;
}

/** Number of cells that need a tile. */
export function cellCount(size, freeCentre) {
  return size * size - (hasFreeCentre(size, freeCentre) ? 1 : 0);
}

/** Default number of tiles per difficulty (largest-remainder split of WEIGHTS). */
export function defaultMix(size, freeCentre) {
  const total = cellCount(size, freeCentre);
  const weightSum = DIFFICULTIES.reduce((s, d) => s + WEIGHTS[d], 0);
  const mix = {};
  const rems = [];
  let used = 0;
  DIFFICULTIES.forEach((d, i) => {
    const exact = (total * WEIGHTS[d]) / weightSum;
    mix[d] = Math.floor(exact);
    used += mix[d];
    rems.push({ d, rem: exact - mix[d], i });
  });
  rems.sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (let k = 0; k < total - used; k++) mix[rems[k].d] += 1;
  return mix;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Fill a board at random.
 * @returns {{cells: Array<object>|null, errors: string[]}}
 */
export function generateBoard(tiles, { size, mix, freeCentre = false, category = '' }, rng = Math.random) {
  const errors = [];
  const need = cellCount(size, freeCentre);
  const total = DIFFICULTIES.reduce((s, d) => s + (Number(mix[d]) || 0), 0);
  if (total !== need) {
    errors.push(`Difficulty counts add up to ${total}, but the board needs ${need} tiles.`);
  }
  const usable = category ? tiles.filter(t => t.category === category) : tiles;
  const picks = [];
  for (const d of DIFFICULTIES) {
    const want = Number(mix[d]) || 0;
    if (want <= 0) continue;
    const ofDiff = usable.filter(t => t.difficulty === d);
    if (ofDiff.length < want) {
      errors.push(`Not enough ${d} tiles${category ? ` in "${category}"` : ''}: need ${want}, have ${ofDiff.length}.`);
      continue;
    }
    picks.push(...shuffle([...ofDiff], rng).slice(0, want));
  }
  if (errors.length) return { cells: null, errors };

  const cells = shuffle(picks, rng).map(tile => ({ tile }));
  if (hasFreeCentre(size, freeCentre)) cells.splice(Math.floor((size * size) / 2), 0, { free: true });
  return { cells, errors };
}

/** Replace one tile with a random unused tile of the same difficulty. Returns a new array, or the same one if no swap is possible. */
export function swapCell(cells, index, tiles, rng = Math.random) {
  const cell = cells[index];
  if (!cell || !cell.tile) return cells;
  const onBoard = new Set(cells.filter(c => c.tile).map(c => c.tile.id));
  const spare = tiles.filter(t => t.difficulty === cell.tile.difficulty && !onBoard.has(t.id));
  if (!spare.length) return cells;
  const next = [...cells];
  next[index] = { tile: spare[Math.floor(rng() * spare.length)] };
  return next;
}
