// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import '../styles/advice.css';
import '../styles/forecast.css';
import '../styles/utci.css';
import { useState } from 'preact/hooks';
import type { Advice, Hour, LayerAdvice } from '../engine/types';
import { ACTIVITY_LABEL } from '../engine/activity';
import { actualRange } from '../engine/actual';
import type { Units } from '../data/units';
import { fmtDressFor, fmtTemp, localiseTemp, localiseWind } from '../data/units';
import { timeFmt } from '../data/format';
import { choiceOptions, fromWardrobe, genericName, layerText, needsRows } from '../data/advice-text';
import { CLO_NOTE, scienceDetail, scienceLead, type WhyRow } from '../data/why-science';
import type { ScienceWhy } from '../engine/science/why';
import { MARGIN_CLOSE_NOTE, MARGIN_INTRO, MARGIN_TITLE, type MarginText } from '../data/margin-text';
import { href } from '../router';
import { LayerMark, WeatherMark } from './Marks';
import { Pictogram, garmentGlyph, type GarmentKind } from '../design/pictograms';
import type { ExtraId } from '../engine/types';
import { Segmented } from './Segmented';
import { tempColor } from '../design/scale';
import { weatherKindFor } from '../design/pictograms';

const ROLE: Record<LayerAdvice['kind'], string> = {
  base: 'Base',
  mid: 'Mid layer',
  outer: 'Outer shell',
  bottoms: 'Legs',
  footwear: 'Feet',
};

/** The swatch behind a garment: ochre for insulation, slate for rain gear, oatmeal for knits. */
function swatchTone(l: LayerAdvice): string {
  if (l.kind === 'outer') return /waterproof|rain|shell/.test(`${l.category ?? ''} ${l.label}`.toLowerCase()) ? 'wet' : 'warm';
  return l.kind === 'base' ? 'plain' : 'knit';
}

/** Garment rows: a tactile swatch, the real garment name, and which layer it is. */
function LayerRows({ layers }: { layers: LayerAdvice[] }) {
  // Legs and feet share one row, so the layers that change day to day lead.
  const tops = layers.filter((l) => l.kind !== 'bottoms' && l.kind !== 'footwear');
  const below = layers.filter((l) => l.kind === 'bottoms' || l.kind === 'footwear');
  return (
    <ul class="garments" aria-label="What to wear">
      {tops.map((l) => {
        const t = layerText(l);
        return (
          <li class={l.optional ? 'garment is-optional' : 'garment'} key={l.kind + l.label}>
            <span class={`garment-swatch ${swatchTone(l)}`}><LayerMark kind={l.kind} category={l.category} label={l.label} size={28} /></span>
            <span class="grow">
              <span class="garment-name">{t.title}</span>
              <span class="garment-role">{ROLE[l.kind]}{t.sub ? ` · ${t.sub}` : ''}</span>
            </span>
            {t.general && <span class="info-pill">general advice</span>}
            {l.optional && <span class="info-pill">optional</span>}
          </li>
        );
      })}
      {below.length > 0 && (
        <li class="garment" key="below">
          <span class="garment-swatch knit">
            {below.slice(0, 2).map((l) => <LayerMark key={l.kind} kind={l.kind} category={l.category} label={l.label} size={below.length > 1 ? 18 : 28} />)}
          </span>
          <span class="grow">
            <span class="garment-name">{below.map((l) => layerText(l).title).join(' · ')}</span>
            <span class="garment-role">{below.map((l) => ROLE[l.kind]).join(' and ')}</span>
          </span>
        </li>
      )}
    </ul>
  );
}

export function LayerList({ advice }: { advice: Advice }) {
  const [choice, setChoice] = useState(0);
  const options = choiceOptions(advice.alternatives?.length ?? 0);
  if (options.length < 2) return <LayerRows layers={advice.layers} />;
  const pick = Math.min(choice, options.length - 1);
  const layers = pick === 0 ? advice.layers : advice.alternatives![pick - 1];
  return (
    <div class="advice-choice">
      <Segmented label="Which combination" value={pick} options={options} onChange={setChoice} />
      <LayerRows layers={layers} />
    </div>
  );
}

export function Limitations({ advice }: { advice: Advice }) {
  if (!advice.limitations?.length) return null;
  return (
    <section class="card advice-gaps" aria-labelledby="advice-gaps-title">
      <h2 id="advice-gaps-title">What this can’t cover</h2>
      <ul>
        {advice.limitations.map((l) => <li key={l}>{l}</li>)}
      </ul>
      <a href={href('wardrobe')}>Update your wardrobe</a>
    </section>
  );
}

const EXTRA_GARMENT: Partial<Record<ExtraId, GarmentKind>> = {
  umbrella: 'umbrella',
  gloves: 'gloves',
  hat: 'hat',
  scarf: 'scarf',
  boots: 'boots',
};

