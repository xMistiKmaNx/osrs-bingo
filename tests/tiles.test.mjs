import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTiles, DIFFICULTIES } from '../js/tiles.js';

const ok = () => ({
  id: 'dragon-warhammer', text: 'Dragon warhammer', difficulty: 'hard',
  category: 'Bosses', icons: ['icons/Dragon_warhammer.png'], wikiFiles: ['Dragon_warhammer.png'],
});

test('difficulties in order', () => {
  assert.deepEqual(DIFFICULTIES, ['easy', 'medium', 'hard', 'elite', 'master', 'grandmaster']);
});
test('valid tile has no errors', () => assert.deepEqual(validateTiles([ok()]), []));
test('duplicate id', () => {
  const errs = validateTiles([{ ...ok(), id: 'x' }, { ...ok(), id: 'x' }]);
  assert.ok(errs.some(e => e.includes('duplicate id "x"')), errs.join());
});
test('invalid difficulty', () => {
  assert.ok(validateTiles([{ ...ok(), difficulty: 'insane' }]).some(e => e.includes('invalid difficulty')));
});
test('too many icons', () => {
  const five = ['a', 'b', 'c', 'd', 'e'];
  assert.ok(validateTiles([{ ...ok(), icons: five.map(x => `icons/${x}.png`), wikiFiles: five.map(x => `${x}.png`) }])
    .some(e => e.includes('at most 4 icons')));
});
test('missing text', () => {
  assert.ok(validateTiles([{ ...ok(), text: '' }]).some(e => e.includes('missing text')));
});
test('icons and wikiFiles length mismatch', () => {
  assert.ok(validateTiles([{ ...ok(), wikiFiles: [] }]).some(e => e.includes('icons and wikiFiles must match')));
});
test('text-only tile is valid', () => {
  assert.deepEqual(validateTiles([{ ...ok(), icons: [], wikiFiles: [] }]), []);
});
test('non-array input', () => {
  assert.ok(validateTiles({}).length > 0);
});
