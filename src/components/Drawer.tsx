// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

/**
 * Progressive disclosure: a native <details> whose content is only built once
 * it's opened. Closed, it costs nothing and can't widen the page (Chrome still
 * lays out a closed drawer's scrollers, which made the Week swiper scroll).
 */
export function Drawer({ summary, children, class: cls }: { summary: ComponentChildren; children: ComponentChildren; class?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details class={cls ? `drawer ${cls}` : 'drawer'} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>{summary}</summary>
      {open && children}
    </details>
  );
}
