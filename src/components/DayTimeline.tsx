// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import '../styles/timeline.css';
import { useId } from 'preact/hooks';
import type { Hour } from '../engine/types';
import { isWet } from '../engine/rain';
import type { Units } from '../data/units';
import { fmtTemp } from '../data/units';
import { timeFmt } from '../data/format';
import { weatherKindFor } from '../design/pictograms';
import type { DayChip } from '../presenters/day';
import { WeatherMark } from './Marks';

/**
 * The day as one timeline, the two concepts' way of showing it. Both read the
 * same inputs: the hours, feels-like on the headline's model, the hours you're
 * out and the "your day" chips (leave and return).
 */
interface Props {
  hours: Hour[];
  feels?: (number | null)[];
  inWindow: Set<string>;
  chips: DayChip[];
  units: Units;
}

const hourKey = (t: string) => t.slice(0, 13);
const valueAt = (hours: Hour[], feels: Props['feels'], i: number) => feels?.[i] ?? hours[i].feels ?? hours[i].temp;

/** The two ends of the day out: the first and last chip, called Leave and Return. */
function ends(chips: DayChip[]): { leave?: DayChip; back?: DayChip } {
  if (!chips.length) return {};
  return { leave: chips[0], back: chips.length > 1 ? chips[chips.length - 1] : undefined };
}

const W = 320;
const H = 132;
const TOP = 30;
const BOTTOM = 104;

/**
 * Concept A: one continuous Leave → Return curve. Feels-like is the ochre
 * line, rain the slate shading behind it; the words underneath say the same
 * thing for anyone not looking at the chart.
 */
