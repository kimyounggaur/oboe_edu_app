import { useEffect, useRef } from 'react';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { WAYS, noteOf, type Note } from '../data/notes';
import type { Quiz } from '../hooks/useQuiz';
import { changeSentence, changedKeys } from '../model/change';
import { EMPTY, KIND_HINT, KIND_NAME, RANGE_NAME, ROUND, poolOf, type QuizKind, type QuizRange } from '../model/quiz';
import { FingerDots } from './FingerDots';
import { FingerPad } from './FingerPad';
import { KeyMap } from './KeyMap';
import { Sol } from './Sol';
import { StaffNote } from './StaffNote';

const KINDS: readonly QuizKind[] = ['name', 'press', 'change'];
const RANGES: readonly QuizRange[] = ['low', 'high', 'semi', 'all'];

/** 「미예요」 「솔이에요」 「도♯이에요」: 받침이 있게 읽히는 이름 뒤에는 「이에요」 */
export const isNote = (note: Note) => `${note.say}${note.accidental || note.sol === '솔' ? '이에요' : '예요'}`;
/** 「미를」 「솔을」 「도♯을」 */
export const theNote = (note: Note) => `${note.say}${note.accidental || note.sol === '솔' ? '을' : '를'}`;

/** 새 문제가 나오면 물음으로 초점을 옮겨 화면 낭독기가 읽게 한다 */
function Question({ at, children }: { readonly at: number; readonly children: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [at]);
  return <p ref={box} className="ask" tabIndex={-1}><Sol>{children}</Sol></p>;
}

interface Props {
  readonly quiz: Quiz;
  readonly codes: boolean;
  readonly muted: boolean;
  readonly onQuit: () => void;
  readonly onLearn: (id: FingeringId) => void;
}

