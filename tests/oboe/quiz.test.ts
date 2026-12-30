import { describe, expect, test } from 'vitest';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import { BANKS, noteOf } from '../../src/features/oboe/data/notes';
import { changeSentence } from '../../src/features/oboe/model/change';
import { EMPTY, ROUND, choicesFor, judge, knownShape, makeRound, pickNotes, poolOf, pressOf, questionsFor, sameShape, startFor, toggle, type Press, type QuizRange } from '../../src/features/oboe/model/quiz';
import type { KeyId } from '../../src/features/oboe/model/types';
import { follow } from './follow';

const ids = Object.keys(FINGERINGS) as FingeringId[];
const ranges: readonly QuizRange[] = ['low', 'high', 'semi', 'all'];
const keys = [...new Set(ids.flatMap((id) => [...FINGERINGS[id].on]))] as KeyId[];
const pitches = (list: readonly FingeringId[]) => list.map((id) => FINGERINGS[id].pitch);
/** 되풀이해도 같은 값이 나오는 난수 */
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** 누르는 판의 단추를 눌러 그 운지를 만든다(반 구멍은 왼손 검지를 한 번 더) */
function pressKeys(id: FingeringId): Press {
  const { on, half } = FINGERINGS[id];
  let press = EMPTY;
  for (const key of on as readonly KeyId[]) press = toggle(press, key);
  return half ? toggle(press, 'lh1') : press;
}
/** 아무 단추나 여러 번 누른 모양 */
function mash(random: () => number): Press {
  let press = EMPTY;
  for (let i = Math.floor(random() * 14); i > 0; i -= 1) press = toggle(press, keys[Math.floor(random() * keys.length)] as KeyId);
  return press;
}

describe('퀴즈의 셈', () => {
  test('범위마다 음이 맞고, 음이 다르면 손 모양도 다르다(손만 보고 맞힐 수 있다)', () => {
    expect([poolOf('low').length, poolOf('high').length, poolOf('semi').length, poolOf('all').length]).toEqual([8, 8, 10, 25]);
    expect(new Set(pitches(poolOf('all'))).size).toBe(25);
    for (const a of ids) for (const b of ids) if (FINGERINGS[a].pitch !== FINGERINGS[b].pitch) expect(sameShape(FINGERINGS[a], FINGERINGS[b]), `${a}·${b}`).toBe(false);
  });
  test('열 문제를 골고루 내고, 같은 음이 잇달아 나오지 않는다', () => {
    for (const range of ranges) for (let seed = 1; seed <= 300; seed += 1) {
      const notes = pickNotes(poolOf(range), ROUND, seeded(seed));
      expect(notes).toHaveLength(ROUND);
      expect(new Set(notes).size, `${range} ${seed}`).toBe(Math.min(ROUND, poolOf(range).length));
      notes.forEach((n, i) => { expect(n, `${range} ${seed}`).not.toBe(notes[i - 1]); expect(poolOf(range)).toContain(n); });
    }
  });
  test('보기 넷은 서로 다른 음이고 정답이 하나 들어 있으며, 범위 안의 음이다', () => {
    for (const range of ranges) for (const id of poolOf(range)) for (let seed = 1; seed <= 60; seed += 1) {
      const choices = choicesFor(id, poolOf(range), seeded(seed));
      expect(choices).toHaveLength(4);
      expect(new Set(pitches(choices)).size, `${id} ${seed}`).toBe(4);
      expect(choices.filter((c) => c === id)).toHaveLength(1);
      for (const c of choices) expect(poolOf(range)).toContain(c);
    }
  });
  test('정답의 자리는 네 곳에 고르게 나온다', () => {
    const random = seeded(7); const count = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i += 1) { const id = poolOf('all')[i % 25] as FingeringId; const at = choicesFor(id, poolOf('all'), random).indexOf(id); count[at] = (count[at] ?? 0) + 1; }
    for (const n of count) expect(Math.abs(n - 1000)).toBeLessThan(150);
  });
  test('바꾸기 문제의 시작 음은 답과 다른 음이고, 반음은 바로 아래나 위의 계이름에서 온다', () => {
    for (const range of ranges) for (const id of poolOf(range)) for (let seed = 1; seed <= 60; seed += 1) {
      const from = startFor(id, poolOf(range), seeded(seed));
      expect(FINGERINGS[from].pitch).not.toBe(FINGERINGS[id].pitch);
      if (range === 'semi') expect(Math.abs(FINGERINGS[from].midi - FINGERINGS[id].midi), `${id}←${from}`).toBeLessThanOrEqual(2);
    }
  });
  test('종류마다 문제에 필요한 것이 있다', () => {
    for (const range of ranges) {
      for (const q of makeRound('name', range, seeded(3))) expect(q.choices).toHaveLength(4);
      for (const q of makeRound('press', range, seeded(3))) expect(q).toEqual({ id: q.id });
      for (const q of makeRound('change', range, seeded(3))) expect(q.from).toBeDefined();
    }
    expect(questionsFor('press', 'all', ['C4', 'Gs5'], seeded(1)).map((q) => q.id)).toEqual(['C4', 'Gs5']);
  });
});

