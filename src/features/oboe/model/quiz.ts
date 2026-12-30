import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { BANKS, noteOf } from '../data/notes';
import { KEY, type Shape } from './change';
import type { KeyId } from './types';

/** 퀴즈의 셈: 문제를 고르고, 누른 모양을 맞춰 본다. 화면은 여기를 부르기만 한다 */

/** name 손 보고 음 맞히기, press 음 보고 손가락 누르기, change 앞 음에서 바꾸기 */
export type QuizKind = 'name' | 'press' | 'change';
export type QuizRange = 'low' | 'high' | 'semi' | 'all';

export const KIND_NAME: Readonly<Record<QuizKind, string>> = { name: '손 보고 음 맞히기', press: '음 보고 손가락 누르기', change: '앞 음에서 바꾸기' };
export const KIND_HINT: Readonly<Record<QuizKind, string>> = { name: '3D 손과 운지 그림을 보고 네 음 가운데 골라요', press: '음 이름과 오선을 보고 눌러야 할 키를 직접 눌러요', change: '잡고 있는 음에서 다음 음으로, 바꿀 손가락만 고쳐요' };
export const RANGE_NAME: Readonly<Record<QuizRange, string>> = { low: '낮은 계이름', high: '높은 계이름', semi: '반음', all: '전체' };

export const ROUND = 10;

export interface Question {
  /** 답이 되는 음의 기본 운지 */
  readonly id: FingeringId;
  /** change: 지금 잡고 있는 음 */
  readonly from?: FingeringId;
  /** name: 보기 넷 */
  readonly choices?: readonly FingeringId[];
}

/** 낮은 도에서 아주 높은 도까지의 계이름 */
const LINE: readonly FingeringId[] = [...BANKS.low, ...BANKS.high.slice(1)];
export const poolOf = (range: QuizRange): readonly FingeringId[] => (range === 'all' ? [...LINE, ...BANKS.semi] : BANKS[range]);

/** 반음은 바로 아래와 위의 계이름에서 옮겨 가는 연습을 한다 */
const AROUND: Partial<Record<FingeringId, readonly [FingeringId, FingeringId]>> = {
  Cs4: ['C4', 'D4'], Eb4: ['D4', 'E4'], Fs4: ['F4', 'G4'], Gs4: ['G4', 'A4'], Bb4: ['A4', 'B4'],
  Cs5: ['C5', 'D5'], Eb5: ['D5', 'E5'], Fs5: ['F5', 'G5'], Gs5: ['G5', 'A5'], Bb5: ['A5', 'B5'],
};

type Random = () => number;
export function shuffle<T>(list: readonly T[], random: Random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}
const one = <T,>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)] as T;

/** 범위의 음을 섞어 고른다. 음이 문제 수보다 적으면 모두 한 번씩 낸 뒤 더 뽑고, 같은 음이 잇달아 나오지 않는다 */
export function pickNotes(pool: readonly FingeringId[], count: number, random: Random = Math.random): FingeringId[] {
  const out: FingeringId[] = [];
  while (out.length < count) {
    const next = shuffle(pool, random);
    if (next.length > 1 && next[0] === out[out.length - 1]) next.push(next.shift() as FingeringId);
    out.push(...next);
  }
  return out.slice(0, count);
}

/** 두 모양이 다른 정도: 다른 키의 수와 반 구멍 */
export function distance(a: Shape, b: Shape): number {
  const keys = new Set<KeyId>([...a.on, ...b.on]);
  let n = a.half === b.half ? 0 : 1;
  for (const k of keys) if (a.on.includes(k) !== b.on.includes(k)) n += 1;
  return n;
}

/** 보기 넷: 정답과, 손 모양이 가까운 다섯 음 가운데 셋. 가까운 음이 헷갈리기 쉬워 연습이 된다 */
export function choicesFor(id: FingeringId, pool: readonly FingeringId[], random: Random = Math.random): FingeringId[] {
  const pitch = FINGERINGS[id].pitch;
  const near = shuffle(pool.filter((p) => FINGERINGS[p].pitch !== pitch), random)
    .sort((a, b) => distance(FINGERINGS[id], FINGERINGS[a]) - distance(FINGERINGS[id], FINGERINGS[b]))
    .slice(0, 5);
  return shuffle([id, ...shuffle(near, random).slice(0, 3)], random);
}

