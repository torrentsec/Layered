# Changelog

All notable changes are listed here, grouped by release (one release per Sprint from 0.3.0). The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added
- Korean. An EN | 한 toggle on Today and in onboarding, and Settings → Appearance → Language, switches the whole app, including the engine's sentences ("체감 3° · 강한 바람 + 09:00부터 소나기"), dates and 12-hour times. A Korean browser starts in Korean; the choice is remembered on the device. The Korean text loads as its own chunk, so English readers download nothing extra.
- Two designs, switched in Settings → Appearance → Design. **Editorial** (default): a serif verdict, garment rows with tactile swatches in the hero card, and one Leave → Return feels-like curve. **Atmospheric**: glass cards, amber and slate glows around the coat and umbrella, a one-tap activity pill (Walking, Office, Commute, Cycling) and an hourly ribbon with your leave and return hours outlined.
- A comfort line under the verdict, in one sentence: "Feels 1° with wind + showers from 09:00 · Air 10°". Tap it for "Why this?".
- Trip mode in the place switcher.

### Changed
- New palette: Alabaster Linen, Warm Oatmeal, Crisp Cotton, Charcoal Ink, Stone Slate, Ochre Warmth and Rain Slate. Newsreader and Inter replace Jost.
- The outfit is drawn as a stack of garments in one 1.75 px line, open coat over jumper and collar, with the hat, gloves and umbrella beside it. Weather, garment and tab icons use the same line.
- Four tabs: Today, Week, Wardrobe, Settings. Week shows seven days, with "Show all" for the rest.
- Activity, effort, out-for and commute times move into an Adjust drawer; the hours, rain, air quality and sunrise and sunset into another.
- Share is an icon; "there's more" is a chevron, never an underline.
- New design language (design brief, Dec 2026): Today leads with the verdict and an outfit pictogram, then one line on why ("Feels 1° — strong wind"), then your day as chips. Feels-like is the headline number; the air temperature is secondary.
- Pictograms replace the abstract composition everywhere: the outfit figure, weather glyphs, garment icons and tab icons share one 24-unit grid. The share poster and app icon draw the same figure.
- Colour now only carries meaning: blue is cold, red is warm or sun, yellow is wet. Links, buttons and errors are ink.
- Week shows each day's outfit and flags only the days that need something today doesn't.
- The tab bar floats and shrinks to its icons while you scroll.
- The hourly strip is a feels-like line with rain bars.
- Server code is split into services (`services/forecast`, `sync`, `push`, `notifier`), each owning its own tables; Pages Functions are a thin gateway.

### Removed
- The hidden seven-tap toast on the old hero circle.

## [1.0.0] — Sprint 3

The first public release.

### Added
- Richer feedback: "too many layers", "not enough protection", and marking a garment as too warm or too cool. Layered learns each garment's warmth from consistent corrections and shows what it has learned in Settings.
- "Your record" in Settings: your just-right rate and trend, a breakdown by weather and activity, recent days and problems. Kept on the device.
- Release documentation: README, architecture, self-hosting on Cloudflare's free tier, and accessibility and performance reports.

### Changed
- WCAG 2.2 AA: better contrast, the current tab no longer shown by colour alone, keyboard-scrollable strips, focus management between screens, announced toasts and search results.
- Faster start-up: only Today loads up front, the headline font is preloaded, and each feature brings its own styles.

### Quality
- CI now runs unit tests, an end-to-end smoke test, axe accessibility checks and Lighthouse budgets on every pull request.

## [0.4.0] — Sprint 2

### Added
- Morning and evening notifications: Settings → Notifications, the `/api/push/*` API, and the `layered-push` Worker (every 15 minutes, in your own time zone), with at most one alert a day if the advice changes.
- Routines (school run, dog walk) with Today dressing for the coldest of them; effort level for running, cycling and hiking.
- Rain timing phrased as approximate, with its chance; certainty markers on far-off days; the real temperature next to feels-like.
- Wardrobe tells you which unset categories matter today; Week names your own coat.

### Fixed
- The MET Norway fallback failed in production (#33).
- A stray `node_modules` link in the repository (#40).

## [0.3.0] — Sprint 1

### Added
- Category wardrobe inventory: quantities per thickness, "don't own" kept separate from "not set", insulation, water and wind properties, materials, outerwear nicknames, a completeness bar, and migration from v1 named items.
- Engine stages 2 and 3: requirements (insulation target, wind protection, rain tolerance, footwear, bottoms, removable layers) matched to the clothes you own, with limitations and an alternative.
- Comfort profile (feel the cold, average, run warm, plus preferences) and a skippable first-run flow.
- Today shows your own clothes, wardrobe gaps, a Suggested/Alternative switch and a clearer "Why this?".
- Office day and Staying in activities; commute travel mode.
- MET Norway fallback through `/api/forecast`; "Updated HH:MM" always shown.
- Own service worker with push handlers; one-time iOS install hint.
- Share the day as a 1080×1350 poster.
- Sync between devices with a code (D1); Delete my data.

## [0.2.0] — pre-Scrum

### Added
- Settings: saved places (Home, Work, Gym), units, defaults, commute days, manual offset, theme, JSON export and import, About.
- Trips with multiple destinations: forecast within 16 days, typical weather beyond, and one packing list across every stop.
- Today: end-of-day feedback, Layered heads-ups, pollen and air-quality chips, commute legs.
- Wardrobe of named items.
- `docs/requirements.md`: the merged product backlog.

## [0.1.0] — pre-Scrum

### Added
- Advice engine with unit tests.
- Today and Week screens, Why-this sheet, light and dark themes.
- Installable PWA build, security headers.
- CI on pull requests and deploy to Cloudflare Pages from `main`.
