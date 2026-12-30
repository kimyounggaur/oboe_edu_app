import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { LESSONS, type Lesson } from '../data/lessons';
import { noteOf } from '../data/notes';
import { changeSentence, changeSteps, changesBetween } from '../model/change';
import type { Spot } from '../model/types';
import type { ViewName } from './HandsView';
import { sayOf } from './NoteCard';
import { Sol } from './Sol';
import { StaffNote } from './StaffNote';

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];

/** 직접 고른 두 음의 연습. 말은 두 운지의 차이에서 뽑는다 */
export function lessonOf(a: FingeringId, b: FingeringId, codes: boolean): Lesson {
  const n = changesBetween(FINGERINGS[a], FINGERINGS[b]).length;
  return {
    id: 'own', chain: [a, b], title: `${sayOf(a)} → ${sayOf(b)}`, lead: n > 1 ? `${COUNT[n] ?? n} 곳을 한 번에 바꿔요` : '한 곳만 바꿔요',
    steps: changeSteps(FINGERINGS[a], FINGERINGS[b], codes),
    tip: '손가락이 따로 도착하면 다른 음이 잠깐 섞일 수 있어요. 느린 속도에서 두 음을 이어 보세요.',
    back: `돌아올 때: ${changeSentence(FINGERINGS[b], FINGERINGS[a], codes)}`,
  };
}
/** 두 음이 다섯 연습 가운데 하나인지 */
export const lessonFor = (a: FingeringId, b: FingeringId) => LESSONS.findIndex(({ chain }) => chain.some((x, i) => (x === a && chain[i + 1] === b) || (x === b && chain[i + 1] === a)));

interface Props {
  readonly lesson: Lesson;
  /** 다섯 연습 가운데 몇 번째인지. 직접 고른 두 음이면 -1 */
  readonly index: number;
  readonly running: boolean;
  readonly live: boolean;
  readonly view: ViewName;
  readonly onView: (view: ViewName) => void;
  readonly onRun: () => void;
  readonly onGo: (index: number) => void;
}

const SPOT_OF: Partial<Record<Spot, FingeringId>> = { half: 'D5', oct1: 'E5', oct2: 'A5', fR: 'F4', pinkyL: 'F4_alt1', pinkyR: 'C4', gsR: 'Gs4_alt1' };
/** 연습에 나오는 운지 가운데 그 자리가 보이는 그림을 고른다 */
function picture(lesson: Lesson, spot: Spot): string {
  const id = lesson.chain.find((c) => (FINGERINGS[c].spots as readonly Spot[]).includes(spot)) ?? SPOT_OF[spot] ?? 'D5';
  return new URL(`zoom/${id}-${spot}.webp`, document.baseURI).href;
}

export function LinkPanel({ lesson, index, running, live, view, onView, onRun, onGo }: Props) {
  const before = LESSONS[(index + LESSONS.length - 1) % LESSONS.length];
  const after = LESSONS[(index + 1) % LESSONS.length];
  const own = index < 0;
  return (
    <>
      <section className="lead">
        <div><h2><Sol>{lesson.title}</Sol></h2><p>{lesson.lead}</p></div>
        <StaffNote notes={lesson.chain.map(noteOf).filter((n, i, all) => all.indexOf(n) === i)} label={`오선에 적은 ${lesson.title}`} />
      </section>
      <section className="steps" aria-label="바꾸는 곳">
        <ol>
          {lesson.steps.map(({ who, what, spot }, i) => (
            <li key={who + what}>
              <i>{i + 1}</i>
              <p><b><Sol>{who}</Sol></b> <Sol>{what}</Sol></p>
              {spot ? <button type="button" disabled={!live} aria-pressed={view === `key-${spot}`} aria-label={`${who} 크게 보기`} onClick={() => onView(view === `key-${spot}` ? 'front' : `key-${spot}`)}><img src={picture(lesson, spot)} alt="" /></button> : null}
            </li>
          ))}
        </ol>
        {lesson.tip ? <p className="tip"><Sol>{lesson.tip}</Sol></p> : null}
        {lesson.back ? <p className="back"><Sol>{lesson.back}</Sol></p> : null}
      </section>
      <nav className="bar link" aria-label="이어 연주">
        <button type="button" className="main" onClick={onRun}>
          <svg aria-hidden="true" viewBox="0 0 24 24">{running ? <path d="M6.5 5.5h11v13h-11z" /> : <path d="M7 4.5v15l12.5-7.5z" />}</svg>
          {running ? '멈추기' : '되풀이해서 보기'}
        </button>
        {before && after ? (
          <div>
            <button type="button" onClick={() => onGo(own ? 0 : (index + LESSONS.length - 1) % LESSONS.length)}>{own ? '연습 다섯 가지 보기' : <><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg><span><Sol>{before.title}</Sol></span></>}</button>
            {own ? null : <button type="button" onClick={() => onGo((index + 1) % LESSONS.length)}><span><Sol>{after.title}</Sol></span><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg></button>}
          </div>
        ) : null}
      </nav>
    </>
  );
}
