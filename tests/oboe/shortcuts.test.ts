import { describe, expect, test } from 'vitest';
import { FINGERINGS } from '../../src/features/oboe/data/fingerings';
import { BANKS } from '../../src/features/oboe/data/notes';
import { resolveShortcut, type KeyLike } from '../../src/features/oboe/model/shortcuts';
import type { Bank } from '../../src/features/oboe/model/types';

const press = (code: string, mods = '', more: Partial<KeyLike> = {}): KeyLike => ({ code, ctrlKey: mods.includes('c'), shiftKey: mods.includes('s'), altKey: mods.includes('a'), metaKey: mods.includes('m'), repeat: false, isComposing: false, ...more });
const pick = (e: KeyLike, active: Bank = 'low') => { const a = resolveShortcut(e, active); return a?.type === 'note' ? FINGERINGS[BANKS[a.bank][a.index]!].name : a?.type ?? null; };

describe('단축키', () => {
  test('Ctrl+1~8 낮은 계이름, Shift+1~8 높은 계이름', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => pick(press(`Digit${n}`, 'c')))).toEqual(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']);
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => pick(press(`Digit${n}`, 's', { key: '!' })))).toEqual(['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6']);
  });
  test('Alt+1~5 낮은 반음, Alt+6~9·0 과 Alt+Shift+1~5 높은 반음', () => {
    expect([1, 2, 3, 4, 5].map((n) => pick(press(`Digit${n}`, 'a')))).toEqual(['C♯4', 'E♭4', 'F♯4', 'G♯4', 'B♭4']);
    expect([6, 7, 8, 9, 0].map((n) => pick(press(`Digit${n}`, 'a')))).toEqual(['C♯5', 'E♭5', 'F♯5', 'G♯5', 'B♭5']);
    expect([1, 2, 3, 4, 5].map((n) => pick(press(`Digit${n}`, 'as')))).toEqual(['C♯5', 'E♭5', 'F♯5', 'G♯5', 'B♭5']);
    expect(pick(press('Digit6', 'as'))).toBeNull();
  });
  test('숫자만 누르면 보이는 묶음의 음', () => {
    expect(pick(press('Digit3'), 'low')).toBe('E4');
    expect(pick(press('Digit3'), 'high')).toBe('E5');
    expect(pick(press('Digit0'), 'semi')).toBe('B♭5');
    expect(pick(press('Digit9'), 'low')).toBeNull();
  });
  test('숫자패드는 숫자를 입력할 때만 쓰고 이동 키와 Alt 문자 입력은 넘긴다', () => {
    expect(pick(press('Numpad3', 'c', { key: '3' }), 'semi')).toBe('E4');
    expect(pick(press('Numpad8', 's', { key: '8' }))).toBe('C6');
    expect(pick(press('Numpad0', '', { key: '0' }), 'semi')).toBe('B♭5');
    expect(pick(press('Numpad1', '', { key: 'End' }))).toBeNull();
    expect(pick(press('Numpad8', 's', { key: 'ArrowUp' }))).toBeNull();
    expect(pick(press('Numpad1', 'a', { key: '1' }))).toBeNull();
    expect(pick(press('Numpad2', 'as', { key: '2' }))).toBeNull();
  });
  test('앱이 쓰지 않는 키는 브라우저에 그대로 넘긴다', () => {
    for (const e of [press('Digit9', 'c'), press('Digit0', 'c'), press('Digit9', 's'), press('Digit1', 'm'), press('Digit1', 'cs'), press('Digit1', 'ca'), press('Digit1', 'c', { repeat: true }), press('Digit1', '', { isComposing: true }), press('Digit1', 'a', { getModifierState: (k) => k === 'AltGraph' }), press('Numpad1'), press('Numpad1', 'a'), press('KeyR', 'c'), press('KeyT', 'c'), press('ArrowLeft', 'a'), press('Space', 's'), press('Tab')]) expect(pick(e), JSON.stringify(e)).toBeNull();
  });
  test('나머지 키', () => {
    expect(['ArrowLeft', 'ArrowRight', 'Space', 'KeyT', 'Escape'].map((c) => pick(press(c)))).toEqual(['prev', 'next', 'replay', 'class', 'escape']);
    expect(pick(press('Slash', 's', { key: '?' }))).toBe('help');
    expect(pick(press('Slash'))).toBeNull();
  });
});
