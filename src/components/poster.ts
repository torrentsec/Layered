// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import type { LayerAdvice } from '../engine/types';
import { tempColor } from '../design/scale';
import { garmentGlyph, garmentStack, lineArt, type OutfitModel, type PictogramData, type Role } from '../design/pictograms';
import { t } from '../i18n/lang';
import { garmentFor } from '../presenters/outfit';

export const POSTER_W = 1080;
export const POSTER_H = 1350;
const M = 72;

// The poster is a printed object, so it keeps the paper palette whatever the
// app theme is.
// Values are the light-theme semantic tokens (src/design/tokens.css).
export const PAPER = { paper: '#f6f4ef', ink: '#1a1917', muted: '#66625b', oatmeal: '#ece8df', cotton: '#ffffff', warm: '#d49a3a', warmMark: '#a8741c', wet: '#4e6e8e', warmTint: '#f7ead2', wetTint: '#dfe7ef' };

const ROLE_COLOR: Record<Role, string> = {
  ink: PAPER.ink,
  knock: PAPER.paper,
  muted: PAPER.muted,
  cold: PAPER.wet,
  warm: PAPER.warm,
  wet: PAPER.wet,
  card: PAPER.cotton,
  'card-2': PAPER.oatmeal,
  'warm-tint': PAPER.warmTint,
  'wet-tint': PAPER.wetTint,
};

const DISPLAY = "'Newsreader', Georgia, serif";
const BODY = "'Inter Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const font = (weight: number, size: number, family: 'display' | 'body' = 'display') =>
  `${weight} ${size}px ${family === 'display' ? DISPLAY : BODY}`;

export type Measure = (text: string, font: string) => number;
export type MarkKind = LayerAdvice['kind'] | 'accessory';

export interface PosterData {
  place: string;
  /** Already formatted, e.g. "Thu 26 Nov". */
  dateLabel: string;
  /** Already in the user's units, e.g. "Feels 3° / 9°". */
  feelsLabel: string;
  verdict: string;
  /** `label` is the English the mark is drawn from; `text`, when given, is what's written. */
  layers: { kind: MarkKind; label: string; text?: string }[];
  /** °C, for the temperature key beside the figure. */
  feels: number;
  /** The outfit figure, the same one Today draws. */
  outfit: OutfitModel;
}

export interface TextOp {
  text: string;
  font: string;
  color: string;
  x: number;
  /** Alphabetic baseline. */
  y: number;
}

export interface MarkOp {
  kind: MarkKind;
  label?: string;
  x: number;
  y: number;
  size: number;
}

export interface PosterLayout {
  text: TextOp[];
  marks: MarkOp[];
  /** Lowest baseline used by the body copy; must stay above the footer rule. */
  bottom: number;
}

/**
 * Greedy word wrap. A single word wider than the line is broken by
 * characters so nothing ever spills past the margin.
 */
export function wrapText(text: string, maxWidth: number, measure: Measure, f: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next, f) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    if (measure(word, f) <= maxWidth) {
      line = word;
      continue;
    }
    let part = '';
    for (const ch of word) {
      if (part && measure(part + ch, f) > maxWidth) {
        lines.push(part);
        part = ch;
      } else part += ch;
    }
    line = part;
  }
  if (line) lines.push(line);
  return lines;
}

