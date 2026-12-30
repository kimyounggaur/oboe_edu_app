import { roomImpulse } from './room';
import { RATE, toneSteps, type VoiceKind } from './synth';

/** 소리: 계산해서 만든 오보에 소리를 낸다. 따로 받는 파일이 없다 */

export type Tuning = 440 | 442;

export interface PlayOptions {
  /** 지금부터 몇 초 뒤에 */
  readonly after?: number;
  /** 몇 초 동안 */
  readonly hold?: number;
  /** 앞 음에 이어서: 혀로 새로 시작하지 않고 부드럽게 넘어간다 */
  readonly legato?: boolean;
}

interface Voice { readonly source: AudioBufferSourceNode; readonly gain: GainNode; readonly from: number; until: number }
interface Clip { readonly buffer: AudioBuffer; readonly start: number }

const LEVEL = 2.2; // 자료의 크기(-20 LUFS)를 휴대전화에서 알맞게 키운다
const SKIP = 0.32; // 이어 불 때 건너뛰는 머리
const ROOM = 0.2; // 방의 울림을 섞는 양(-14dB: 음이 끝난 뒤 남는 소리가 녹음의 방과 비슷하다). 이전 소리에는 섞지 않는다(그 소리는 울림을 품고 있다)

export class OboePlayer {
  private listeners = new Set<() => void>();
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };
  sounding = () => this.voice !== null;
  private notify() { this.listeners.forEach(fn => fn()); }

  readonly supported = typeof AudioContext !== 'undefined' && typeof AudioBuffer !== 'undefined' && typeof AudioBufferSourceNode !== 'undefined' && typeof GainNode !== 'undefined' && typeof DynamicsCompressorNode !== 'undefined';
  tuning: Tuning = 440;
  muted = false;
  private kind: VoiceKind = 'vib';
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wet: GainNode | null = null;
  private readonly tones = new Map<number, Clip>();
  private readonly jobs = new Map<number, ReturnType<typeof toneSteps>>();
  private wanted: readonly number[] = [];
  private resting: ReturnType<typeof setTimeout> | undefined;
  private voice: Voice | null = null;

  /** 소리의 결(떨림 있는 소리, 곧은 소리, 이전 소리). 바꾸면 만들어 둔 소리를 버리고 새로 만든다 */
  get sound(): VoiceKind { return this.kind; }
  set sound(kind: VoiceKind) {
    if (kind === this.kind) return;
    this.kind = kind;
    this.tones.clear();
    this.jobs.clear();
    if (this.wet && this.context) this.wet.gain.setTargetAtTime(kind === 'old' ? 0 : ROOM, this.context.currentTime, 0.02);
  }

  /** 누르는 순간에 불러야 브라우저가 소리를 내준다 */
  unlock(): AudioContext | null {
    if (this.muted || !this.supported) return null;
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'interactive' });
      const squeeze = new DynamicsCompressorNode(this.context, { threshold: -6, ratio: 6, attack: 0.003, release: 0.12 }); // 음이 겹치는 순간에 찌그러지지 않게
      this.out = new GainNode(this.context, { gain: LEVEL });
      this.out.connect(squeeze).connect(this.context.destination);
      try { // 방의 울림. 못 쓰는 브라우저에서는 울림 없이 낸다
        const [left, right] = roomImpulse(this.context.sampleRate);
        const buffer = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate: this.context.sampleRate });
        buffer.copyToChannel(left, 0); buffer.copyToChannel(right, 1);
        const room = new ConvolverNode(this.context, { buffer, disableNormalization: true });
        this.wet = new GainNode(this.context, { gain: this.kind === 'old' ? 0 : ROOM });
        this.out.connect(room).connect(this.wet).connect(squeeze);
      } catch { this.wet = null; }
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
    return this.context;
  }

  /** 계산한 소리. 만들다 만 것이 있으면 이어서 끝낸다 */
  private tone(midi: number): Clip {
    let clip = this.tones.get(midi);
    while (!clip) clip = this.work(midi, Infinity);
    return clip;
  }

  /** ms 만큼만 만든다. 다 되면 소리를 돌려준다 */
  private work(midi: number, ms: number): Clip | undefined {
    const job = this.jobs.get(midi) ?? toneSteps(midi, { voice: this.kind });
    this.jobs.set(midi, job);
    const end = performance.now() + ms;
    for (;;) {
      const step = job.next();
      if (step.done) {
        const buffer = new AudioBuffer({ length: step.value.length, numberOfChannels: 1, sampleRate: RATE });
        buffer.copyToChannel(step.value, 0);
        const clip = { buffer, start: 0 };
        this.tones.set(midi, clip);
        this.jobs.delete(midi);
        return clip;
      }
      if (performance.now() >= end) return undefined;
    }
  }

  /** 곧 누를 만한 음을 앞에서부터 미리 만들어 둔다. 화면이 끊기지 않게 한 번에 몇 밀리초씩만 일한다 */
  prepare(midis: readonly number[]): void {
    this.wanted = midis;
    clearTimeout(this.resting);
    this.resting = setTimeout(this.rest, 500);
  }
  private rest = (): void => {
    if (this.muted || !this.supported) return;
    const next = this.wanted.find((midi) => !this.tones.has(midi));
    if (next === undefined) return;
    this.work(next, 4);
    this.resting = setTimeout(this.rest, 24);
  };
  /** 화면에서 뗄 때 */
  dispose(): void { clearTimeout(this.resting); this.stop(); }

  /** 음 하나를 낸다. 앞서 나던 소리는 새 소리가 시작할 때 비켜 준다 */
  play(midi: number, { after = 0, hold = 1.6, legato = false }: PlayOptions = {}): void {
    if (this.muted) return;
    const context = this.unlock();
    if (!context) return;
    const at = context.currentTime + Math.max(0.01, after);
    const clip = this.tone(midi);
    this.start(clip, this.tuning / 440, Math.max(at, context.currentTime + 0.01), hold, legato);
  }

  private start(clip: Clip, speed: number, at: number, hold: number, legato: boolean): void {
    const { context, out } = this;
    if (!context || !out) return;
    const joined = legato && this.voice !== null && this.voice.until > at - 0.05;
    const source = new AudioBufferSourceNode(context, { buffer: clip.buffer, playbackRate: speed });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(gain).connect(out);
    const rise = joined ? 0.045 : 0.004;
    const from = clip.start + (joined ? SKIP : 0);
    const until = Math.min(at + hold, at + (clip.buffer.duration - from) / speed - 0.05);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + rise);
    gain.gain.setValueAtTime(1, Math.max(at + rise, until - 0.16));
    gain.gain.linearRampToValueAtTime(0, until);
    this.fade(at, joined ? 0.05 : 0.03);
    source.start(at, from);
    source.stop(until + 0.05);
    this.voice = { source, gain, from: at, until };
    source.onended = () => {
      if (this.voice?.source !== source) return;
      this.voice = null;
      this.notify();
    };
    this.notify();
  }

  private fade(at: number, time: number): void {
    const { voice } = this;
    this.voice = null;
    if (!voice || voice.until <= at) return;
    if (voice.from >= at) { try { voice.source.stop(at); } catch { /* 아직 시작하지 않은 소리 */ } voice.gain.disconnect(); return; }
    const { gain } = voice.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(at); else { gain.cancelScheduledValues(at); gain.setValueAtTime(1, at); }
    gain.linearRampToValueAtTime(0, at + time);
    voice.source.stop(at + time + 0.02);
  }

  stop(): void {
    if (this.context) this.fade(this.context.currentTime + 0.005, 0.08);
    this.notify();
  }
}
