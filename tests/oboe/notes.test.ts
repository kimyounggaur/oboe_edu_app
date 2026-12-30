import { describe, expect, test } from 'vitest';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import { KEY_MAP_KEYS } from '../../src/features/oboe/data/keyMapParts';
import { LESSONS } from '../../src/features/oboe/data/lessons';
import { BANKS, NOTES, WAYS, noteOf, octaveKey } from '../../src/features/oboe/data/notes';
import type { Fingering, KeyId } from '../../src/features/oboe/model/types';

const NATURAL = [4, 5, 7, 9, 11, 12, 14]; // 미 파 솔 라 시 도 레(도에서 센 반음 수)
const DO = { 도: 0, 레: 2, 미: 4, 파: 5, 솔: 7, 라: 9, 시: 11 } as const;
const ids = Object.keys(FINGERINGS) as FingeringId[];

describe('음 25개', () => {
  test('세 묶음이 낮은 도에서 아주 높은 도까지 반음 하나 빠짐없이 덮는다', () => {
    const midis = [...new Set([...BANKS.low, ...BANKS.high, ...BANKS.semi].map((id) => FINGERINGS[id].midi))].sort((a, b) => a - b);
    expect(midis).toEqual(Array.from({ length: 25 }, (_, i) => 60 + i));
    expect(BANKS.low.at(-1)).toBe(BANKS.high[0]);
    expect(NOTES.size).toBe(25);
  });
  test('오선의 자리, 임시표, 계이름, 음이름이 소리의 높이와 맞는다', () => {
    for (const note of NOTES.values()) {
      const { midi } = FINGERINGS[note.id];
      const place = 60 + (NATURAL[((note.step % 7) + 7) % 7] ?? 0) + 12 * Math.floor(note.step / 7);
      expect(place + (note.accidental === '♯' ? 1 : note.accidental === '♭' ? -1 : 0), note.id).toBe(midi);
      const base = DO[note.sol[0] as keyof typeof DO];
      expect((base + (note.accidental === '♯' ? 1 : note.accidental === '♭' ? -1 : 0)) % 12, note.id).toBe(midi % 12);
      if (note.other) expect((DO[note.other[0] as keyof typeof DO] + (note.other.endsWith('♯') ? 1 : -1) + 12) % 12, note.id).toBe(midi % 12);
      expect(note.name.slice(-1), note.id).toBe(String(Math.floor(midi / 12) - 1));
      expect(note.say.startsWith(midi < 72 ? note.sol : midi < 84 ? '높은' : '아주 높은'), note.id).toBe(true);
    }
  });
  test('다른 운지는 같은 음이고, 설명이 있다', () => {
    for (const note of NOTES.values()) {
      expect(note.ways[0]).toBe(note.id);
      for (const w of note.ways) expect(FINGERINGS[w].midi).toBe(FINGERINGS[note.id].midi);
    }
    expect(ids.filter((id) => FINGERINGS[id].way).sort()).toEqual(Object.keys(WAYS).sort());
  });
  test('설명 글이 옥타브 키와 새끼 키를 바르게 말한다', () => {
    for (const note of NOTES.values()) {
      const text = note.lines.join(' ');
      const f: Fingering = FINGERINGS[note.id];
      const octave = octaveKey(note.id);
      if (octave) expect(text, note.id).toContain(`${octave}번`); else expect(text, note.id).not.toMatch(/[12]번/);
      const label: Partial<Record<KeyId, string>> = { lowC: '낮은 도 키', lowCs: '낮은 도♯ 키', ebR: '미♭ 키', gsL: '솔♯ 키', fR: '파 키(F 레버)를 눌러요' };
      for (const [key, words] of Object.entries(label)) expect(text.includes(words), `${note.id} ${words}`).toBe(f.on.includes(key as KeyId));
      expect(text.includes('반 구멍') || text.includes('작은 구멍만 열어요'), note.id).toBe(f.half);
      expect(note.draft, note.id).toBe(note.accidental !== undefined);
    }
  });
  test('운지 그림에 33 운지의 키가 모두 있다', () => {
    const drawn = new Set(KEY_MAP_KEYS.map(([k]) => k));
    for (const id of ids) for (const key of FINGERINGS[id].on) expect(drawn.has(key), `${id} ${key}`).toBe(true);
    for (const [key, look] of KEY_MAP_KEYS) expect(look.off ?? look.on, key).toBeDefined();
  });
  test('이어 연주 다섯 가지', () => {
    expect(LESSONS.map((l) => l.chain.join('→'))).toEqual(['D4→D5', 'D5→E5', 'G5→A5', 'F4→F4_alt1→F4_alt2', 'B4→C5→D5']);
    for (const l of LESSONS) for (const s of l.steps) if (s.spot) expect(l.chain.some((id) => (FINGERINGS[id] as Fingering).spots.includes(s.spot!)) || s.spot === 'half' || s.spot === 'oct1', `${l.id} ${s.spot}`).toBe(true);
    for (const id of ids) expect(noteOf(id).ways).toContain(id);
  });
});