/** Each extra carries its own pictogram; colour follows meaning (wet, cold, sun), never decoration. */
function ExtraGlyph({ id }: { id: ExtraId }) {
  const g = EXTRA_GARMENT[id];
  if (g) return <Pictogram class="chip-glyph" data={garmentGlyph(g)} />;
  if (id === 'waterproof' || id === 'hood') return <WeatherMark kind="rain" size={18} />;
  if (id === 'sunglasses' || id === 'sunscreen') return <WeatherMark kind="sun" size={18} />;
  if (id === 'gusts') return <WeatherMark kind="wind" strength={3} size={18} />;
  return <i aria-hidden="true" />;
}

export function ExtraChips({ advice, units }: { advice: Advice; units: Units }) {
  if (!advice.extras.length) return null;
  return (
    <ul class="chips" aria-label="Also bring">
      {advice.extras.map((e) => (
        <li class={`chip ${e.tone}`} key={e.id}>
          <ExtraGlyph id={e.id} />
          {localiseWind(e.label, units.wind)}
        </li>
      ))}
    </ul>
  );
}

const PLOT_H = 44;
const CELL_W = 56;

/**
 * The hourly chart: a feels-like line with precipitation bars, one column an
 * hour. Each column draws its own stretch of the line (half-way to each
 * neighbour), so the chart scrolls as a plain list and stays a list for
 * screen readers. With `feels` (the science engine's UTCI per hour) each hour
 * also shows the real temperature, so the model's number never stands alone (US-069).
 */
