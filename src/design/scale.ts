// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// The temperature scale: one continuous ramp from cold blue through a neutral
// to warm red, so a 10° morning and a 1° feels-like visibly differ. Yellow is
// not on it: yellow means wet. Lightness rises towards the neutral middle and
// falls again, and the two ends differ in lightness too (cold end darker), so
// it still separates in greyscale and for protan and deutan vision, where
// blue against red survives better than green against red. The number is
// always printed beside the colour; the colour is never the only cue.
const STOPS: [number, string][] = [
  [-10, '#1d2f5c'],
  [0, '#3b5ba5'],
  [6, '#7f98cc'],
  [11, '#c3c9d1'],
  [15, '#d9d2c6'],
  [19, '#e6b3a3'],
  [24, '#d14836'],
  [30, '#8f2a1e'],
];

function lerp(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

export function tempColor(c: number): string {
  if (c <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    const [t0, c0] = STOPS[i - 1];
    if (c <= t1) return lerp(c0, c1, (c - t0) / (t1 - t0));
  }
  return STOPS[STOPS.length - 1][1];
}

/** Text colour that stays readable on top of `tempColor(c)`. */
export function onTempColor(c: number): string {
  return c < 5 || c > 22 ? '#ffffff' : '#111111';
}
