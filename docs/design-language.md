# Design language

Layered's interface follows the December 2026 design brief: Bauhaus structure,
Otl Aicher-style pictograms and native-feeling interaction. **Look once, know
what to wear.** This page says where each part of that lives in the code.

## Answer first

Today reads top to bottom as the brief's hierarchy, and items 1–4 fit above the
fold on a 390 × 844 screen (checked by `tests/e2e/smoke.spec.ts`):

1. **Verdict**: display type, and Today's `h1`, so screen readers start there.
2. **Outfit figure**: a button that opens "Why this?"; its name is the whole outfit.
3. **Why, in one line**: "Feels 1° — strong wind". Feels-like leads; the air
   temperature is the quiet line under it, beside the "Why this?" link.
4. **Your day**: the commute (or routines, or the start and end of the time
   you're out) as chips, each with a weather glyph and its feels-like.
5. **Change during the day**: only when it changes what to bring.
6. What to wear (with the Suggested / Alternative control), extras, pickers.
7. **Next hours**: a feels-like line with precipitation bars.

Place, date and "Updated" sit in a compact header. "Updated" is a caption until
the data is stale; then it gains weight and a mark, not a colour.

## Pictograms (`src/design/pictograms`)

Pictograms are **data**: paths with a colour *role* (`ink`, `knock`, `cold`,
`warm`, `wet`, `muted`). `Pictogram.tsx` draws them as SVG; the share poster
draws the same data on a canvas, so there is one figure everywhere.

- **Figure** (`figure.ts`): a 96 × 128 box on the 24-unit grid (4 px a unit),
  45° and 90° angles only. Base = thin outline, mid = filled, outer = larger
  filled shape with a collar. A knocked-out edge separates each layer, so a
  coat day shows three stacked edges and a T-shirt day one. Optional layers are
  dashed. Extras attach as glyphs: umbrella (wet), hat, scarf and gloves (cold),
  sunglasses (warm).
- **Weather** (`glyphs.ts`): circle = sun, diagonals = rain, dots = drizzle,
  hexagon = snow, wedge with 1–3 lines = wind strength, muted bar = cloud.
- **Garments**: cut from the figure, so wardrobe rows and packing lists use
  the outfit's own shapes.
- **Tab icons**: figure under the sun, calendar, suitcase, hanger, sliders.
  Filled when selected, outlined when not.

`src/presenters/outfit.ts` maps the engine's `Advice` to an `OutfitModel` and
writes its text alternative.

## Colour is a data channel (`src/design/tokens.css`)

| Token | Means | Never |
|---|---|---|
| `--color-cold` | feels-like below comfort, cold extras | links, decoration |
| `--color-warm` | warm, sun, UV | errors |
| `--color-wet` | rain, umbrella | highlights, buttons |
| `--color-ink` / `--color-surface` | text, figure, structure | — |
| `--color-muted` | secondary, inactive | status |

Links, buttons, focus rings, destructive actions and errors are ink, marked by
underline, shape or words. The temperature scale (`src/design/scale.ts`) runs
blue → neutral → red with lightness steps and never includes yellow. Every
colour has a text or shape twin. Light-theme warm and wet fail 4.5:1 as text,
so they're used only as graphics; `--color-wet-mark` is yellow's 3:1 twin for
thin strokes.

## Type, space, material, motion

- Five type steps: display 64, title 28, headline 20, body 17, caption 13.
  Jost 600 for display, the system face for body, tabular figures for numbers.
- 4 px unit, 20 pt cards and sheets, square pictograms and charts.
- Matte surfaces. Glass only on the floating tab bar and sheets.
- Spring easing (`--spring`), 200–350 ms. Layers slide onto the figure as the
  advice adds them. Reduce Motion turns all of it into an instant swap.

## Not done yet

- Scrubbing the day strip or chart to see the outfit for a given hour.
- Wind direction in the reason line (the forecast hours don't carry it yet).
- Shared-element transition from a Week row's figure to the day view.
- A figure-style setting, and Wardrobe as a tile grid rather than rows.
