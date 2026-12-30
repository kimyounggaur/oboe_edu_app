import { Fragment } from 'react';
import { GLYPH } from '../data/glyphs';

/** 「중지·약지」가 줄 끝에서 갈라질 때 가운뎃점이 다음 줄의 머리로 가지 않게 앞말에 붙인다 */
const keep = (text: string) => text.replace(/(\S)·/g, '$1\u2060·');

const mark = (part: string, key: number) => {
  if (part !== '♯' && part !== '♭') return <Fragment key={key}>{keep(part)}</Fragment>;
  const sharp = part === '♯';
  return (
    <span key={key} className={sharp ? 'acc sharp' : 'acc flat'}>
      <svg aria-hidden="true" viewBox={sharp ? '0 -14 10 28' : '0 -17.6 9.1 24.7'}><path d={sharp ? GLYPH.sharp : GLYPH.flat} fill="currentColor" /></svg>
      <span className="vh">{part}</span>
    </span>
  );
};

/** ♯ 과 ♭ 은 기기마다 글꼴이 달라 넓게 벌어진다. 악보 기호의 윤곽으로 그려 어디서나 같게 보인다. 「솔♯」이 줄 끝에서 솔과 ♯ 으로 갈라지지 않게 낱말째 묶는다 */
export function Sol({ children }: { readonly children: string }) {
  return <>{children.split(/( +)/).map((word, i) => (/[♯♭]/.test(word) ? <span key={i} className="word">{word.split(/([♯♭])/).filter(Boolean).map(mark)}</span> : <Fragment key={i}>{keep(word)}</Fragment>))}</>;
}
