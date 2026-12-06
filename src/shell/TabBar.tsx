// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { useEffect, useState } from 'preact/hooks';
import { href } from '../router';
import { TabMark } from '../components/Marks';
import type { TabDef } from './tabs';

/**
 * Floating, translucent tab bar: the one place glass is used besides sheets,
 * and never behind data. It minimises to its icons while scrolling down and
 * returns on any scroll up. The current tab is a filled pictogram plus weight,
 * so state never depends on colour.
 */
export function TabBar({ tabs, active }: { tabs: TabDef[]; active: TabDef['id'] }) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      if (Math.abs(y - last) < 8) return;
      setSmall(y > last && y > 80);
      last = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <nav class={`tabbar${small ? ' is-small' : ''}`} aria-label="Sections">
      {tabs.map((t) => (
        <a key={t.id} href={href(t.id)} aria-current={t.id === active ? 'page' : undefined}>
          <TabMark kind={t.icon} active={t.id === active} />
          <span class="tab-label">{t.label}</span>
        </a>
      ))}
    </nav>
  );
}
