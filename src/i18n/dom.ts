// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { effect } from '@preact/signals';
import { applyHtmlLang, lang, translatorFor } from './lang';
import type { T } from './translate';

// The screens are written in English. Rather than thread a translate call
// through every presenter and engine sentence, the page is translated as it
// renders: each run of text, and each label a screen reader hears, is looked
// up in the current language. Preact only ever writes a text node it has
// changed, and each write is seen here and translated in turn.
//
// What was written in English is remembered per node, so switching back is a
// restore rather than a reverse translation.

const ATTRS = ['aria-label', 'placeholder', 'title', 'alt', 'aria-description'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);

/** The English a text node holds, and what this file last wrote into it. */
const source = new WeakMap<Text, string>();
const written = new WeakMap<Text, string>();
const attrSource = new WeakMap<Element, Map<string, { en: string; out: string }>>();

let tr: T | null = null;

const exempt = (el: Element): boolean => SKIP.has(el.tagName) || !!el.closest('[translate="no"]');

function englishOf(n: Text): string {
  if (written.get(n) === n.data && source.has(n)) return source.get(n)!;
  source.set(n, n.data);
  written.delete(n);
  return n.data;
}

function write(n: Text, en: string, out: string): void {
  source.set(n, en);
  written.set(n, out);
  if (n.data !== out) n.data = out;
}

/**
 * Adjacent text nodes are one phrase ("Updated ", "09:00", " · via MET Norway"),
 * so they're translated together; the translation goes in the first node and
 * the rest are emptied. Word order differs between languages, so piecewise
 * would read badly.
 */
function runs(el: Element): void {
  let run: Text[] = [];
  const flush = () => {
    if (!run.length) return;
    const en = run.map(englishOf);
    const whole = en.join('');
    const out = tr ? tr(whole) : whole;
    if (run.length === 1 || out === whole) run.forEach((n, i) => write(n, en[i], tr ? tr(en[i]) : en[i]));
    else run.forEach((n, i) => write(n, en[i], i === 0 ? out : ''));
    run = [];
  };
  for (const c of Array.from(el.childNodes)) {
    if (c.nodeType === Node.TEXT_NODE) run.push(c as Text);
    else flush();
  }
  flush();
}

function attrs(el: Element): void {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    let seen = attrSource.get(el);
    const prev = seen?.get(a);
    if (v === null) {
      if (prev) seen!.delete(a);
      continue;
    }
    const en = prev && prev.out === v ? prev.en : v;
    const out = tr ? tr(en) : en;
    if (!seen) attrSource.set(el, (seen = new Map()));
    seen.set(a, { en, out });
    if (v !== out) el.setAttribute(a, out);
  }
}

function one(el: Element): void {
  if (exempt(el)) return;
  runs(el);
  attrs(el);
}

function tree(root: Element): void {
  if (exempt(root)) return;
  one(root);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (SKIP.has((n as Element).tagName) || (n as Element).getAttribute('translate') === 'no' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    runs(n as Element);
    attrs(n as Element);
  }
}

export function startTranslating(): void {
  const root = document.documentElement;
  const observer = new MutationObserver((records) => {
    const touched = new Set<Element>();
    for (const r of records) {
      if (r.type === 'characterData') {
        if (r.target.parentElement) touched.add(r.target.parentElement);
      } else if (r.type === 'attributes') {
        touched.add(r.target as Element);
      } else {
        touched.add(r.target as Element);
        r.addedNodes.forEach((n) => n.nodeType === Node.ELEMENT_NODE && tree(n as Element));
      }
    }
    touched.forEach((el) => el.isConnected && one(el));
    // What this pass wrote is not news.
    observer.takeRecords();
  });
  effect(() => {
    const l = lang.value;
    tr = translatorFor(l);
    applyHtmlLang(l);
    tree(root);
    observer.takeRecords();
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
