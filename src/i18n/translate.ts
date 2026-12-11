// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// English is the source language: every string in the app is written in it,
// and a translation is looked up from the English text. A string with no
// entry stays English, so a missing translation never blanks the screen.

/** Translates a captured piece of a sentence (a garment, a time, a reason). */
export type T = (s: string) => string;

/** A sentence shape: the captured parts are translated, then reordered for the target language. */
export type Pattern = [RegExp, (T: T, ...parts: string[]) => string];

export interface Catalogue {
  /** Exact English text → translation. */
  words: Record<string, string>;
  /** Tried in order when there is no exact entry. Anchor each with ^…$. */
  patterns: Pattern[];
  /** Broad shapes ("x from y", "x and y"), tried only once a line has been split into its parts. */
  loose: Pattern[];
}

const LATIN = /[A-Za-z]/;
const EDGES = /^(\s*)([\s\S]*?)(\s*)$/;

export function translator(cat: Catalogue): T {
  const memo = new Map<string, string>();

  const core = (s: string): string => {
    const exact = cat.words[s];
    if (exact !== undefined) return exact;
    // "Rain" and "rain" are the same word mid-sentence.
    const flipped = s.charAt(0) === s.charAt(0).toUpperCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s.charAt(0).toUpperCase() + s.slice(1);
    const near = cat.words[flipped];
    if (near !== undefined) return near;
    // The same phrase as a sentence elsewhere: "… first" here, "… first." there.
    const stopped = cat.words[`${s}.`];
    if (stopped !== undefined) return stopped.replace(/[.。]$/, '');
    const shaped = match(cat.patterns, s);
    if (shaped !== undefined) return shaped;
    // A line made of parts ("Walking · 5 h out") or of sentences translates part by part.
    for (const sep of [' · ', '; ']) if (s.includes(sep)) return s.split(sep).map(T).join(sep);
    const sentences = s.split(/(?<=[.!?:])\s+(?=[A-Z“])/);
    if (sentences.length > 1) return sentences.map(T).join(' ');
    const loose = match(cat.loose, s);
    if (loose !== undefined) return loose;
    // A trailing full stop or comma shouldn't hide a known phrase.
    const tail = /^(.*?)([.,:;!?…]+)$/.exec(s);
    if (tail && tail[1]) {
      const inner = T(tail[1]);
      if (inner !== tail[1]) return inner + (tail[2] === '.' ? '.' : tail[2]);
    }
    return s;
  };

  function match(list: Pattern[], s: string): string | undefined {
    for (const [re, fn] of list) {
      const m = re.exec(s);
      if (m) return fn(T, ...m.slice(1).map((g) => g ?? ''));
    }
    return undefined;
  }

  function T(s: string): string {
    if (!s || !LATIN.test(s)) return s;
    const hit = memo.get(s);
    if (hit !== undefined) return hit;
    const [, lead, body, trail] = EDGES.exec(s)!;
    const out = body ? lead + core(body) + trail : s;
    if (memo.size > 5000) memo.clear();
    memo.set(s, out);
    return out;
  }
  return T;
}
