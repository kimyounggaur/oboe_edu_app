import { describe, expect, test } from 'vitest';
import { ROOM_SECONDS, roomImpulse } from '../../src/features/oboe/audio/room';
import { RATE, SECONDS, loudness, renderTone, toneSteps, type VoiceKind } from '../../src/features/oboe/audio/synth';
import { TONE } from '../../src/features/oboe/audio/tone';
import { VOICE } from '../../src/features/oboe/audio/voice';

/** 바탕 음의 진동수: 0.5초 떨어진 두 창에서 위상이 얼마나 돌았는지로 잰다 */
function pitch(x: Float32Array, near: number, from: number): number {
  const n = Math.round(0.25 * RATE);
  const phase = (at: number) => { let re = 0; let im = 0; for (let i = 0; i < n; i += 1) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); const a = (2 * Math.PI * near * (at + i)) / RATE; re += (x[at + i] ?? 0) * w * Math.cos(a); im -= (x[at + i] ?? 0) * w * Math.sin(a); } return Math.atan2(im, re); };
  let sum = 0; const steps = 40; const hop = Math.round(0.02 * RATE);
  for (let i = 0; i < steps; i += 1) { let d = phase(from + (i + 1) * hop) - phase(from + i * hop); d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); sum += d; }
  return near + sum / (2 * Math.PI * steps * 0.02);
}
/** 짧은 창(10ms)마다의 세기(dB) */
function levels(x: Float32Array): number[] {
  const n = Math.round(0.01 * RATE); const out: number[] = [];
  for (let at = 0; at + n <= x.length; at += n) { let sum = 0; for (let i = 0; i < n; i += 1) sum += (x[at + i] ?? 0) ** 2; out.push(10 * Math.log10(sum / n + 1e-12)); }
  return out;
}

describe.each(['vib', 'sus', 'old'] as readonly VoiceKind[])('계산한 소리 (%s)', (voice) => {
  test('25음의 높이가 5센트(반음의 20분의 1) 안이고, 크기가 고르다', () => {
    for (let midi = 60; midi <= 84; midi += 1) {
      const x = renderTone(midi, { voice });
      const f = 440 * 2 ** ((midi - 69) / 12);
      for (const at of [0.6, 2.4, 4]) expect(Math.abs(1200 * Math.log2(pitch(x, f, Math.round(at * RATE)) / f)), `${midi} ${at}초`).toBeLessThan(5);
      expect(loudness(x.subarray(Math.round(0.3 * RATE), 2 * RATE), RATE), String(midi)).toBeCloseTo(-20, 0);
      expect(x.reduce((most, v) => Math.max(most, Math.abs(v)), 0), String(midi)).toBeLessThan(0.4);
      expect(x).toHaveLength(SECONDS * RATE);
      expect(Math.abs(x.at(-1) ?? 1)).toBeLessThan(1e-3);
      expect(x.every(Number.isFinite), String(midi)).toBe(true);
    }
  }, 60000);
  test('소리가 바로 시작하고(0.1초 안에 제 크기의 절반), 유지하는 동안 끊기거나 튀지 않는다', () => {
    for (let midi = 60; midi <= 84; midi += 1) {
      const db = levels(renderTone(midi, { voice }));
      const steady = db.slice(30, 500); const mean = steady.reduce((a, b) => a + b, 0) / steady.length;
      expect(db.findIndex((v) => v > mean - 6), `${midi} 시작`).toBeLessThanOrEqual(10);
      expect(Math.min(...steady) - mean, `${midi} 가장 작을 때`).toBeGreaterThan(-9);
      expect(Math.max(...steady) - mean, `${midi} 가장 클 때`).toBeLessThan(6);
      for (let i = 31; i < 500; i += 1) expect(Math.abs((db[i] ?? 0) - (db[i - 1] ?? 0)), `${midi} ${i * 10}ms 에서 갑자기 바뀜`).toBeLessThan(4);
    }
  }, 60000);
  test('나눠 만들어도 한 번에 만든 것과 같다', () => {
    const job = toneSteps(69, { voice });
    let step = job.next(); let count = 0;
    while (!step.done) { step = job.next(); count += 1; }
    expect(count).toBeGreaterThan(50);
    expect(step.value).toEqual(renderTone(69, { voice }));
  });
});

