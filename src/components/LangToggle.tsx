// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { LANGS, LANG_NAME, LANG_SHORT, lang, setLang, type Lang } from '../i18n/lang';
import { haptic } from './haptics';

/**
 * English or Korean, one tap. Each option is written in its own language so
 * either reader can find theirs, and so the page translator leaves it alone.
 */
export function LangToggle() {
  const current = lang.value;
  const pick = (l: Lang) => {
    if (l === current) return;
    haptic();
    void setLang(l);
  };
  return (
    <div class="lang-toggle" role="group" aria-label={current === 'ko' ? '언어' : 'Language'} translate={false}>
      {LANGS.map((l) => (
        <button type="button" key={l} lang={l === 'ko' ? 'ko' : 'en'} aria-pressed={l === current} aria-label={`${LANG_SHORT[l]} ${LANG_NAME[l]}`} onClick={() => pick(l)}>
          {LANG_SHORT[l]}
        </button>
      ))}
    </div>
  );
}
