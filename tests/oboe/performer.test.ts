import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { OboePlayer, PlayOptions } from '../../src/features/oboe/audio/player';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import { BANKS } from '../../src/features/oboe/data/notes';
import { LESSONS } from '../../src/features/oboe/data/lessons';
import { Performer } from '../../src/features/oboe/model/performer';
import type { Move, Stage } from '../../src/features/oboe/model/stage';

const MOVE = 0.45;

/** 소리를 내는 대신 적어 두는 연주기 */
class Notebook {
  readonly heard: { midi: number; options: PlayOptions }[] = [];
  stops = 0;
  wanted: readonly number[] = [];
  unlock() {}
  stop() { this.stops += 1; }
  prepare(midis: readonly number[]) { this.wanted = midis; }
  play(midi: number, options: PlayOptions = {}) { this.heard.push({ midi, options }); return Promise.resolve(); }
}
/** 손이 움직이는 시간만 흉내 내는 무대. 진짜 무대처럼 움직이는 중에 받은 음은 마친 뒤에 간다 */
class Theater {
  state: { at: FingeringId | null; note: FingeringId | null; next: FingeringId | null; move: Move | null; whole: boolean } = { at: 'C4', note: 'C4', next: null, move: null, whole: true };
  speed = 1;
  marks: readonly string[] = [];
  constructor(private readonly onMove: (move: Move) => void, private readonly onArrive: (note: FingeringId) => void) {}
  setNote(note: FingeringId, { instant = false, from = null }: { instant?: boolean; from?: FingeringId | null } = {}) {
    if (from && from !== note) this.state = { ...this.state, move: null, next: null, at: from, note: from };
    if (this.state.move && !instant) { this.state.next = note; return; }
    if (note === this.state.note && !instant) return;
    if (instant) { this.state = { ...this.state, at: note, note, move: null, next: null }; this.onArrive(note); return; }
    const time = MOVE / this.speed;
    const move: Move = { from: this.state.at as FingeringId, to: note, time, settle: time * 0.7 };
    this.state = { ...this.state, note, move, next: null };
    this.onMove(move);
    setTimeout(() => { if (this.state.move !== move) return; const { next } = this.state; this.state = { ...this.state, at: note, move: null, next: null }; if (next && next !== note) this.setNote(next); else this.onArrive(note); }, time * 1000);
  }
  setSpeed(speed: number) { this.speed = speed; }
  setChanged(keys: readonly string[]) { this.marks = keys; }
}
const open = (stage = true) => {
  const book = new Notebook();
  const performer = new Performer(book as unknown as OboePlayer);
  const theater = new Theater(performer.onMove, performer.onArrive);
  if (stage) performer.attach(theater as unknown as Stage);
  return { book, performer, theater, names: () => book.heard.map(({ midi }) => midi) };
};
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('연주자', () => {
  test('음을 고르면 손이 가고, 키가 제자리에 이를 때 소리가 난다', () => {
    const { book, performer, theater } = open();
    performer.select('E4', 'low');
    expect(performer.snapshot()).toMatchObject({ note: 'E4', from: 'C4', bank: 'low', heard: 'C4' });
    expect(theater.marks).toEqual(['rh3', 'lowC']);
    expect(book.heard).toHaveLength(1);
    expect(book.heard[0]).toMatchObject({ midi: 64, options: { after: MOVE * 0.7, legato: true } });
    vi.advanceTimersByTime(MOVE * 700 + 1);
    expect(performer.snapshot().heard).toBe('E4');
  });
  test('움직이는 중에 다른 음을 누르면 마친 뒤 이어서 가고, 앞 음은 지나온 음이다', () => {
    const { performer, names } = open();
    performer.select('D4', 'low');
    vi.advanceTimersByTime(100);
    performer.select('F4', 'low');
    performer.select('G4', 'low');
    expect(performer.snapshot()).toMatchObject({ note: 'G4', from: 'D4' });
    vi.advanceTimersByTime(3000);
    expect(performer.snapshot()).toMatchObject({ note: 'G4', from: 'D4', heard: 'G4' });
    expect(names()).toEqual([62, 67]);
  });
  test('다시 보기는 앞 음에서 다시 온다', () => {
    const { performer, names, theater } = open();
    performer.select('D4', 'low'); vi.advanceTimersByTime(1000);
    performer.replay();
    expect(theater.state.move).toMatchObject({ from: 'C4', to: 'D4' });
    vi.advanceTimersByTime(1000);
    expect(names()).toEqual([62, 62]);
    expect(performer.snapshot()).toMatchObject({ note: 'D4', from: 'C4' });
  });
  test('첫 가온 도를 재생하면 레에서 오른손 새끼손가락을 눌러 도로 간다', () => {
    const { performer, names, theater } = open();
    performer.select('C4', 'low');
    expect(theater.state.move).toMatchObject({ from: 'D4', to: 'C4' });
    expect(theater.marks).toEqual(['lowC']);
    vi.advanceTimersByTime(1000);
    expect(performer.snapshot()).toMatchObject({ note: 'C4', heard: 'C4', from: 'D4', bank: 'low' });
    expect(names()).toEqual([60]);
    const flat = open(false);
    flat.performer.replay();
    expect(flat.names()).toEqual([60]);
  });
  test('도5는 낮은 묶음의 마지막과 높은 묶음의 첫 번째에서 모두 고를 수 있다', () => {
    const { performer } = open();
    performer.select('C5', 'high');
    expect(performer.snapshot().bank).toBe('high');
    performer.select('C5', 'low');
    vi.advanceTimersByTime(1000);
    expect(performer.snapshot()).toMatchObject({ note: 'C5', bank: 'low' });
    performer.select('C5', 'high');
    expect(performer.snapshot()).toMatchObject({ note: 'C5', bank: 'high' });
  });
  test('옆 음: 계이름은 두 옥타브가 이어지고, 반음은 반음끼리', () => {
    const { performer } = open();
    performer.select('B4', 'low'); vi.advanceTimersByTime(1000);
    performer.step(1); vi.advanceTimersByTime(1000);
    expect(performer.snapshot()).toMatchObject({ note: 'C5', bank: 'low' });
    performer.step(1); vi.advanceTimersByTime(1000);
    expect(performer.snapshot()).toMatchObject({ note: 'D5', bank: 'high' });
    performer.select('B5', 'high'); vi.advanceTimersByTime(1000); performer.step(1); vi.advanceTimersByTime(1000); performer.step(1);
    expect(performer.snapshot().note).toBe('C6');
    performer.select('F4_alt2', 'low'); vi.advanceTimersByTime(1000); performer.step(1);
    expect(performer.snapshot().note).toBe('G4');
    performer.select('Bb4', 'semi'); vi.advanceTimersByTime(1000); performer.step(1);
    expect(performer.snapshot()).toMatchObject({ note: 'Cs5', bank: 'semi' });
  });
  test('차례로: 묶음을 올라갔다 내려오고 스스로 멈춘다. 반음은 올라가기만 한다', () => {
    const { performer, names } = open();
    performer.runScale();
    expect(performer.snapshot().run).toBe('scale');
    vi.advanceTimersByTime(60000);
    expect(names()).toEqual([60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60]);
    expect(performer.snapshot().run).toBeNull();
    const semi = open(); semi.performer.select('Cs4', 'semi'); vi.advanceTimersByTime(1000); semi.book.heard.length = 0; semi.performer.runScale(); vi.advanceTimersByTime(60000);
    expect(semi.names()).toEqual(BANKS.semi.map((id) => FINGERINGS[id].midi));
  });
  test('이어 연주: 두 음은 오가고, 파의 세 운지는 돌고, 시·도·레는 갔다가 돌아온다', () => {
    const seen = (index: number, round: boolean) => { const { performer } = open(); const list: FingeringId[] = []; performer.subscribe(() => { const { heard, run } = performer.snapshot(); if (run === 'link' && list.at(-1) !== heard) list.push(heard); }); performer.runLink(LESSONS[index]!.chain, round); vi.advanceTimersByTime(12000); performer.halt(); return list.slice(-6).join(' '); };
    expect(seen(0, false)).toMatch(/D4 D5 D4 D5/);
    expect(seen(3, true)).toMatch(/F4 F4_alt1 F4_alt2 F4/);
    expect(seen(4, false)).toMatch(/B4 C5 D5 C5 B4/);
  });
  test('이어 보는 중에 음을 고르거나 멈추면 더 나아가지 않는다', () => {
    const { performer, names } = open();
    performer.runScale(); vi.advanceTimersByTime(2000);
    performer.select('A5', 'high'); vi.advanceTimersByTime(20000);
    expect(performer.snapshot()).toMatchObject({ note: 'A5', bank: 'high', run: null, heard: 'A5' });
    const count = names().length;
    performer.runScale(); performer.halt(); vi.advanceTimersByTime(20000);
    expect(names().length).toBeLessThanOrEqual(count + 1);
  });
  test('반음에서 이어 연주를 열어도 멈춘 음의 묶음에서 탐색과 음계를 이어 간다', () => {
    const { performer } = open();
    performer.select('Bb4', 'semi');
    performer.runLink(['D4', 'D5'], false);
    expect(performer.snapshot()).toMatchObject({ note: 'D4', bank: 'low' });
    vi.advanceTimersByTime(1500);
    performer.halt();
    expect(performer.snapshot()).toMatchObject({ note: 'D5', bank: 'high' });
    expect(performer.neighbor(1)).toBe('E5');
    performer.runScale();
    expect(performer.snapshot()).toMatchObject({ note: 'C5', bank: 'high' });
  });
  test('직접 고른 두 음에 대체 운지가 있으면 기본 음에 맞는 묶음을 쓴다', () => {
    const { performer } = open(false);
    performer.runLink(['F5_alt2', 'Gs5_alt1'], false);
    expect(performer.snapshot()).toMatchObject({ note: 'F5_alt2', bank: 'high' });
    vi.advanceTimersByTime(1000);
    performer.halt();
    expect(performer.snapshot()).toMatchObject({ note: 'Gs5_alt1', bank: 'semi' });
    expect(performer.neighbor(1)).toBe('Bb5');
  });
  test('음계 이동 도중 3D를 끄면 도착 알림이 없어도 끝까지 진행한다', () => {
    const { performer, theater, names } = open();
    performer.runScale();
    vi.advanceTimersByTime(1000);
    expect(theater.state.move?.to).toBe('D4');
    performer.attach(null);
    theater.state.move = null; // 사라진 무대는 도착 알림을 보내지 않는다.
    vi.advanceTimersByTime(30000);
    expect(performer.snapshot()).toMatchObject({ note: 'C4', bank: 'low', run: null });
    expect(names()).toHaveLength(15);
  });
  test('3D 없이도(그림판) 같은 차례로 소리가 난다', () => {
    const { performer, names } = open(false);
    performer.select('E4', 'low'); performer.select('Bb5', 'semi'); performer.nextWay();
    expect(names()).toEqual([64, 82]);
    performer.select('Eb4', 'semi'); performer.nextWay();
    expect(performer.snapshot()).toMatchObject({ note: 'Eb4_alt1', from: 'Eb4', heard: 'Eb4_alt1' });
  });
  test('미리 만들 소리는 지금 음과 옆 음부터이고 25음을 빠짐없이 담는다', () => {
    const { performer, book } = open();
    performer.select('A4', 'low'); performer.prepare();
    expect(book.wanted.slice(0, 3)).toEqual([69, 71, 67]);
    expect([...book.wanted].sort((a, b) => a - b)).toEqual(Array.from({ length: 25 }, (_, i) => 60 + i));
  });
});
