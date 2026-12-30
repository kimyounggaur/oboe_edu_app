import { loudness } from './loudness';
import { TONE } from './tone';

/** 이전 소리(견주어 듣는 용도). 배음의 크기는 표(tone.ts)에 적힌 대로 한결같고, 혀로 시작하는 머리와 떨림과 숨소리와 방의 울림을 수식으로 흉내 낸다.
 *  새 소리(synth.ts)로 정해지면 이 파일과 tone.ts 는 지운다 */

interface OldOptions { readonly seconds: number; readonly rate: number; readonly a4: number }

const BLOCK = 32;
const SLICE = 2048; // 이만큼 만들 때마다 한 번 쉬어 간다(손이 움직이는 화면을 막지 않게)
const TARGET = -20; // 귀에 들리는 크기(LUFS). 녹음판과 같게 맞춘다

/** 늘 같은 값이 나오는 난수 */
function dice(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; };
}
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** 조금씩 나눠 만든다 */
export function* oldSteps(midi: number, { seconds, rate, a4 }: OldOptions): Generator<undefined, Float32Array<ArrayBuffer>, undefined> {
  const table = TONE[midi];
  if (!table) throw new Error(`소리 표에 없는 음: ${midi}`);
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  const f = a4 * 2 ** ((midi - 69) / 12);
  const count = table.filter((_, k) => f * (k + 1) < rate * 0.42).length;
  const noise = dice(midi * 7919);
  const re = new Float64Array(count);
  const im = new Float64Array(count);
  const power = new Float64Array(count);
  for (let k = 0; k < count; k += 1) {
    const phase = (((k + 1) * (k + 2)) / 2) * 2.399963; // 배음의 꼭대기가 한곳에 몰리지 않게 흩는다
    re[k] = Math.cos(phase); im[k] = Math.sin(phase);
    power[k] = Math.min(2, 1 + 0.22 * Math.log2(k + 1)); // 높은 배음일수록 늦게 들어오고 세기에 더 민감하다
  }
  const room = roomOf(out, rate);
  const wave = 5.1 + 0.25 * noise();
  const start = noise() * Math.PI;
  let drift = 0;
  let swell = 0;
  const before = new Float64Array(count);
  const amp = new Float64Array(count);
  let b1 = 0;
  let b2 = 0;
  const w = (2 * Math.PI * 2600) / rate;
  const alpha = Math.sin(w) / 1.4;
  const g0 = alpha / (1 + alpha);
  const a1 = (-2 * Math.cos(w)) / (1 + alpha);
  const a2 = (1 - alpha) / (1 + alpha);
  for (let at = 0; at < n; at += BLOCK) {
    const t = (at + BLOCK) / rate;
    drift += (noise() * 0.35 - drift * 0.02);
    swell += (noise() * 0.004 - swell * 0.03);
    const shake = smooth((t - 0.4) / 0.6);
    const angle = 2 * Math.PI * wave * t + start;
    const level = (1 - Math.exp(-t / 0.02)) * (1 + 0.1 * Math.exp(-t / 0.09)) * (1 + 0.075 * shake * Math.sin(angle)) * (1 + swell);
    const cents = -16 * Math.exp(-t / 0.02) + 6.5 * shake * Math.sin(angle + 0.35) + drift;
    const step = ((2 * Math.PI * f) / rate) * 2 ** (cents / 1200);
    for (let k = 0; k < count; k += 1) {
      amp[k] = (table[k] ?? 0) * level ** (power[k] ?? 1);
      const c = Math.cos(step * (k + 1));
      const s = Math.sin(step * (k + 1));
      let x = re[k] ?? 0;
      let y = im[k] ?? 0;
      const from = before[k] ?? 0;
      const slope = ((amp[k] ?? 0) - from) / BLOCK;
      const end = Math.min(BLOCK, n - at);
      for (let i = 0; i < end; i += 1) {
        out[at + i] = (out[at + i] ?? 0) + y * (from + slope * i);
        const nx = x * c - y * s;
        y = x * s + y * c;
        x = nx;
      }
      const fix = 1.5 - 0.5 * (x * x + y * y); // 오래 돌려도 크기가 흐르지 않게 되맞춘다
      re[k] = x * fix; im[k] = y * fix;
      before[k] = amp[k] ?? 0;
    }
    const breath = 0.022 * level + 0.10 * Math.exp(-t / 0.012);
    for (let i = 0; i < BLOCK && at + i < n; i += 1) { // 숨소리: 2.6kHz 둘레의 바람 소리
      const v = noise() * breath - a1 * b1 - a2 * b2;
      out[at + i] = (out[at + i] ?? 0) + g0 * (v - b2);
      b2 = b1; b1 = v;
    }
    room(at, Math.min(n, at + BLOCK));
    if (at % SLICE === 0) yield;
  }
  const gain = 10 ** ((TARGET - loudness(out.subarray(Math.round(0.3 * rate), Math.round(Math.min(seconds, 2) * rate)), rate)) / 20);
  const tail = Math.round(0.4 * rate);
  for (let i = 0; i < n; i += 1) out[i] = (out[i] ?? 0) * gain * (i > n - tail ? Math.cos((((i - n + tail) / tail) * Math.PI) / 2) ** 2 : 1);
  return out;
}

/** 작은 방의 울림을 조금 섞는다. 앞에서부터 차례로 조각조각 부른다 */
function roomOf(x: Float32Array, rate: number): (from: number, to: number) => void {
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => ({ line: new Float32Array(Math.round(d * rate)), at: 0, gain: 10 ** ((-3 * d) / 0.42), low: 0 }));
  const passes = [0.005, 0.0017].map((d) => ({ line: new Float32Array(Math.round(d * rate)), at: 0 }));
  return (from, to) => {
    for (let i = from; i < to; i += 1) {
      const dry = x[i] ?? 0;
      let wet = 0;
      for (const c of combs) {
        const v = c.line[c.at] ?? 0;
        c.low += (v - c.low) * 0.55;
        c.line[c.at] = dry + c.low * c.gain;
        c.at = (c.at + 1) % c.line.length;
        wet += v;
      }
      wet *= 0.25;
      for (const p of passes) {
        const v = p.line[p.at] ?? 0;
        const y = v - 0.7 * wet;
        p.line[p.at] = wet + 0.7 * y;
        p.at = (p.at + 1) % p.line.length;
        wet = y;
      }
      x[i] = dry * 0.93 + wet * 0.2;
    }
  };
}