describe('소리 자료', () => {
  test('이전 소리의 표와 새 소리의 자료는 25음을 덮는다', () => {
    const all = Array.from({ length: 25 }, (_, i) => 60 + i);
    expect(Object.keys(TONE).map(Number)).toEqual(all);
    for (const kind of ['vib', 'sus'] as const) expect(Object.keys(VOICE.spectra[kind]).map(Number)).toEqual(all);
    expect(Object.keys(VOICE.play).map(Number)).toEqual(all);
    for (const id of Object.values(VOICE.play)) expect(Object.keys(VOICE.refs).map(Number)).toContain(id);
  });
  test('떨림 있는 소리는 떨리고(4~6Hz) 곧은 소리는 떨리지 않는다', () => {
    /** 0.5~4.5초의 음높이를 20ms 마다 재서 흔들림의 크기(센트)와 빠르기(Hz)를 본다 */
    const wobble = (voice: VoiceKind, midi: number) => {
      const x = renderTone(midi, { voice }); const f = 440 * 2 ** ((midi - 69) / 12); const n = Math.round(0.04 * RATE); const hop = Math.round(0.02 * RATE);
      const phase = (at: number) => { let re = 0; let im = 0; for (let i = 0; i < n; i += 1) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); const a = (2 * Math.PI * f * (at + i)) / RATE; re += (x[at + i] ?? 0) * w * Math.cos(a); im -= (x[at + i] ?? 0) * w * Math.sin(a); } return Math.atan2(im, re); };
      const cents: number[] = [];
      for (let at = Math.round(0.5 * RATE); at < 4.5 * RATE; at += hop) { let d = phase(at + hop) - phase(at); d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); cents.push((1200 * Math.log2(1 + d / (2 * Math.PI * 0.02 * f)))); }
      const mean = cents.reduce((a, b) => a + b, 0) / cents.length;
      let crossings = 0; for (let i = 1; i < cents.length; i += 1) if (((cents[i - 1] ?? 0) - mean) * ((cents[i] ?? 0) - mean) < 0) crossings += 1;
      return { depth: Math.sqrt(cents.reduce((a, b) => a + (b - mean) ** 2, 0) / cents.length), rate: crossings / 2 / 4 };
    };
    for (const midi of [62, 69, 74, 81]) {
      const vib = wobble('vib', midi); const sus = wobble('sus', midi);
      expect(vib.depth, `${midi} 떨림의 깊이`).toBeGreaterThan(1.8); expect(vib.depth, `${midi}`).toBeLessThan(5);
      expect(vib.rate, `${midi} 떨림의 빠르기`).toBeGreaterThan(3.8); expect(vib.rate, `${midi}`).toBeLessThan(6.5);
      expect(sus.depth, `${midi} 곧은 소리`).toBeLessThan(1.5);
    }
  }, 60000);
  test('방의 울림: 전체 세기가 1 이고, 0.65초에 60dB 줄어들며, 끝이 0 이다', () => {
    const [left, right] = roomImpulse(48000);
    expect(left).toHaveLength(ROOM_SECONDS * 48000);
    const energy = (x: Float32Array, a: number, b: number) => { let sum = 0; for (let i = Math.round(a * 48000); i < Math.round(b * 48000); i += 1) sum += (x[i] ?? 0) ** 2; return sum; };
    expect((energy(left, 0, ROOM_SECONDS) + energy(right, 0, ROOM_SECONDS)) / 2).toBeCloseTo(1, 5);
    const fall = 10 * Math.log10(energy(left, 0.05, 0.1) / energy(left, 0.375, 0.425)); // 0.325초 사이에 30dB 쯤(높은 소리가 먼저 사그라져 조금 더 빠르다)
    expect(fall).toBeGreaterThan(26); expect(fall).toBeLessThan(40);
    expect(left[0]).toBe(0); expect(Math.abs(left.at(-1) ?? 1)).toBeLessThan(1e-4);
    let same = 0; for (let i = 0; i < left.length; i += 1) same += (left[i] ?? 0) * (right[i] ?? 0);
    expect(Math.abs(same)).toBeLessThan(0.2); // 좌우가 서로 다르다
  });
});
