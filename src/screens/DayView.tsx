// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { useState } from 'preact/hooks';
import type { Forecast } from '../data/forecast-types';
import { daysBetween, timeFmt } from '../data/format';
import { ratings, settings, inventory, comfort, type Routine } from '../data/store';
import { ROUGH_GUIDE_NOTE, certaintyFor, hedgeRequirements } from '../engine/certainty';
import { rainSummary } from '../engine/rain';
import { localNow } from '../engine/time';
import type { Activity, Effort } from '../engine/types';
import { flagSite, planDay, restOfDay } from '../state/advice';
import { placeOf } from '../data/day-plan';
import { hourlyFeels } from '../data/why-science';
import { adviceMargin, marginText } from '../data/margin-text';
import { flagOn } from '../data/flags';
import { ExtraChips, HourlyStrip, LayerList, Limitations, WhyBody } from '../components/AdviceParts';
import { FeelsInClothes } from '../components/FeelsInClothes';
import { Sheet } from '../components/Sheet';
import { WeatherMark } from '../components/Marks';
import { Pictogram, figure } from '../design/pictograms';
import { tempColor } from '../design/scale';
import { outfitLabel, outfitModel } from '../presenters/outfit';
import { changeNotice, dayChips, feelsLine } from '../presenters/day';

interface Props {
  forecast: Forecast;
  date: string;
  activity?: Activity;
  duration?: number;
  commute?: boolean;
  effort?: Effort;
  /** Only Today passes these; other days plan without routines. */
  routines?: Routine[];
  /** Today's answer is the page's main heading, so it is read first (design brief: "Verdict first"). */
  primary?: boolean;
  /** Rendered between the outfit and the hourly chart (pickers on Today). */
  controls?: preact.ComponentChildren;
  /** Extra cards under the chart (heads-ups, feedback). */
  footer?: preact.ComponentChildren;
}

export function DayView({ forecast, date, activity, duration, commute, effort, routines, primary, controls, footer }: Props) {
  const s = settings.value;
  const units = s.units;
  const [why, setWhy] = useState(false);
  const plan = planDay(forecast, date, { settings: s, ratings: ratings.value, inventory: inventory.value, comfort: comfort.value, activity, duration, commute, effort, routines });
  const info = forecast.days.find((d) => d.date === date);
  const fmt = timeFmt(units.clock);

  if (!plan) {
    return (
      <div class="empty">
        <h2>Nothing left to plan</h2>
        <p>The forecast for this day has run out. Check the Week view.</p>
      </div>
    );
  }
  const { commute: c } = plan;
  const certainty = certaintyFor(daysBetween(localNow(forecast.utcOffsetSeconds).slice(0, 10), date), plan.advice.hours);
  const advice = plan.advice.requirements
    ? { ...plan.advice, requirements: hedgeRequirements(plan.advice.requirements, certainty) }
    : plan.advice;
  const rain = restOfDay(plan.dayHours, date);
  // The same place the planner hands the science engine, so window hours match "Why this?".
  const stripFeels = !advice.science ? undefined
    : hourlyFeels(plan.dayHours, advice, { ...placeOf(forecast), site: flagSite() });
  const margin = why && advice.science ? adviceMargin(advice, placeOf(forecast), effort) : undefined;
  // Only when a small miss would change the advice; otherwise the section is noise (Sprint 7, #88).
  const marginShown = margin && marginText(margin, units.temp);
  const line = feelsLine(advice, units.temp);
  // The chips use the same feels-like model as the headline, so the numbers agree.
  const stripByTime = new Map(plan.dayHours.map((h, i) => [h.time, stripFeels?.[i] ?? null]));
  const chips = dayChips({ ...plan, advice }, fmt, units.temp, (h) => stripByTime.get(h.time) ?? h.feels);
  const notice = changeNotice(advice, fmt);
  const notes = plan.legs?.notes ?? c?.notes ?? [];
  const Verdict = primary ? 'h1' : 'h2';
  const label = outfitLabel(advice);

  return (
    <>
      <section class="answer" aria-label="What to wear">
        <Verdict class={primary ? 'verdict large-title' : 'verdict'} tabIndex={primary ? -1 : undefined}>{advice.verdict}</Verdict>
        <button type="button" class="figure-btn" onClick={() => setWhy(true)} aria-label={`${label}. Why this?`}>
          <Pictogram class="outfit-figure" data={figure(outfitModel(advice))} grouped />
        </button>
        <p class="feels-line">
          <span class="temp-key" style={{ background: tempColor(line.value) }} aria-hidden="true" />
          <span class="feels num">{line.feels}</span>
          {line.reason && <span class="reason"> — {line.reason}</span>}
        </p>
        <p class="answer-sub">
          {line.air && <span class="num">{line.air}</span>}
          {line.air && <span aria-hidden="true"> · </span>}
          <button type="button" class="text-btn" onClick={() => setWhy(true)}>Why this?</button>
        </p>
        <p class="summary">{advice.summary}</p>
        {certainty === 'low' && <p class="rough-guide">{ROUGH_GUIDE_NOTE}</p>}
      </section>

      {chips.length > 0 && (
        <ul class="day-strip" aria-label="Your day">
          {chips.map((ch) => (
            <li key={ch.label} class={ch.coldest ? 'day-chip coldest' : 'day-chip'}>
              <WeatherMark kind={ch.glyph} strength={ch.strength} size={24} />
              <span class="day-chip-text">
                <span class="day-chip-when">{ch.label}</span>
                <span class="day-chip-feels num">
                  <span class="temp-key" style={{ background: tempColor(ch.feelsC) }} aria-hidden="true" />
                  {ch.feels}
                </span>
                {ch.coldest && <span class="day-chip-note">dressed for this</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {notice && (
        <p class="notice">
          <WeatherMark kind={/umbrella|waterproof/.test(notice) ? 'rain' : 'sun'} size={20} />
          <span>{notice}</span>
        </p>
      )}
      {notes.length > 0 && (
        <ul class="card notes" aria-label="Notes on your day">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}

      {flagOn('feels-in-clothes') && <FeelsInClothes advice={advice} place={placeOf(forecast)} />}

      <h2 class="group-title">What to wear</h2>
      <LayerList advice={advice} />
      <ExtraChips advice={advice} units={units} />
      <Limitations advice={advice} />

      {controls}

      <h2 class="group-title">Next hours</h2>
      <HourlyStrip hours={plan.dayHours} inWindow={plan.windowTimes} units={units} feels={stripFeels} />
      {rain.length > 0 && <p class="card" style={{ margin: '4px 0 12px' }}>{rainSummary(rain, fmt)}</p>}
      {info?.sunrise && info.sunset && (
        <p class="small-print" style={{ margin: '0 4px' }}>
          Sunrise {fmt(info.sunrise)} · Sunset {fmt(info.sunset)}
        </p>
      )}
      {footer}

      <Sheet open={why} title="Why this?" onClose={() => setWhy(false)}>
        <WhyBody advice={advice} units={units} margin={marginShown?.show ? marginShown : undefined} />
      </Sheet>
    </>
  );
}
