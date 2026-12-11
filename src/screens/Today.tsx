// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { useEffect, useRef, useState } from 'preact/hooks';
import { ACTIVITIES, ACTIVITY_LABEL, EFFORTS, EFFORT_LABEL, scalesWithEffort } from '../engine/activity';
import { localNow } from '../engine/time';
import type { Activity, Effort } from '../engine/types';
import { longDate, timeFmt, weekday } from '../data/format';
import { patchSettings, routines, settings } from '../data/store';
import { currentPlace, forecastState, loadForecast } from '../state/forecast';
import { DayView } from './DayView';
import { AirChips, FeedbackCard, HeadsUps } from '../components/TodayExtras';
import { outForAfter, type Swap } from '../state/out-for';
import { planDay } from '../state/advice';
import { comfort, inventory, ratings } from '../data/store';
import type { Forecast } from '../data/forecast-types';
import { PlaceSheet, placeLabel } from '../components/PlaceSheet';
import { Segmented } from '../components/Segmented';
import { Chevron } from '../components/Marks';
import { haptic } from '../components/haptics';
import { SharePoster } from '../components/SharePoster';
import { Drawer } from '../components/Drawer';
import { conceptOf } from '../theme';
import { LangToggle } from '../components/LangToggle';

const DURATIONS = [2, 5, 10].map((h) => ({ value: h, label: `${h} h` }));
const EFFORT_OPTIONS = EFFORTS.map((e) => ({ value: e, label: EFFORT_LABEL[e] }));

