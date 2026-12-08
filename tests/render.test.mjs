import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitText } from '../js/render.js';

const measure = (t, px) => t.length * px * 0.5;

test('short text fits on one line at start size', () => {
  assert.deepEqual(fitText(measure, 'Zulrah', 200, 3, 20), { px: 20, lines: ['Zulrah'] });
});
test('long text wraps within max lines and width', () => {
  const r = fitText(measure, 'Any piece of the Ancestral robes from Chambers of Xeric', 150, 3, 20);
  assert.ok(r.lines.length <= 3);
  assert.ok(r.lines.every(l => measure(l, r.px) <= 150), JSON.stringify(r));
  assert.equal(r.lines.join(' '), 'Any piece of the Ancestral robes from Chambers of Xeric');
});
test('very long word truncates with ellipsis at min size', () => {
  const r = fitText(measure, 'Supercalifragilisticexpialidocious'.repeat(3), 60, 1, 20, 10);
  assert.equal(r.px, 10);
  assert.equal(r.lines.length, 1);
  assert.ok(r.lines[0].endsWith('…'));
  assert.ok(measure(r.lines[0], 10) <= 60);
});
test('empty text', () => {
  assert.deepEqual(fitText(measure, '', 100, 2, 20).lines, []);
});
