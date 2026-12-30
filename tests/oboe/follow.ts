import { expect } from 'vitest';
import type { KeyId } from '../../src/features/oboe/model/types';
import type { Shape } from '../../src/features/oboe/model/change';

// ── 말만 읽고 손을 옮겨 보는 사람. 앱의 표를 쓰지 않고 따로 적었다
const MAIN: Readonly<Record<string, KeyId>> = { '왼손 검지': 'lh1', '왼손 중지': 'lh2', '왼손 약지': 'lh3', '오른손 검지': 'rh1', '오른손 중지': 'rh2', '오른손 약지': 'rh3' };
const EXTRA: Readonly<Record<string, KeyId>> = {
  '왼손 엄지로 1번 옥타브 키': 'oct1', '왼손 검지 옆면으로 2번 옥타브 키': 'oct2', '왼손 새끼로 솔♯ 키': 'gsL', '왼손 새끼로 미♭ 키': 'ebL', '왼손 새끼로 파 키': 'fL',
  '오른손 검지 옆면으로 솔♯ 키': 'gsR', '오른손 약지로 파 키': 'fR', '오른손 새끼로 도 키': 'lowC', '오른손 새끼로 도♯ 키': 'lowCs', '오른손 새끼로 미♭ 키': 'ebR',
};
/** 그 손가락이 맡은 키(2번 옥타브 키는 말에서 늘 이름으로 부른다) */
const OWNER: Readonly<Record<string, readonly KeyId[]>> = {
  '왼손 엄지': ['oct1'], '왼손 검지': ['lh1'], '왼손 중지': ['lh2'], '왼손 약지': ['lh3'], '왼손 새끼': ['gsL', 'ebL', 'fL'],
  '오른손 검지': ['rh1', 'gsR'], '오른손 중지': ['rh2'], '오른손 약지': ['rh3', 'fR'], '오른손 새끼': ['lowC', 'lowCs', 'ebR'],
};
const people = (text: string) => text.split('와 ').flatMap((part) => { const [hand = '', list = ''] = part.split(' '); return list.split('·').map((d) => `${hand} ${d}`); });

export function follow(a: Shape, text: string): { on: string[]; half: boolean } {
  const on = new Set<KeyId>(a.on);
  let { half } = a;
  const lift = (who: string) => { const mine = OWNER[who]?.filter((k) => on.has(k)); expect(mine, `${who}: ${text}`).toHaveLength(1); on.delete(mine?.[0] as KeyId); };
  const press = (key: KeyId | undefined, why: string) => { expect(key, `${why}: ${text}`).toBeDefined(); expect(on.has(key as KeyId), `이미 누른 키: ${text}`).toBe(false); on.add(key as KeyId); };
  for (const clause of text.split(', ')) {
    let m: RegExpExecArray | null;
    if ((m = /^왼손 검지(?:[를만] 굴려 작은|로 반) 구멍을 (?:열고|열어요)$/.exec(clause))) { expect(half).toBe(false); half = true; }
    else if ((m = /^왼손 검지(?:[를만] 굴려|로) 구멍을 다 (?:덮고|덮어요)$/.exec(clause))) { expect(half).toBe(true); half = false; }
    else if (/^오른손(?:을|만) 모두 (?:떼고|떼요)$/.test(clause)) for (const who of Object.keys(OWNER).filter((w) => w.startsWith('오른손'))) for (const k of OWNER[who] ?? []) on.delete(k);
    else if (/^2번 옥타브 키[를만] (?:놓고|놓아요)$/.test(clause)) { expect(on.has('oct2')).toBe(true); on.delete('oct2'); }
    else if ((m = /^(.+?)[를도만] (?:떼고|떼요)$/.exec(clause))) people(m[1] as string).forEach(lift);
    else if ((m = /^(\S+ \S+?)[를만] (?:(\S+(?: 옥타브)? 키)에서 )?(.+)로 (?:옮기고|옮겨요)$/.exec(clause))) {
      const [, who = '', , to = ''] = m;
      lift(who);
      press(to.endsWith('자리') || to === '제자리' ? MAIN[who] : EXTRA[`${who}로 ${to}`] ?? EXTRA[`${who} 옆면으로 ${to}`], '옮길 키');
    } else if ((m = /^(.+?(?:으로|로) .+? 키)(?:를|만 더) (?:누르고|눌러요)$/.exec(clause))) press(EXTRA[m[1] as string], '누를 키');
    else if (/[(]|옆면/.test(clause) && (m = /^(.+)[를을] (?:누르고|눌러요)$/.exec(clause))) for (const part of (m[1] as string).split(/[와과] (?=오른손)/)) {
      const cut = part.indexOf(' ');
      for (const item of part.slice(cut + 1).split('·')) {
        const q = /^(엄지|검지|중지|약지|새끼)( 옆면)?(?:\((.+)\))?$/.exec(item);
        expect(q, `${item}: ${text}`).not.toBeNull();
        const who = `${part.slice(0, cut)} ${q?.[1]}`;
        press(q?.[3] ? EXTRA[`${who}${q[2] ? ' 옆면으로' : '로'} ${q[3]}`] : MAIN[who], item);
      }
    }
    else if ((m = /^(.+?)[를만] (?:더 )?(?:누르고|눌러요)$/.exec(clause))) people(m[1] as string).forEach((who) => press(MAIN[who], who));
    else throw new Error(`못 알아들은 말: ${clause} (${text})`);
  }
  return { on: [...on].sort(), half };
}
