// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import type { PictogramData, Prim } from './primitives';

/** Body parts: dropped when only the garments are drawn, as on Today. */
const BODY = new Set(['head', 'legs', 'feet', 'arms', 'hands']);
const STROKE = 1.75;

/**
 * The line-art style both concepts use: one 1.75 px rounded stroke for every
 * illustration and icon, so artwork and interface feel drawn by the same hand.
 * Solid shapes become outlines with a quiet semantic fill (ochre tint for
 * insulation, slate tint for rain gear, oatmeal and cotton for knits and
 * base layers). Optional layers drop to 35% opacity instead of dashing.
 * Pure data in, data out: the SVG renderer and the poster canvas share it.
 */
export function lineArt(data: PictogramData, { garmentsOnly = false } = {}): PictogramData {
  const prims: Prim[] = [];
  for (const p of data.prims) {
    if (garmentsOnly && BODY.has(p.layer)) continue;
    const q: Prim = { ...p, round: true };
    if (p.fill) {
      switch (p.fill) {
        case 'ink':
          q.fill = p.tone === 'wet' ? 'wet-tint' : p.tone === 'warm' ? 'warm-tint' : p.layer === 'mid' ? 'card-2' : 'card';
          break;
        case 'knock':
          q.fill = 'card';
          break;
        case 'muted':
          q.fill = 'card-2';
          q.stroke ??= 'muted';
          break;
        case 'cold':
        case 'wet':
          q.fill = 'wet-tint';
          break;
        default:
          break;
      }
      if (p.fill !== 'warm') q.stroke ??= 'ink';
    }
    if (q.stroke === 'knock') {
      q.stroke = 'ink';
      q.width = 1.25;
    } else if (q.stroke) {
      q.width = Math.min(p.width ?? STROKE, STROKE);
      if (q.stroke !== p.stroke || !p.width) q.width = STROKE;
    }
    if (p.dash) {
      delete q.dash;
      q.opacity = 0.35;
      q.fill ??= 'card';
    }
    if (p.layer === 'outer' && p.tone && p.fill) q.glow = p.tone;
    if (p.layer === 'umbrella' && p.fill) q.glow = 'wet';
    prims.push(q);
  }
  // Without the body, crop to the garments so they fill the frame.
  const viewBox = garmentsOnly && data.viewBox === '0 0 96 128' ? '0 -2 104 104' : data.viewBox;
  return { viewBox, prims };
}
