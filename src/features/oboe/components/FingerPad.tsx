import { KEY, fingerName } from '../model/change';
import type { Press } from '../model/quiz';
import type { KeyId } from '../model/types';
import { Sol } from './Sol';

const HANDS: readonly { readonly hand: string; readonly fingers: readonly KeyId[]; readonly more: readonly (readonly [string, readonly (readonly [KeyId, string])[]])[] }[] = [
  { hand: '왼손', fingers: ['lh1', 'lh2', 'lh3'], more: [['새끼', [['gsL', '솔♯'], ['ebL', '미♭'], ['fL', '파']]], ['옥타브', [['oct1', '1번'], ['oct2', '2번']]]] },
  { hand: '오른손', fingers: ['rh1', 'rh2', 'rh3'], more: [['옆 키', [['fR', '파'], ['gsR', '솔♯']]], ['새끼', [['lowC', '도'], ['lowCs', '도♯'], ['ebR', '미♭']]]] },
];
const WHERE: Partial<Record<KeyId, string>> = { oct1: '왼손 엄지', oct2: '왼손 검지 옆면', fR: '오른손 약지', gsR: '오른손 검지 옆면' };
const NAME = ['검지', '중지', '약지'];

/** 퀴즈에서 키를 직접 누르는 판. 손가락 단추 셋과 따로 누르는 키. 왼손 검지는 누를 때마다 뗌 → 누름 → 반 구멍 */
export function FingerPad({ press, onPress }: { readonly press: Press; readonly onPress: (key: KeyId) => void }) {
  const has = (k: KeyId) => press.on.includes(k);
  return (
    <div className="pad-hands">
      {HANDS.map(({ hand, fingers, more }) => (
        <div key={hand} className="pad-hand" role="group" aria-label={hand}>
          <div className="fingers">
            <b>{hand}</b>
            {fingers.map((k, i) => {
              const state = !has(k) ? 'off' : k === 'lh1' && press.half ? 'half' : 'on';
              const said = state === 'off' ? '뗌' : state === 'half' ? '반 구멍' : '누름';
              return (
                <button key={k} type="button" className={`finger ${state}`} aria-pressed={state !== 'off'} aria-label={`${fingerName(KEY[k].finger)} ${said}`} onClick={() => onPress(k)}>
                  <i className={`dot ${state}`}>{i + 1}</i>
                  <span>{state === 'half' ? '반 구멍' : NAME[i]}</span>
                </button>
              );
            })}
          </div>
          {more.map(([label, keys]) => (
            <div key={label} className="chips">
              <em>{label}</em>
              {keys.map(([k, text]) => <button key={k} type="button" className="chip" aria-pressed={has(k)} aria-label={`${WHERE[k] ?? fingerName(KEY[k].finger)} ${KEY[k].label}`} onClick={() => onPress(k)}><Sol>{text}</Sol></button>)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
