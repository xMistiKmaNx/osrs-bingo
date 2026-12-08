// Tile list format, loading and validation.

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'elite', 'master', 'grandmaster'];
export const MAX_ICONS = 4;

/**
 * Check a tile list. Returns human-readable errors; empty array means valid.
 * @param {Array<object>} tiles
 * @returns {string[]}
 */
export function validateTiles(tiles) {
  if (!Array.isArray(tiles)) return ['tile list must be an array'];
  const errors = [];
  const seen = new Set();
  tiles.forEach((t, i) => {
    const where = `tile ${i + 1}${t && t.id ? ` ("${t.id}")` : ''}`;
    if (!t || typeof t !== 'object') { errors.push(`${where}: not an object`); return; }
    if (typeof t.id !== 'string' || !t.id.trim()) errors.push(`${where}: missing id`);
    else if (seen.has(t.id)) errors.push(`${where}: duplicate id "${t.id}"`);
    else seen.add(t.id);
    if (typeof t.text !== 'string' || !t.text.trim()) errors.push(`${where}: missing text`);
    if (!DIFFICULTIES.includes(t.difficulty)) {
      errors.push(`${where}: invalid difficulty "${t.difficulty}" (use ${DIFFICULTIES.join(', ')})`);
    }
    if (t.category !== undefined && typeof t.category !== 'string') errors.push(`${where}: category must be text`);
    const icons = t.icons ?? [];
    const wikiFiles = t.wikiFiles ?? [];
    if (!Array.isArray(icons) || !Array.isArray(wikiFiles)) {
      errors.push(`${where}: icons and wikiFiles must be lists`);
      return;
    }
    if (icons.length > MAX_ICONS) errors.push(`${where}: at most 4 icons allowed`);
    if (icons.length !== wikiFiles.length) errors.push(`${where}: icons and wikiFiles must match in length`);
  });
  return errors;
}

/**
 * Load the tile list from the site.
 * @param {string} url
 * @returns {Promise<Array<object>>}
 */
export async function loadTiles(url = 'data/tiles.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load tile list (${res.status})`);
  const tiles = await res.json();
  return tiles.map(t => ({ icons: [], wikiFiles: [], ...t }));
}
