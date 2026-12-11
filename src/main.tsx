// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { render } from 'preact';
import './styles/app.css';
import { App } from './App';
import { initTheme } from './theme';
import { printBanner } from './banner';
import { runWardrobeMigration } from './data/migrate';
import { startHistory } from './state/history';
import { lang, loadLang } from './i18n/lang';
import { startTranslating } from './i18n/dom';

runWardrobeMigration();
initTheme();
printBanner();
startHistory();
// Korean readers wait for the catalogue (one cached chunk) rather than see a flash of English.
await loadLang(lang.peek()).catch(() => undefined);
startTranslating();
render(<App />, document.getElementById('app')!);
// Resubscribing can wait until the page has loaded; importing it eagerly would
// bring the whole Notifications section into the start-up bundle.
addEventListener(
  'load',
  () =>
    void import('./screens/settings/Notifications')
      .then((m) => m.watchPushSettings())
      // Offline on first run; the signature check retries on the next launch.
      .catch(() => undefined),
  { once: true },
);
