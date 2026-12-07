// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Presenter for a day's answer: the one-line reason, the "your day" chips and
// the one change worth knowing about. Numbers always carry their meaning
// ("feels 1°", never a bare "1°").

import type { Advice, Hour } from '../engine/types';
import type { DayPlan } from '../data/day-plan';
import { actualRange } from '../engine/actual';
import { firstWet, wetFrom, wetWord } from '../engine/rain';
import type { TimeFormatter } from '../engine/time';
import { fmtTemp, type TempUnit } from '../data/units';
import { feelsRange, heroReading } from '../data/why-science';
import { weatherKindFor, type WeatherKind } from '../design/pictograms/glyphs';

/** From these winds, km/h, at the coldest hour, the wind is the reason it feels colder. */
export const WIND_STRONG = 40;
export const WIND_NAMED = 20;

export interface FeelsLine {
  /** °C, for the temperature scale. */
  value: number;
  /** "Feels 1°". */
  feels: string;
  /** "strong wind", "in the sun", or empty. Plain words: no "wind chill". */
  reason: string;
  /** "Air 10°" or "Air 8° to 10°"; the air is secondary. */
  air?: string;
}

const coldestHour = (a: Advice): Hour | undefined =>
  a.hours.find((h) => h.time === (a.science?.coldestHour ?? a.why.coldestHour)) ?? a.hours[0];

export function feelsLine(a: Advice, u: TempUnit): FeelsLine {
  const r = heroReading(a, u);
  // Under the bands the hero number used to be "dress for"; feels-like now leads and dress-for lives in "Why this?".
  const value = r.label === 'Feels like' ? r.value : feelsRange(a).min;
  const h = coldestHour(a);
  const air = actualRange(a.hours);
  let reason = '';
  if (h) {
    const colder = air ? value < air.min - 0.5 : true;
    if (colder && h.wind >= WIND_STRONG) reason = 'strong wind';
    else if (colder && h.wind >= WIND_NAMED) reason = 'feels colder in the wind';
    else if (!colder && h.isDay && h.uv >= 3) reason = 'warmer in the sun';
  }
  const airText = air
    ? fmtTemp(air.min, u) === fmtTemp(air.max, u)
      ? `Air ${fmtTemp(air.min, u)}`
      : `Air ${fmtTemp(air.min, u)} to ${fmtTemp(air.max, u)}`
    : undefined;
  return { value, feels: `Feels ${fmtTemp(value, u)}`, reason, air: airText };
}

export interface ComfortLine {
  /** °C, for the temperature scale. */
  value: number;
  /** "Feels 1° with wind + showers from 09:00": the number and what it's made of, in one line. */
  text: string;
  /** "Air 10°": the thermometer reading, secondary. */
  air?: string;
}

/**
 * The single-line comfort explanation under the verdict (design concepts,
 * "Voice"): feels-like first, then the wind and rain that make it, then the
 * air temperature. Tapping it opens "Why this?".
 */
export function comfortLine(a: Advice, u: TempUnit, fmt: TimeFormatter): ComfortLine {
  const l = feelsLine(a, u);
  const parts: string[] = [];
  if (l.reason === 'strong wind') parts.push('strong wind');
  else if (l.reason === 'feels colder in the wind') parts.push('wind');
  const wet = firstWet(a.hours);
  if (wet) parts.push(`${wetWord(a.hours)} from ${fmt(wet.time)}`);
  const text = l.reason === 'warmer in the sun' ? `${l.feels} in the sun` : parts.length ? `${l.feels} with ${parts.join(' + ')}` : l.feels;
  return { value: l.value, text, air: l.air };
}

export interface DayChip {
  /** "Out 08:30". */
  label: string;
  /** The hour it starts, ISO local time: where it sits on the curve or ribbon. */
  time: string;
  /** "feels 1°". */
  feels: string;
  feelsC: number;
  glyph: WeatherKind;
  strength: 1 | 2 | 3;
  /** The leg the outfit is chosen for. */
  coldest: boolean;
}

/** Feels-like for one hour, on the same model as the headline; defaults to apparent temperature. */
export type FeelsAt = (h: Hour) => number;

function chip(name: string, at: string, hours: Hour[], a: Advice | null, fmt: TimeFormatter, u: TempUnit, coldest: boolean, feelsAt: FeelsAt): DayChip {
  const first = hours[0];
  const c = a ? feelsRange(a).min : Math.min(...hours.map(feelsAt));
  const w = weatherKindFor(first?.code ?? 0, first?.isDay ?? true, Math.max(0, ...hours.map((h) => h.wind)));
  return { label: `${name} ${fmt(at)}`, time: at, feels: `feels ${fmtTemp(c, u)}`, feelsC: c, glyph: w.kind, strength: w.strength, coldest };
}

/**
 * "Your day": the commute as two chips, routines as one each, otherwise the
 * start and end of the time you're out.
 */
export function dayChips(plan: DayPlan, fmt: TimeFormatter, u: TempUnit, feelsAt: FeelsAt = (h) => h.feels): DayChip[] {
  if (plan.legs) {
    return plan.legs.legs.map(({ leg, advice, coldest }) =>
      chip(leg.label, leg.start ?? leg.hours[0].time, leg.hours, advice, fmt, u, coldest && plan.legs!.legs.length > 1, feelsAt));
  }
  if (plan.commute) {
    const c = plan.commute;
    return [
      chip('Out', c.out.hours[0].time, c.out.hours, c.out, fmt, u, c.colder === 'out', feelsAt),
      chip('Back', c.back.hours[0].time, c.back.hours, c.back, fmt, u, c.colder === 'back', feelsAt),
    ];
  }
  const hours = plan.advice.hours;
  if (!hours.length) return [];
  const first = hours[0];
  const last = hours[hours.length - 1];
  if (first === last) return [chip('At', first.time, [first], null, fmt, u, false, feelsAt)];
  return [chip('From', first.time, [first], null, fmt, u, false, feelsAt), chip('Until', last.time, [last], null, fmt, u, false, feelsAt)];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The one change during the day that affects what to wear, or nothing.
 * Calm by default: weather that doesn't change the outfit isn't mentioned.
 */
export function changeNotice(a: Advice, fmt: TimeFormatter): string | undefined {
  const ids = new Set(a.extras.map((e) => e.id));
  const wet = ids.has('waterproof') || ids.has('hood') ? 'take a waterproof' : ids.has('umbrella') ? 'take an umbrella' : '';
  if (wet) {
    const from = wetFrom(a.hours, fmt);
    return from ? `${cap(from)} — ${wet}` : cap(wet);
  }
  if (ids.has('swing')) return 'Warms up while you’re out — wear layers you can take off';
  return undefined;
}
