import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellCount, defaultMix, generateBoard, swapCell } from '../js/generate.js';
import { DIFFICULTIES } from '../js/tiles.js';

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pool(perDiff = 12, category = 'A') {
  const tiles = [];
  for (const d of DIFFICULTIES) for (let i = 0; i < perDiff; i++) {
    tiles.push({ id: `${category}-${d}-${i}`, text: `${d} ${i}`, difficulty: d, category, icons: [], wikiFiles: [] });
  }
  return tiles;
}
const countBy = cells => cells.filter(c => c.tile).reduce((m, c) => (m[c.tile.difficulty] = (m[c.tile.difficulty] || 0) + 1, m), {});

test('cellCount', () => {
  assert.equal(cellCount(5, true), 24);
  assert.equal(cellCount(4, true), 16);
  assert.equal(cellCount(7, false), 49);
});
test('defaultMix 5x5 free', () => {
  assert.deepEqual(defaultMix(5, true), { easy: 6, medium: 6, hard: 5, elite: 3, master: 2, grandmaster: 2 });
});
test('defaultMix sums to cellCount for all sizes', () => {
  for (let s = 3; s <= 7; s++) for (const f of [true, false]) {
    const sum = Object.values(defaultMix(s, f)).reduce((a, b) => a + b, 0);
    assert.equal(sum, cellCount(s, f), `size ${s} free ${f}`);
  }
});
test('generates full board matching mix, free centre, no repeats', () => {
  const mix = defaultMix(5, true);
  const { cells, errors } = generateBoard(pool(), { size: 5, mix, freeCentre: true }, mulberry32(1));
  assert.deepEqual(errors, []);
  assert.equal(cells.length, 25);
  assert.deepEqual(cells[12], { free: true });
  const ids = cells.filter(c => c.tile).map(c => c.tile.id);
  assert.equal(new Set(ids).size, 24);
  assert.deepEqual(countBy(cells), mix);
});
test('not enough tiles of a difficulty', () => {
  const tiles = pool().filter(t => t.difficulty !== 'grandmaster' || t.id.endsWith('-0'));
  const mix = { ...defaultMix(5, true) };
  mix.grandmaster = 3; mix.easy -= 1;
  const { cells, errors } = generateBoard(tiles, { size: 5, mix, freeCentre: true }, mulberry32(2));
  assert.equal(cells, null);
  assert.ok(errors.some(e => e.includes('grandmaster') && e.includes('need 3, have 1')), errors.join());
});
test('mix total must equal cell count', () => {
  const mix = { easy: 20, medium: 0, hard: 0, elite: 0, master: 0, grandmaster: 0 };
  const { cells, errors } = generateBoard(pool(30), { size: 5, mix, freeCentre: true }, mulberry32(3));
  assert.equal(cells, null);
  assert.ok(errors.some(e => e.includes('24')), errors.join());
});
test('category filter', () => {
  const tiles = [...pool(12, 'A'), ...pool(12, 'B')];
  const { cells } = generateBoard(tiles, { size: 5, mix: defaultMix(5, false), freeCentre: false, category: 'B' }, mulberry32(4));
  assert.ok(cells.every(c => c.tile.category === 'B'));
});
test('swapCell keeps difficulty and avoids tiles on the board', () => {
  const tiles = pool(12);
  const { cells } = generateBoard(tiles, { size: 5, mix: defaultMix(5, true), freeCentre: true }, mulberry32(5));
  const idx = cells.findIndex(c => c.tile);
  const next = swapCell(cells, idx, tiles, mulberry32(6));
  assert.notEqual(next, cells);
  assert.equal(next[idx].tile.difficulty, cells[idx].tile.difficulty);
  assert.notEqual(next[idx].tile.id, cells[idx].tile.id);
  const onBoard = cells.filter((c, i) => c.tile && i !== idx).map(c => c.tile.id);
  assert.ok(!onBoard.includes(next[idx].tile.id));
});
test('swapCell unchanged when no spare tile', () => {
  const tiles = pool(1).filter(t => t.difficulty === 'easy');
  const cells = [{ tile: tiles[0] }];
  assert.deepEqual(swapCell(cells, 0, tiles, mulberry32(7)), cells);
});
