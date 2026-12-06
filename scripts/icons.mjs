// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Renders the app icons from one SVG source. Run with `npm run icons` after
// changing the mark; the PNGs are committed so builds don't need sharp.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const out = new URL('../public/icons/', import.meta.url);

// The mark is the outfit figure on a coat-and-umbrella day, as drawn by
// figurePrims() in src/design/pictograms/figure.ts on its 96 × 128 grid.
// Regenerate the paths from there if the figure changes.
const FIGURE = `
      <path d="M32 70h14v46h-14ZM50 70h14v46h-14Z" fill="#111111"/>
      <path d="M28 116h18v6h-18ZM50 116h18v6h-18Z" fill="#111111"/>
      <path d="M40 18L22 18L12 28L12 74L22 74L22 98L74 98L74 74L84 74L84 28L74 18L56 18Z" fill="#111111"/>
      <path d="M38 18L48 40L58 18M48 40L48 98M22 40L22 74M74 40L74 74" fill="none" stroke="#f3f0ea" stroke-width="2" stroke-linecap="square"/>
      <path d="M40 21L25 21L15 31L15 71L25 71L25 79L71 79L71 71L81 71L81 31L71 21L56 21Z" fill="#111111" stroke="#f3f0ea" stroke-width="2" stroke-linecap="square"/>
      <path d="M25 40L25 71M71 40L71 71" fill="none" stroke="#f3f0ea" stroke-width="1.5" stroke-linecap="square"/>
      <path d="M40 24L28 24L18 34L18 68L28 68L28 74L68 74L68 68L78 68L78 34L68 24L56 24Z" fill="none" stroke="#f3f0ea" stroke-width="1.5" stroke-linecap="square"/>
      <path d="M13.5 79a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM75.5 79a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z" fill="#111111"/>
      <path d="M39 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z" fill="#111111"/>
      <path d="M58 32A18 18 0 0 1 94 32Z" fill="#e8c04a" stroke="#111111" stroke-width="1.5" stroke-linecap="square"/>
      <path d="M76 32V66a4 4 0 0 1 -8 0" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="square"/>`;

// `pad` shrinks the composition into the maskable safe zone (inner 80%).
function mark(pad = 0) {
  const s = 512;
  const k = (s - pad * 2) / s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" fill="#f3f0ea"/>
  <g transform="translate(${pad} ${pad}) scale(${k})">
    <g transform="translate(136 76) scale(2.5)">${FIGURE}
    </g>
  </g>
</svg>`;
}

await mkdir(out, { recursive: true });
await writeFile(new URL('icon.svg', out), mark());
const render = (svg, size, name) => sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(new URL(name, out).pathname);
await Promise.all([
  render(mark(), 192, 'icon-192.png'),
  render(mark(), 512, 'icon-512.png'),
  render(mark(52), 512, 'maskable-512.png'),
  render(mark(20), 180, 'apple-touch-icon.png'),
]);
console.log('icons written');