/** Trims the last line until it fits with an ellipsis. */
function clamp(lines: string[], maxLines: number, maxWidth: number, measure: Measure, f: string): string[] {
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = `${kept[maxLines - 1]} ${lines[maxLines]}`;
  while (last.length > 1 && measure(`${last}…`, f) > maxWidth) last = last.slice(0, -1).trimEnd();
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

/**
 * Picks the largest size at which `text` fits in `maxLines`. If even the
 * smallest size overflows, the last line is clamped with an ellipsis.
 */
export function fitText(
  text: string,
  maxWidth: number,
  maxLines: number,
  sizes: number[],
  fontAt: (size: number) => string,
  measure: Measure,
): { size: number; lines: string[] } {
  for (const size of sizes) {
    const lines = wrapText(text, maxWidth, measure, fontAt(size));
    if (lines.length <= maxLines) return { size, lines };
  }
  const size = sizes[sizes.length - 1];
  const f = fontAt(size);
  return { size, lines: clamp(wrapText(text, maxWidth, measure, f), maxLines, maxWidth, measure, f) };
}

// The figure's 96 × 128 box, scaled into the top of the poster; the same vertical budget the old composition had.
export const HERO = { scale: 2.6, x: M, y: 40 };
const FIG_SCALE = (260 * HERO.scale) / 128;
const FOOTER_RULE = 1250;
const LEFT_W = 560;
const RIGHT_X = 680;
const RIGHT_W = POSTER_W - M - RIGHT_X;
const MARK = 40;

/**
 * Two columns under the composition: place, date, verdict and feels-like on
 * the left; the layers with their marks on the right.
 */
export function layoutPoster(d: PosterData, measure: Measure): PosterLayout {
  const text: TextOp[] = [];
  const marks: MarkOp[] = [];
  const add = (lines: string[], f: string, size: number, lh: number, x: number, y: number, color: string) => {
    lines.forEach((line, i) => text.push({ text: line, font: f, color, x, y: y + i * size * lh }));
    return y + (lines.length - 1) * size * lh;
  };

  let y = HERO.y + 260 * HERO.scale + 80;
  const place = fitText(d.place, LEFT_W, 2, [60, 52, 44], (s) => font(500, s), measure);
  y = add(place.lines, font(500, place.size), place.size, 1.1, M, y, PAPER.ink);
  y += 50;
  y = add(wrapText(d.dateLabel, LEFT_W, measure, font(400, 34, 'body')), font(400, 34, 'body'), 34, 1.2, M, y, PAPER.muted);
  const verdict = fitText(d.verdict, LEFT_W, 2, [96, 84, 72, 60], (s) => font(500, s), measure);
  y += verdict.size + 24;
  y = add(verdict.lines, font(500, verdict.size), verdict.size, 1.02, M, y, PAPER.ink);
  y += 64;
  y = add(wrapText(d.feelsLabel, LEFT_W, measure, font(500, 44)), font(500, 44), 44, 1.1, M, y, PAPER.ink);
  let bottom = y;

  let ry = HERO.y + 260 * HERO.scale + 80;
  text.push({ text: t('Wear'), font: font(600, 26, 'body'), color: PAPER.muted, x: RIGHT_X, y: ry });
  ry += 30;
  const labelW = RIGHT_W - MARK - 20;
  const rows = d.layers.map((l) => wrapText(l.text ?? l.label, labelW, measure, font(400, 32, 'body')));
  // Rows shrink rather than run into the footer when the outfit is long.
  const rowH = (n: number, size: number, mark: number) => mark + (n - 1) * size * 1.2;
  const total = rows.reduce((n, r) => n + rowH(r.length, 32, MARK) + 22, 0);
  const room = FOOTER_RULE - 48 - ry;
  const k = Math.min(1, room / total);
  const size = Math.round(32 * k);
  const mark = Math.round(MARK * k);
  for (let i = 0; i < d.layers.length; i++) {
    const lines = rows[i];
    marks.push({ kind: d.layers[i].kind, label: d.layers[i].label, x: RIGHT_X, y: ry, size: mark });
    // First line sits on the mark's centre line; the rest hang below it.
    add(lines, font(400, size, 'body'), size, 1.2, RIGHT_X + mark + 20, ry + mark / 2 + size * 0.36, PAPER.ink);
    const h = rowH(lines.length, size, mark);
    bottom = Math.max(bottom, ry + h);
    ry += h + 22 * k;
  }

  text.push({ text: 'layered', font: font(500, 40), color: PAPER.ink, x: M, y: FOOTER_RULE + 64 });
  return { text, marks, bottom };
}

export const FOOTER_TOP = FOOTER_RULE;

export function posterFilename(date: string): string {
  return `layered-${date}.png`;
}

/** Draws pictogram data (the app's own paths) into a box on the canvas. */
function drawPictogram(c: CanvasRenderingContext2D, data: PictogramData, x: number, y: number, w: number, h: number): void {
  const [vx, vy, vw, vh] = data.viewBox.split(/\s+/).map(Number);
  const k = Math.min(w / vw, h / vh);
  c.save();
  c.translate(x + (w - vw * k) / 2, y + (h - vh * k) / 2);
  c.scale(k, k);
  c.translate(-vx, -vy);
  for (const p of data.prims) {
    const path = new Path2D(p.d);
    c.globalAlpha = p.opacity ?? 1;
    if (p.fill) {
      c.fillStyle = ROLE_COLOR[p.fill];
      c.fill(path);
    }
    c.globalAlpha = p.opacity ?? 1;
    if (p.stroke) {
      c.strokeStyle = p.stroke === 'warm' ? PAPER.warmMark : ROLE_COLOR[p.stroke];
      c.lineWidth = p.width ?? 2;
      c.lineCap = p.round ? 'round' : 'square';
      c.lineJoin = p.round ? 'round' : 'miter';
      c.setLineDash(p.dash ? p.dash.split(' ').map(Number) : []);
      c.stroke(path);
    }
  }
  c.restore();
}

function drawMark(c: CanvasRenderingContext2D, m: MarkOp): void {
  drawPictogram(c, lineArt(garmentGlyph(garmentFor(m.kind, undefined, m.label))), m.x, m.y, m.size, m.size);
}

/** The outfit figure, with a temperature key: the one place colour carries the day's warmth. */
function drawHero(c: CanvasRenderingContext2D, d: PosterData): void {
  const h = 128 * FIG_SCALE;
  const w = (124 / 112) * h;
  drawPictogram(c, garmentStack(d.outfit), (POSTER_W - w) / 2, HERO.y, w, h);
  c.fillStyle = tempColor(d.feels);
  c.fillRect(M, HERO.y + h - 120, 24, 120);
  c.fillStyle = PAPER.ink;
  c.fillRect(M, HERO.y + h + 16, POSTER_W - 2 * M, 4);
}

export function drawPoster(c: CanvasRenderingContext2D, d: PosterData): void {
  c.fillStyle = PAPER.paper;
  c.fillRect(0, 0, POSTER_W, POSTER_H);
  drawHero(c, d);

  const layout = layoutPoster(d, (t, f) => {
    c.font = f;
    return c.measureText(t).width;
  });
  c.textBaseline = 'alphabetic';
  for (const t of layout.text) {
    c.font = t.font;
    c.fillStyle = t.color;
    c.fillText(t.text, t.x, t.y);
  }
  for (const m of layout.marks) drawMark(c, m);

  c.fillStyle = PAPER.ink;
  c.fillRect(M, FOOTER_RULE, POSTER_W - M * 2, 3);
}

/** The fonts may not be loaded yet if Today rendered before the stylesheet's fonts arrived. */
export async function loadPosterFonts(): Promise<void> {
  try {
    await Promise.race([document.fonts.load(font(600, 96)), new Promise((r) => setTimeout(r, 1500))]);
  } catch {
    // The system font fallback in the font stack is fine.
  }
}

export async function renderPoster(d: PosterData): Promise<Blob> {
  await loadPosterFonts();
  const canvas = document.createElement('canvas');
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas unavailable');
  drawPoster(c, d);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the poster'))), 'image/png'),
  );
}
