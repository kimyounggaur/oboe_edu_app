import { Sol } from './Sol';
import { KEY, fingerName } from '../model/change';
import type { KeyId } from '../model/types';
import type { Shape } from '../model/change';

const ROW: readonly (readonly [string, readonly KeyId[]])[] = [['왼손', ['lh1', 'lh2', 'lh3']], ['오른손', ['rh1', 'rh2', 'rh3']]];

/** 누르는 곳 한 줄: 색이 찬 원은 누름, 빈 원은 놓음, 반만 찬 원은 반 구멍(하프홀). 교재의 약속과 같다. 새끼 키처럼 따로 누르는 키는 그 키를 누르는 손 옆에 적는다 */
export function FingerDots({ fingering, changed }: { readonly fingering: Shape; readonly changed: Partial<Record<KeyId, 1 | -1>> }) {
  const { on, half } = fingering;
  const extra = on.filter((k) => KEY[k].label && k !== 'oct1' && k !== 'oct2');
  const by = (hand: string) => extra.filter((k) => fingerName(KEY[k].finger).startsWith(hand));
  const spoken = ROW.map(([hand, keys]) => [`${hand} ${keys.filter((k) => on.includes(k)).map((k) => (k === 'lh1' && half ? '1(반 구멍)' : k[2])).join('·') || '모두 놓음'}`, ...by(hand).map((k) => `${fingerName(KEY[k].finger)} ${KEY[k].label}`)].join(', ')).join(', ');
  return (
    <div className="dots" role="img" aria-label={`누르는 곳: ${spoken}`}>
      {ROW.map(([hand, keys]) => (
        <span key={hand} className="hand">
          <b>{hand}</b>
          {keys.map((k, i) => <i key={k} className={`dot ${on.includes(k) ? (k === 'lh1' && half ? 'half' : 'on') : 'off'}${changed[k] ? ' new' : ''}`}>{i + 1}</i>)}
          {by(hand).map((k) => <span key={k} className={`extra${changed[k] ? ' new' : ''}`}><Sol>{KEY[k].label ?? ''}</Sol></span>)}
        </span>
      ))}
    </div>
  );
}
