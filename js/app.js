// Wires the page controls to generation and drawing.
import { loadTiles, validateTiles, DIFFICULTIES } from './tiles.js';
import { cellCount, defaultMix, generateBoard, swapCell } from './generate.js';
import { drawBoard, cellAt, cellText, DIFFICULTY_COLOURS } from './render.js';

const $ = id => document.getElementById(id);
const LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard', elite: 'Elite', master: 'Master', grandmaster: 'Grandmaster' };

const state = {
  tiles: [],
  cells: null,
  size: 5,
  customImages: new Map(),
  logo: null,
  background: null,
  selected: -1,
};

function say(text, ok = false) {
  $('message').textContent = text;
  $('message').classList.toggle('ok', ok);
}

function tileLabel(t) {
  return `${t.text} (${LABELS[t.difficulty]})`;
}

function usableTiles() {
  const cat = $('category').value;
  return cat ? state.tiles.filter(t => t.category === cat) : state.tiles;
}

function readMix() {
  const mix = {};
  for (const d of DIFFICULTIES) mix[d] = Math.max(0, parseInt($(`mix-${d}`).value, 10) || 0);
  return mix;
}

function updateMixTotal() {
  const size = Number($('size').value);
  const need = cellCount(size, $('free').checked);
  const have = Object.values(readMix()).reduce((a, b) => a + b, 0);
  $('mixTotal').textContent = `(${have} / ${need} tiles)`;
}

function resetMix() {
  const size = Number($('size').value);
  $('free').disabled = size % 2 === 0;
  const mix = defaultMix(size, $('free').checked);
  for (const d of DIFFICULTIES) $(`mix-${d}`).value = mix[d];
  updateMixTotal();
}

function buildMixInputs() {
  $('mix').innerHTML = '';
  for (const d of DIFFICULTIES) {
    const label = document.createElement('label');
    label.innerHTML = `<span><span class="dot" style="background:${DIFFICULTY_COLOURS[d]}"></span>${LABELS[d]}</span>`;
    const input = document.createElement('input');
    input.type = 'number'; input.min = '0'; input.max = '49'; input.id = `mix-${d}`;
    input.addEventListener('input', updateMixTotal);
    label.append(input);
    $('mix').append(label);
  }
}

async function readImageFile(input) {
  const file = input.files && input.files[0];
  if (!file) return null;
  if (!file.type.startsWith('image/')) {
    say(`"${file.name}" is not a picture. Choose a PNG, JPG, GIF or WebP file.`);
    input.value = '';
    return null;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
    return img;
  } catch {
    say(`Could not open "${file.name}" as a picture.`);
    input.value = '';
    return null;
  }
}

async function redraw() {
  if (!state.cells) return;
  await drawBoard($('board'), {
    cells: state.cells,
    size: state.size,
    title: $('title').value.trim(),
    subtitle: $('subtitle').value.trim(),
    logo: state.logo,
    background: state.background,
    customImages: state.customImages,
    showDifficulty: $('showDiff').checked,
  });
}

async function generate() {
  const size = Number($('size').value);
  const { cells, errors } = generateBoard(state.tiles, {
    size, mix: readMix(), freeCentre: $('free').checked, category: $('category').value,
  });
  if (!cells) { say(errors.join(' ')); return; }
  state.cells = cells;
  state.size = size;
  state.customImages = new Map();
  closePanel();
  say('Board ready. Click a tile to change it.', true);
  $('save').disabled = false;
  $('copy').disabled = false;
  await redraw();
}

function boardBlob() {
  return new Promise(resolve => $('board').toBlob(resolve, 'image/png'));
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board';
}

async function save() {
  const blob = await boardBlob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bingo-${slug($('title').value)}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copy() {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': boardBlob() })]);
    say('Image copied. Paste it into Discord.', true);
  } catch {
    say('Your browser blocked copying. Use Save image instead.');
  }
}

// Tile editing panel
function openPanel(index) {
  state.selected = index;
  const cell = state.cells[index];
  $('cellName').textContent = `#${index + 1}${cell.tile ? ` · ${LABELS[cell.tile.difficulty]}` : ''}`;
  $('cellText').value = cellText(cell);
  $('pick').value = '';
  $('swap').disabled = !cell.tile;
  $('cellImage').value = '';
  $('cellPanel').hidden = false;
}

function closePanel() {
  state.selected = -1;
  $('cellPanel').hidden = true;
}

function setCell(cell) {
  state.cells = state.cells.map((c, i) => (i === state.selected ? cell : c));
}

async function onCanvasClick(e) {
  if (!state.cells) return;
  const canvas = $('board');
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  const i = cellAt(state.size, x, y);
  if (i >= 0) openPanel(i);
}

async function onSwap() {
  const before = state.cells;
  state.cells = swapCell(state.cells, state.selected, usableTiles());
  if (state.cells === before) { say('No other unused tiles of that difficulty.'); return; }
  state.customImages.delete(state.selected);
  openPanel(state.selected);
  await redraw();
}

async function onPick() {
  const tile = state.tiles.find(t => tileLabel(t) === $('pick').value);
  if (!tile) return;
  const elsewhere = state.cells.findIndex((c, i) => i !== state.selected && c.tile && c.tile.id === tile.id);
  if (elsewhere >= 0) { say(`"${tile.text}" is already on the board (tile #${elsewhere + 1}).`); return; }
  setCell({ tile });
  state.customImages.delete(state.selected);
  openPanel(state.selected);
  say('');
  await redraw();
}

async function onText() {
  const cell = state.cells[state.selected];
  setCell({ ...cell, text: $('cellText').value });
  await redraw();
}

async function onCellImage() {
  const img = await readImageFile($('cellImage'));
  if (!img) return;
  state.customImages.set(state.selected, img);
  await redraw();
}

async function init() {
  buildMixInputs();
  resetMix();
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) $('copy').hidden = false;

  try {
    state.tiles = await loadTiles();
  } catch (err) {
    say(err.message);
    return;
  }
  const errors = validateTiles(state.tiles);
  if (errors.length) say(`Tile list has problems: ${errors.slice(0, 3).join('; ')}`);

  const cats = [...new Set(state.tiles.map(t => t.category).filter(Boolean))].sort();
  for (const c of cats) $('category').append(new Option(c, c));
  for (const t of state.tiles) $('tileList').append(new Option(tileLabel(t)));

  $('size').addEventListener('change', resetMix);
  $('free').addEventListener('change', resetMix);
  $('generate').addEventListener('click', generate);
  $('save').addEventListener('click', save);
  $('copy').addEventListener('click', copy);
  for (const id of ['title', 'subtitle']) $(id).addEventListener('input', redraw);
  $('showDiff').addEventListener('change', redraw);
  $('logo').addEventListener('change', async () => { state.logo = await readImageFile($('logo')); redraw(); });
  $('background').addEventListener('change', async () => { state.background = await readImageFile($('background')); redraw(); });
  $('board').addEventListener('click', onCanvasClick);
  $('swap').addEventListener('click', onSwap);
  $('pick').addEventListener('change', onPick);
  $('cellText').addEventListener('input', onText);
  $('cellImage').addEventListener('change', onCellImage);
  $('clearImage').addEventListener('click', async () => { state.customImages.delete(state.selected); await redraw(); });
  $('closePanel').addEventListener('click', closePanel);

  await generate();
}

init();
