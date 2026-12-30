import { loudness } from './loudness';
import { oldSteps } from './synthOld';
import { VOICE } from './voice';

/** 오보에 소리를 계산해서 만든다.
 *  실제 오보에 녹음에서 잰 값(voice.ts)을 그대로 되살린다: 배음 하나하나가 시간에 따라 커지고 흔들리는 모습, 음높이의 잔흔들림과 떨림, 숨소리, 혀로 시작하는 소리.
 *  녹음을 트는 것이 아니라 배음을 하나씩 다시 쌓는 것이라 음높이가 정확하고 25음의 크기가 고르다.
 *  브라우저의 소리 기능을 쓰지 않는 순수한 계산이라 시험에서 그대로 잴 수 있다 */

/** 소리의 길이(초). 천천히 이어 볼 때도 다음 음까지 끊기지 않는다 */
export const SECONDS = 5.6;
export const RATE = 32000;

/** vib 떨림 있는 소리, sus 곧은 소리, old 이전 소리(견주어 듣는 용도) */
export type VoiceKind = 'vib' | 'sus' | 'old';

export interface ToneOptions {
  readonly seconds?: number;
  readonly rate?: number;
  /** 라(A4)의 진동수 */
  readonly a4?: number;
  readonly voice?: VoiceKind;
}

export { loudness };

const BLOCK = 32;
const SLICE = 2048; // 이만큼 만들 때마다 한 번 쉬어 간다(손이 움직이는 화면을 막지 않게)
const TARGET = -20; // 귀에 들리는 크기(LUFS)
const BREATH = 1 << 15; // 숨소리 한 바퀴의 길이(1초. 아주 작은 소리라 되풀이가 들리지 않는다)
const BURST = 1 << 13; // 시작하는 소리의 길이(0.26초)

type Steps = Generator<undefined, Float32Array<ArrayBuffer>, undefined>;

/** 한 번에 끝까지 만든다 */
export function renderTone(midi: number, options: ToneOptions = {}): Float32Array<ArrayBuffer> {
  const job = toneSteps(midi, options);
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
}

/** 조금씩 나눠 만든다. next() 를 부를 때마다 짧게 일하고, 다 만들면 소리를 돌려준다 */
export function toneSteps(midi: number, { seconds = SECONDS, rate = RATE, a4 = 440, voice = 'vib' }: ToneOptions = {}): Steps {
  return voice === 'old' ? oldSteps(midi, { seconds, rate, a4 }) : voiceSteps(midi, voice, seconds, rate, a4);
}

/* 자료 읽기 */
interface Motion { readonly harmonics: number; readonly phase: Uint8Array; readonly dev: Int8Array; readonly cents: Int8Array; readonly noise: readonly number[]; readonly burst: readonly number[]; readonly color: readonly number[] }
interface Ref { readonly vib: Motion; readonly sus: Motion }
interface RawMotion { readonly harmonics: number; readonly phase: string; readonly dev: string; readonly cents: string; readonly noise: readonly number[]; readonly burst: readonly number[]; readonly color: readonly number[] }

function bytes(text: string): Uint8Array<ArrayBuffer> {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}
/** 세기 변화는 배음마다 '앞 틀과의 차이'로 적혀 있다. 틀×배음의 값으로 되돌린다 */
function levelsOf(steps: Uint8Array, harmonics: number): Int8Array {
  const frames = steps.length / harmonics;
  const out = new Int8Array(steps.length);
  for (let k = 0; k < harmonics; k += 1) {
    let level = 0;
    for (let j = 0; j < frames; j += 1) { level = (level + (steps[k * frames + j] ?? 0)) & 255; out[j * harmonics + k] = level; }
  }
  return out;
}
const opened = new Map<number, Ref>();
function refOf(id: number): Ref {
  let ref = opened.get(id);
  if (!ref) {
    const raw = (VOICE.refs as Readonly<Record<number, { vib: RawMotion; sus: RawMotion }>>)[id];
    if (!raw) throw new Error(`소리 자료에 없는 녹음: ${id}`);
    const motion = (m: RawMotion): Motion => ({ harmonics: m.harmonics, phase: bytes(m.phase), dev: levelsOf(bytes(m.dev), m.harmonics), cents: new Int8Array(bytes(m.cents).buffer), noise: m.noise, burst: m.burst, color: m.color });
    ref = { vib: motion(raw.vib), sus: motion(raw.sus) };
    opened.set(id, ref);
  }
  return ref;
}

