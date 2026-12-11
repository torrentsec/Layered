// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { useEffect, useState } from 'preact/hooks';
import type { Forecast } from '../data/forecast-types';
import { longDate } from '../data/format';
import { ratings, routines, settings, inventory, comfort } from '../data/store';
import { fmtTemp } from '../data/units';
import { layerText } from '../data/advice-text';
import type { Activity, Effort } from '../engine/types';
import { planDay } from '../state/advice';
import { haptic } from './haptics';
import { feelsRange } from '../data/why-science';
import { outfitModel } from '../presenters/outfit';
import { loadPosterFonts, posterFilename, renderPoster, type PosterData } from './poster';
import { toast } from './Toast';
import { t } from '../i18n/lang';

interface Props {
  forecast: Forecast;
  date: string;
  place: string;
  activity: Activity;
  duration: number;
  effort?: Effort;
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  // Revoking straight away can cancel the download in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function SharePoster({ forecast, date, place, activity, duration, effort }: Props) {
  const [busy, setBusy] = useState(false);

  // Fonts load ahead of the tap so the share sheet opens inside the user's
  // gesture window; Safari refuses navigator.share once that has lapsed.
  useEffect(() => {
    void loadPosterFonts();
  }, []);

  const onShare = async () => {
    haptic();
    const s = settings.value;
    const plan = planDay(forecast, date, { settings: s, ratings: ratings.value, inventory: inventory.value, comfort: comfort.value, activity, duration, effort, routines: routines.value });
    if (!plan) {
      toast('Nothing to share yet');
      return;
    }
    const a = plan.advice;
    const data: PosterData = {
      place,
      // The poster is drawn, not rendered, so it's translated here rather than on the page.
      dateLabel: t(longDate(date)),
      feelsLabel: t(`Feels ${fmtTemp(feelsRange(a).min, s.units.temp)} to ${fmtTemp(feelsRange(a).max, s.units.temp)}`),
      verdict: t(a.verdict),
      layers: a.layers.map((l) => ({
        kind: l.kind,
        label: `${layerText(l).title}${l.optional ? ', optional' : ''}`,
        text: t(`${layerText(l).title}${l.optional ? ', optional' : ''}`),
      })),
      feels: feelsRange(a).min,
      outfit: outfitModel(a),
    };
    const name = posterFilename(date);
    setBusy(true);
    let blob: Blob | null = null;
    try {
      blob = await renderPoster(data);
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Layered · ${place}` });
      } else {
        download(blob, name);
        toast('Poster saved');
      }
    } catch (e) {
      const err = e as DOMException;
      if (err?.name === 'AbortError') return;
      if (err?.name === 'NotAllowedError' && blob) {
        download(blob, name);
        toast('Poster saved');
        return;
      }
      toast('Couldn’t make the poster');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" class="icon-btn" onClick={() => void onShare()} disabled={busy} aria-label="Share today as a poster" title="Share">
      {/* The platform share mark: a box with an arrow leaving it. */}
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v12M8 7l4-4 4 4M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" />
      </svg>
    </button>
  );
}