/** 퀴즈의 글과 단추. 손(3D)은 배우기와 같은 무대를 쓰므로 여기에 없다 */
export function QuizPanels({ quiz, codes, muted, onQuit, onLearn }: Props) {
  const { state, question } = quiz;
  const { phase, kind, range, answer, at } = state;
  const last = at + 1 >= state.questions.length;
  const nextButton = useRef<HTMLButtonElement>(null);
  // 틀렸거나 직접 눌러 맞힌 뒤에는 「다음」에 초점을 둔다
  useEffect(() => { if (answer && !(kind === 'name' && answer.ok)) nextButton.current?.focus({ preventScroll: true }); }, [answer, kind]);

  if (phase === 'setup') {
    return (
      <>
        <div className="side quiz-setup">
          <fieldset>
            <legend>퀴즈 종류</legend>
            {KINDS.map((k) => <button key={k} type="button" className="kind" aria-pressed={kind === k} onClick={() => quiz.choose({ kind: k })}><b>{KIND_NAME[k]}</b><small>{KIND_HINT[k]}</small></button>)}
          </fieldset>
          <fieldset>
            <legend>범위</legend>
            <div className="ranges">{RANGES.map((r) => <button key={r} type="button" aria-pressed={range === r} onClick={() => quiz.choose({ range: r })}><b>{RANGE_NAME[r]}</b><small>{poolOf(r).length}음</small></button>)}</div>
          </fieldset>
        </div>
        <nav className="bar quiz-bar" aria-label="퀴즈"><button type="button" className="main" onClick={() => quiz.begin()}>{ROUND}문제 시작</button></nav>
      </>
    );
  }

  if (phase === 'done') {
    const { score, missed, questions } = state;
    const total = questions.length;
    return (
      <>
        <div className="side quiz-done">
          <p className="score"><b>{score}</b> / {total}</p>
          <Question at={-1}>{score === total ? '모두 맞혔어요!' : score >= total * 0.7 ? '잘했어요!' : '조금만 더 연습해 봐요'}</Question>
          {missed.length > 0 ? (
            <>
              <h2>헷갈린 음</h2>
              <ul className="list">
                {missed.map((id) => <li key={id}><button type="button" onClick={() => onLearn(id)}><span><b><Sol>{noteOf(id).say}</Sol> <small><Sol>{noteOf(id).name}</Sol></small></b><small>눌러서 손 모양 다시 보기</small></span><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg></button></li>)}
              </ul>
            </>
          ) : null}
        </div>
        <nav className={`bar quiz-bar${missed.length > 0 ? ' three' : ''}`} aria-label="퀴즈">
          <button type="button" onClick={quiz.setup}>퀴즈 고르기</button>
          {missed.length > 0 ? <button type="button" onClick={() => quiz.begin(missed)}>틀린 것만 다시</button> : null}
          <button type="button" className="main" onClick={() => quiz.begin()}>다시 풀기</button>
        </nav>
      </>
    );
  }

  if (!question) return null;
  const note = noteOf(question.id);
  const from = question.from ? noteOf(question.from) : null;
  const next = (
    <button ref={nextButton} type="button" className="main" disabled={!answer} onClick={quiz.next}>{last ? '결과 보기' : '다음 문제'}</button>
  );

  if (kind === 'name') {
    const picked = answer?.pick ? noteOf(answer.pick) : null;
    return (
      <>
        <div className="side quiz-name">
          <Question at={at}>이 손 모양은 어떤 음일까요?</Question>
          <div className="choices" role="group" aria-label="보기">
            {(question.choices ?? []).map((c, i) => {
              const option = noteOf(c);
              const result = !answer ? undefined : option.id === note.id ? 'right' : c === answer.pick ? 'wrong' : 'other';
              return (
                <button key={c} type="button" data-result={result} disabled={!!answer} onClick={() => quiz.pick(c)}>
                  <kbd aria-hidden="true">{i + 1}</kbd><b><Sol>{option.say}</Sol></b><small><Sol>{option.name}</Sol></small>
                  {result === 'right' ? <svg className="line mark" aria-label="정답" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg> : null}
                  {result === 'wrong' ? <svg className="line mark" aria-label="오답" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg> : null}
                </button>
              );
            })}
          </div>
          <p className="verdict" role="status" data-ok={answer ? answer.ok : undefined}>
            {!answer ? null : answer.ok ? <Sol>{`맞았어요! ${isNote(note)}.`}</Sol> : <Sol>{`정답은 ${isNote(note)}. ${picked ? `${picked.say}에서 ${changeSentence(FINGERINGS[picked.id], FINGERINGS[question.id], codes)}.` : ''}`}</Sol>}
          </p>
        </div>
        <nav className="bar quiz-bar" aria-label="퀴즈">{next}</nav>
      </>
    );
  }

  if (!answer) {
    const staff = from ? [from, note] : [note];
    return (
      <>
        <div className="lead quiz-prompt">
          <div>
            <Question at={at}>{from ? `${theNote(from)} 잡고 있어요. 바꿔 보세요` : '이 음의 손 모양을 눌러 보세요'}</Question>
            <h2>
              {from ? <svg className="line" aria-label="다음 음" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg> : null}
              <Sol>{note.say}</Sol> <small><Sol>{note.name}</Sol></small>
            </h2>
          </div>
          <StaffNote notes={staff} label={from ? `오선에서 ${from.say}와 ${note.say}의 자리` : `오선에서 ${note.say}의 자리`} />
          <button type="button" className="listen" onClick={quiz.listen} disabled={muted} aria-label={`${theNote(note)} 소리로 듣기`}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" /></svg>듣기</button>
        </div>
        <div className="side quiz-input">
          <div className="now"><KeyMap fingering={state.press} changed={{}} label="지금 누른 모양" /><span>지금 모양</span></div>
          <FingerPad press={state.press} onPress={quiz.press} />
        </div>
        <nav className="bar quiz-bar" aria-label="퀴즈">
          <button type="button" onClick={quiz.reset}>{from ? '처음 모양' : '모두 떼기'}</button>
          <button type="button" className="main" onClick={quiz.check}>확인</button>
        </nav>
      </>
    );
  }

  const target = FINGERINGS[answer.match];
  const pressed = answer.pressed ?? EMPTY;
  const way = target.way;
  const other = WAYS[answer.match];
  const lines = other?.lines ?? note.lines;
  const draft = other ? other.draft : note.draft;
  return (
    <>
      <div className="side quiz-review">
        <p className="verdict" role="status" data-ok={answer.ok}><Sol>{answer.ok ? (way ? `맞았어요! ${way} 운지예요.` : `맞았어요! ${isNote(note)}.`) : `아쉬워요. ${theNote(note)} 다시 봐요.`}</Sol></p>
        <FingerDots fingering={target} changed={changedKeys(pressed, target)} />
        {answer.ok
          ? from ? <p className="how"><b><Sol>{`${from.say}에서`}</Sol></b> <Sol>{changeSentence(FINGERINGS[from.id], target, codes)}</Sol></p> : <p className="how"><Sol>{lines.join(' ')}</Sol> {draft ? <small className="draft">초안</small> : null}</p>
          : <p className="how"><b>고칠 곳</b> <Sol>{changeSentence(pressed, target, codes)}</Sol></p>}
      </div>
      <nav className="bar quiz-bar" aria-label="퀴즈"><button type="button" onClick={onQuit}>그만하기</button>{next}</nav>
    </>
  );
}
