// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Renders the app icons from one SVG source. Run with `npm run icons` after
// changing the mark; the PNGs are committed so builds don't need sharp.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const out = new URL('../public/icons/', import.meta.url);

// The mark is the garment stack on a coat-and-umbrella day, as drawn by
// garmentStack() in src/design/pictograms/stack.ts (viewBox -12 -6 124 112),
// with the stroke thickened for small sizes. Regenerate the paths from there
// if the stack changes.
const FIGURE = `
      <path d="M40 24L28 24L18 34L18 68L28 68L28 74L68 74L68 68L78 68L78 34L68 24L56 24Z" fill="#ffffff" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 21L25 21L15 31L15 71L25 71L25 79L71 79L71 71L81 71L81 31L71 21L56 21Z" fill="#ece8df" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M27 75L69 75M15 67L25 67M71 67L81 67" fill="none" stroke="#1a1917" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 17L48 26L56 17" fill="#ffffff" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 18L22 18L12 28L12 74L22 74L22 98L74 98L74 74L84 74L84 28L74 18L56 18L48 44Z" fill="#f7ead2" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M48 44L48 98M40 18L36 32L46 44M56 18L60 32L50 44M32 82L40 82M56 82L64 82" fill="none" stroke="#1a1917" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M80 24A16 16 0 0 1 112 24Z" fill="#dfe7ef" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M96 24V60a3 3 0 0 1 -6 0" fill="none" stroke="#1a1917" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;

// `pad` shrinks the composition into the maskable safe zone (inner 80%).
function mark(pad = 0) {
  const s = 512;
  const k = (s - pad * 2) / s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" fill="#f6f4ef"/>
  <g transform="translate(${pad} ${pad}) scale(${k})">
    <g transform="translate(86 86) scale(3.4)">${FIGURE}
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
