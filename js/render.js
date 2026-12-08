// Draws the board on a canvas. The canvas is also what gets saved as a PNG.

export const WIDTH = 1200;
const PAD = 40;
const GAP = 8;
const HEADER = 150;
const FOOTER = 34;
const FONT = 'Georgia, "Times New Roman", serif';

export const DIFFICULTY_COLOURS = {
  easy: '#4caf50', medium: '#2196f3', hard: '#ff9800',
  elite: '#e53935', master: '#9c27b0', grandmaster: '#212121',
};

/**
 * Word-wrap text, shrinking the font until it fits in maxLines.
 * At minPx, the last line is cut with an ellipsis.
 * @param {(text: string, px: number) => number} measure
 */
export function fitText(measure, text, maxWidth, maxLines, startPx, minPx = 10) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { px: startPx, lines: [] };
  for (let px = startPx; px >= minPx; px--) {
    const lines = wrap(measure, words, maxWidth, px);
    if (lines.length <= maxLines && lines.every(l => measure(l, px) <= maxWidth)) return { px, lines };
  }
  const lines = wrap(measure, words, maxWidth, minPx).slice(0, maxLines);
  const last = lines.length - 1;
  let cut = lines[last];
  while (cut.length && measure(cut + '…', minPx) > maxWidth) cut = cut.slice(0, -1);
  lines[last] = cut.trimEnd() + '…';
  return { px: minPx, lines };
}

function wrap(measure, words, maxWidth, px) {
  const lines = [];
  let line = '';
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w;
    if (line && measure(tryLine, px) > maxWidth) { lines.push(line); line = w; } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

const imageCache = new Map();

/** Load an image; resolves null if it fails (e.g. missing icon). */
export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

/** Board height for a given size. */
export function boardHeight(size) {
  const cell = cellSize(size);
  return HEADER + size * cell + (size - 1) * GAP + FOOTER + PAD;
}

function cellSize(size) {
  return (WIDTH - 2 * PAD - (size - 1) * GAP) / size;
}

/** Text shown on a cell. */
export function cellText(cell) {
  if (!cell) return '';
  if (cell.free) return cell.text ?? 'FREE';
  return cell.text ?? cell.tile?.text ?? '';
}

/** Top-left corner of a cell, for click hit-testing. Returns cell index or -1. */
export function cellAt(size, x, y) {
  const cell = cellSize(size);
  const gx = x - PAD;
  const gy = y - HEADER;
  if (gx < 0 || gy < 0) return -1;
  const col = Math.floor(gx / (cell + GAP));
  const row = Math.floor(gy / (cell + GAP));
  if (col >= size || row >= size) return -1;
  if (gx - col * (cell + GAP) > cell || gy - row * (cell + GAP) > cell) return -1;
  return row * size + col;
}

function drawCover(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s, dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawContain(ctx, img, x, y, w, h) {
  const s = Math.min(w / img.width, h / img.height);
  const dw = img.width * s, dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draw the whole board.
 * @param {HTMLCanvasElement} canvas
 * @param {{cells: object[], size: number, title?: string, subtitle?: string,
 *   logo?: HTMLImageElement|null, background?: HTMLImageElement|null,
 *   customImages?: Map<number, HTMLImageElement>, showDifficulty?: boolean}} opts
 */
export async function drawBoard(canvas, opts) {
  const { cells, size, title = '', subtitle = '', logo = null, background = null,
    customImages = new Map(), showDifficulty = true } = opts;
  const height = boardHeight(size);
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const measure = (t, px) => { ctx.font = `bold ${px}px ${FONT}`; return ctx.measureText(t).width; };

  // Icons first so drawing is one pass.
  const icons = await Promise.all(cells.map(c => Promise.all((c?.tile?.icons ?? []).map(loadImage))));

  // Background
  ctx.fillStyle = '#2b2419';
  ctx.fillRect(0, 0, WIDTH, height);
  if (background) {
    drawCover(ctx, background, 0, 0, WIDTH, height);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, WIDTH, height);
  }

  // Header
  const logoBox = logo ? HEADER - 30 : 0;
  if (logo) drawContain(ctx, logo, WIDTH - PAD - logoBox, 15, logoBox, logoBox);
  const titleWidth = WIDTH - 2 * PAD - 2 * (logoBox ? logoBox + 10 : 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  if (title) {
    const t = fitText(measure, title, titleWidth, 1, 64, 24);
    ctx.font = `bold ${t.px}px ${FONT}`;
    ctx.fillStyle = '#ffcf3f';
    ctx.fillText(t.lines[0], WIDTH / 2, subtitle ? 58 : HEADER / 2 - 5);
  }
  if (subtitle) {
    const s = fitText(measure, subtitle, titleWidth, 1, 30, 14);
    ctx.font = `bold ${s.px}px ${FONT}`;
    ctx.fillStyle = '#f3e7c9';
    ctx.fillText(s.lines[0], WIDTH / 2, title ? 108 : HEADER / 2 - 5);
  }
  ctx.shadowBlur = 0;

  // Cells
  const cs = cellSize(size);
  cells.forEach((cell, i) => {
    const x = PAD + (i % size) * (cs + GAP);
    const y = HEADER + Math.floor(i / size) * (cs + GAP);
    roundRect(ctx, x, y, cs, cs, 8);
    ctx.fillStyle = cell?.free ? '#c9a646' : 'rgba(232, 218, 182, 0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5a4630';
    ctx.stroke();

    const pad = Math.max(6, cs * 0.06);
    const custom = customImages.get(i);
    const imgs = custom ? [custom] : icons[i].filter(Boolean);
    const text = cellText(cell);
    const textArea = text ? cs * (imgs.length ? 0.34 : 0.8) : 0;
    const imgArea = cs - 2 * pad - textArea;

    if (imgs.length && imgArea > 10) {
      const cols = imgs.length === 1 ? 1 : 2;
      const rows = imgs.length > 2 ? 2 : 1;
      const w = (cs - 2 * pad) / cols, h = imgArea / rows;
      imgs.forEach((img, k) => {
        drawContain(ctx, img, x + pad + (k % cols) * w + 2, y + pad + Math.floor(k / cols) * h + 2, w - 4, h - 4);
      });
    }
    if (text) {
      const startPx = Math.max(12, Math.round(cs * (imgs.length ? 0.11 : 0.15)));
      const maxLines = imgs.length ? 2 : 4;
      const f = fitText(measure, text, cs - 2 * pad, maxLines, startPx, 9);
      ctx.font = `bold ${f.px}px ${FONT}`;
      ctx.fillStyle = '#2b1d0e';
      const lineH = f.px * 1.15;
      const top = imgs.length ? y + cs - pad - textArea : y + (cs - lineH * f.lines.length) / 2;
      const blockTop = imgs.length ? top + (textArea - lineH * f.lines.length) / 2 : top;
      f.lines.forEach((l, k) => ctx.fillText(l, x + cs / 2, blockTop + lineH * (k + 0.5)));
    }
    if (showDifficulty && cell?.tile) {
      ctx.fillStyle = DIFFICULTY_COLOURS[cell.tile.difficulty] ?? '#777';
      roundRect(ctx, x + cs - 22, y + 8, 14, 14, 7);
      ctx.fill();
    }
  });

  // Credit
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = 'rgba(243, 231, 201, 0.8)';
  ctx.textAlign = 'right';
  ctx.fillText('Item images: Old School RuneScape Wiki (CC BY-NC-SA 3.0) · OSRS © Jagex', WIDTH - PAD, height - PAD / 2 - FOOTER / 2 + 8);
}
