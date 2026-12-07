// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { CX, HEM, NECK_Y, garment, seams, type OutfitModel, type Sleeve } from './figure';
import { line, poly, rect, type PictogramData, type Prim } from './primitives';

/**
 * The garment stack: the outfit drawn as clothes rather than a person, the
 * way both concepts show it. Built from the figure's own silhouettes on the
 * same grid, in modular layers — base, mid, outer shell, carry items — with
 * the outer layer on top and open at the front, so the jumper and collar
 * show through. Carry items float beside it: hat and sunglasses top left,
 * umbrella top right, gloves bottom right.
 */
export const STACK_VIEWBOX = '-12 -6 124 112';

const S = 1.75;

export function garmentStack(m: OutfitModel): PictogramData {
  const p: Prim[] = [];
  const add = (q: Omit<Prim, 'round'>) => p.push({ width: S, ...q, round: true });
  const covered = !!(m.mid || m.outer);

  if (m.top) {
    const sleeve: Sleeve = m.top === 'tshirt' ? 'short' : 'long';
    add({ layer: 'base', fill: 'card', stroke: 'ink', d: poly(garment(0, sleeve, HEM.base)) });
    if (!covered && sleeve === 'long') add({ layer: 'base', stroke: 'ink', width: 1.25, d: seams(0) });
    if (m.top === 'thermal' && !covered) add({ layer: 'base', stroke: 'ink', width: 1.25, d: line(34, 66, 62, 66) });
  }
  if (m.mid) {
    const e = m.mid === 'light' ? 2 : m.mid === 'thick' ? 4 : 3;
    const opacity = m.midOptional ? 0.35 : undefined;
    add({ layer: 'mid', fill: 'card-2', stroke: 'ink', opacity, d: poly(garment(e, 'long', HEM.mid)) });
    // Ribbed hem and cuffs: a knit, not a shirt.
    add({ layer: 'mid', stroke: 'ink', width: 1.25, opacity, d: line(30 - e, 72 + e, 66 + e, 72 + e) + line(18 - e, 64 + e, 28 - e, 64 + e) + line(68 + e, 64 + e, 78 + e, 64 + e) });
  }
  if (m.top && covered) {
    // The shirt collar peeks over whatever covers it.
    add({ layer: 'collar', fill: 'card', stroke: 'ink', d: poly([[40, 17], [CX, 26], [56, 17]], false) });
  }
  if (m.outer) {
    const e = 6;
    const hem = HEM[m.outer];
    const tone = m.outer === 'waterproof' ? 'wet' : 'warm';
    const opacity = m.outerOptional ? 0.35 : undefined;
    const glow = m.outerOptional ? undefined : tone;
    // Open at the front: a V from the neck shows the layers inside.
    const shell = [...garment(e, 'long', hem), [CX, 44] as [number, number]];
    add({ layer: 'outer', fill: tone === 'wet' ? 'wet-tint' : 'warm-tint', stroke: 'ink', opacity, glow, tone, d: poly(shell) });
    add({
      layer: 'outer',
      stroke: 'ink',
      width: 1.25,
      opacity,
      d:
        line(CX, 44, CX, hem + e) +
        // Lapels, then pockets.
        poly([[40, NECK_Y - e], [36, 32], [CX - 2, 44]], false) +
        poly([[56, NECK_Y - e], [60, 32], [CX + 2, 44]], false) +
        line(32, hem - 10, 40, hem - 10) +
        line(56, hem - 10, 64, hem - 10),
    });
    if (m.outer === 'waterproof') add({ layer: 'outer', stroke: 'ink', opacity, d: 'M34 18A14 14 0 0 1 62 18' });
  }

  if (m.extras.includes('scarf')) add({ layer: 'scarf', fill: 'wet-tint', stroke: 'ink', d: rect(37, 13, 22, 8) + rect(51, 21, 7, 22) });
  if (m.extras.includes('hat')) add({ layer: 'hat', fill: 'wet-tint', stroke: 'ink', d: 'M-6 12A10 10 0 0 1 14 12Z' + rect(-7, 12, 22, 4) });
  if (m.extras.includes('sunglasses')) {
    const y = m.extras.includes('hat') ? 26 : 8;
    add({ layer: 'sunglasses', fill: 'warm-tint', stroke: 'ink', d: rect(-8, y, 9, 6) + rect(4, y, 9, 6) + line(1, y + 2, 4, y + 2) });
  }
  if (m.extras.includes('umbrella')) {
    add({ layer: 'umbrella', fill: 'wet-tint', stroke: 'ink', glow: 'wet', d: 'M80 24A16 16 0 0 1 112 24Z' });
    add({ layer: 'umbrella', stroke: 'ink', d: 'M96 24V60a3 3 0 0 1 -6 0' });
  }
  if (m.extras.includes('gloves')) {
    add({ layer: 'gloves', fill: 'wet-tint', stroke: 'ink', d: 'M88 80h9v14h-9ZM100 80h9v14h-9Z' });
    add({ layer: 'gloves', stroke: 'ink', width: 1.25, d: line(88, 90, 97, 90) + line(100, 90, 109, 90) });
  }
  return { viewBox: STACK_VIEWBOX, prims: p };
}
