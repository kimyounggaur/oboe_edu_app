import type { Bank } from '../model/types';
import { FINGERINGS, type FingeringId } from './fingerings';

export interface Note {
  readonly id: FingeringId;
  /** 계이름과 음이름 */
  readonly sol: string;
  readonly name: string;
  /** 같은 음의 다른 이름(반음) */
  readonly other?: string;
  /** 문장에서 부르는 말: 높은 레 */
  readonly say: string;
  /** 오선의 자리: 맨 아랫줄 미가 0, 한 칸 올라갈 때마다 1 */
  readonly step: number;
  readonly accidental?: '♯' | '♭';
  /** 두 줄 설명. 자연음은 26컷 대본의 나레이션, 반음은 확인받을 초안 */
  readonly lines: readonly [string, string];
  readonly draft: boolean;
  /** 기본 운지와 다른 운지 */
  readonly ways: readonly FingeringId[];
}

const HALF = '왼손 검지는 반 구멍(하프홀), 왼손 중지·약지와 오른손 검지·중지·약지를 눌러요.';

type Row = readonly [FingeringId, string, string, number, string, string, string?];
/** [운지, 계이름, 부르는 말, 오선 자리, 설명 첫 줄, 설명 둘째 줄, 다른 이름] */
const ROWS: readonly Row[] = [
  ['C4', '도', '도', -2, '양손 검지·중지·약지를 모두 눌러요.', '오른손 새끼손가락으로 낮은 도 키를 눌러요.'],
  ['Cs4', '도♯', '도♯', -2, '양손 검지·중지·약지를 모두 눌러요.', '오른손 새끼손가락으로 낮은 도♯ 키를 눌러요.', '레♭'],
  ['D4', '레', '레', -1, '양손 검지·중지·약지를 모두 눌러요.', '양손 새끼 키와 옥타브 키는 놓아요.'],
  ['Eb4', '미♭', '미♭', 0, '양손 검지·중지·약지를 모두 눌러요.', '오른손 새끼손가락으로 미♭ 키를 눌러요.', '레♯'],
  ['E4', '미', '미', 0, '왼손 검지·중지·약지와 오른손 검지·중지를 눌러요.', '오른손 약지의 주 키는 놓아요.'],
  ['F4', '파', '파', 1, '왼손 검지·중지·약지와 오른손 검지·중지를 눌러요.', '오른손 약지는 주 키 대신 별도의 파 키(F 레버)를 눌러요.'],
  ['Fs4', '파♯', '파♯', 1, '왼손 검지·중지·약지와 오른손 검지를 눌러요.', '오른손 중지·약지와 파 키(F 레버)는 놓아요.', '솔♭'],
  ['G4', '솔', '솔', 2, '왼손 검지·중지·약지만 눌러요.', '오른손 주 키와 파 키(F 레버)는 모두 놓아요.'],
  ['Gs4', '솔♯', '솔♯', 2, '왼손 검지·중지·약지를 눌러요. 오른손은 모두 놓아요.', '왼손 새끼손가락으로 솔♯ 키를 더 눌러요.', '라♭'],
  ['A4', '라', '라', 3, '왼손 검지와 중지만 눌러요.', '왼손 약지와 오른손 주 키는 놓아요.'],
  ['Bb4', '시♭', '시♭', 4, '왼손 검지·중지와 오른손 검지를 눌러요.', '라에서 오른손 검지만 더한 모양이에요.', '라♯'],
  ['B4', '시', '시', 4, '왼손 검지만 눌러요.', '왼손 중지와 약지, 오른손 주 키는 놓아요.'],
  ['C5', '도', '높은 도', 5, '왼손 검지와 오른손 검지를 눌러요.', '다른 주 키와 새끼 키, 옥타브 키는 놓아요.'],
  ['Cs5', '도♯', '높은 도♯', 5, HALF, '오른손 새끼손가락으로 낮은 도♯ 키를 눌러요. 옥타브 키는 놓아요.', '레♭'],
  ['D5', '레', '높은 레', 6, HALF, '왼손 검지 키는 누른 채, 작은 구멍만 열어요.'],
  ['Eb5', '미♭', '높은 미♭', 7, HALF, '오른손 새끼손가락으로 미♭ 키를 눌러요. 옥타브 키는 놓아요.', '레♯'],
  ['E5', '미', '높은 미', 7, '왼손 검지·중지·약지와 오른손 검지·중지를 눌러요.', '왼손 검지의 작은 구멍은 덮고, 왼손 엄지로 1번 옥타브 키를 눌러요.'],
  ['F5', '파', '높은 파', 8, '왼손 검지·중지·약지와 오른손 검지·중지를 눌러요.', '1번 옥타브 키를 유지하고, 오른손 약지로 파 키(F 레버)를 눌러요.'],
  ['Fs5', '파♯', '높은 파♯', 8, '왼손 검지·중지·약지와 오른손 검지를 눌러요.', '낮은 파♯에 1번 옥타브 키(왼손 엄지)를 더한 모양이에요.', '솔♭'],
  ['G5', '솔', '높은 솔', 9, '왼손 검지·중지·약지와 1번 옥타브 키를 눌러요.', '오른손 주 키와 파 키(F 레버), 새끼 키는 놓아요.'],
  ['Gs5', '솔♯', '높은 솔♯', 9, '왼손 검지·중지·약지와 왼손 새끼의 솔♯ 키를 눌러요.', '왼손 엄지로 1번 옥타브 키를 눌러요. 오른손은 모두 놓아요.', '라♭'],
  ['A5', '라', '높은 라', 10, '왼손 검지·중지와 2번 옥타브 키를 눌러요.', '왼손 검지로 구멍은 덮고, 옆면으로 2번 옥타브 키를 눌러요.'],
  ['Bb5', '시♭', '높은 시♭', 11, '왼손 검지·중지와 오른손 검지를 눌러요.', '왼손 검지 옆면으로 2번 옥타브 키를 눌러요.', '라♯'],
  ['B5', '시', '높은 시', 11, '왼손 검지와 2번 옥타브 키를 눌러요.', '왼손 검지로 구멍 덮기와 2번 키 누르기를 유지해요.'],
  ['C6', '도', '아주 높은 도', 12, '왼손 검지, 오른손 검지와 2번 옥타브 키를 눌러요.', '다른 주 키와 새끼 키는 놓아요.'],
];

