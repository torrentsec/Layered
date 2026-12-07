// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { FIGURE_VIEWBOX, figurePrims, type OutfitModel } from './figure';
import { circle, line, poly, rect, type PictogramData, type Prim } from './primitives';

/* ---------------------------------------------------------------- weather */

/**
 * Weather glyphs share the figure's grid (24 units, 45° and 90°):
 * circle = sun, short diagonals = rain, dots = drizzle, hexagon = snow,
 * wedge with lines = wind (line count is strength). A cloud is a muted bar,
 * because cloud alone never changes what you wear.
 */
export type WeatherKind = 'sun' | 'night' | 'part' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' | 'wind';

const G = '0 0 24 24';
const cloud = (y = 9): string => `M4 ${y + 6}h16v-3a4 4 0 0 0 -4 -4h-1a5 5 0 0 0 -10 2a3 3 0 0 0 -1 5Z`;

export function weatherGlyph(kind: WeatherKind, strength: 1 | 2 | 3 = 2): PictogramData {
  const p: Prim[] = [];
  const L = kind;
  switch (kind) {
    case 'sun':
      p.push({ layer: L, fill: 'warm', d: circle(12, 12, 7) });
      break;
    case 'night':
      p.push({ layer: L, stroke: 'ink', width: 2, d: circle(12, 12, 6) });
      break;
    case 'part':
      p.push({ layer: L, fill: 'warm', d: circle(9, 9, 6) });
      p.push({ layer: L, fill: 'muted', d: rect(8, 14, 14, 6) });
      break;
    case 'cloud':
      p.push({ layer: L, fill: 'muted', d: cloud(6) });
      break;
    case 'fog':
      p.push({ layer: L, stroke: 'muted', width: 2, d: line(3, 8, 21, 8) + line(3, 12, 21, 12) + line(3, 16, 21, 16) });
      break;
    case 'drizzle':
      p.push({ layer: L, fill: 'muted', d: cloud(2) });
      p.push({ layer: L, fill: 'wet', stroke: 'ink', width: 0.75, d: circle(7, 17, 1.5) + circle(12, 20, 1.5) + circle(17, 17, 1.5) });
      break;
    case 'rain':
      p.push({ layer: L, fill: 'muted', d: cloud(2) });
      p.push({ layer: L, stroke: 'wet', width: 2.5, d: line(8, 14, 5, 20) + line(13, 14, 10, 20) + line(18, 14, 15, 20) });
      break;
    case 'snow':
      p.push({ layer: L, stroke: 'cold', width: 2, d: poly([[12, 4], [19, 8], [19, 16], [12, 20], [5, 16], [5, 8]]) });
      break;
    case 'storm':
      p.push({ layer: L, fill: 'muted', d: cloud(2) });
      p.push({ layer: L, fill: 'warm', d: poly([[13, 13], [8, 19], [12, 19], [10, 24], [16, 17], [12, 17]]) });
      break;
    case 'wind': {
      p.push({ layer: L, fill: 'ink', d: poly([[3, 6], [10, 12], [3, 18]]) });
      const ys = strength === 1 ? [12] : strength === 2 ? [9, 15] : [7, 12, 17];
      p.push({ layer: L, stroke: 'ink', width: 2, d: ys.map((y) => line(12, y, 21, y)).join('') });
      break;
    }
  }
  return { viewBox: G, prims: p };
}

const SNOW = new Set([71, 73, 75, 77, 85, 86]);
const DRIZZLE = new Set([51, 53, 55, 56, 57]);
const RAIN = new Set([61, 63, 65, 66, 67, 80, 81, 82]);
const STORM = new Set([95, 96, 99]);

/** WMO weather code (and wind, km/h) to a glyph. Strong wind outranks cloud, never rain or snow. */
export function weatherKindFor(code: number, isDay = true, wind = 0): { kind: WeatherKind; strength: 1 | 2 | 3 } {
  const w: 1 | 2 | 3 = wind >= 50 ? 3 : wind >= 35 ? 2 : 1;
  if (STORM.has(code)) return { kind: 'storm', strength: w };
  if (SNOW.has(code)) return { kind: 'snow', strength: w };
  if (RAIN.has(code)) return { kind: 'rain', strength: w };
  if (DRIZZLE.has(code)) return { kind: 'drizzle', strength: w };
  if (wind >= 25) return { kind: 'wind', strength: w };
  if (code === 45 || code === 48) return { kind: 'fog', strength: w };
  if (code === 3) return { kind: 'cloud', strength: w };
  if (code === 2) return { kind: isDay ? 'part' : 'cloud', strength: w };
  return { kind: isDay ? 'sun' : 'night', strength: w };
}

export const WEATHER_WORD: Record<WeatherKind, string> = {
  sun: 'Sunny',
  night: 'Clear',
  part: 'Some sun',
  cloud: 'Cloudy',
  fog: 'Fog',
  drizzle: 'Drizzle',
  rain: 'Rain',
  snow: 'Snow',
  storm: 'Thunder',
  wind: 'Windy',
};

/* ---------------------------------------------------------------- garments */

/**
 * A single garment, cut from the figure so wardrobe tiles and layer rows use
 * exactly the shapes the outfit is drawn with.
 */
