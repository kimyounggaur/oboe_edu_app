import type { OboePlayer } from '../audio/player';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { BANKS, noteOf } from '../data/notes';
import { changedKeys } from './change';
import type { Move, Stage } from './stage';
import type { Bank } from './types';

/** 연주자: 음을 고르면 손을 움직이고, 새 음의 키가 제자리에 이르는 때에 소리를 낸다. 화면(React)은 snapshot 만 본다 */
export interface Snapshot {
  readonly bank: Bank;
  readonly note: FingeringId;
  /** 바로 앞의 음. 바꾸는 손가락을 여기서 셈한다 */
  readonly from: FingeringId | null;
  /** 지금 소리가 나는 음. 손이 움직이는 동안에는 아직 앞의 음이다 */
  readonly heard: FingeringId;
  /** 이어 보기: scale 음계, link 이어 연주 */
  readonly run: 'scale' | 'link' | null;
}

export const SLOW = 0.225; // 천천히: 0.45초 걸리는 움직임이 2초가 된다
const TOUCH = 1.8; // 한 번 누른 음이 울리는 시간(초)
const TOUCH_SLOW = 2.6;
const ON = 99; // 이어 볼 때는 다음 음이 날 때까지 앞 음이 남는다
const LINE: readonly FingeringId[] = [...BANKS.low, ...BANKS.high.slice(1)];

/** 이어 연주가 다른 음역으로 넘어가도 단축키와 음 단추가 현재 음을 가리키게 한다. C5는 고른 묶음을 우선한다. */
function bankFor(note: FingeringId, preferred: Bank): Bank {
  const pitch = noteOf(note).id;
  if (BANKS[preferred].includes(pitch)) return preferred;
  if (BANKS.semi.includes(pitch)) return 'semi';
  return BANKS.low.includes(pitch) ? 'low' : 'high';
}

export class Performer {
  private state: Snapshot = { bank: 'low', note: 'C4', from: null, heard: 'C4', run: null };
  private readonly listeners = new Set<() => void>();
  private stage: Stage | null = null;
  private slow = false;
  private hold = TOUCH;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ear: ReturnType<typeof setTimeout> | undefined;
  private queue: { ids: readonly FingeringId[]; at: number; loop: boolean } | null = null;
  /** 퀴즈가 무대를 빌려 쓰는 동안 보여 주는 것. 배우던 음(state)은 그대로다 */
  private peek: { id: FingeringId; from: FingeringId | null; keys: readonly string[] } | null = null;

  constructor(readonly player: OboePlayer) {}

  subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  snapshot = (): Snapshot => this.state;
  private set(patch: Partial<Snapshot>): void {
    const next = { ...this.state, ...patch };
    next.bank = bankFor(next.note, next.bank);
    this.state = next;
    this.listeners.forEach((f) => f());
  }

  attach(stage: Stage | null): void {
    // 손이 도착하기 전에 그림으로 바꾸면 3D 무대의 도착 알림을 기다리지 않는다.
    if (!stage && this.stage?.state.move && this.queue) this.wait(this.rest);
    this.stage = stage;
    stage?.setSpeed(this.slow ? SLOW : 1);
    if (this.peek) this.draw(); else stage?.setNote(this.state.note, { instant: true });
  }

  /** 퀴즈: 무대에만 다른 운지를 보여 준다. from 이 있으면 그 손에서 옮겨 간다. 소리는 내지 않는다. id 가 null 이면 배우던 음으로 돌아온다 */
  show(id: FingeringId | null, from: FingeringId | null = null, keys: readonly string[] = []): void {
    this.halt();
    if (id === null) {
      if (!this.peek) return;
      this.peek = null;
      this.stage?.setChanged([]);
      this.stage?.setNote(this.state.note, { instant: true });
      return;
    }
    this.peek = { id, from, keys };
    this.draw();
  }
  private draw(): void {
    const { stage, peek } = this;
    if (!stage || !peek) return;
    stage.setChanged(peek.keys);
    if (peek.from && peek.from !== peek.id) stage.setNote(peek.id, { from: peek.from }); else stage.setNote(peek.id, { instant: true });
  }
  setSlow(slow: boolean): void { this.slow = slow; this.stage?.setSpeed(slow ? SLOW : 1); }

  /** 무대가 손을 움직이기 시작할 때 부른다 */
  onMove = ({ from, to, settle }: Move): void => {
    if (this.peek) return;
    this.stage?.setChanged(Object.keys(changedKeys(FINGERINGS[from], FINGERINGS[to])));
    if (this.state.note !== to || this.state.from !== from) this.set({ note: to, from });
    this.sound(to, settle, true);
  };

  /** 다음 음이 이어서 들어와 손이 서두를 때: 아직 나지 않은 지금 음의 소리도 앞당긴다 */
  onHurry = ({ to, settle }: Pick<Move, 'to' | 'settle'>): void => { if (!this.peek) this.sound(to, settle, true); };

  /** 손을 다 옮겼을 때. 이어 보는 중이면 조금 머물렀다가 다음 음으로 간다. 시계가 아니라 손을 따라가므로 느린 기기에서도 어긋나지 않는다 */
  onArrive = (note: FingeringId): void => { if (!this.peek && this.queue && note === this.queue.ids[this.queue.at]) this.wait(this.rest); };

