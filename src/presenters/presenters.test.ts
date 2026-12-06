// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { describe, expect, it } from 'vitest';
import { advise } from '../engine/advise';
import { day } from '../engine/__tests__/fixtures';
import { fmt24 } from '../engine/time';
import { figurePrims } from '../design/pictograms/figure';
import { weatherKindFor } from '../design/pictograms/glyphs';
import { outfitLabel, outfitModel, garmentFor } from './outfit';
import { changeNotice, dayChips, feelsLine } from './day';
import { weekFlag } from './week';

const at = (feels: number, over: Parameters<typeof day>[1] = () => ({})) =>
  advise({ hours: day(6, (i) => ({ feels, temp: feels + 4, ...over(i) })), activity: 'walking' })!;

describe('outfit figure', () => {
  it('a T-shirt day draws one garment shape and shorts', () => {
    const m = outfitModel(at(25));
    expect(m).toMatchObject({ top: 'tshirt', mid: null, outer: null, legs: 'shorts' });
    const garments = figurePrims(m).filter((p) => ['base', 'mid', 'outer'].includes(p.layer));
    expect(new Set(garments.map((p) => p.layer))).toEqual(new Set(['base']));
  });

  it('a coat day stacks three layers, outer to inner', () => {
    const m = outfitModel(at(4));
    expect(m).toMatchObject({ top: 'longsleeve', mid: 'jumper', outer: 'coat' });
    const order = [...new Set(figurePrims(m).map((p) => p.layer))].filter((l) => ['base', 'mid', 'outer'].includes(l));
    expect(order).toEqual(['outer', 'mid', 'base']);
  });

  it('a bundle-up day is a heavy coat with a thermal base and the cold extras', () => {
    const m = outfitModel(at(-6));
    expect(m).toMatchObject({ top: 'thermal', mid: 'thick', outer: 'heavy' });
    expect(m.extras).toEqual(expect.arrayContaining(['gloves', 'hat', 'scarf']));
  });

  it('an optional layer is dashed, never filled', () => {
    const m = outfitModel(at(18));
    expect(m.midOptional).toBe(true);
    const mid = figurePrims(m).filter((p) => p.layer === 'mid');
    expect(mid.every((p) => p.dash && !p.fill)).toBe(true);
  });

  it('rain puts an umbrella on the figure', () => {
    expect(outfitModel(at(10, () => ({ precipProb: 80, precip: 1, code: 61 }))).extras).toContain('umbrella');
  });

  it('has a full text alternative', () => {
    expect(outfitLabel(at(-6))).toMatch(/^Outfit: thermal base layer, thick jumper, heavy coat, .*gloves/);
  });

  it('every garment kind has a glyph', () => {
    expect(garmentFor('outer', 'waterproof-jacket')).toBe('waterproof');
    expect(garmentFor('footwear', 'sandals', 'Sandals')).toBe('sandals');
    expect(garmentFor('accessory', 'gloves', 'Gloves')).toBe('gloves');
  });
});

describe('weather glyphs', () => {
  it('maps codes to the shared grid', () => {
    expect(weatherKindFor(0).kind).toBe('sun');
    expect(weatherKindFor(0, false).kind).toBe('night');
    expect(weatherKindFor(61).kind).toBe('rain');
    expect(weatherKindFor(53).kind).toBe('drizzle');
    expect(weatherKindFor(73).kind).toBe('snow');
    expect(weatherKindFor(3, true, 40)).toEqual({ kind: 'wind', strength: 2 });
    // Wind never hides rain.
    expect(weatherKindFor(61, true, 60).kind).toBe('rain');
  });
});

describe('day presenter', () => {
  it('leads with feels-like and gives the wind as the reason', () => {
    const line = feelsLine(at(1, () => ({ wind: 45 })), 'c');
    expect(line.feels).toBe('Feels 1°');
    expect(line.reason).toBe('strong wind');
    expect(line.air).toBe('Air 5°');
  });

  it('says nothing about the wind when it is calm', () => {
    expect(feelsLine(at(8, () => ({ wind: 5 })), 'c').reason).toBe('');
  });

  it('gives the start and end of the window when there is no commute', () => {
    const a = at(8);
    const chips = dayChips({ advice: a, dayHours: a.hours, windowTimes: new Set() }, fmt24, 'c');
    expect(chips.map((c) => c.label)).toEqual(['From 08:00', 'Until 13:00']);
    expect(chips[0].feels).toBe('feels 8°');
  });

  it('names rain only when it changes what to bring', () => {
    expect(changeNotice(at(10), fmt24)).toBeUndefined();
    const wet = at(10, (i) => (i >= 3 ? { precipProb: 80, precip: 1, code: 61 } : {}));
    expect(changeNotice(wet, fmt24)).toBe('Showers from around 11:00 — take a waterproof');
  });
});

describe('week presenter', () => {
  it('flags only days that need something today does not', () => {
    expect(weekFlag(at(10), at(10))).toBeUndefined();
    expect(weekFlag(at(10), at(4))).toBe('Warm coat');
    expect(weekFlag(at(10), at(10, () => ({ precipProb: 80, precip: 0.2, code: 61 })))).toMatch(/Umbrella|Waterproof/);
    // A warmer day needs nothing new.
    expect(weekFlag(at(4), at(15))).toBeUndefined();
  });
});
