import { useCallback, useEffect, useRef, useState } from 'react';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { BANKS, noteOf } from '../data/notes';
import { changedKeys } from '../model/change';
import type { Performer } from '../model/performer';
import { EMPTY, judge, knownShape, makeRound, pressOf, questionsFor, shuffle, toggle, type Press, type Question, type QuizKind, type QuizRange } from '../model/quiz';
import { resolveShortcut, type KeyLike } from '../model/shortcuts';
import type { KeyId } from '../model/types';

export interface Answer {
  readonly ok: boolean;
  /** 견주어 보여 줄 운지(눌러서 맞히는 문제에서는 다른 운지일 수 있다) */
  readonly match: FingeringId;
  readonly pick?: FingeringId;
  readonly pressed?: Press;
}

export interface QuizState {
  readonly phase: 'setup' | 'ask' | 'done';
  readonly kind: QuizKind;
  readonly range: QuizRange;
  readonly questions: readonly Question[];
  readonly at: number;
  readonly score: number;
  readonly missed: readonly FingeringId[];
  readonly press: Press;
  readonly answer: Answer | null;
}

const KEEP = 'oboe-quiz';
function first(): QuizState {
  let kind: QuizKind = 'name';
  let range: QuizRange = 'low';
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP) ?? '{}') as { kind?: string; range?: string };
    if (kept.kind === 'press' || kept.kind === 'change') kind = kept.kind;
    if (kept.range === 'high' || kept.range === 'semi' || kept.range === 'all') range = kept.range;
  } catch { /* 저장이 막힌 브라우저 */ }
  return { phase: 'setup', kind, range, questions: [], at: 0, score: 0, missed: [], press: EMPTY, answer: null };
}

const startPress = (question: Question): Press => (question.from ? pressOf(question.from) : EMPTY);