describe('손가락으로 누르기', () => {
  test('누르는 판으로 33개 운지를 모두 만들 수 있고, 그 음의 정답으로 센다', () => {
    for (const id of ids) {
      const press = pressKeys(id);
      expect(sameShape(press, FINGERINGS[id]), id).toBe(true);
      expect(knownShape(press), id).toBe(id);
      expect(judge(press, noteOf(id).id), id).toEqual({ ok: true, match: id });
    }
  });
  test('왼손 검지는 뗌 → 누름 → 반 구멍 → 뗌으로 돈다', () => {
    const a = toggle(EMPTY, 'lh1'); const b = toggle(a, 'lh1'); const c = toggle(b, 'lh1');
    expect([a, b, c]).toEqual([{ on: ['lh1'], half: false }, { on: ['lh1'], half: true }, { on: [], half: false }]);
  });
  test('한 손가락은 한 키만, 옥타브 키는 하나만 누른다. 2번 옥타브 키는 왼손 검지와 함께 누른다', () => {
    const on = (...list: KeyId[]) => [...list.reduce((press, key) => toggle(press, key), EMPTY).on].sort();
    expect(on('rh1', 'gsR')).toEqual(['gsR']);
    expect(on('rh3', 'fR')).toEqual(['fR']);
    expect(on('gsL', 'ebL', 'fL')).toEqual(['fL']);
    expect(on('lowC', 'ebR')).toEqual(['ebR']);
    expect(on('oct1', 'oct2')).toEqual(['oct2']);
    expect(on('lh1', 'oct2')).toEqual(['lh1', 'oct2']);
    expect(on('oct2', 'lh1')).toEqual(['lh1', 'oct2']);
  });
  test('틀리면 가장 가까운 운지와 견주고, 같으면 기본 운지다', () => {
    expect(judge(EMPTY, 'C4')).toEqual({ ok: false, match: 'C4' });
    expect(judge(pressOf('F4_alt2'), 'F4')).toEqual({ ok: true, match: 'F4_alt2' });
    expect(judge({ on: ['lh1', 'lh2', 'lh3', 'rh1', 'rh2'], half: false }, 'F4').ok).toBe(false); // 파 키를 빠뜨리면 미의 모양
    expect(judge({ on: ['lh1', 'lh2', 'lh3', 'rh3'], half: false }, 'F4')).toEqual({ ok: false, match: 'F4_alt2' });
  });
  test('「고칠 곳」의 말대로만 손을 옮기면 누른 모양이 정답이 된다(아무렇게나 누른 3,000가지)', () => {
    const random = seeded(11); let tried = 0;
    for (let i = 0; i < 3000; i += 1) {
      const press = mash(random);
      const target = BANKS.semi.concat(BANKS.low, BANKS.high)[i % 26] as FingeringId;
      const { match } = judge(press, target);
      if (sameShape(press, FINGERINGS[match])) continue;
      tried += 1;
      const said = changeSentence(press, FINGERINGS[match]);
      expect(follow(press, said), `${JSON.stringify(press)} → ${match}: ${said}`).toEqual({ on: [...FINGERINGS[match].on].sort(), half: FINGERINGS[match].half });
    }
    expect(tried).toBeGreaterThan(2900);
  });
});
