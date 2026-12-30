import type { Bank } from './types';

/** 자판에서 받은 키 가운데 앱이 쓰는 것만 골라낸다. 글자가 아니라 자판의 자리(code)로 읽어 한글 입력 상태나 Shift 의 영향을 받지 않는다 */
export interface KeyLike {
  readonly code: string;
  readonly key?: string;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly metaKey: boolean;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly getModifierState?: (key: string) => boolean;
}

export type ShortcutAction =
  | { readonly type: 'note'; readonly bank: Bank; readonly index: number }
  | { readonly type: 'prev' | 'next' | 'replay' | 'class' | 'help' | 'escape' };

const SIZE: Readonly<Record<Bank, number>> = { low: 8, high: 8, semi: 10 };

export function resolveShortcut(e: KeyLike, active: Bank): ShortcutAction | null {
  if (e.metaKey || e.repeat || e.isComposing || e.getModifierState?.('AltGraph')) return null;
  // 숫자패드는 실제 숫자가 입력될 때만 쓴다. 방향키와 Windows의 Alt+숫자패드 문자 입력은 그대로 둔다.
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
  if (digit !== undefined) {
    if (e.code.startsWith('Numpad') && (e.altKey || e.key !== digit)) return null;
    const place = digit === '0' ? 9 : Number(digit) - 1;
    if (e.altKey && e.shiftKey && !e.ctrlKey) return place < 5 ? { type: 'note', bank: 'semi', index: place + 5 } : null; // 높은 반음의 다른 길
    if (Number(e.ctrlKey) + Number(e.shiftKey) + Number(e.altKey) > 1) return null;
    const bank: Bank = e.ctrlKey ? 'low' : e.shiftKey ? 'high' : e.altKey ? 'semi' : active;
    return place < SIZE[bank] ? { type: 'note', bank, index: place } : null;
  }
  if (e.ctrlKey || e.altKey) return null;
  if (e.code === 'Slash' && (e.shiftKey || e.key === '?')) return { type: 'help' };
  if (e.shiftKey) return null;
  switch (e.code) {
    case 'ArrowLeft': return { type: 'prev' };
    case 'ArrowRight': return { type: 'next' };
    case 'Space': return { type: 'replay' };
    case 'KeyT': return { type: 'class' };
    case 'Escape': return { type: 'escape' };
    default: return null;
  }
}
