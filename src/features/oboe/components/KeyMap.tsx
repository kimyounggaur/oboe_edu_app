import { KEY_MAP_BODY, KEY_MAP_KEYS, type KeyMapState } from '../data/keyMapParts';
import type { Shape } from '../model/change';
import type { KeyId } from '../model/types';

/** 바뀐 키를 둘러싸는 고리의 자리 [가운데 x, y, 반너비, 반높이, 기운 각도] */
const RING: Readonly<Record<KeyId, readonly [number, number, number, number, number]>> = {
  lh1: [150, 150, 34, 34, 0], lh2: [150, 236, 34, 34, 0], lh3: [150, 322, 34, 34, 0],
  rh1: [150, 498, 34, 34, 0], rh2: [150, 582, 34, 34, 0], rh3: [150, 666, 34, 34, 0],
  oct1: [56, 108, 27, 36, 0], oct2: [232, 118, 27, 37, 18], gsL: [224, 350, 44, 26, -16], ebL: [193, 400, 25, 28, 0], fL: [224, 412, 21, 29, 0],
  gsR: [66, 534, 26, 35, 8], fR: [146, 624, 32, 18, 0], lowC: [82, 688, 38, 23, 12], lowCs: [113, 717, 29, 20, 0], ebR: [78, 746, 38, 23, -12],
};

/** 눌린 키에 적힌 음 이름 글자(F, C, G♯ …)와 그 바탕. 음을 맞히는 퀴즈에서는 답이 되므로 뺀다 */
const LETTERS = /(?:<rect [^>]*rx="6" fill="#fffdf7"\/>)?<path aria-label="(?:F|C|C♯|E♭|G♯)"[^>]*\/>/g;

/** 운지 그림. 확정한 운지 그림의 부품을 그대로 쓰고, 앞 음에서 바뀐 키에 주황 고리를 두른다(누름은 이은 선, 뗌은 끊은 선) */
export function KeyMap({ fingering, changed, label, secret = false }: { readonly fingering: Shape; readonly changed: Partial<Record<KeyId, 1 | -1>>; readonly label: string; readonly secret?: boolean }) {
  const on: readonly string[] = fingering.on;
  const stateOf = (key: string): KeyMapState => {
    if (key === 'lh1' && fingering.half) return 'half';
    if (on.includes(key)) return 'on';
    return key === 'oct1' && on.includes('oct2') ? 'opt' : 'off'; // 2번을 쓸 때 1번은 눌러 둔 채여도 되는 악기가 있다
  };
  const parts = KEY_MAP_KEYS.map(([key, look]) => look[stateOf(key)] ?? look.off ?? '').join('');
  return (
    <svg className="keymap" viewBox="12 0 284 780" role="img" aria-label={label}>
      <g dangerouslySetInnerHTML={{ __html: KEY_MAP_BODY + (secret ? parts.replace(LETTERS, '') : parts) }} />
      {(['lh1','lh2','lh3','rh1','rh2','rh3'] as const).map(key => {
        if (stateOf(key) === 'half') return null;
        const [x, y] = RING[key];
        return <text aria-hidden="true" key={key} x={x} y={y+10} fill={on.includes(key) ? '#fff' : '#5c6980'}
          textAnchor="middle" fontSize="28" fontWeight="700">{key[2]}</text>;
      })}
      {(Object.entries(changed) as [KeyId, 1 | -1][]).map(([key, way]) => {
        const [cx, cy, rx, ry, turn] = RING[key];
        return <ellipse key={key} cx={cx} cy={cy} rx={rx} ry={ry} transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} fill="none" stroke="#e07a00" strokeWidth="7" strokeDasharray={way === -1 ? '13 10' : undefined} />;
      })}
    </svg>
  );
}
