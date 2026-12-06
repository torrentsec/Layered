// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { metnoForecast, parseQuery, type CacheLike } from './metno-proxy';

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra } });

// The WebWorker lib's CacheStorage shadows the Workers type, which adds `default`.
const edgeCache = (): CacheLike | undefined =>
  typeof caches === 'undefined' ? undefined : (caches as unknown as { default: CacheLike }).default;

/** GET /api/forecast?lat=&lon=&tz= — the MET Norway fallback when Open-Meteo fails in the browser. */
export async function handleForecast(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const q = parseQuery(url.searchParams);
  if (typeof q === 'string') return json({ error: q }, 400);
  try {
    // Workers rejects `fetch` called with any receiver but the global, so it
    // can't be handed over as a bare method on the deps object.
    const forecast = await metnoForecast(q, { fetch: (input, init) => fetch(input, init), cache: edgeCache(), origin: url.origin });
    return json(forecast, 200, { 'Cache-Control': 'no-store' });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Forecast unavailable' }, 502);
  }
}
