// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { effect } from '@preact/signals';
import { settings, type Concept, type Theme } from './data/store';

// Mirrors the inline script in index.html, which reads these keys before first paint.
const KEY = 'color-scheme';
const CONCEPT_KEY = 'layered-concept';

function apply(theme: Theme) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const value = theme === 'system' ? 'light dark' : theme;
  if (meta) meta.content = value;
  try {
    if (theme === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // Storage blocked: the theme still applies for this visit.
  }
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151413' : '#f6f4ef');
}

export const conceptOf = (c?: Concept): Concept => c ?? 'editorial';

function applyConcept(c: Concept) {
  document.documentElement.dataset.concept = c;
  try {
    localStorage.setItem(CONCEPT_KEY, c);
  } catch {
    // Storage blocked: the concept still applies for this visit.
  }
}

export function initTheme(): void {
  effect(() => apply(settings.value.theme));
  effect(() => applyConcept(conceptOf(settings.value.concept)));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => apply(settings.value.theme));
}