export const NOTES: ReadonlyMap<string, Note> = new Map(ROWS.map(([id, sol, say, step, one, two, other]) => {
  const ways = (Object.keys(FINGERINGS) as FingeringId[]).filter((k) => FINGERINGS[k].pitch === id);
  const accidental = sol.endsWith('♯') ? '♯' as const : sol.endsWith('♭') ? '♭' as const : undefined;
  return [id, { id, sol, name: FINGERINGS[id].name, other, say, step, accidental, lines: [one, two] as const, draft: accidental !== undefined, ways }];
}));

export function noteOf(id: FingeringId): Note {
  const note = NOTES.get(FINGERINGS[id].pitch);
  if (!note) throw new Error(`모르는 음: ${id}`);
  return note;
}

export const BANKS: Readonly<Record<Bank, readonly FingeringId[]>> = {
  low: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
  high: ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'],
  semi: ['Cs4', 'Eb4', 'Fs4', 'Gs4', 'Bb4', 'Cs5', 'Eb5', 'Fs5', 'Gs5', 'Bb5'],
};
export const BANK_NAME: Readonly<Record<Bank, string>> = { low: '낮은 계이름', high: '높은 계이름', semi: '반음' };
export const BANK_KEY: Readonly<Record<Bank, string>> = { low: 'Ctrl', high: 'Shift', semi: 'Alt' };

/** 옥타브 키: 0 쓰지 않음, 1 왼손 엄지, 2 왼손 검지 옆 */
export const octaveKey = (id: FingeringId): 0 | 1 | 2 => {
  const on: readonly string[] = FINGERINGS[id].on;
  return on.includes('oct2') ? 2 : on.includes('oct1') ? 1 : 0;
};
export const OCTAVE_TEXT = ['옥타브 키 없음', '1번 옥타브 키', '2번 옥타브 키'] as const;

export interface Way { readonly name: string; readonly lines: readonly string[]; readonly draft: boolean }
/** 다른 운지를 쓰는 때. 파는 26컷 대본 25번, 나머지는 초안 */
export const WAYS: Readonly<Partial<Record<FingeringId, Way>>> = {
  F4_alt1: { name: '왼손 파 키', lines: ['왼손 새끼로 왼손 파 키를 눌러요. 오른손 약지의 주 키와 파 키(F 레버)는 놓아요.', '왼손 파 키가 있는 악기에서만 써요.'], draft: false },
  F4_alt2: { name: '포크 파', lines: ['오른손 검지와 약지는 누르고 중지는 놓아요. 파 키(F 레버)는 누르지 않아요.', '레나 미♭처럼 오른손 약지의 주 키를 쓰는 음과 이을 때 유용해요. 음색 차이는 선생님과 확인해요.'], draft: false },
  F5_alt1: { name: '왼손 파 키', lines: ['낮은 파의 왼손 파 키 운지에 1번 옥타브 키를 더해요.', '왼손 파 키가 있는 악기에서만 써요.'], draft: false },
  F5_alt2: { name: '포크 파', lines: ['낮은 파의 포크 파 운지에 1번 옥타브 키를 더해요.', '레나 미♭처럼 오른손 약지의 주 키를 쓰는 음과 이을 때 유용해요. 음색 차이는 선생님과 확인해요.'], draft: false },
  Eb4_alt1: { name: '왼손 미♭ 키', lines: ['왼손 새끼로 왼손 미♭ 키를 눌러요. 오른손 새끼는 놓아요.', '오른손 새끼로 도 키나 도♯ 키를 누르는 음과 이을 때 편해요.'], draft: true },
  Eb5_alt1: { name: '왼손 미♭ 키', lines: ['왼손 새끼로 왼손 미♭ 키를 눌러요. 오른손 새끼는 놓아요.', '왼손 검지는 기본 운지처럼 반 구멍이에요.'], draft: true },
  Gs4_alt1: { name: '오른손 솔♯ 키', lines: ['오른손 검지 옆면으로 솔♯ 키를 눌러요. 왼손 새끼는 놓아요.', '이 키가 없는 악기도 있어요.'], draft: true },
  Gs5_alt1: { name: '오른손 솔♯ 키', lines: ['오른손 검지 옆면으로 솔♯ 키를 눌러요. 왼손 새끼는 놓아요.', '왼손 엄지는 기본 운지처럼 1번 옥타브 키를 눌러요.'], draft: true },
};