export type GarmentKind =
  | 'tshirt' | 'longsleeve' | 'thermal'
  | 'jumper' | 'light-mid'
  | 'jacket' | 'coat' | 'waterproof'
  | 'trousers' | 'shorts'
  | 'shoes' | 'boots' | 'sandals'
  | 'hat' | 'scarf' | 'gloves' | 'umbrella';

const NONE: OutfitModel = { top: null, mid: null, outer: null, legs: 'trousers', feet: 'shoes', extras: [] };

export function garmentGlyph(kind: GarmentKind): PictogramData {
  const pick = (m: Partial<OutfitModel>, layers: string[], viewBox: string): PictogramData => ({
    viewBox,
    prims: figurePrims({ ...NONE, ...m }).filter((p) => layers.includes(p.layer)),
  });
  const TORSO = '6 4 84 84';
  switch (kind) {
    case 'tshirt': return pick({ top: 'tshirt' }, ['base'], TORSO);
    case 'longsleeve': return pick({ top: 'longsleeve' }, ['base'], TORSO);
    case 'thermal': return pick({ top: 'thermal' }, ['base'], TORSO);
    case 'jumper': return pick({ mid: 'jumper' }, ['mid'], TORSO);
    case 'light-mid': return pick({ mid: 'light' }, ['mid'], TORSO);
    case 'jacket': return pick({ outer: 'jacket' }, ['outer'], '2 6 92 92');
    case 'coat': return pick({ outer: 'coat' }, ['outer'], '-2 6 100 100');
    case 'waterproof': return pick({ outer: 'waterproof' }, ['outer'], '0 0 96 96');
    case 'trousers': return pick({ legs: 'trousers' }, ['legs'], '24 66 48 56');
    case 'shorts': return pick({ legs: 'shorts' }, ['legs'], '24 66 48 56');
    case 'shoes': return pick({ feet: 'shoes' }, ['feet'], '24 102 48 24');
    case 'boots': return pick({ feet: 'boots' }, ['feet'], '24 102 48 24');
    case 'sandals': return pick({ feet: 'sandals' }, ['feet'], '24 102 48 24');
    case 'hat': return pick({ extras: ['hat'] }, ['hat', 'head'], '30 0 36 24');
    case 'scarf': return pick({ extras: ['scarf'] }, ['scarf'], '30 14 36 36');
    case 'gloves': return { viewBox: G, prims: [{ layer: 'gloves', fill: 'cold', stroke: 'ink', width: 1, d: circle(7, 12, 5) + circle(17, 12, 5) }] };
    case 'umbrella': return pick({ extras: ['umbrella'] }, ['umbrella'], '56 10 44 60');
  }
}

export const figure = (m: OutfitModel): PictogramData => ({ viewBox: FIGURE_VIEWBOX, prims: figurePrims(m) });

/* ---------------------------------------------------------------- tab icons */

/** Filled when selected, outlined when not: the shape, not colour, carries state. */
export type TabIconKind = 'today' | 'week' | 'trip' | 'wardrobe' | 'settings';

export function tabIcon(kind: TabIconKind, filled: boolean): PictogramData {
  const solid = (d: string): Prim => (filled ? { layer: kind, fill: 'ink', d } : { layer: kind, stroke: 'ink', width: 1.75, d });
  const stroke = (d: string, width = 1.75): Prim => ({ layer: kind, stroke: filled ? 'knock' : 'ink', width, d });
  const p: Prim[] = [];
  switch (kind) {
    case 'today':
      // A figure under the sun: "what to wear, now".
      p.push(solid(circle(17.5, 6.5, 4.5)));
      p.push(solid(circle(8, 9, 2.2)));
      p.push(solid(poly([[5, 13], [11, 13], [13, 15], [13, 18], [11, 18], [11, 22], [5, 22], [5, 18], [3, 18], [3, 15]])));
      break;
    case 'week':
      p.push(solid(rect(3, 5, 18, 16)));
      p.push({ layer: kind, fill: 'ink', d: rect(3, 5, 18, 4) });
      p.push({ layer: kind, stroke: 'ink', width: 1.75, d: line(8, 2, 8, 6) + line(16, 2, 16, 6) });
      p.push(stroke(line(7, 13, 9, 13) + line(11, 13, 13, 13) + line(15, 13, 17, 13) + line(7, 17, 9, 17) + line(11, 17, 13, 17)));
      break;
    case 'trip':
      p.push(solid(rect(3, 8, 18, 12)));
      p.push({ layer: kind, stroke: 'ink', width: 1.75, d: poly([[9, 8], [9, 4], [15, 4], [15, 8]], false) + line(7, 20, 7, 22) + line(17, 20, 17, 22) });
      p.push(stroke(line(3, 13, 21, 13)));
      break;
    case 'wardrobe':
      p.push({ layer: kind, stroke: 'ink', width: 1.75, d: 'M10 6a2 2 0 1 1 2 2v2' });
      p.push(solid(poly([[12, 10], [22, 18], [22, 20], [2, 20], [2, 18]])));
      break;
    case 'settings':
      p.push({ layer: kind, stroke: 'ink', width: 1.75, d: line(3, 6, 21, 6) + line(3, 12, 21, 12) + line(3, 18, 21, 18) });
      p.push({ layer: kind, fill: filled ? 'ink' : 'knock', stroke: 'ink', width: 1.75, d: circle(8, 6, 2.5) + circle(16, 12, 2.5) + circle(10, 18, 2.5) });
      break;
  }
  for (const q of p) q.round = true;
  return { viewBox: G, prims: p };
}
