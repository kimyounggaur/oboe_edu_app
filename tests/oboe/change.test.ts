import { describe, expect, test } from 'vitest';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import { BANKS } from '../../src/features/oboe/data/notes';
import { changeBrief, changeSentence, changeSteps, changedKeys, changesBetween } from '../../src/features/oboe/model/change';
import type { Fingering } from '../../src/features/oboe/model/types';
import { follow } from './follow';

const ids = Object.keys(FINGERINGS) as FingeringId[];
const pairs = ids.flatMap((a) => ids.filter((b) => b !== a).map((b) => [a, b] as const));
const of = (id: FingeringId): Fingering => FINGERINGS[id];
const scene = (f: Fingering) => ({ on: [...f.on].sort(), half: f.half });

describe('앞 음에서 바꾸는 손가락', () => {
  test('모든 짝(1,056가지)에서 말대로만 손을 옮기면 새 음의 운지가 된다', () => {
    expect(pairs).toHaveLength(1056);
    for (const [a, b] of pairs) expect(follow(of(a), changeSentence(of(a), of(b))), `${a}→${b}`).toEqual(scene(of(b)));
  });
  test('짧은 말대로만 옮겨도 새 음의 운지가 되고, 긴 말보다 길지 않다', () => {
    for (const [a, b] of pairs) {
      expect(follow(of(a), changeBrief(of(a), of(b))), `${a}→${b}`).toEqual(scene(of(b)));
      expect(changeBrief(of(a), of(b)).length, `${a}→${b}`).toBeLessThanOrEqual(changeSentence(of(a), of(b)).length);
    }
  });
  test('번호를 함께 적은 말도 같은 뜻이다', () => {
    for (const [a, b] of pairs) {
      const plain = changeSentence(of(a), of(b));
      expect(changeSentence(of(a), of(b), true).replace(/\([LR][T1-4](?:·[LR][T1-4])*\)/g, ''), `${a}→${b}`).toBe(plain);
    }
  });
  test('주황색으로 짚는 키는 눌린 키가 달라진 곳과 똑같다', () => {
    for (const [a, b] of pairs) {
      const [x, y] = [of(a), of(b)];
      const want: Record<string, number> = {};
      for (const k of new Set([...x.on, ...y.on])) if (x.on.includes(k) !== y.on.includes(k)) want[k] = y.on.includes(k) ? 1 : -1;
      if (x.half !== y.half) want.lh1 = 1; // 반 구멍 ↔ 다 덮음
      expect(changedKeys(x, y), `${a}→${b}`).toEqual(want);
    }
  });
  test('구상 문서의 음계 14걸음과 같다', () => {
    const steps: readonly (readonly [FingeringId, FingeringId, string])[] = [
      ['C4', 'D4', '-lowC'], ['D4', 'E4', '-rh3'], ['E4', 'F4', '+fR'], ['F4', 'G4', '-fR -rh1 -rh2'], ['G4', 'A4', '-lh3'], ['A4', 'B4', '-lh2'], ['B4', 'C5', '+rh1'], ['C5', 'D5', '+lh2 +lh3 +rh2 +rh3 half'],
      ['D5', 'E5', '+oct1 -rh3 cover'], ['E5', 'F5', '+fR'], ['F5', 'G5', '-fR -rh1 -rh2'], ['G5', 'A5', '+oct2 -lh3 -oct1'], ['A5', 'B5', '-lh2'], ['B5', 'C6', '+rh1'],
    ];
    expect(steps.map(([a]) => a).concat('C6')).toEqual([...BANKS.low, ...BANKS.high.slice(1)]);
    for (const [a, b, want] of steps) {
      const got = changesBetween(of(a), of(b)).map((c) => (c.kind === 'half' || c.kind === 'cover' ? c.kind : c.kind === 'press' ? `+${c.to}` : `-${c.from}`)).sort().join(' ');
      expect(got, `${a}→${b}`).toBe(want.split(' ').sort().join(' '));
    }
  });
  test('걸음으로 나눈 말도 빠짐이 없다', () => {
    for (const [a, b] of pairs) for (const { who, what } of changeSteps(of(a), of(b))) { expect(who.length).toBeGreaterThan(1); expect(what, `${a}→${b} ${who}`).toMatch(/요$/); }
  });
  test('말이 두 줄이나 세 줄에 들어갈 만큼 짧다', () => {
    expect(Math.max(...pairs.map(([a, b]) => changeSentence(of(a), of(b)).length))).toBeLessThanOrEqual(92);
  });
});
