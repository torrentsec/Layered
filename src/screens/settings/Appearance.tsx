// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { patchSettings, settings, type Concept, type Theme } from '../../data/store';
import { Segmented } from '../../components/Segmented';
import { conceptOf } from '../../theme';
import { LANGS, LANG_NAME, lang, setLang, type Lang } from '../../i18n/lang';

const CONCEPT_NOTE: Record<Concept, string> = {
  editorial: 'Serif verdict, garment swatches and one Leave → Return curve. Calm and tactile.',
  atmospheric: 'Glass cards, warm and rain glows, a one-tap activity pill and an hourly ribbon.',
};

export function AppearanceSection() {
  const s = settings.value;
  const concept = conceptOf(s.concept);
  return (
    <>
      <h2 class="group-title">Appearance</h2>
      <div class="card appearance">
        <p class="field-label">Design</p>
        <Segmented<Concept>
          label="Design"
          value={concept}
          options={[{ value: 'editorial', label: 'Editorial' }, { value: 'atmospheric', label: 'Atmospheric' }]}
          onChange={(c) => patchSettings({ concept: c })}
        />
        <p class="small-print">{CONCEPT_NOTE[concept]}</p>
        <p class="field-label">Language</p>
        <div translate={false}>
          <Segmented<Lang> label={lang.value === 'ko' ? '언어' : 'Language'} value={lang.value} options={LANGS.map((l) => ({ value: l, label: LANG_NAME[l] }))} onChange={(l) => void setLang(l)} />
        </div>
        <p class="field-label">Theme</p>
        <Segmented<Theme> label="Theme" value={s.theme} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} onChange={(theme) => patchSettings({ theme })} />
      </div>
    </>
  );
}