/** change 문제의 시작 음: 음계의 옆 음(반음은 아래·위 계이름)이 자주 나오고, 가끔 범위의 다른 음 */
export function startFor(id: FingeringId, pool: readonly FingeringId[], random: Random = Math.random): FingeringId {
  const around = AROUND[id];
  if (around) return one(around, random);
  const i = LINE.indexOf(id);
  const near = [LINE[i - 1], LINE[i + 1]].filter((x): x is FingeringId => x !== undefined && pool.includes(x));
  if (near.length > 0 && random() < 0.7) return one(near, random);
  return one(pool.filter((p) => p !== id), random);
}

export function makeRound(kind: QuizKind, range: QuizRange, random: Random = Math.random): Question[] {
  return questionsFor(kind, range, pickNotes(poolOf(range), ROUND, random), random);
}
/** 정해진 음들로 문제를 만든다(틀린 문제만 다시 풀 때도 쓴다) */
export function questionsFor(kind: QuizKind, range: QuizRange, ids: readonly FingeringId[], random: Random = Math.random): Question[] {
  const pool = poolOf(range);
  return ids.map((id) => (kind === 'name' ? { id, choices: choicesFor(id, pool, random) } : kind === 'change' ? { id, from: startFor(id, pool, random) } : { id }));
}

/* 누른 모양 */
export interface Press { readonly on: readonly KeyId[]; readonly half: boolean }
export const EMPTY: Press = { on: [], half: false };
export const pressOf = (id: FingeringId): Press => ({ on: [...FINGERINGS[id].on], half: FINGERINGS[id].half });

const OCTAVE: readonly KeyId[] = ['oct1', 'oct2'];
/** 함께 누를 수 없는 키: 같은 손가락의 다른 키, 다른 옥타브 키. 왼손 검지의 옆면 키(2번 옥타브)는 구멍을 덮은 채 누른다 */
const clash = (a: KeyId, b: KeyId) => (OCTAVE.includes(a) && OCTAVE.includes(b)) || (KEY[a].finger === KEY[b].finger && a !== 'oct2' && b !== 'oct2');

/** 키를 누르거나 뗀다. 왼손 검지는 뗌 → 누름 → 반 구멍 → 뗌으로 돈다 */
export function toggle(press: Press, key: KeyId): Press {
  const has = press.on.includes(key);
  if (key === 'lh1' && has && !press.half) return { on: press.on, half: true };
  if (has) return { on: press.on.filter((k) => k !== key), half: key === 'lh1' ? false : press.half };
  return { on: [...press.on.filter((k) => !clash(k, key)), key], half: key === 'lh1' ? false : press.half };
}

export const sameShape = (a: Shape, b: Shape) => a.half === b.half && a.on.length === b.on.length && a.on.every((k) => b.on.includes(k));

/** 누른 모양이 그 음의 운지(다른 운지 포함)인지. 틀렸으면 가장 가까운 운지를 견줄 것으로 고른다(같으면 기본 운지) */
export function judge(press: Press, id: FingeringId): { readonly ok: boolean; readonly match: FingeringId } {
  const { ways } = noteOf(id);
  const exact = ways.find((w) => sameShape(press, FINGERINGS[w]));
  if (exact) return { ok: true, match: exact };
  const near = [...ways].sort((a, b) => distance(press, FINGERINGS[a]) - distance(press, FINGERINGS[b]))[0] ?? id;
  return { ok: false, match: near };
}

/** 누른 모양과 똑같은 운지가 있으면 그것(3D 손은 있는 운지만 보여 줄 수 있다) */
export const knownShape = (press: Press): FingeringId | null => (Object.keys(FINGERINGS) as FingeringId[]).find((id) => sameShape(press, FINGERINGS[id])) ?? null;
