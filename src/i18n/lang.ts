// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { signal } from '@preact/signals';
import type { T } from './translate';

export type Lang = 'en' | 'ko';
export const LANGS: Lang[] = ['en', 'ko'];
/** Names are written in their own language, so either reader can find theirs. */
export const LANG_NAME: Record<Lang, string> = { en: 'English', ko: '한국어' };
export const LANG_SHORT: Record<Lang, string> = { en: 'EN', ko: '한' };

// Mirrors the inline script in index.html, which sets <html lang> before first paint.
const KEY = 'layered-lang';
const HTML_LANG: Record<Lang, string> = { en: 'en-GB', ko: 'ko' };

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ko') return saved;
  } catch {
    // Storage blocked: fall through to the browser's language.
  }
  return typeof navigator !== 'undefined' && /^ko\b/i.test(navigator.language) ? 'ko' : 'en';
}

export const lang = signal<Lang>(initial());

let korean: T | null = null;

/** The Korean catalogue is its own chunk: English readers never download it. */
export async function loadLang(l: Lang): Promise<void> {
  if (l === 'ko' && !korean) {
    const [{ translator }, { KO }] = await Promise.all([import('./translate'), import('./ko')]);
    korean = translator(KO);
  }
}

/** The text in the current language, for strings that never reach the page (dialogs, files, the share sheet). */
export function t(s: string): string {
  return lang.value === 'ko' && korean ? korean(s) : s;
}

export function translatorFor(l: Lang): T | null {
  return l === 'ko' ? korean : null;
}

export async function setLang(l: Lang): Promise<void> {
  await loadLang(l);
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // Storage blocked: the language still applies for this visit.
  }
  lang.value = l;
}

export function applyHtmlLang(l: Lang): void {
  document.documentElement.lang = HTML_LANG[l];
}
