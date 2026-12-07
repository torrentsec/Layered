// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import type { FunctionComponent } from 'preact';
import type { Tab } from '../router';
import type { TabIconKind } from '../design/pictograms';
import { Today } from '../screens/Today';

export interface TabDef {
  id: Tab;
  label: string;
  icon: TabIconKind;
  /** Reached another way (Trip: from the place switcher), so not in the tab bar. */
  hidden?: boolean;
  load: () => Promise<FunctionComponent>;
}

// Only Today ships in the start-up bundle; the other tabs load on first visit.
// The service worker precaches every chunk, so after install the switch is local.
export const TAB_DEFS: TabDef[] = [
  { id: 'today', label: 'Today', icon: 'today', load: () => Promise.resolve(Today) },
  { id: 'week', label: 'Week', icon: 'week', load: () => import('../screens/Week').then((m) => m.Week) },
  { id: 'trip', label: 'Trip', icon: 'trip', hidden: true, load: () => import('../screens/Trip').then((m) => m.Trip) },
  { id: 'wardrobe', label: 'Wardrobe', icon: 'wardrobe', load: () => import('../screens/Wardrobe').then((m) => m.Wardrobe) },
  { id: 'settings', label: 'Settings', icon: 'settings', load: () => import('../screens/Settings').then((m) => m.Settings) },
];

/** The four tabs in the bar: Today, Week, Wardrobe, Settings. */
export const BAR_TABS = TAB_DEFS.filter((t) => !t.hidden);
