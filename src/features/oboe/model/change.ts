import type { Change, Finger, Fingering, KeyId, Spot, Step } from './types';

/** 말을 만드는 데 필요한 것은 누른 키와 반 구멍뿐이다(퀴즈에서 누른 모양도 넣는다) */
export type Shape = Pick<Fingering, 'on' | 'half'>;

/** 앞 음의 운지에서 지금 음의 운지로 갈 때 달라지는 손가락을 찾고, 한 문장으로 적는다 */

interface KeyInfo {
  readonly finger: Finger;
  /** 손가락 자리(1·2·3)가 아닌 키의 이름 */
  readonly label?: string;
  /** 검지 옆면으로 누르는 키 */
  readonly side?: boolean;
  readonly spot?: Spot;
}

export const KEY: Readonly<Record<KeyId, KeyInfo>> = {
  oct1: { finger: 'LT', label: '1번 옥타브 키', spot: 'oct1' },
  lh1: { finger: 'L1' },
  oct2: { finger: 'L1', label: '2번 옥타브 키', side: true, spot: 'oct2' },
  lh2: { finger: 'L2' },
  lh3: { finger: 'L3' },
  gsL: { finger: 'L4', label: '솔♯ 키', spot: 'pinkyL' },
  ebL: { finger: 'L4', label: '미♭ 키', spot: 'pinkyL' },
  fL: { finger: 'L4', label: '파 키', spot: 'pinkyL' },
  rh1: { finger: 'R1' },
  gsR: { finger: 'R1', label: '솔♯ 키', side: true, spot: 'gsR' },
  rh2: { finger: 'R2' },
  rh3: { finger: 'R3' },
  fR: { finger: 'R3', label: '파 키', spot: 'fR' },
  lowC: { finger: 'R4', label: '도 키', spot: 'pinkyR' },
  lowCs: { finger: 'R4', label: '도♯ 키', spot: 'pinkyR' },
  ebR: { finger: 'R4', label: '미♭ 키', spot: 'pinkyR' },
};

const FINGERS: readonly Finger[] = ['LT', 'L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4'];
const DIGIT: Readonly<Record<string, string>> = { T: '엄지', 1: '검지', 2: '중지', 3: '약지', 4: '새끼' };
const hand = (finger: Finger) => (finger[0] === 'L' ? '왼손' : '오른손');
const digit = (finger: Finger) => DIGIT[finger[1] ?? ''] ?? '';
/** codes: 교재의 번호(R3)를 함께 적는다 */
export const fingerName = (finger: Finger, codes = false) => `${hand(finger)} ${digit(finger)}${codes ? `(${finger})` : ''}`;

/** 한 손가락이 누르는 키. 왼손 검지의 옆면 키(2번 옥타브)는 구멍과 함께 누르므로 따로 본다 */
const keyOf = (f: Shape, finger: Finger): KeyId | undefined => f.on.find((k) => KEY[k].finger === finger && k !== 'oct2');

export function changesBetween(a: Shape, b: Shape): Change[] {
  const list: Change[] = [];
  if (a.half !== b.half) list.push({ finger: 'L1', kind: b.half ? 'half' : 'cover', from: 'lh1', to: 'lh1' });
  const release: Change[] = [];
  const move: Change[] = [];
  const press: Change[] = [];
  for (const finger of FINGERS) {
    const from = keyOf(a, finger);
    const to = keyOf(b, finger);
    if (from && !to) release.push({ finger, kind: 'release', from });
    else if (!from && to) press.push({ finger, kind: 'press', to });
    else if (from && to && from !== to) move.push({ finger, kind: 'move', from, to });
    if (finger === 'L1') {
      const was = a.on.includes('oct2');
      const is = b.on.includes('oct2');
      if (was && !is) release.push({ finger, kind: 'release', from: 'oct2' });
      if (!was && is) press.push({ finger, kind: 'press', to: 'oct2' });
    }
  }
  return [...list, ...release, ...move, ...press];
}

