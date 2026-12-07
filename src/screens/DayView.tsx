// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import '../styles/today.css';
import { useId, useState } from 'preact/hooks';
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
import { Drawer } from '../components/Drawer';
import { WeatherMark } from '../components/Marks';
import { CommuteCurve, HourRibbon } from '../components/DayTimeline';
import { conceptOf } from '../theme';
import { Pictogram, garmentStack } from '../design/pictograms';
import { tempColor } from '../design/scale';
import { outfitLabel, outfitModel } from '../presenters/outfit';
import { changeNotice, comfortLine, dayChips } from '../presenters/day';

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
  /** Rendered after the day's detail (the "Adjust" drawer on Today). */
  controls?: preact.ComponentChildren;
  /** One-tap activity pill, under the hero card (Atmospheric concept on Today). */
  quick?: preact.ComponentChildren;
  /** Inside the detail drawer, with the hours and daylight (air quality on Today). */
  detail?: preact.ComponentChildren;
  /** Extra cards under the chart (heads-ups, feedback). */
  footer?: preact.ComponentChildren;
}

export function DayView({ forecast, date, activity, duration, commute, effort, routines, primary, controls, quick, detail, footer }: Props) {
  const s = settings.value;
  const units = s.units;
  const [why, setWhy] = useState(false);
  const wearId = useId();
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
  // The chips use the same feels-like model as the headline, so the numbers agree.
  const stripByTime = new Map(plan.dayHours.map((h, i) => [h.time, stripFeels?.[i] ?? null]));
  const chips = dayChips({ ...plan, advice }, fmt, units.temp, (h) => stripByTime.get(h.time) ?? h.feels);
  const notice = changeNotice(advice, fmt);
  const notes = plan.legs?.notes ?? c?.notes ?? [];
  const Verdict = primary ? 'h1' : 'h2';
  const label = outfitLabel(advice);

  const comfortText = comfortLine(advice, units.temp, fmt);
  const atmospheric = conceptOf(s.concept) === 'atmospheric';
  const timeline = { hours: plan.dayHours, feels: stripFeels, inWindow: plan.windowTimes, chips, units };
  const wear = (
    <>
      <LayerList advice={advice} />
      <ExtraChips advice={advice} units={units} />
    </>
  );

  return (
    <>
      {/* Decision first: verdict, the clothes, one line of why, all in one card. */}
      <section class="answer hero-card card" aria-label="What to wear">
        <Verdict class={primary ? 'verdict large-title' : 'verdict'} tabIndex={primary ? -1 : undefined}>{advice.verdict}</Verdict>
        <button type="button" class="figure-btn" onClick={() => setWhy(true)} aria-label={`${label}. Why this?`}>
          <Pictogram class="outfit-figure" data={garmentStack(outfitModel(advice))} grouped />
        </button>
        <button type="button" class="comfort-line" onClick={() => setWhy(true)}>
          <span class="temp-key" style={{ background: tempColor(comfortText.value) }} aria-hidden="true" />
          <span class="comfort-text">
            <span class="feels num">{comfortText.text}</span>
            {comfortText.air && <span class="air num"><span aria-hidden="true"> · </span>{comfortText.air}</span>}
          </span>
          <span class="visually-hidden">. Why this?</span>
          <span class="more-link" aria-hidden="true" />
        </button>
        {!atmospheric && wear}
        {certainty === 'low' && <p class="rough-guide">{ROUGH_GUIDE_NOTE}</p>}
      </section>

      {quick}
      {notice && (
        <p class="notice">
          <WeatherMark kind={/umbrella|waterproof/.test(notice) ? 'rain' : 'sun'} size={20} />
          <span>{notice}</span>
        </p>
      )}
      {atmospheric ? <HourRibbon {...timeline} /> : <CommuteCurve {...timeline} />}
      {atmospheric && (
        <section class="card wear-card" aria-labelledby={wearId}>
          <h2 id={wearId} class="card-title">Your layers</h2>
          {wear}
        </section>
      )}
      {notes.length > 0 && (
        <ul class="card notes" aria-label="Notes on your day">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}

      {flagOn('feels-in-clothes') && <FeelsInClothes advice={advice} place={placeOf(forecast)} />}
      <Limitations advice={advice} />

      {controls}

      {/* Progressive disclosure: the detail is a tap away, never in the way. */}
      <Drawer
        summary={
          <>
            <span class="grow">{atmospheric ? 'Rain, air and daylight' : 'Hour by hour, air and daylight'}</span>
            {rain.length > 0 && <span class="meta drawer-hint">{rainSummary(rain, fmt)}</span>}
          </>
        }
      >
        {!atmospheric && <HourlyStrip hours={plan.dayHours} inWindow={plan.windowTimes} units={units} feels={stripFeels} />}
        {rain.length > 0 && <p class="drawer-line">{rainSummary(rain, fmt)}</p>}
        {info?.sunrise && info.sunset && (
          <p class="drawer-line meta">
            Sunrise {fmt(info.sunrise)} · Sunset {fmt(info.sunset)}
          </p>
        )}
        {detail}
      </Drawer>
      {footer}

      <Sheet open={why} title="Why this?" onClose={() => setWhy(false)}>
        <WhyBody advice={advice} units={units} margin={marginShown?.show ? marginShown : undefined} />
      </Sheet>
    </>
  );
}
