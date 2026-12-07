// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Pictograms are data, not markup: a list of paths with a colour *role* each.
// The same list draws as SVG in the app and on a canvas for the share poster,
// so the figure on the poster is the figure on Today.

/** What a colour means, never which colour it is. Resolved by the renderer. */
export type Role = 'ink' | 'knock' | 'muted' | 'cold' | 'warm' | 'wet' | 'card' | 'card-2' | 'warm-tint' | 'wet-tint';

export interface Prim {
  d: string;
  fill?: Role;
  stroke?: Role;
  width?: number;
  dash?: string;
  /** Groups prims for the layering animation, e.g. "outer" or "umbrella". */
  layer: string;
  /** What this garment does for you: insulates (warm) or sheds rain and wind (wet). */
  tone?: 'warm' | 'wet';
  /** 0–1; optional layers sit at 0.35. */
  opacity?: number;
  /** An ambient glow (Concept B): warm for insulation, wet for rain gear. */
  glow?: 'warm' | 'wet';
  round?: boolean;
}

export interface PictogramData {
  viewBox: string;
  prims: Prim[];
}

/** One grid unit of the 24-unit Aicher grid, in viewBox units of a 96-wide figure. */
export const U = 4;

export const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const rect = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}Z`;

export const poly = (pts: [number, number][], close = true): string =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('') + (close ? 'Z' : '');

export const line = (x1: number, y1: number, x2: number, y2: number): string => `M${x1} ${y1}L${x2} ${y2}`;

const round = (n: number) => Math.round(n * 100) / 100;