  /** after 초 뒤에 소리를 내고, 그때 heard 를 바꾼다 */
  private sound(note: FingeringId, after = 0, legato = false): void {
    void this.player.play(FINGERINGS[note].midi, { after, hold: this.hold, legato });
    clearTimeout(this.ear);
    if (this.state.heard === note) return;
    if (after > 0) this.ear = setTimeout(() => this.set({ heard: note }), after * 1000); else this.set({ heard: note });
  }

  /** 다음에 누를 만한 음의 소리를 미리 만들어 둔다: 옆 음, 같은 묶음, 나머지 차례 */
  prepare(): void {
    const near = [this.state.note, this.neighbor(1), this.neighbor(-1), ...BANKS[this.state.bank], ...LINE, ...BANKS.semi].filter((id) => id !== null);
    this.player.prepare([...new Set(near.map((id) => FINGERINGS[id].midi))]);
  }

  /** 단추나 단축키로 음을 고른다 */
  select(note: FingeringId, bank: Bank = this.state.bank): void {
    this.halt();
    this.player.unlock();
    const aim = this.stage ? this.stage.state.next ?? this.stage.state.move?.to ?? this.stage.state.at : this.state.note;
    if (note === aim) {
      if (bank !== this.state.bank) this.set({ bank });
      if (!this.stage?.state.move) this.replay();
      return;
    }
    this.hold = this.slow ? TOUCH_SLOW : TOUCH;
    this.go(note, bank);
  }

  private go(note: FingeringId, bank: Bank = this.state.bank): void {
    const from = this.stage ? this.stage.state.move?.to ?? this.stage.state.at : this.state.note;
    this.set({ note, bank, from: from !== note ? from : this.state.from });
    if (this.stage) this.stage.setNote(note);
    else { this.sound(note, 0, true); if (this.queue) this.wait(this.rest); }
  }

  /** 앞 음이 없는 첫 화면에서는 레에서 가온 도로 오른손 새끼손가락을 내리는 모습을 보여 준다. */
  replay(): void {
    this.halt();
    this.player.unlock();
    const { note } = this.state;
    const from = this.state.from ?? this.neighbor(1) ?? this.neighbor(-1);
    this.hold = this.slow ? TOUCH_SLOW : TOUCH;
    if (this.stage && from && from !== note) { this.player.stop(); this.set({ heard: from }); this.stage.setNote(note, { from }); return; }
    this.sound(note);
  }

  /** 옆 음. 계이름은 낮은 도에서 아주 높은 도까지 이어지고, 반음은 반음끼리 이어진다 */
  neighbor(step: 1 | -1): FingeringId | null {
    const { bank, note } = this.state;
    const line = bank === 'semi' ? BANKS.semi : LINE;
    return line[line.indexOf(noteOf(note).id) + step] ?? null;
  }
  step(step: 1 | -1): void {
    const to = this.neighbor(step);
    if (to) this.select(to);
  }

  /** 같은 음의 다음 운지로 */
  nextWay(): void {
    const { note } = this.state;
    const { ways } = noteOf(note);
    const to = ways[(ways.indexOf(note) + 1) % ways.length];
    if (to && to !== note) this.select(to);
  }

  /** 지금 묶음의 음을 차례로 올라갔다가 내려온다 */
  runScale(): void {
    const ids = BANKS[this.state.bank];
    this.start('scale', this.state.bank === 'semi' ? ids : [...ids, ...ids.slice(0, -1).reverse()], false);
  }
  /** 두(세) 음을 되풀이해 오간다 */
  runLink(chain: readonly FingeringId[], round: boolean): void {
    this.start('link', round ? chain : [...chain, ...chain.slice(1, -1).reverse()], true);
  }

  private start(run: 'scale' | 'link', ids: readonly FingeringId[], loop: boolean): void {
    this.halt();
    this.player.unlock();
    const first = ids[0];
    if (!first) return;
    this.queue = { ids, at: 0, loop };
    this.set({ run });
    this.hold = ON;
    if (run === 'link' || first === this.state.note) {
      this.set({ note: first, from: null });
      this.stage?.setChanged([]);
      this.sound(first);
      if (this.stage) this.stage.setNote(first, { instant: true }); else this.wait(this.rest);
    } else this.go(first);
  }
  private get rest(): number { return this.slow ? 1.4 : 0.95; }
  private wait(seconds: number): void { clearTimeout(this.timer); this.timer = setTimeout(this.tick, seconds * 1000); }
  private tick = (): void => {
    const { queue } = this;
    if (!queue) return;
    queue.at += 1;
    if (queue.at >= queue.ids.length) { if (!queue.loop) { this.queue = null; this.set({ run: null }); return; } queue.at = 0; }
    const next = queue.ids[queue.at];
    if (!next) return;
    this.hold = !queue.loop && queue.at === queue.ids.length - 1 ? TOUCH : ON;
    this.go(next);
  };
  /** 이어 보기를 멈춘다. 손은 지금 음에 머문다 */
  halt(): void {
    clearTimeout(this.timer);
    this.queue = null;
    if (this.state.run) { this.player.stop(); this.set({ run: null }); }
  }
}
