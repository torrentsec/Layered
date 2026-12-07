# Design language

Layered follows the December 2026 design concepts: two visual directions over
one product, switched in **Settings → Appearance → Design**. **Look once, know
what to wear.** This page says where each part of that lives in the code.

| | A · Tactile Editorial (default) | B · Atmospheric Glass |
|---|---|---|
| Verdict | Newsreader 600, 34 px+, −0.02em | Inter Display 600, −0.035em |
| Surfaces | Matte cotton cards on linen | Glass cards (blur 18 px) on a lit linen gradient |
| Garments | Rows with tactile swatches inside the hero card | The same rows in their own card, under the ribbon |
| Timeline | One continuous Leave → Return feels-like curve | Horizontal ribbon of hour tiles; Leave and Return have a 2 px slate border |
| Activity | In the Adjust drawer | One-tap pill: Walking, Office, Commute, Cycling |
| Glows | None | Amber around insulation, slate around rain gear |

The concept is `settings.concept` (missing means editorial). `src/theme.ts`
writes it to `<html data-concept>` and to localStorage, and `index.html` sets
it from there before first paint. Tokens switch in `src/design/tokens.css`
under `:root[data-concept='atmospheric']`; layouts switch in `DayView`.

## Decision first

Today, in both concepts (checked on a 390 × 844 screen by `tests/e2e/smoke.spec.ts`):

1. **Header**: `Location ▾ · Mon 7 Dec`. The place button opens saved places
   and Trip mode. Share is the platform share icon.
2. **Hero card**: the verdict (Today's `h1`), the garment stack (a button
   that opens "Why this?"; its name is the whole outfit), then the **comfort
   line**, one tappable sentence ending in `›`:
   "Feels 1° with wind + showers from 09:00 · Air 10°"
   (`comfortLine` in `src/presenters/day.ts`).
3. **Garment rows**: a swatch (ochre tint for insulation, slate for rain gear,
   oatmeal for knits, cotton for base layers), the real garment name ("Your
   navy wool coat") and its layer. Legs and feet share one row. Extras are
   info pills.
4. **Timeline** (`src/components/DayTimeline.tsx`): the Leave → Return curve
   (A) or the hourly ribbon (B). The curve has a text alternative that says
   the same as the picture.
5. A rain or warming notice, only when it changes what to bring.
6. **Drawers**, closed by default: Adjust (every activity, effort, out-for,
   commute times) and the hours, rain, air quality and sunrise/sunset.

Navigation is four tabs: Today, Week, Wardrobe, Settings. Trip is reached from
the place switcher on Today and Week. Week is a 7-day garment forecast with
"Show all ›" for the rest.

## Voice

- Feels-like first, then what makes it, then the air: "Feels 1° with wind +
  showers from 09:00 · Air 10°".
- Real garment names from the wardrobe, never "outer layer 2".
- Honest rain: "Showers from around 16:00 to 20:00, otherwise dry (70% chance)".
- No underlined links: chevrons `›` for "there's more", info pills for
  states, the native share icon for Share. The chevron is decorative
  (`content: '›' / ''`), so it never enters an accessible name.

## Illustration (`src/design/pictograms`)

Pictograms are **data**: paths with a colour *role*. `Pictogram.tsx` draws
them as SVG; the share poster draws the same data on a canvas.

- **One stroke**: 1.75 px, round caps and joins, for illustrations and tab
  icons alike.
- **Garment stack** (`stack.ts`): the outfit drawn as clothes, in modular
  layers (Base, Mid, Outer Shell, Carry). The outer shell sits on top, open at
  the front, so the jumper and shirt collar show through. Carry items float
  beside it: hat and sunglasses top left, umbrella top right, gloves bottom
  right. Optional layers are drawn at 35% opacity.
- **Line art** (`style.ts`): turns the solid glyphs (weather, garment icons)
  into the same outlined style with quiet semantic fills.
- **Glows** are data too (`glow: 'warm' | 'wet'`); only the Atmospheric
  concept renders them, and Reduce Transparency turns them off.

## Tokens (`src/design/tokens.css`)

| Token | Hex | Use |
|---|---|---|
| Alabaster Linen `--color-surface` | #F6F4EF | page |
| Warm Oatmeal `--color-card-2` | #ECE8DF | stepped surfaces, swatches, pills |
| Crisp Cotton `--color-card` | #FFFFFF | cards |
| Charcoal Ink `--color-ink` | #1A1917 | text, strokes |
| Stone Slate `--color-muted` | #66625B | secondary text (4.8:1 on linen) |
| Ochre Warmth `--color-warm` | #D49A3A | insulation fills, the curve (2.3:1, so never text) |
| Rain Slate `--color-wet` | #4E6E8E | rain, umbrella, ribbon edges (5.4:1 on cotton) |

`--color-warm-mark` (#A8741C, 3:1) is ochre's twin for thin strokes and
`--color-warm-text` (#80560F) for text. No `#000` borders: elevation comes
from surface stepping and `0 4px 16px rgba(26,25,23,0.05)`.

Type: verdict 600 34 px+ (−0.02em, 1.1), section 600 18, garment row 500 16,
data 500 14 tabular, meta 12. Radii: cards 20, rows and tiles 12, pills 999.
Motion: spring easing, 200–350 ms; layers slide onto the stack as the advice
adds them; Reduce Motion makes it instant.

## Not done yet

- Scrubbing the curve or ribbon to see the outfit for a given hour.
- Wind direction in the comfort line (the forecast hours don't carry it yet).
- Saved commute times per weekday from the Adjust drawer.
