// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Presenter: turns the engine's advice into what the outfit figure draws and
// what a screen reader says about it. Pure, so it is tested without a DOM.

import type { Advice, LayerAdvice } from '../engine/types';
import type { FigureExtra, Mid, OutfitModel, Outer, Top } from '../design/pictograms/figure';
import type { GarmentKind } from '../design/pictograms/glyphs';
import { genericName } from '../data/advice-text';

const has = (l: LayerAdvice, re: RegExp) => re.test(l.label) || re.test(l.category ?? '');

function topOf(l: LayerAdvice): Top {
  if (l.category === 'tshirt' || has(l, /t-shirt/i)) return 'tshirt';
  if (l.category === 'thermal' || has(l, /thermal/i)) return 'thermal';
  return 'longsleeve';
}

function midOf(l: LayerAdvice): Mid {
  if (l.thickness === 'thin' || (!l.thickness && has(l, /light/i))) return 'light';
  if (l.thickness === 'thick' || (!l.thickness && has(l, /thick/i))) return 'thick';
  return 'jumper';
}

function outerOf(l: LayerAdvice): Outer {
  if (l.category === 'waterproof-jacket' || has(l, /waterproof|rain/i)) return 'waterproof';
  if (l.thickness === 'thick' || has(l, /heavy|parka/i)) return 'heavy';
  if (l.category === 'light-jacket' || (!l.category && /jacket/i.test(l.label))) return 'jacket';
  return 'coat';
}

const FIGURE_EXTRAS: FigureExtra[] = ['umbrella', 'hat', 'scarf', 'gloves', 'sunglasses'];

/** The figure for an outfit: `layers` defaults to the suggestion, or pass an alternative. */
export function outfitModel(advice: Advice, layers: LayerAdvice[] = advice.layers): OutfitModel {
  const base = layers.find((l) => l.kind === 'base');
  const mid = layers.find((l) => l.kind === 'mid');
  const outer = layers.find((l) => l.kind === 'outer');
  const bottoms = layers.find((l) => l.kind === 'bottoms');
  const footwear = layers.find((l) => l.kind === 'footwear');
  const extraIds = new Set(advice.extras.map((e) => e.id));
  const shorts = bottoms ? has(bottoms, /shorts/i) : advice.band === 'tshirt';
  const boots = extraIds.has('boots') || (footwear ? has(footwear, /boot|waterproof/i) : false);
  const sandals = footwear ? has(footwear, /sandal/i) : false;
  return {
    top: base ? topOf(base) : null,
    mid: mid ? midOf(mid) : null,
    midOptional: !!mid?.optional,
    outer: outer ? outerOf(outer) : null,
    outerOptional: !!outer?.optional,
    legs: shorts ? 'shorts' : 'trousers',
    feet: boots ? 'boots' : sandals ? 'sandals' : 'shoes',
    extras: FIGURE_EXTRAS.filter((x) => extraIds.has(x)),
  };
}

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** The figure's text alternative, e.g. "Outfit: base layer, jumper, warm coat, gloves". */
export function outfitLabel(advice: Advice, layers: LayerAdvice[] = advice.layers): string {
  const worn = layers
    .filter((l) => l.kind === 'base' || l.kind === 'mid' || l.kind === 'outer')
    .map((l) => lower(l.nickname ? `your ${l.nickname}` : genericName(l)) + (l.optional ? ' (optional)' : ''));
  const extras = advice.extras.filter((e) => FIGURE_EXTRAS.includes(e.id as FigureExtra)).map((e) => lower(e.label));
  return `Outfit: ${[...worn, ...extras].join(', ')}`;
}

/** The glyph for one advised layer or wardrobe category. */
export function garmentFor(kind: LayerAdvice['kind'] | 'accessory', category?: string, label = ''): GarmentKind {
  const l = { kind, label, category } as LayerAdvice;
  switch (kind) {
    case 'base': {
      const t = topOf(l);
      return t;
    }
    case 'mid':
      return midOf(l) === 'light' ? 'light-mid' : 'jumper';
    case 'outer': {
      const o = outerOf(l);
      return o === 'heavy' ? 'coat' : o;
    }
    case 'bottoms':
      return has(l, /shorts/i) ? 'shorts' : 'trousers';
    case 'footwear':
      return has(l, /sandal/i) ? 'sandals' : has(l, /boot|waterproof/i) ? 'boots' : 'shoes';
    case 'accessory':
      if (has(l, /umbrella/i)) return 'umbrella';
      if (has(l, /scarf|scarves/i)) return 'scarf';
      if (has(l, /glove/i)) return 'gloves';
      return 'hat';
  }
}