export function Today() {
  const s = settings.value;
  const place = currentPlace.value;
  const st = forecastState.value;
  const [placesOpen, setPlacesOpen] = useState(false);
  const [activity, setActivity] = useState<Activity>(s.activity);
  const [effort, setEffort] = useState<Effort>('steady');
  const [duration, setDuration] = useState(s.duration);
  const swap = useRef<Swap | null>(null);
  const pickActivity = (a: Activity) => {
    const next = outForAfter(a, { duration, swap: swap.current });
    swap.current = next.swap;
    setDuration(next.duration);
    setActivity(a);
  };
  const pickDuration = (h: number) => {
    swap.current = null;
    setDuration(h);
  };

  useEffect(() => {
    void loadForecast();
  }, [place?.id, place?.lat, place?.lon]);

  const title = place ? placeLabel(place) : 'Layered';
  const f = st.forecast;
  const now = f ? localNow(f.utcOffsetSeconds) : '';
  const date = now.slice(0, 10);
  const fmt = timeFmt(s.units.clock);
  const commuteDay = s.commute.enabled && date && s.commute.days.includes(weekday(date));
  const dayEffort = scalesWithEffort(activity) ? effort : undefined;
  const concept = conceptOf(s.concept);
  const adjustSummary = [ACTIVITY_LABEL[activity], commuteDay ? `out ${s.commute.out}, back ${s.commute.back}` : `${duration} h out`].join(' · ');

  return (
    <>
      {/* A compact header: where and when, quietly. The answer below is the page's heading. */}
      <header class="compact-head">
        {/* Without an answer to lead with, the place is the page's heading. */}
        {!f && <h1 class="visually-hidden large-title" tabIndex={-1}>{title}</h1>}
        <div class="compact-row">
          <button type="button" class="place-btn" onClick={() => setPlacesOpen(true)} aria-label={`Place: ${title}. Change place or plan a trip`}>
            <span>{title}</span>
            <Chevron />
          </button>
          {f && <span class="head-date"><span aria-hidden="true">· </span>{longDate(date)}</span>}
          <span class="grow" />
          {place && f && <SharePoster forecast={f} date={date} place={title} activity={activity} duration={duration} effort={dayEffort} />}
          <LangToggle />
        </div>
        {f && (() => {
          const at = fmt(localNow(f.utcOffsetSeconds, f.fetchedAt));
          const via = f.source === 'met-norway' ? ' · via MET Norway' : '';
          // Quiet when fresh; only stale data earns attention, with a shape and words, not colour.
          return st.stale
            ? <p class="updated stale"><span class="stale-mark" aria-hidden="true">!</span>Offline · Last updated {at}{via}</p>
            : <p class="updated">Updated {at}{via}</p>;
        })()}
      </header>
      <main>
        {!place && (
          <div class="empty">
            <h2>Where are you?</h2>
            <p>Layered needs a place to read the forecast for.</p>
            <button type="button" class="btn" onClick={() => setPlacesOpen(true)}>Choose a place</button>
          </div>
        )}
        {place && st.status === 'loading' && !f && <p class="empty" aria-live="polite">Reading the sky…</p>}
        {place && st.status === 'error' && (
          <div class="empty" role="alert">
            <h2>No forecast</h2>
            <p>{st.error}</p>
            <button type="button" class="btn" onClick={() => void loadForecast(true)}>Try again</button>
          </div>
        )}
        {place && f && (
          <DayView
            forecast={f}
            date={date}
            activity={activity}
            effort={dayEffort}
            duration={duration}
            routines={routines.value}
            primary
            detail={<AirChips lat={place.lat} lon={place.lon} date={date} />}
            footer={
              <>
                <HeadsUps hours={f.hours.filter((h) => h.time.slice(0, 13) >= now.slice(0, 13)).slice(0, 24)} units={s.units} />
                <TodayFeedback forecast={f} date={date} now={now} activity={activity} effort={dayEffort} duration={duration} />
              </>
            }
            quick={concept === 'atmospheric' && <ActivityPill value={activity} onPick={pickActivity} />}
            controls={
              <Drawer class="adjust" summary={<span class="grow">Adjust<span class="sub">{adjustSummary}</span></span>}>
                <section aria-label="Your plans" class="drawer-body">
                <h2 class="group-title" style={{ marginTop: 0 }}>Activity</h2>
                <div class="pick" role="group" aria-label="Activity">
                  {ACTIVITIES.map((a) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={a === activity}
                      onClick={() => {
                        haptic();
                        pickActivity(a);
                      }}
                    >
                      {ACTIVITY_LABEL[a]}
                    </button>
                  ))}
                </div>
                {scalesWithEffort(activity) && (
                  <>
                    <h2 class="group-title">Effort</h2>
                    <Segmented label="Effort" value={effort} options={EFFORT_OPTIONS} onChange={setEffort} />
                  </>
                )}
                {!commuteDay && (
                  <>
                    <h2 class="group-title">Out for</h2>
                    <Segmented label="Out for" value={duration} options={DURATIONS} onChange={pickDuration} />
                  </>
                )}
                <div class="group" style={{ marginTop: '16px' }}>
                  <label class="row-item plain">
                    <span class="grow">Commute mode{commuteDay ? <span class="sub">Out {s.commute.out} · back {s.commute.back}</span> : null}</span>
                    <input
                      type="checkbox"
                      class="check"
                      checked={s.commute.enabled}
                      onChange={(e) => patchSettings({ commute: { ...s.commute, enabled: e.currentTarget.checked } })}
                    />
                  </label>
                  {s.commute.enabled && (
                    <>
                      <label class="row-item plain">
                        <span class="grow">Leave</span>
                        <input type="time" value={s.commute.out} onChange={(e) => patchSettings({ commute: { ...s.commute, out: e.currentTarget.value || s.commute.out } })} />
                      </label>
                      <label class="row-item plain">
                        <span class="grow">Head home</span>
                        <input type="time" value={s.commute.back} onChange={(e) => patchSettings({ commute: { ...s.commute, back: e.currentTarget.value || s.commute.back } })} />
                      </label>
                      {!commuteDay && <p class="small-print" style={{ padding: '0 16px 12px', margin: 0 }}>Not a commute day. Pick days in Settings.</p>}
                    </>
                  )}
                </div>
              </section>
              </Drawer>
            }
          />
        )}
      </main>
      <PlaceSheet open={placesOpen} onClose={() => setPlacesOpen(false)} />
    </>
  );
}

/** The evening rating card, planned with the same inputs as the screen above it. */
function TodayFeedback({ forecast, date, now, activity, effort, duration }: { forecast: Forecast; date: string; now: string; activity: Activity; effort?: Effort; duration: number }) {
  const plan = planDay(forecast, date, { settings: settings.value, ratings: ratings.value, inventory: inventory.value, comfort: comfort.value, activity, effort, duration, routines: routines.value });
  return plan ? <FeedbackCard now={now} advice={plan.advice} activity={activity} /> : null;
}

/** The four activities most days are, one tap each (Atmospheric concept). The rest live under Adjust. */
const QUICK: { a: Activity; label: string }[] = [
  { a: 'walking', label: 'Walking' },
  { a: 'office', label: 'Office' },
  { a: 'transport', label: 'Commute' },
  { a: 'cycling', label: 'Cycling' },
];

function ActivityPill({ value, onPick }: { value: Activity; onPick: (a: Activity) => void }) {
  return (
    <div class="activity-pill" role="group" aria-label="Activity">
      {QUICK.map(({ a, label }) => (
        <button
          type="button"
          key={a}
          aria-pressed={a === value}
          onClick={() => {
            haptic();
            onPick(a);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