/** 늘 같은 값이 나오는 난수(-1~1) */
function dice(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; };
}

/** 빠른 푸리에 변환(길이는 2의 거듭제곱). 제자리에서 바꾼다 */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const a = re[i] ?? 0; re[i] = re[j] ?? 0; re[j] = a; const b = im[i] ?? 0; im[i] = im[j] ?? 0; im[j] = b; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const wr = Math.cos((2 * Math.PI) / size);
    const wi = -Math.sin((2 * Math.PI) / size);
    for (let from = 0; from < n; from += size) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < half; k += 1) {
        const a = from + k;
        const b = a + half;
        const xr = (re[b] ?? 0) * cr - (im[b] ?? 0) * ci;
        const xi = (re[b] ?? 0) * ci + (im[b] ?? 0) * cr;
        re[b] = (re[a] ?? 0) - xr; im[b] = (im[a] ?? 0) - xi;
        re[a] = (re[a] ?? 0) + xr; im[a] = (im[a] ?? 0) + xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

/** 띠마다의 세기(dB)를 따르는 바람 소리. 끝과 처음이 이어져서 되풀이해도 티가 나지 않는다. 소리의 세기는 띠 세기의 합과 같다 */
function colored(bands: readonly number[], length: number, rate: number, seed: number): Float32Array {
  const { edges } = VOICE;
  const mids: number[] = [];
  const logs: number[] = [];
  for (let b = 0; b < bands.length; b += 1) {
    const lo = edges[b] ?? 0;
    const hi = edges[b + 1] ?? lo;
    mids.push(Math.log(Math.sqrt(lo * hi)));
    logs.push(((bands[b] ?? -120) / 10) * Math.LN10 - Math.log(hi - lo)); // 1Hz 마다의 세기
  }
  const re = new Float64Array(length);
  const im = new Float64Array(length);
  const random = dice(seed);
  const width = rate / length;
  const top = Math.min(0.45 * rate, edges[bands.length] ?? 0);
  let b = 0;
  for (let i = 1; i < length / 2; i += 1) {
    const f = i * width;
    if (f < (edges[0] ?? 0) || f >= top) continue;
    const x = Math.log(f);
    while (b < mids.length - 2 && x > (mids[b + 1] ?? 0)) b += 1;
    const t = Math.min(1, Math.max(0, (x - (mids[b] ?? 0)) / ((mids[b + 1] ?? 1) - (mids[b] ?? 0))));
    const size = Math.sqrt((Math.exp((logs[b] ?? 0) + t * ((logs[b + 1] ?? 0) - (logs[b] ?? 0))) * width) / 2);
    const angle = Math.PI * random();
    re[i] = size * Math.cos(angle); im[i] = size * Math.sin(angle);
    re[length - i] = re[i] ?? 0; im[length - i] = -(im[i] ?? 0);
  }
  fft(re, im);
  return Float32Array.from(re);
}
const winds = new Map<string, Float32Array>();
function wind(key: string, make: () => Float32Array): Float32Array {
  let out = winds.get(key);
  if (!out) { out = make(); winds.set(key, out); }
  return out;
}

/** 새 소리: 녹음에서 잰 대로 배음을 하나씩 쌓는다 */
function* voiceSteps(midi: number, kind: 'vib' | 'sus', seconds: number, rate: number, a4: number): Steps {
  const levels = (VOICE.spectra[kind] as Readonly<Record<number, readonly number[]>>)[midi];
  const id = (VOICE.play as Readonly<Record<number, number>>)[midi];
  if (!levels || id === undefined) throw new Error(`소리 자료에 없는 음: ${midi}`);
  const ref = refOf(id);
  const motion = ref[kind];
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  const f = a4 * 2 ** ((midi - 69) / 12);
  const count = levels.length;
  const reach = motion.harmonics;
  const ratio = 2 ** ((midi - id) / 12);
  const { frames, attack, stepAttack, stepSustain } = VOICE;
  // 틀마다 배음의 크기. 녹음의 움직임은 진동수가 가장 가까운 배음에서 빌린다(오보에의 소리 윤곽은 음이 달라져도 같은 진동수에 머문다)
  const sizes = new Float32Array(frames * count);
  const re = new Float64Array(count);
  const im = new Float64Array(count);
  for (let k = 0; k < count; k += 1) {
    const from = Math.min(reach, Math.max(1, Math.round((k + 1) * ratio))) - 1;
    const base = Math.SQRT2 * 10 ** ((levels[k] ?? -120) / 20);
    for (let j = 0; j < frames; j += 1) sizes[j * count + k] = base * 10 ** ((motion.dev[j * reach + from] ?? 0) / 40);
    const phase = (2 * Math.PI * (motion.phase[from] ?? 0)) / 256 + Math.PI / 2;
    re[k] = Math.cos(phase); im[k] = Math.sin(phase);
  }
  yield;
  const breath = wind(`${id}${kind}breath`, () => colored(motion.noise, BREATH, rate, id * 7919 + (kind === 'vib' ? 1 : 2)));
  yield;
  const burst = wind(`${id}${kind}`, () => colored(motion.color, BURST, rate, id * 104729 + (kind === 'vib' ? 1 : 2)));
  const shift = (midi * 9973) & (BREATH - 1); // 음마다 숨소리의 다른 곳에서 시작한다
  const head = (attack - 1) * stepAttack;
  const before = new Float64Array(count);
  let breathBefore = 0;
  let burstBefore = 0;
  for (let at = 0; at < n; at += BLOCK) {
    const end = Math.min(BLOCK, n - at);
    const t = (at + BLOCK) / rate;
    const x = Math.min(frames - 1.001, t < head ? t / stepAttack : attack - 1 + (t - head) / stepSustain);
    const j = Math.floor(x);
    const w = x - j;
    const cents = 0.25 * ((motion.cents[j] ?? 0) + w * ((motion.cents[j + 1] ?? 0) - (motion.cents[j] ?? 0)));
    const step = ((2 * Math.PI * f) / rate) * 2 ** (cents / 1200);
    let c0 = 1;
    let s0 = 0;
    let c = Math.cos(step);
    let s = Math.sin(step);
    const twice = 2 * c;
    let power = 0;
    for (let k = 0; k < count; k += 1) {
      const a = sizes[j * count + k] ?? 0;
      const size = a + w * ((sizes[(j + 1) * count + k] ?? 0) - a);
      const from = before[k] ?? 0;
      const slope = (size - from) / BLOCK;
      let px = re[k] ?? 0;
      let py = im[k] ?? 0;
      for (let i = 0; i < end; i += 1) {
        out[at + i] = (out[at + i] ?? 0) + py * (from + slope * i);
        const nx = px * c - py * s;
        py = px * s + py * c;
        px = nx;
      }
      const fix = 1.5 - 0.5 * (px * px + py * py); // 오래 돌려도 크기가 흐르지 않게 되맞춘다
      re[k] = px * fix; im[k] = py * fix;
      before[k] = size;
      power += size * size;
      const cn = twice * c - c0; // 다음 배음의 한 걸음(cos, sin 을 다시 계산하지 않고 이어 간다)
      const sn = twice * s - s0;
      c0 = c; s0 = s; c = cn; s = sn;
    }
    // 숨소리는 소리의 세기를 따라가고, 시작하는 소리는 처음 0.25초에만 난다
    const breathNow = Math.sqrt(power / 2);
    const burstNow = j < attack - 1 ? 10 ** (((motion.burst[j] ?? -120) + w * ((motion.burst[j + 1] ?? -120) - (motion.burst[j] ?? -120))) / 20) : 0;
    for (let i = 0; i < end; i += 1) {
      const u = i / BLOCK;
      let v = (breath[(at + i + shift) & (BREATH - 1)] ?? 0) * (breathBefore + (breathNow - breathBefore) * u);
      if (at + i < BURST) v += (burst[at + i] ?? 0) * (burstBefore + (burstNow - burstBefore) * u);
      out[at + i] = (out[at + i] ?? 0) + v;
    }
    breathBefore = breathNow; burstBefore = burstNow;
    if (at % SLICE === 0) yield;
  }
  const gain = 10 ** ((TARGET - loudness(out.subarray(Math.round(0.3 * rate), Math.round(Math.min(seconds, 2) * rate)), rate)) / 20);
  const tail = Math.round(0.4 * rate);
  for (let i = 0; i < n; i += 1) out[i] = (out[i] ?? 0) * gain * (i > n - tail ? Math.cos((((i - n + tail) / tail) * Math.PI) / 2) ** 2 : 1);
  return out;
}
