// Checks data/tiles.json. Used by CI on every pull request.
// Errors fail the check. Missing icon files are only warnings, because icons
// are downloaded by a maintainer after a tile is merged.
import { readFileSync, existsSync } from 'node:fs';
import { validateTiles } from '../js/tiles.js';

const file = process.argv[2] ?? 'data/tiles.json';
let tiles;
try {
  tiles = JSON.parse(readFileSync(file, 'utf8'));
} catch (err) {
  console.error(`${file} is not valid JSON: ${err.message}`);
  process.exit(1);
}

const errors = validateTiles(tiles);
const missing = Array.isArray(tiles)
  ? tiles.flatMap(t => (t.icons ?? []).filter(p => !existsSync(p)).map(p => `${t.id}: ${p}`))
  : [];

for (const m of missing) console.warn(`warning: icon not downloaded yet: ${m}`);
for (const e of errors) console.error(`error: ${e}`);
console.log(`${Array.isArray(tiles) ? tiles.length : 0} tiles, ${errors.length} error(s), ${missing.length} missing icon(s).`);
process.exit(errors.length ? 1 : 0);