/** 누르거나 떼어서 달라지는 키: 1 새로 누름(반 구멍과 다 덮음 포함), -1 뗌 */
export function changedKeys(a: Shape, b: Shape): Partial<Record<KeyId, 1 | -1>> {
  const out: Partial<Record<KeyId, 1 | -1>> = {};
  for (const { kind, from, to } of changesBetween(a, b)) {
    if (kind === 'release' || kind === 'move') if (from) out[from] = -1;
    if (kind !== 'release' && to) out[to] = 1;
  }
  return out;
}

/** 한 마디: 누가(who), 무엇을(what), 이어질 때의 끝(…고)과 마칠 때의 끝(…요) */
interface Clause {
  readonly who: string;
  readonly mark: string;
  readonly alone: string;
  readonly what: string;
  readonly and: string;
  readonly end: string;
  readonly spot?: Spot;
  readonly short?: string;
}

/** 「왼손 중지·약지와 오른손 검지」처럼 손마다 묶어 적는다 */
function group(fingers: readonly Finger[], codes: boolean): string {
  return (['L', 'R'] as const)
    .map((side) => fingers.filter((f) => f[0] === side))
    .filter((list) => list.length > 0)
    .map((list) => `${hand(list[0] as Finger)} ${list.map(digit).join('·')}${codes ? `(${list.join('·')})` : ''}`)
    .join('와 ');
}

function clausesOf(changes: readonly Change[], b: Shape, codes: boolean): Clause[] {
  const out: Clause[] = [];
  const first = fingerName('L1', codes);
  for (const c of changes) {
    if (c.kind === 'half') out.push({ who: first, mark: '를 굴려', alone: '만 굴려', what: '작은 구멍을', and: '열고', end: '열어요', spot: 'half', short: '떼지 말고 굴려서 작은 구멍만 열어요' });
    if (c.kind === 'cover') out.push({ who: first, mark: '를 굴려', alone: '만 굴려', what: '구멍을 다', and: '덮고', end: '덮어요', short: '떼지 말고 굴려서 구멍을 다 덮어요' });
  }
  const released = changes.filter((c) => c.kind === 'release');
  const right = released.filter((c) => c.finger[0] === 'R');
  const emptyRight = right.length > 1 && !b.on.some((k) => KEY[k].finger[0] === 'R');
  if (emptyRight) out.push({ who: '오른손', mark: '을 모두', alone: '만 모두', what: '', and: '떼고', end: '떼요' });
  const lifted = released.filter((c) => c.from !== 'oct2' && !(emptyRight && c.finger[0] === 'R'));
  if (lifted.length > 0) {
    const spot = lifted.length === 1 && lifted[0]?.from === 'oct1' ? 'oct1' : undefined;
    out.push({ who: group(lifted.map((c) => c.finger), codes), mark: emptyRight ? '도' : '를', alone: '만', what: '', and: '떼고', end: '떼요', spot });
  }
  if (released.some((c) => c.from === 'oct2')) out.push({ who: '2번 옥타브 키', mark: '를', alone: '만', what: '', and: '놓고', end: '놓아요', spot: 'oct2' });
  for (const { finger, from, to } of changes.filter((c) => c.kind === 'move')) {
    if (!from || !to) continue;
    const start = KEY[from].label ? `${KEY[from].label}에서 ` : '';
    out.push({ who: fingerName(finger, codes), mark: '를', alone: '만', what: `${start}${KEY[to].label ?? `${digit(finger)} 자리`}로`, and: '옮기고', end: '옮겨요', spot: KEY[to].spot });
  }
  const pressed = changes.filter((c) => c.kind === 'press');
  const main = pressed.filter((c) => c.to && !KEY[c.to].label);
  if (main.length > 0) out.push({ who: group(main.map((c) => c.finger), codes), mark: '를', alone: '만', what: '', and: '누르고', end: changes.length === 1 ? '더 눌러요' : '눌러요', short: '눌러요' });
  for (const { finger, to } of pressed) {
    const key = to && KEY[to];
    if (!key?.label) continue;
    const who = `${fingerName(finger, codes)}${key.side ? ' 옆면' : ''}`;
    const one = changes.length === 1;
    const by = key.side ? '으로' : '로';
    out.push({ who, mark: by, alone: by, what: `${key.label}${one ? '만 더' : '를'}`, and: '누르고', end: '눌러요', spot: key.spot, short: `${key.label}를 눌러요` });
  }
  return out;
}