export function HourlyStrip({ hours, inWindow, units, feels }: { hours: Hour[]; inWindow: Set<string>; units: Units; feels?: (number | null)[] }) {
  const fmt = timeFmt(units.clock);
  const vals = hours.map((h, i) => (feels ? feels[i] : h.feels) ?? h.temp);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(4, hi - lo);
  const y = (v: number) => 6 + (1 - (v - lo) / span) * (PLOT_H - 12);
  return (
    // Focusable so the chart can be scrolled from the keyboard (WCAG 2.1.1).
    <ol class="hourly chart" aria-label="Hourly feels-like" tabIndex={0}>
      {hours.map((h, i) => {
        const f = feels ? feels[i] : h.feels;
        const v = vals[i];
        const prev = i > 0 ? (vals[i - 1] + v) / 2 : v;
        const next = i < vals.length - 1 ? (vals[i + 1] + v) / 2 : v;
        const wx = weatherKindFor(h.code, h.isDay, h.wind);
        return (
          <li key={h.time} class={inWindow.has(h.time) ? 'in' : undefined}>
            <span class="meta">{fmt(h.time)}</span>
            <WeatherMark kind={wx.kind} strength={wx.strength} size={20} />
            <svg class="plot" viewBox={`0 0 ${CELL_W} ${PLOT_H}`} aria-hidden="true">
              <path d={`M0 ${y(prev)}L${CELL_W / 2} ${y(v)}L${CELL_W} ${y(next)}`} fill="none" stroke="var(--color-ink)" stroke-width="2" />
              <rect x={CELL_W / 2 - 5} y={y(v) - 5} width="10" height="10" fill={tempColor(v)} stroke="var(--color-ink)" stroke-width="1.5" />
            </svg>
            {feels && <span class="visually-hidden">feels like </span>}
            <span class="t num">{f === null ? <><span aria-hidden="true">–</span><span class="visually-hidden">too hot and humid to put a number on</span></> : fmtTemp(f ?? h.feels, units.temp)}</span>
            {feels && <span class="a num"><span class="visually-hidden">actual </span>{fmtTemp(h.temp, units.temp)}</span>}
            <span class="bar" aria-hidden="true"><span style={{ height: `${Math.round(h.precipProb)}%` }} /></span>
            <span class="p">{h.precipProb >= 10 ? `${Math.round(h.precipProb)}%` : ''}</span>
            <span class="visually-hidden">{h.precipProb >= 10 ? 'chance of rain' : 'dry'}{inWindow.has(h.time) ? ', while you’re out' : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Rows({ rows }: { rows: WhyRow[] }) {
  return (
    <ul class="group">
      {rows.map((r) => (
        <li class="row-item plain" key={r.label}>
          <span class="grow">{r.label}{r.sub && <span class="sub">{r.sub}</span>}</span>
          <span class="meta num">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** "Why this?" in plain words first, then UTCI and clo as the supporting detail (thermal-model §9.3). */
function ScienceWhyParts({ s, advice, units, margin }: { s: ScienceWhy; advice: Advice; units: Units; margin?: MarginText }) {
  const fmt = timeFmt(units.clock);
  const d = scienceDetail(s, advice.why.activity, units.temp, fmt);
  return (
    <>
      <p class="why-lead">
        <strong>{advice.verdict}.</strong> {scienceLead(s, units.temp, fmt)}
      </p>
      <h2 class="why-title">The weather</h2>
      <Rows rows={d.weather} />
      <h2 class="why-title">You</h2>
      <Rows rows={d.you} />
      <h2 class="why-title">Clothing warmth</h2>
      <p class="why-note">{CLO_NOTE}</p>
      <Rows rows={d.warmth} />
      {d.warmthNotes.map((n) => <p class="why-note" key={n}>{n}</p>)}
      {margin && (
        <>
          <h2 class="why-title">{MARGIN_TITLE}</h2>
          <p class="why-note">{MARGIN_INTRO}</p>
          {margin.rows.length > 0 && <Rows rows={margin.rows} />}
          {margin.steady && <p class="why-note">{margin.steady}</p>}
          {margin.close && <p class="why-note"><strong>{MARGIN_CLOSE_NOTE}</strong></p>}
        </>
      )}
      {d.caveats.length > 0 && (
        <>
          <h2 class="why-title">How sure this is</h2>
          <ul class="why-rules">
            {d.caveats.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </>
      )}
    </>
  );
}

/** `margin` is passed only when 2° or less would change the advice (#88). */
export function WhyBody({ advice, units, margin }: { advice: Advice; units: Units; margin?: MarginText }) {
  const w = advice.why;
  const fmt = timeFmt(units.clock);
  const t = (c: number) => fmtTemp(c, units.temp);
  const signed = (n: number) => {
    const v = units.temp === 'f' ? Math.round(n * 1.8 * 10) / 10 : n;
    return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}°`;
  };
  const learnedNote = w.learnedFrom === 'activity' ? 'from your ratings for this activity' : w.learnedFrom === 'all' ? 'from all your ratings' : 'no ratings yet';
  const owned = advice.layers.filter(fromWardrobe);
  const general = advice.layers.filter((l) => !fromWardrobe(l));
  const r = advice.requirements;
  const actual = actualRange(advice.hours);
  return (
    <div class="why">
      {advice.science ? (
        <ScienceWhyParts s={advice.science} advice={advice} units={units} margin={margin} />
      ) : (
        <>
          <h2 class="why-title">The weather</h2>
          <ul class="group">
            <li class="row-item plain"><span class="grow">Coldest hour</span><span class="meta num">{fmt(w.coldestHour)} · feels {t(w.coldestFeels)}</span></li>
            <li class="row-item plain"><span class="grow">Feels like</span><span class="meta num">{t(advice.minFeels)} to {t(advice.maxFeels)}</span></li>
            {actual && (
              <li class="row-item plain"><span class="grow">Actual temperature</span><span class="meta num">{t(actual.min)} to {t(actual.max)}</span></li>
            )}
          </ul>

          <h2 class="why-title">You</h2>
          <ul class="group">
            <li class="row-item plain"><span class="grow">{ACTIVITY_LABEL[w.activity]}<span class="sub">activity</span></span><span class="meta num">{signed(w.activityOffset)}</span></li>
            {w.comfortOffset !== undefined && (
              <li class="row-item plain"><span class="grow">How you feel the cold<span class="sub">from your comfort settings</span></span><span class="meta num">{signed(w.comfortOffset)}</span></li>
            )}
            <li class="row-item plain"><span class="grow">Your manual offset</span><span class="meta num">{signed(w.manualOffset)}</span></li>
            <li class="row-item plain"><span class="grow">Learned<span class="sub">{learnedNote}</span></span><span class="meta num">{signed(w.learnedOffset)}</span></li>
            <li class="row-item plain"><span class="grow"><strong>Dress for</strong></span><span class="num"><strong>{fmtDressFor(w.effective, units.temp)}</strong></span></li>
          </ul>
        </>
      )}

      {r && (
        <>
          <h2 class="why-title">What the day needs</h2>
          <ul class="group">
            {needsRows(r).map((n) => (
              <li class="row-item plain" key={n.label}><span class="grow">{n.label}</span><span class="meta">{n.value}</span></li>
            ))}
          </ul>
        </>
      )}

      {owned.length > 0 && (
        <>
          <h2 class="why-title">From your wardrobe</h2>
          <ul class="group">
            {owned.map((l) => <li class="row-item plain" key={l.kind + l.label}><span class="grow">{layerText(l).title}</span></li>)}
          </ul>
        </>
      )}
      {general.length > 0 && (
        <>
          <h2 class="why-title">General advice</h2>
          <p class="why-note">Not matched to your wardrobe, so this is what most people would wear.</p>
          <ul class="group">
            {general.map((l) => <li class="row-item plain" key={l.kind + l.label}><span class="grow">{genericName(l)}</span></li>)}
          </ul>
        </>
      )}

      <h2 class="why-title">Rules that fired</h2>
      <ul class="why-rules">
        {w.rules.map((rule) => <li key={rule}>{localiseWind(localiseTemp(rule, units.temp), units.wind)}</li>)}
      </ul>
    </div>
  );
}
