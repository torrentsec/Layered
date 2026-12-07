// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { circle, line, poly, rect, type Prim } from './primitives';

/**
 * The outfit figure, Aicher-style: built on a 24-unit grid (4 px a unit in a
 * 96 × 128 box), 45° and 90° angles only. Head is a circle; clothes are
 * nested silhouettes, so the number of layers is countable at a glance:
 *   base  = thin inner outline
 *   mid   = filled shape
 *   outer = larger filled shape with a collar
 * A knocked-out edge separates each layer from the one beneath it, so a coat
 * day shows three stacked edges and a T-shirt day shows one.
 */
export type Top = 'tshirt' | 'longsleeve' | 'thermal';
export type Mid = 'light' | 'jumper' | 'thick';
export type Outer = 'jacket' | 'coat' | 'heavy' | 'waterproof';
export type Legs = 'shorts' | 'trousers';
export type Feet = 'shoes' | 'boots' | 'sandals';
export type FigureExtra = 'umbrella' | 'hat' | 'scarf' | 'gloves' | 'sunglasses';

export interface OutfitModel {
  top: Top | null;
  mid: Mid | null;
  /** The mid layer is optional: drawn as a dashed outline. */
  midOptional?: boolean;
  outer: Outer | null;
  outerOptional?: boolean;
  legs: Legs;
  feet: Feet;
  extras: FigureExtra[];
}

export const FIGURE_VIEWBOX = '0 0 96 128';
export const CX = 48;
export const NECK_Y = 24;

export type Sleeve = 'short' | 'long';

/** One garment silhouette, grown outward by `e` from the base outline. */
export function garment(e: number, sleeve: Sleeve, hem: number): [number, number][] {
  const left: [number, number][] =
    sleeve === 'long'
      ? [
          [40, NECK_Y - e],
          [28 - e, NECK_Y - e],
          [18 - e, 34 - e],
          [18 - e, 68 + e],
          // Long sleeves are fused to the body below the cuff; the seam is a knock-out line.
          [28 - e, 68 + e],
        ]
      : [
          [40, NECK_Y - e],
          [28 - e, NECK_Y - e],
          [16 - e, 36 - e],
          [22 - e, 42 + e],
          [28 - e, 36 + e],
        ];
  const pts: [number, number][] = [...left, [28 - e, hem + e]];
  const mirrored = [...pts].reverse().map(([x, y]) => [2 * CX - x, y] as [number, number]);
  return [...pts, ...mirrored];
}

export const seams = (e: number): string => `${line(28 - e, 40, 28 - e, 68 + e)}${line(68 + e, 40, 68 + e, 68 + e)}`;

export const HEM = { base: 74, mid: 76, jacket: 84, coat: 92, heavy: 96, waterproof: 86 } as const;

