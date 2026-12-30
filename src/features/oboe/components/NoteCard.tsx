import type { ReactNode } from 'react';
import { AudioLines, BookOpen, ChevronRight, Hand, Lightbulb, Music2, RotateCcw, Square } from 'lucide-react';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { WAYS, noteOf } from '../data/notes';
import { KEY, type Shape, fingerName } from '../model/change';
import { ChangeLine } from './ChangeLine';
import { Sol } from './Sol';
import { StaffNote } from './StaffNote';

export const sayOf = (id: FingeringId) => `${noteOf(id).say}${FINGERINGS[id].way ? `(${FINGERINGS[id].way})` : ''}`;

interface Props {
  readonly id: FingeringId;
  readonly from: FingeringId | null;
  readonly tuning: number;
  readonly codes: boolean;
  readonly practice: boolean;
  readonly running: boolean;
  readonly sounding: boolean;
  readonly supported: boolean;
  readonly live: boolean;
  readonly onPractice: () => void;
  readonly onDetail: () => void;
  readonly onReplay: () => void;
  readonly onListen: () => void;
  readonly onStop: () => void;
  readonly stepper: ReactNode;
}

function guide(f: Shape, hand: 'L' | 'R', codes: boolean) {
  const keys = f.on.filter(k => KEY[k].finger.startsWith(hand))
    .sort((a, b) => KEY[a].finger.localeCompare(KEY[b].finger) || Number(!!KEY[a].label) - Number(!!KEY[b].label));
  const names = keys.map(k => {
    const {finger, label} = KEY[k];
    const name = fingerName(finger, codes).split(' ')[1];
    if (k === 'lh1' && f.half) return name + '(반홀)';
    if (k === 'lh1' && f.on.includes('oct2')) return name + '(옆면으로 2번 옥타브 키)';
    if (k === 'oct2') return '';
    return label ? name + '(' + label + ')' : name;
  });
  return names.length ? names.filter(Boolean).join(' · ') : '모두 떼기';
}

export function NoteCard({ id, from, codes, practice, onPractice, onDetail, tuning, stepper, running, sounding, supported, live, onReplay, onListen, onStop }: Props) {
  const note = noteOf(id);
  const fingering = FINGERINGS[id];
  const way = WAYS[id];
  const frequency = tuning * Math.pow(2, (fingering.midi - 69) / 12);
  return (
    <section className="current" aria-label="지금 배울 음">
      <div className="pitch">
        <div className="section-head">
          <h2><Music2 />지금 배울 음</h2>
          {stepper}
        </div>
        <div className="pitch-data">
          <div aria-live="polite" aria-atomic="true">
            <div className="pitch-name"><strong><Sol>{note.sol}</Sol></strong><b><Sol>{note.name}</Sol></b></div>
            <div className="frequency"><Sol>{note.id === 'C4' ? '가온 도' : note.other ? note.other : note.say}</Sol><span>·</span>{frequency.toFixed(2)} Hz</div>
          </div>
          <StaffNote notes={[note]} label={`오선에서 ${note.say}의 자리`} wide />
        </div>
        <div className="actions">
          <button disabled={!running && !supported} className="play-note" onClick={running || sounding ? onStop : onListen}>
            {running || sounding ? <><Square size={16} fill="currentColor" />{running ? '연주 정지' : '소리 정지'}</> : !supported ? '소리 미지원' : <><AudioLines />소리 듣기</>}
          </button>
          <button className="replay" onClick={onReplay}>{live ? <><RotateCcw />동작 다시 보기</> : <><BookOpen />음 설명</>}</button>
        </div>
      </div>
      <div className="guide">
        <div className="section-head">
          <h2><Hand />운지 방법</h2>
          <button className="details" onClick={onDetail}>{note.ways.length > 1 ? '다른 운지' : '자세히'}<ChevronRight /></button>
        </div>
        <div className="guide-lines">
          <div><b>왼손</b><span><Sol>{guide(fingering, 'L', codes)}</Sol></span></div>
          <div><b>오른손</b><span><Sol>{guide(fingering, 'R', codes)}</Sol></span></div>
        </div>
        {from && from !== id
          ? <ChangeLine from={from} to={id} codes={codes} practice={practice} onPractice={onPractice} />
          : <div className="tip-box"><Lightbulb /><p><Sol>{(way?.lines ?? note.lines)[1] ?? note.lines[0]}</Sol></p></div>}
      </div>
    </section>
  );
}