export function CommuteCurve({ hours, feels, inWindow, chips, units }: Props) {
  const titleId = useId();
  if (hours.length < 2) return null;
  const fmt = timeFmt(units.clock);
  const { leave, back } = ends(chips);
  // From an hour before you leave to an hour after you're back, at least six hours wide.
  const inIdx = hours.map((h, i) => (inWindow.has(h.time) ? i : -1)).filter((i) => i >= 0);
  const startIdx = leave ? hours.findIndex((h) => hourKey(h.time) === hourKey(leave.time)) : -1;
  const endIdx = back ? hours.findIndex((h) => hourKey(h.time) === hourKey(back.time)) : -1;
  let a = Math.max(0, Math.min(startIdx >= 0 ? startIdx : Infinity, inIdx[0] ?? 0) - 1);
  let b = Math.min(hours.length - 1, Math.max(endIdx, inIdx[inIdx.length - 1] ?? 0) + 1);
  while (b - a < 6 && (a > 0 || b < hours.length - 1)) {
    if (b < hours.length - 1) b++;
    if (b - a < 6 && a > 0) a--;
  }
  const span = hours.slice(a, b + 1);
  const vals = span.map((_, i) => valueAt(hours, feels, a + i));
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const range = Math.max(4, hi - lo);
  const step = W / (span.length - 1);
  const x = (i: number) => i * step;
  const y = (v: number) => TOP + (1 - (v - lo) / range) * (BOTTOM - TOP - 16) + 8;
  // A smooth line through the hours (Catmull-Rom as cubic Béziers).
  const pts = vals.map((v, i) => [x(i), y(v)] as const);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    d += `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  const area = `${d}L${W} ${BOTTOM}L0 ${BOTTOM}Z`;
  const mark = (c: DayChip | undefined, name: string) => {
    if (!c) return null;
    const i = span.findIndex((h) => hourKey(h.time) === hourKey(c.time));
    if (i < 0) return null;
    const anchor = i === 0 ? 'start' : i === span.length - 1 ? 'end' : 'middle';
    return (
      <g class="curve-mark" key={name}>
        <line x1={x(i)} x2={x(i)} y1={TOP - 6} y2={BOTTOM} />
        <circle cx={x(i)} cy={y(vals[i])} r="4.5" />
        <text x={x(i)} y={14} text-anchor={anchor} class="curve-label">{name}</text>
        <text x={x(i)} y={26} text-anchor={anchor} class="curve-sub">{fmt(c.time)} · {c.feels}</text>
      </g>
    );
  };
  const wet = span.map(isWet);
  const ticks = span.map((h, i) => ({ h, i })).filter(({ i }) => i % 2 === 0 || i === span.length - 1);
  const said = [
    leave && `Leave ${fmt(leave.time)}, ${leave.feels}`,
    back && `return ${fmt(back.time)}, ${back.feels}`,
    wet.some(Boolean) ? `rain from ${fmt(span[wet.indexOf(true)].time)}` : 'dry throughout',
  ].filter(Boolean).join('; ');

  return (
    <section class="card timeline-card curve-card" aria-labelledby={titleId}>
      <h2 id={titleId} class="card-title">Leave → Return</h2>
      <svg class="curve" viewBox={`-10 0 ${W + 20} ${H}`} role="img" aria-label={`Feels-like through your day: ${said}`}>
        {span.map((h, i) => wet[i] && (
          <rect key={h.time} class="curve-rain" x={x(i) - step / 2} y={TOP} width={step} height={BOTTOM - TOP} opacity={Math.min(1, 0.35 + h.precipProb / 150)} />
        ))}
        <path class="curve-area" d={area} />
        <path class="curve-line" d={d} />
        {mark(leave, 'Leave')}
        {mark(back, 'Return')}
        {ticks.map(({ h, i }) => (
          <text key={h.time} class="curve-tick" x={x(i)} y={H - 10} text-anchor={i === 0 ? 'start' : i === span.length - 1 ? 'end' : 'middle'}>{fmt(h.time)}</text>
        ))}
        <text class="curve-tick" x={-8} y={y(hi) + 4} text-anchor="end" aria-hidden="true">{fmtTemp(hi, units.temp)}</text>
      </svg>
      <p class="curve-key meta">
        <span class="key-line" aria-hidden="true" /> Feels like
        <span class="key-rain" aria-hidden="true" /> Rain likely
      </p>
    </section>
  );
}

/**
 * Concept B: a horizontal ribbon of hours. The hour you leave and the hour you
 * head back carry a 2 px slate border and a label; the hours between are
 * lightly tinted. Scrolls from the keyboard (WCAG 2.1.1).
 */
export function HourRibbon({ hours, feels, inWindow, chips, units }: Props) {
  const fmt = timeFmt(units.clock);
  const { leave, back } = ends(chips);
  const edge = new Map<string, string>();
  if (leave) edge.set(hourKey(leave.time), 'Leave');
  if (back) edge.set(hourKey(back.time), 'Return');
  return (
    <ol class="ribbon" aria-label="Hour by hour" tabIndex={0}>
      {hours.map((h, i) => {
        const v = feels ? feels[i] : h.feels;
        const wx = weatherKindFor(h.code, h.isDay, h.wind);
        const name = edge.get(hourKey(h.time));
        const cls = ['tile', inWindow.has(h.time) && 'in', name && 'edge', isWet(h) && 'wet'].filter(Boolean).join(' ');
        return (
          <li key={h.time} class={cls}>
            {name ? <span class="tile-flag">{name}</span> : <span class="tile-flag" aria-hidden="true" />}
            <span class="meta">{fmt(h.time)}</span>
            <WeatherMark kind={wx.kind} strength={wx.strength} size={24} />
            <span class="visually-hidden">feels like </span>
            <span class="tile-t num">{v === null ? '–' : fmtTemp(v ?? h.feels, units.temp)}</span>
            <span class="tile-p num">{h.precipProb >= 10 ? `${Math.round(h.precipProb)}%` : ''}</span>
            <span class="visually-hidden">{h.precipProb >= 10 ? ' chance of rain' : ' dry'}{inWindow.has(h.time) ? ', while you’re out' : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}
