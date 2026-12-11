// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { describe, expect, it } from 'vitest';
import { translator } from './translate';
import { KO } from './ko';

const T = translator(KO);

describe('Korean catalogue', () => {
  it('translates exact labels', () => {
    expect(T('Today')).toBe('오늘');
    expect(T('Coat on')).toBe('코트 입기');
    expect(T('  Wardrobe ')).toBe('  옷장 ');
  });

  it('leaves what it does not know, and anything without letters, as it is', () => {
    expect(T('Hackney Wick')).toBe('Hackney Wick');
    expect(T('16:00')).toBe('16:00');
    expect(T('−3°')).toBe('−3°');
    expect(T('')).toBe('');
  });

  it('reorders the sentences the engine builds', () => {
    expect(T('Feels 3° with strong wind + showers from 09:00')).toBe('체감 3° · 강한 바람 + 09:00부터 소나기');
    expect(T('Dry until about 15:00, then rain (70% chance)')).toBe('15:00쯤까지 비 없음, 이후 비 (확률 70%)');
    expect(T('Umbrella for the way home — showers from around 4pm')).toBe('돌아오는 길: 우산 — 오후 4시쯤부터 소나기');
    expect(T('Your green parka')).toBe('내 green parka');
    expect(T('Medium jumper')).toBe('보통 스웨터');
    expect(T('Showers from around 16:00 — take an umbrella')).toBe('16:00쯤부터 소나기 — 우산을 챙기세요');
  });

  it('writes dates and 12-hour times the Korean way', () => {
    expect(T('Thu 11 Dec')).toBe('12월 11일 (목)');
    expect(T('4pm')).toBe('오후 4시');
    expect(T('7:30am')).toBe('오전 7:30');
  });

  it('translates a line of parts part by part', () => {
    expect(T('Walking · 5 h out')).toBe('걷기 · 5시간 외출');
  });

  it('keeps a known phrase when only the full stop differs', () => {
    expect(T('Choose a place on Today first')).toBe(T('Choose a place on Today first.').slice(0, -1));
  });
});