/** 「레에서 올 때」 뒤에 붙는 말 */
export function changeSentence(a: Shape, b: Shape, codes = false): string {
  const list = clausesOf(changesBetween(a, b), b, codes);
  if (list.length === 0) return '손은 그대로예요';
  const one = list.length === 1 && changesBetween(a, b).length === 1;
  return list.map((c, i) => [c.who + (one ? c.alone : c.mark), c.what, i === list.length - 1 ? c.end : c.and].filter(Boolean).join(' ')).join(', ');
}

/** 누를 손가락을 손마다 묶고, 이름이 있는 키는 괄호에 적는다: 「오른손 중지·약지·새끼(미♭ 키)」 */
function pressList(keys: readonly KeyId[]): string {
  const item = (key: KeyId) => { const { finger, label, side } = KEY[key]; return `${digit(finger)}${side ? ' 옆면' : ''}${label ? `(${label})` : ''}`; };
  const place = (key: KeyId) => FINGERS.indexOf(KEY[key].finger) + (KEY[key].side ? 0.5 : 0);
  const hands = (['L', 'R'] as const).map((side) => keys.filter((k) => KEY[k].finger[0] === side).sort((x, y) => place(x) - place(y))).filter((list) => list.length > 0);
  const last = (list: readonly KeyId[]) => KEY[list[list.length - 1] as KeyId];
  const text = hands.map((list, i) => `${hand(last(list).finger)} ${list.map(item).join('·')}${i < hands.length - 1 ? (last(list).side ? '과 ' : '와 ') : ''}`).join('');
  return `${text}${last(hands[hands.length - 1] ?? []).side ? '을' : '를'}`;
}

/** 칸이 좁을 때 쓰는 짧은 말. 누르는 일은 한데 묶고, 손가락 번호는 적지 않는다 */
export function changeBrief(a: Shape, b: Shape): string {
  const changes = changesBetween(a, b);
  const pressed = changes.filter((c) => c.kind === 'press');
  const out: (readonly [string, string, string])[] = [];
  for (const c of clausesOf(changes.filter((x) => x.kind !== 'press'), b, false)) {
    if (c.what === '작은 구멍을') out.push(['왼손 검지로 반 구멍을', '열고', '열어요']);
    else if (c.what === '구멍을 다') out.push(['왼손 검지로 구멍을 다', '덮고', '덮어요']);
    else if (c.and !== '옮기고') out.push([[`${c.who}${c.mark}`, c.what].filter(Boolean).join(' '), c.and, c.end]);
  }
  for (const { finger, to } of changes.filter((c) => c.kind === 'move')) out.push([`${fingerName(finger)}를 ${(to && KEY[to].label) ?? '제자리'}로`, '옮기고', '옮겨요']);
  if (pressed.length > 0) out.push([pressList(pressed.map((c) => c.to as KeyId)), '누르고', '눌러요']);
  return out.map(([what, and, end], i) => `${what} ${i === out.length - 1 ? end : and}`).join(', ');
}

/** 이어 연주에서 1, 2, 3 으로 적는 말 */
export function changeSteps(a: Shape, b: Shape, codes = false): Step[] {
  return clausesOf(changesBetween(a, b), b, codes).map((c) => ({ who: c.who, what: c.short ?? [c.mark.startsWith('을 모두') ? '모두' : '', c.what, c.end].filter(Boolean).join(' '), spot: c.spot }));
}