export function useQuiz(performer: Performer, on: boolean) {
  const [state, set] = useState<QuizState>(first);
  const { player } = performer;
  const question: Question | undefined = state.phase === 'ask' ? state.questions[state.at] : undefined;
  const now = useRef({ state, question });
  now.current = { state, question };

  useEffect(() => { try { localStorage.setItem(KEEP, JSON.stringify({ kind: state.kind, range: state.range })); } catch { /* 이번에만 쓴다 */ } }, [state.kind, state.range]);

  const choose = useCallback((patch: { kind?: QuizKind; range?: QuizRange }) => set((s) => ({ ...s, ...patch })), []);
  const begin = useCallback((ids?: readonly FingeringId[]) => {
    const { kind, range } = now.current.state;
    const questions = ids ? questionsFor(kind, range, shuffle(ids)) : makeRound(kind, range);
    player.unlock();
    set((s) => ({ ...s, phase: 'ask', questions, at: 0, score: 0, missed: [], answer: null, press: questions[0] ? startPress(questions[0]) : EMPTY }));
  }, [player]);
  const setup = useCallback(() => { player.stop(); set((s) => ({ ...s, phase: 'setup', answer: null })); }, [player]);

  const settle = useCallback((answer: Answer) => {
    const q = now.current.question;
    if (!q) return;
    void player.play(FINGERINGS[q.id].midi, { hold: 1.8 });
    set((s) => ({ ...s, answer, score: s.score + (answer.ok ? 1 : 0), missed: answer.ok || s.missed.includes(q.id) ? s.missed : [...s.missed, q.id] }));
    now.current.state = { ...now.current.state, answer }; // 같은 순간에 두 번 눌려도 한 번만 센다
  }, [player]);
  const pick = useCallback((id: FingeringId) => {
    const { state: s, question: q } = now.current;
    if (!q || s.answer) return;
    player.unlock();
    settle({ ok: FINGERINGS[id].pitch === FINGERINGS[q.id].pitch, match: q.id, pick: id });
  }, [player, settle]);
  const check = useCallback(() => {
    const { state: s, question: q } = now.current;
    if (!q || s.answer || s.kind === 'name') return;
    player.unlock();
    const { ok, match } = judge(s.press, q.id);
    settle({ ok, match, pressed: s.press });
  }, [player, settle]);
  const press = useCallback((key: KeyId) => set((s) => (s.answer ? s : { ...s, press: toggle(s.press, key) })), []);
  const reset = useCallback(() => set((s) => { const q = s.questions[s.at]; return s.answer || !q ? s : { ...s, press: startPress(q) }; }), []);
  const listen = useCallback(() => { const q = now.current.question; if (!q) return; player.unlock(); void player.play(FINGERINGS[q.id].midi, { hold: 1.8 }); }, [player]);
  const next = useCallback(() => {
    player.stop();
    set((s) => {
      if (s.phase !== 'ask' || !s.answer) return s;
      const q = s.questions[s.at + 1];
      return q ? { ...s, at: s.at + 1, answer: null, press: startPress(q) } : { ...s, phase: 'done', answer: null };
    });
  }, [player]);

  // 손 보고 음 맞히기에서 맞히면 잠깐 뒤에 저절로 넘어간다. 틀리면 무엇이 다른지 읽을 수 있게 기다린다
  useEffect(() => {
    if (!on || state.kind !== 'name' || !state.answer?.ok) return undefined;
    const timer = setTimeout(next, 1700);
    return () => clearTimeout(timer);
  }, [on, state.kind, state.answer, state.at, next]);

  // 무대에 보여 줄 손
  const { phase, kind, answer, at } = state;
  useEffect(() => {
    if (!on) return;
    if (!question) { performer.show(null); return; }
    if (kind === 'name') {
      if (!answer) performer.show(question.id);
      else if (!answer.ok && answer.pick) performer.show(question.id, null, Object.keys(changedKeys(FINGERINGS[answer.pick], FINGERINGS[question.id])));
      return;
    }
    if (!answer) { performer.show(question.from ?? question.id); return; } // 손은 아직 감춰져 있다
    const from = (answer.pressed && knownShape(answer.pressed)) ?? question.from ?? null;
    performer.show(answer.match, from, Object.keys(changedKeys(answer.pressed ?? EMPTY, FINGERINGS[answer.match])));
  }, [performer, on, phase, kind, at, answer, question]);
  useEffect(() => { if (!on) performer.show(null); }, [performer, on]);

  /** 무대와 운지 그림에 지금 보여 줄 것. null 이면 감춘다 */
  const stage = !question ? null
    : kind === 'name' ? { id: question.id, secret: !answer, changed: answer && !answer.ok && answer.pick ? changedKeys(FINGERINGS[answer.pick], FINGERINGS[question.id]) : {} }
    : answer ? { id: answer.match, secret: false, changed: changedKeys(answer.pressed ?? EMPTY, FINGERINGS[answer.match]) } : null;
  /** 화면 짜임: setup, name, input(누르는 중), review(누른 뒤), done */
  const layout = phase !== 'ask' ? phase : kind === 'name' ? 'name' : answer ? 'review' : 'input';

  /** 퀴즈에서 쓰는 키. 처리했으면 true */
  const key = useCallback((e: KeyLike & { readonly target: EventTarget | null }): boolean => {
    const { state: s, question: q } = now.current;
    if (e.metaKey || e.repeat || e.isComposing) return false;
    const onButton = e.target instanceof HTMLElement && e.target.closest('button, a, summary') !== null;
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (onButton || e.ctrlKey || e.altKey || e.shiftKey) return false; // 고른 단추는 그 단추가 눌리게 둔다
      if (s.phase !== 'ask') begin(); else if (s.answer) next(); else if (s.kind !== 'name') check(); else return false;
      return true;
    }
    const digit = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (digit && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      const id = q?.choices?.[Number(digit[1]) - 1];
      if (!id || s.kind !== 'name') return false;
      pick(id);
      return true;
    }
    const what = resolveShortcut(e, 'low');
    if (what?.type !== 'note' || !(e.ctrlKey || e.altKey || e.shiftKey)) return false;
    // 음 단축키는 퀴즈에서도 브라우저의 탭 넘기기를 막고, 보기 가운데 그 음이 있으면 고른다
    const named = BANKS[what.bank][what.index];
    const id = named && q?.choices?.find((c) => noteOf(c).id === noteOf(named).id);
    if (id && s.kind === 'name') pick(id);
    return true;
  }, [begin, check, next, pick]);

  return { state, question, stage, layout, key, choose, begin, setup, pick, check, press, reset, listen, next } as const;
}
export type Quiz = ReturnType<typeof useQuiz>;
