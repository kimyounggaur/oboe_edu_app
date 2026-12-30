import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { FingerDots } from '../../src/features/oboe/components/FingerDots';
import { KeyMap } from '../../src/features/oboe/components/KeyMap';
import { Sol } from '../../src/features/oboe/components/Sol';
import { FINGERINGS, type FingeringId } from '../../src/features/oboe/data/fingerings';
import { changedKeys } from '../../src/features/oboe/model/change';
import type { Fingering } from '../../src/features/oboe/model/types';

const ids = Object.keys(FINGERINGS) as FingeringId[];
const plain = (html: string) => html.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const LEFT = { gsL: '솔 ♯ 키', ebL: '미 ♭ 키', fL: '파 키' };
const RIGHT = { gsR: '솔 ♯ 키', fR: '파 키', lowC: '도 키', lowCs: '도 ♯ 키', ebR: '미 ♭ 키' };

describe('화면 조각', () => {
  test('누르는 곳: 따로 누르는 키는 그 키를 누르는 손 옆에 있다', () => {
    for (const id of ids) {
      const f: Fingering = FINGERINGS[id];
      const [left = '', right = ''] = plain(renderToStaticMarkup(<FingerDots fingering={f} changed={{}} />)).split('오른손');
      const extra = (table: Record<string, string>) => Object.entries(table).filter(([k]) => (f.on as readonly string[]).includes(k)).map(([, text]) => text).join(' ');
      expect(left.trim(), id).toBe(`왼손 1 2 3 ${extra(LEFT)}`.trim());
      expect(right.trim(), id).toBe(`1 2 3 ${extra(RIGHT)}`.trim());
    }
  });
  test('운지 그림: 바뀐 키마다 고리가 하나씩이고, 뗀 키는 끊은 선이다', () => {
    for (const a of ids) for (const b of ids) {
      if (a === b) continue;
      const changed = changedKeys(FINGERINGS[a], FINGERINGS[b]);
      const rings = renderToStaticMarkup(<KeyMap fingering={FINGERINGS[b]} changed={changed} label="" />).match(/<ellipse[^>]*stroke="#e07a00"[^>]*>/g) ?? [];
      expect(rings.length, `${a}→${b}`).toBe(Object.keys(changed).length);
      expect(rings.filter((r) => r.includes('stroke-dasharray')).length, `${a}→${b}`).toBe(Object.values(changed).filter((v) => v === -1).length);
    }
  });
  test('운지 그림: 음을 맞히는 퀴즈에서는 키에 적힌 음 이름만 빠지고 누른 키는 그대로 보인다', () => {
    const teal = (html: string) => html.match(/fill="#0a8f98"/g)?.length ?? 0;
    for (const id of ids) {
      const shown = renderToStaticMarkup(<KeyMap fingering={FINGERINGS[id]} changed={{}} label="" />);
      const hidden = renderToStaticMarkup(<KeyMap fingering={FINGERINGS[id]} changed={{}} label="" secret />);
      expect(hidden, id).not.toMatch(/aria-label="(F|C|C♯|E♭|G♯)"/);
      // 글자의 바탕도 함께 빠진다. 반 구멍(½) 표시는 음 이름이 아니므로 남는다
      expect(hidden.replaceAll(/rx="6" fill="#fffdf7"\/><path aria-label="½"/g, ''), id).not.toContain('rx="6" fill="#fffdf7"');
      expect(teal(hidden), id).toBe(teal(shown));
    }
    for (const [id, letter] of [['F4', 'F'], ['C4', 'C'], ['Cs4', 'C♯'], ['Eb4', 'E♭'], ['Gs4', 'G♯']] as const) expect(renderToStaticMarkup(<KeyMap fingering={FINGERINGS[id]} changed={{}} label="" />)).toContain(`aria-label="${letter}"`);
  });
  test('올림표와 내림표가 든 낱말은 줄 끝에서 갈라지지 않고, 읽어 주는 글도 남는다', () => {
    const html = renderToStaticMarkup(<Sol>왼손 새끼로 솔♯ 키를</Sol>);
    expect(html).toContain('<span class="word">솔<span class="acc sharp">');
    expect(plain(html)).toBe('왼손 새끼로 솔 ♯ 키를');
  });
});
