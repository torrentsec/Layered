// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import type { Advice, Hour, ItemKind } from '../engine/types';
import { Pictogram, garmentGlyph, garmentStack, lineArt, tabIcon, weatherGlyph, weatherKindFor, type TabIconKind, type WeatherKind } from '../design/pictograms';
import { garmentFor, outfitLabel, outfitModel } from '../presenters/outfit';

/** A garment pictogram, cut from the outfit figure, for layer rows, wardrobe and packing lists. */
export function LayerMark({ kind, category, label, size = 28 }: { kind: ItemKind | 'bottoms' | 'footwear'; category?: string; label?: string; size?: number }) {
  return <Pictogram class="mark" data={lineArt(garmentGlyph(garmentFor(kind, category, label)))} style={{ width: `${size}px`, height: `${size}px` }} />;
}

/** The day's outfit, small, for Week and Trip rows. Decorative: the row says the verdict in words. */
export function MiniFigure({ advice }: { advice: Advice }) {
  return <Pictogram class="mini-figure" data={garmentStack(outfitModel(advice))} />;
}

/** The outfit figure with a text alternative, for when it is the only statement of the outfit. */
export function LabelledFigure({ advice }: { advice: Advice }) {
  return <Pictogram class="mini-figure" data={garmentStack(outfitModel(advice))} label={outfitLabel(advice)} />;
}

export function WeatherMark({ kind, strength, label, size = 20 }: { kind: WeatherKind; strength?: 1 | 2 | 3; label?: string; size?: number }) {
  return <Pictogram class="wx" data={lineArt(weatherGlyph(kind, strength))} label={label} style={{ width: `${size}px`, height: `${size}px` }} />;
}

/** The glyph for a run of hours: the wettest or windiest moment wins, as that's what changes the outfit. */
export function weatherOf(hours: Hour[]): { kind: WeatherKind; strength: 1 | 2 | 3 } {
  if (!hours.length) return { kind: 'cloud', strength: 1 };
  const wet = hours.find((h) => h.precipProb >= 40 || h.precip >= 0.1);
  const h = wet ?? hours[Math.floor(hours.length / 2)];
  return weatherKindFor(h.code, h.isDay, Math.max(...hours.map((x) => x.wind)));
}

export function TabMark({ kind, active }: { kind: TabIconKind; active: boolean }) {
  return <Pictogram data={tabIcon(kind, active)} />;
}

export function Chevron() {
  return (
    <svg class="chev" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3 5 L7 9 L11 5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}
