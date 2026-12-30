import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import type { Fingering, KeyId } from '../../src/features/oboe/model/types';

const ids = Object.keys(FINGERINGS) as FingeringId[];
const sorted = (list: readonly string[]) => [...list].sort();

/** 프로젝트 문서 「36음 운지 확인표 v0.2」의 표를 그대로 옮긴 것. 왼손 | 오른손, ½ 은 반 구멍, – 는 뗌 */
const TABLE: Readonly<Record<FingeringId, string>> = {
  C4: '1 2 3 | 1 2 3 C', Cs4: '1 2 3 | 1 2 3 C♯', D4: '1 2 3 | 1 2 3', Eb4: '1 2 3 | 1 2 3 E♭', E4: '1 2 3 | 1 2 –', F4: '1 2 3 | 1 2 – F', Fs4: '1 2 3 | 1 – –', G4: '1 2 3 | – – –',
  Gs4: '1 2 3 G♯ | – – –', A4: '1 2 – | – – –', Bb4: '1 2 – | 1 – –', B4: '1 – – | – – –', C5: '1 – – | 1 – –', Cs5: '½ 2 3 | 1 2 3 C♯', D5: '½ 2 3 | 1 2 3', Eb5: '½ 2 3 | 1 2 3 E♭',
  E5: '8¹ 1 2 3 | 1 2 –', F5: '8¹ 1 2 3 | 1 2 – F', Fs5: '8¹ 1 2 3 | 1 – –', G5: '8¹ 1 2 3 | – – –', Gs5: '8¹ 1 2 3 G♯ | – – –', A5: '8² 1 2 – | – – –', Bb5: '8² 1 2 – | 1 – –', B5: '8² 1 – – | – – –', C6: '8² 1 – – | 1 – –',
  Eb4_alt1: '1 2 3 E♭ | 1 2 3', F4_alt1: '1 2 3 F | 1 2 –', F4_alt2: '1 2 3 | 1 – 3', Gs4_alt1: '1 2 3 | – – – G♯', Eb5_alt1: '½ 2 3 E♭ | 1 2 3', F5_alt1: '8¹ 1 2 3 F | 1 2 –', F5_alt2: '8¹ 1 2 3 | 1 – 3', Gs5_alt1: '8¹ 1 2 3 | – – – G♯',
};
const LEFT: Readonly<Record<string, KeyId>> = { '8¹': 'oct1', '8²': 'oct2', 1: 'lh1', '½': 'lh1', 2: 'lh2', 3: 'lh3', 'G♯': 'gsL', 'E♭': 'ebL', F: 'fL' };
const RIGHT: Readonly<Record<string, KeyId>> = { 1: 'rh1', 2: 'rh2', 3: 'rh3', C: 'lowC', 'C♯': 'lowCs', 'E♭': 'ebR', F: 'fR', 'G♯': 'gsR' };

describe('운지 33개', () => {
  test('운지 확인표(문서)와 같다', () => {
    expect(ids).toHaveLength(33);
    for (const id of ids) {
      const [left = '', right = ''] = TABLE[id].split(' | ');
      const on = [...left.split(' ').filter((t) => t !== '–').map((t) => LEFT[t]), ...right.split(' ').filter((t) => t !== '–').map((t) => RIGHT[t])];
      expect(on, id).not.toContain(undefined);
      expect(sorted(FINGERINGS[id].on), id).toEqual(sorted(on as string[]));
      expect(FINGERINGS[id].half, id).toBe(left.includes('½'));
    }
  });
  test('운지 확인표를 만든 자료(oboe_semi_profile_v0.2.json)와 같다', () => {
    const profile = JSON.parse(fs.readFileSync(new URL('../data/oboe_semi_profile_v0.2.json', import.meta.url), 'utf8')) as { notes: { id: string; midi: number; pitch: string; lh1: string; closed: string[]; name: string; kind: string }[] };
    for (const id of ids) {
      const row = profile.notes.find((n) => n.id === id);
      expect(row, id).toBeDefined();
      if (!row) continue;
      const mine: Fingering = FINGERINGS[id];
      expect(sorted(mine.on), id).toEqual(sorted([...row.closed, ...(row.lh1 === 'open' ? [] : ['lh1'])]));
      expect(mine.half, id).toBe(row.lh1 === 'half');
      expect(mine.midi, id).toBe(row.midi);
      expect(mine.name, id).toBe(row.pitch);
      expect(mine.way, id).toBe(row.kind === 'basic' ? '' : row.name);
    }
  });
  test('옥타브 키: 도4~미♭5 는 없음, 미5~솔♯5 는 1번, 라5~도6 은 2번', () => {
    for (const id of ids) {
      const { midi, on } = FINGERINGS[id] as Fingering;
      expect(on.filter((k) => k.startsWith('oct')), id).toEqual(midi < 76 ? [] : midi < 81 ? ['oct1'] : ['oct2']);
    }
  });
});
