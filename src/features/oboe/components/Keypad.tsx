import { Play, Square, Turtle } from 'lucide-react';
import type { FingeringId } from '../data/fingerings';
import { BANKS, BANK_KEY, BANK_NAME, noteOf } from '../data/notes';
import type { Snapshot } from '../model/performer';
import type { Bank } from '../model/types';
import { Sol } from './Sol';

const ALL: readonly Bank[] = ['low', 'high', 'semi'];
interface Props {
  readonly snap: Snapshot;
  readonly mac: boolean;
  readonly slow: boolean;
  readonly onSlow: () => void;
  readonly onPick: (id: FingeringId, bank: Bank) => void;
  readonly onBank: (bank: Bank) => void;
  readonly onRun: () => void;
}

export function Keypad({ snap, mac, slow, onSlow, onPick, onBank, onRun }: Props) {
  const { bank, run, note } = snap;
  const running = run === 'scale';
  return (
    <section className="keypad" aria-label="음 선택">
      <div className="bank-row">
        <div className="tabs" role="group" aria-label="음역">
          {ALL.map((key) => (
            <button key={key} type="button" aria-pressed={bank === key} onClick={() => onBank(key)}>
              {BANK_NAME[key]}<kbd>{mac ? { low: 'Control', high: 'Shift', semi: 'Option' }[key] : BANK_KEY[key]} + {key === 'semi' ? '1~9, 0' : '1~8'}</kbd>
            </button>
          ))}
        </div>
        <button className="speed" title="느리게 보기" type="button" aria-pressed={slow} onClick={onSlow} aria-label="느리게 보기"><Turtle /><span>느리게</span><i /></button>
        <button type="button" className="run" title={running ? '연주 정지' : '음계 연주'} aria-pressed={running} aria-label={running ? '음계 연주 정지' : '음계 연주'} onClick={onRun}>
          {running ? <Square fill="currentColor" /> : <Play fill="currentColor" />}<span>{running ? '연주 정지' : '음계 연주'}</span>
        </button>
      </div>
      <div className={`pads ${bank}`} role="group" aria-label={BANK_NAME[bank]}>
        {BANKS[bank].map((id, i) => {
          const n = noteOf(id);
          const number = (i + 1) % 10;
          return <button key={id} className="pad" aria-pressed={id === noteOf(note).id} aria-label={`${n.say} ${n.name}`}
            aria-keyshortcuts={`${bank === 'low' ? 'Control' : BANK_KEY[bank]}+${number} ${number}`} onClick={() => onPick(id, bank)}>
            <kbd aria-hidden="true">{number}</kbd><b><Sol>{n.sol}</Sol></b><small><Sol>{n.name}</Sol></small>
          </button>;
        })}
      </div>
    </section>
  );
}
