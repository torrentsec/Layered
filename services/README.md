# Services

The server side of Layered is four small services and one shared kernel. Each
service owns its data, exposes one public module (`index.ts`), and is tested on
its own. Nothing imports another service's internals: only its `index.ts`.

| Service | Entry | Owns | Talks to | Deployed as |
|---|---|---|---|---|
| `forecast/` | `handleForecast` | nothing (stateless; edge cache) | MET Norway | Pages Function `GET /api/forecast` |
| `sync/` | `handleSync` | D1 `sync_blobs` | — | Pages Function `/api/sync/:code` |
| `push/` | `handleKey`, `handleSubscribe`, `handleUnsubscribe` | D1 `push_subscriptions` | — | Pages Functions `/api/push/*` |
| `notifier/` | cron `scheduled` | the `last_*` marks on `push_subscriptions`, through `push`'s repository | Open-Meteo, MET Norway, Web Push services | The `layered-push` Worker |
| `shared/` | — | D1 `rate_limits` (`ratelimit.ts`) | — | Library only |

## Rules

- **One owner per table.** `sync_blobs` is written only by `sync/store.ts`,
  `push_subscriptions` only through `push/store.ts`, `rate_limits` only by
  `shared/ratelimit.ts`. The notifier is a consumer of the push service's
  repository, not of its SQL.
- **The gateway is thin.** `functions/api/**` only adapts a Pages request and
  its bindings to a service call. No logic lives there.
- **Dependencies are injected.** Handlers take a `deps` object (database, clock,
  client address, fetch), so every service runs in Vitest without Cloudflare.
- **The advice engine is shared code, not a service.** `src/engine` is pure
  TypeScript used by the browser and the notifier, so a morning push and the
  Today screen always agree.

## Adding a service

1. Create `services/<name>/` with `handler.ts`, `index.ts` and tests beside them.
2. If it stores anything, give it a `store.ts` that owns the SQL, and a migration
   in `/migrations`.
3. Add a route in `functions/api/<name>/` that only calls the handler.
