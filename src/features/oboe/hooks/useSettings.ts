import { useCallback, useState } from 'react';
import type { Tuning } from '../audio/player';
import type { VoiceKind } from '../audio/synth';

export interface Settings {
  readonly tuning: Tuning;
  readonly muted: boolean;
  /** 소리의 결: 떨림 있는 소리, 곧은 소리, 이전 소리 */
  readonly voice: VoiceKind;
  /** 손가락 번호(R3)를 함께 적기 */
  readonly codes: boolean;
  /** 3D 대신 그림 */
  readonly flat: boolean;
}
const KEY = 'oboe-fingering-settings';
const FIRST: Settings = { tuning: 440, muted: false, voice: 'vib', codes: false, flat: false };

/** 이 기기에만 남기는 설정. 저장이 막힌 브라우저에서도 그대로 쓸 수 있다 */
function read(): Settings {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return { tuning: kept.tuning === 442 ? 442 : 440, muted: kept.muted === true, voice: kept.voice === 'sus' || kept.voice === 'old' ? kept.voice : 'vib', codes: kept.codes === true, flat: kept.flat === true };
  } catch { return FIRST; }
}

export function useSettings(): readonly [Settings, (patch: Partial<Settings>) => void] {
  const [settings, set] = useState<Settings>(read);
  const change = useCallback((patch: Partial<Settings>) => set((was) => {
    const next = { ...was, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 저장하지 못해도 이번에는 바뀐 대로 쓴다 */ }
    return next;
  }), []);
  return [settings, change];
}
