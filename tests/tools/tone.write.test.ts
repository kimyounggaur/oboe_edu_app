import fs from 'node:fs';
import { test } from 'vitest';
import { renderTone, type VoiceKind } from '../../src/features/oboe/audio/synth';

/** 계산한 소리를 파일로 적어 sound/check_voice.py 가 잰다: WRITE_TONES=/tmp/keytest/tones npx vitest run tests/tools */
test.runIf(process.env.WRITE_TONES)('소리를 파일로 적기', () => {
  const ms: Record<string, number> = {};
  for (const voice of ['vib', 'sus', 'old'] as readonly VoiceKind[]) {
    renderTone(60, { voice }); // 처음 한 번의 준비(자료 풀기)는 빼고 잰다
    const t0 = performance.now();
    for (let m = 60; m <= 84; m += 1) fs.writeFileSync(`${process.env.WRITE_TONES}/tone-${voice}-${m}.f32`, Buffer.from(renderTone(m, { voice }).buffer));
    ms[voice] = Math.round((performance.now() - t0) / 25);
  }
  fs.writeFileSync(`${process.env.WRITE_TONES}/tone-ms.json`, JSON.stringify(ms));
}, 120000);
