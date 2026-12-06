// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { bandRank } from '../engine/bands';
import type { Advice } from '../engine/types';

const wet = (a: Advice) => a.extras.some((e) => e.tone === 'rain');

/**
 * What a day needs that today doesn't, in two or three words, or nothing.
 * Week highlights only these days: "Do I need to plan anything this week?"
 */
export function weekFlag(today: Advice, day: Advice): string | undefined {
  const colder = bandRank(day.band) > bandRank(today.band);
  const rain = wet(day) && !wet(today);
  if (colder && rain) return 'Warmer layers and rain gear';
  if (colder) return day.band === 'bundle' ? 'Heavy coat' : day.band === 'coat' ? 'Warm coat' : 'Extra layer';
  if (rain) return day.extras.some((e) => e.id === 'waterproof' || e.id === 'hood') ? 'Waterproof' : 'Umbrella';
  return undefined;
}
