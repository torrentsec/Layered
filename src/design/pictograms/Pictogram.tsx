// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import type { PictogramData, Prim, Role } from './primitives';

/** Roles resolve to tokens here and nowhere else. `knock` is whatever is behind the pictogram. */
export const ROLE_VAR: Record<Role, string> = {
  ink: 'var(--color-ink)',
  knock: 'var(--knock, var(--color-surface))',
  muted: 'var(--color-muted)',
  cold: 'var(--color-cold)',
  warm: 'var(--color-warm)',
  wet: 'var(--color-wet)',
  card: 'var(--color-card)',
  'card-2': 'var(--color-card-2)',
  'warm-tint': 'var(--color-warm-tint)',
  'wet-tint': 'var(--color-wet-tint)',
};

// Rain strokes are thin: they take the 3:1 graphics twin of yellow.
const strokeVar = (r: Role) => (r === 'wet' ? 'var(--color-wet-mark)' : r === 'warm' ? 'var(--color-warm-mark)' : ROLE_VAR[r]);

function PrimPath({ p }: { p: Prim }) {
  return (
    <path
      d={p.d}
      fill={p.fill ? ROLE_VAR[p.fill] : 'none'}
      stroke={p.stroke ? strokeVar(p.stroke) : undefined}
      stroke-width={p.stroke ? p.width ?? 2 : undefined}
      stroke-dasharray={p.dash}
      stroke-linecap={p.stroke ? (p.round ? 'round' : 'square') : undefined}
      stroke-linejoin={p.stroke ? (p.round ? 'round' : 'miter') : undefined}
      opacity={p.opacity}
    />
  );
}

interface Props {
  class?: string;
  style?: Record<string, string | number>;
  data: PictogramData;
  /** A text alternative. Without one the pictogram is decorative to assistive tech. */
  label?: string;
  /** Group prims by layer so layers can animate on and off. */
  grouped?: boolean;
}

export function Pictogram({ data, label, grouped, class: cls, style }: Props) {
  let body: preact.ComponentChildren;
  if (grouped) {
    const order: string[] = [];
    const by = new Map<string, Prim[]>();
    for (const p of data.prims) {
      if (!by.has(p.layer)) {
        by.set(p.layer, []);
        order.push(p.layer);
      }
      by.get(p.layer)!.push(p);
    }
    body = order.map((layer) => (
      <g key={layer} class="pg-layer" data-layer={layer} data-glow={by.get(layer)!.find((p) => p.glow)?.glow}>
        {by.get(layer)!.map((p, i) => <PrimPath key={i} p={p} />)}
      </g>
    ));
  } else {
    body = data.prims.map((p, i) => <PrimPath key={i} p={p} />);
  }
  return (
    <svg class={['pictogram', cls].filter(Boolean).join(' ')} viewBox={data.viewBox} style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {body}
    </svg>
  );
}