export function figurePrims(m: OutfitModel): Prim[] {
  const out: Prim[] = [];
  const longest = m.outer ? 6 : m.mid ? 3 : 0;

  // Legs first, so the clothes sit over the hips.
  if (m.legs === 'shorts') {
    out.push({ layer: 'legs', fill: 'ink', d: rect(32, 70, 14, 20) + rect(50, 70, 14, 20) });
    out.push({ layer: 'legs', fill: 'ink', d: rect(35, 90, 8, 26) + rect(53, 90, 8, 26) });
  } else {
    out.push({ layer: 'legs', fill: 'ink', d: rect(32, 70, 14, 46) + rect(50, 70, 14, 46) });
  }
  if (m.feet === 'boots') out.push({ layer: 'feet', fill: 'ink', d: rect(30, 106, 16, 16) + rect(50, 106, 16, 16) });
  else if (m.feet === 'sandals') out.push({ layer: 'feet', fill: 'ink', d: rect(30, 120, 16, 2) + rect(50, 120, 16, 2) });
  else out.push({ layer: 'feet', fill: 'ink', d: rect(28, 116, 18, 6) + rect(50, 116, 18, 6) });

  // Bare arms on a short-sleeve day, so the figure still reads as a person.
  if (m.top === 'tshirt' && !m.mid && !m.outer) out.push({ layer: 'arms', fill: 'ink', d: rect(17, 42, 5, 22) + rect(74, 42, 5, 22) });

  let beneath = false;
  if (m.outer) {
    const e = 6;
    const hem = HEM[m.outer];
    const d = poly(garment(e, 'long', hem));
    const tone = m.outer === 'waterproof' ? 'wet' : 'warm';
    if (m.outerOptional) out.push({ layer: 'outer', stroke: 'ink', width: 2, dash: '4 4', d, tone });
    else {
      out.push({ layer: 'outer', fill: 'ink', d, tone });
      // Collar and front opening: what makes a coat read as a coat.
      out.push({
        layer: 'outer',
        stroke: 'knock',
        width: 2,
        d: poly([[38, NECK_Y - e], [CX, 40], [58, NECK_Y - e]], false) + line(CX, 40, CX, hem + e) + seams(e),
      });
      if (m.outer === 'waterproof') out.push({ layer: 'outer', stroke: 'ink', width: 3, d: 'M33 18A15 15 0 0 1 63 18' });
      beneath = true;
    }
  }
  if (m.mid) {
    const e = m.mid === 'light' ? 2 : m.mid === 'thick' ? 4 : 3;
    const d = poly(garment(e, 'long', HEM.mid));
    if (m.midOptional) out.push({ layer: 'mid', stroke: beneath ? 'knock' : 'ink', width: 2, dash: '4 4', d });
    else {
      out.push({ layer: 'mid', fill: 'ink', stroke: beneath ? 'knock' : undefined, width: 2, d });
      out.push({ layer: 'mid', stroke: 'knock', width: 1.5, d: seams(e) });
      beneath = true;
    }
  }
  if (m.top) {
    const sleeve: Sleeve = m.top === 'tshirt' ? 'short' : 'long';
    const d = poly(garment(0, sleeve, HEM.base));
    out.push({ layer: 'base', stroke: beneath ? 'knock' : 'ink', fill: beneath ? undefined : 'knock', width: beneath ? 1.5 : 2.5, d });
    if (m.top === 'thermal') out.push({ layer: 'base', stroke: beneath ? 'knock' : 'ink', width: 1.5, d: line(34, 66, 62, 66) });
    if (!beneath && sleeve === 'long') out.push({ layer: 'base', stroke: 'ink', width: 2, d: seams(0) });
  }

  if (m.extras.includes('scarf')) out.push({ layer: 'scarf', fill: 'cold', stroke: 'ink', width: 1, d: rect(37, 19, 22, 8) + rect(51, 27, 7, 20) });
  const sleeves = m.outer || m.mid || (m.top && m.top !== 'tshirt');
  const handY = sleeves ? 68 + longest + 5 : 67;
  const handX = sleeves ? 23 - longest : 19.5;
  if (m.extras.includes('gloves')) {
    out.push({ layer: 'gloves', fill: 'cold', stroke: 'ink', width: 1, d: circle(handX, handY, 5) + circle(2 * CX - handX, handY, 5) });
  } else if (m.top || m.mid || m.outer) {
    out.push({ layer: 'hands', fill: 'ink', d: circle(handX, handY, 3.5) + circle(2 * CX - handX, handY, 3.5) });
  }

  out.push({ layer: 'head', fill: 'ink', d: circle(CX, 12, 9) });
  if (m.extras.includes('hat')) out.push({ layer: 'hat', fill: 'cold', stroke: 'ink', width: 1, d: 'M38 10A10 10 0 0 1 58 10Z' + rect(37, 9, 22, 4) });
  if (m.extras.includes('sunglasses')) out.push({ layer: 'sunglasses', fill: 'warm', d: rect(40, 9, 7, 4) + rect(49, 9, 7, 4) + rect(46, 10, 4, 1.5) });
  if (m.extras.includes('umbrella')) {
    out.push({ layer: 'umbrella', fill: 'wet', stroke: 'ink', width: 1.5, d: 'M58 32A18 18 0 0 1 94 32Z' });
    out.push({ layer: 'umbrella', stroke: 'ink', width: 2.5, d: 'M76 32V66a4 4 0 0 1 -8 0' });
  }
  return out;
}
