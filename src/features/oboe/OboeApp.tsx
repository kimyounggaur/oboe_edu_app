import './oboe.css';
import './studio.css';
import { ChevronLeft, ChevronRight, GraduationCap, Keyboard, ListMusic, Settings2, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { OboePlayer } from './audio/player';
import type { VoiceKind } from './audio/synth';
import { HandsView, type ViewName } from './components/HandsView';
import { Keypad } from './components/Keypad';
import { LinkPanel, lessonFor, lessonOf } from './components/LinkPanel';
import { NoteCard } from './components/NoteCard';
import { QuizPanels } from './components/QuizPanels';
import { About, Detail, Keys, Menu, PracticeList, PAGE_TITLE, Read, type Page } from './components/Pages';
import { Sheet } from './components/Sheet';
import { FINGERINGS, type FingeringId } from './data/fingerings';
import { LESSONS, type Lesson } from './data/lessons';
import { BANKS, noteOf } from './data/notes';
import { useInstall } from './hooks/useInstall';
import { useQuiz } from './hooks/useQuiz';
import { useSettings } from './hooks/useSettings';
import { changedKeys } from './model/change';
import { Performer } from './model/performer';
import { resolveShortcut } from './model/shortcuts';
import type { Bank, Spot } from './model/types';

/** installable: 홈 화면 설치와 인터넷 없이 쓰기가 되는 판(저장소의 앱). 비공개 미리보기에서는 끈다 */
export function OboeApp({ installable = false }: { readonly installable?: boolean }) {
  const [settings, change] = useSettings();
  const [performer] = useState(() => new Performer(new OboePlayer()));
  const { player } = performer;
  const sounding = useSyncExternalStore(player.subscribe, player.sounding, player.sounding);
  const snap = useSyncExternalStore(performer.subscribe, performer.snapshot, performer.snapshot);
  const [view, setView] = useState<ViewName>('front');
  const [live, setLive] = useState(false);
  const [slow, setSlow] = useState(false);
  const [klass, setKlass] = useState(false);
  const [page, setPage] = useState<Page | null>(null);
  const [lesson, setLesson] = useState<{ readonly index: number; readonly own?: Lesson } | null>(null);
  // 홈 화면의 바로 가기(?mode=quiz)로 열면 퀴즈부터
  const [quizOn, setQuizOn] = useState(() => new URLSearchParams(location.search).get('mode') === 'quiz');
  const quiz = useQuiz(performer, quizOn);
  const install = useInstall(installable);

  const mac = useMemo(() => /Mac|iPhone|iPad/.test(navigator.platform), []);

  player.tuning = settings.tuning;
  player.sound = settings.voice;
  player.muted = settings.muted;
  useEffect(() => { if (settings.muted) player.stop(); }, [player, settings.muted]);
  useEffect(() => { performer.setSlow(slow); }, [performer, slow]);
  useEffect(() => { performer.prepare(); }, [performer, snap.note, snap.bank, settings.muted, settings.voice]);

  const { note, from, bank, run } = snap;
  const changed = useMemo(() => (from && from !== note ? changedKeys(FINGERINGS[from], FINGERINGS[note]) : {}), [from, note]);
  const linked = lesson ? lesson.own ?? LESSONS[lesson.index] ?? null : null;

  // 크게 보던 중에 음이 바뀌면 새 음에서 볼 곳으로 옮긴다
  useEffect(() => {
    if (linked) return;
    setView((was) => {
      if (!was.startsWith('key-')) return was;
      const spots: readonly Spot[] = FINGERINGS[note].spots;
      return spots.some((s) => `key-${s}` === was) ? was : spots[0] ? `key-${spots[0]}` : 'front';
    });
  }, [note, linked]);

  const pick = useCallback((id: FingeringId, to: Bank) => performer.select(id, to), [performer]);
  const openBank = (to: Bank) => {
    if (to !== bank) performer.select(BANKS[to][0]!, to);
  };
  const runScale = () => {
    if (run === 'scale') performer.halt();
    else performer.runScale();
  };
  useEffect(() => {
    const stopOnHide = () => {
      if (document.hidden) { performer.halt(); player.stop(); }
    };
    document.addEventListener('visibilitychange', stopOnHide);
    return () => document.removeEventListener('visibilitychange', stopOnHide);
  }, [performer, player]);
  const openLesson = (index: number, own?: Lesson) => { performer.halt(); setPage(null); setKlass(false); setView('front'); setQuizOn(false); setLesson({ index, own }); };
  const openQuiz = () => { performer.halt(); player.stop(); setPage(null); setKlass(false); setLesson(null); setView('front'); setQuizOn(true); };
  const closeQuiz = useCallback(() => { player.stop(); quiz.setup(); setView('front'); setQuizOn(false); }, [player, quiz.setup]);
  // 퀴즈에서 틀린 음을 배우러 간다
  const learn = (id: FingeringId) => {
    closeQuiz();
    performer.show(null);
    const bank: Bank = BANKS.semi.includes(id) ? 'semi' : BANKS.low.includes(id) ? 'low' : 'high';
    performer.select(id, bank);
  };
  useEffect(() => { if (quizOn) setView('front'); }, [quizOn, quiz.state.at]);
  const closeLesson = useCallback(() => { performer.halt(); setLesson(null); setView('front'); }, [performer]);
  const runLink = () => { if (run === 'link') performer.halt(); else if (linked) performer.runLink(linked.chain, linked.id === 'three-f'); };
  const practice = () => {
    if (!from || from === note) return;
    const index = lessonFor(from, note);
    if (index >= 0) openLesson(index); else openLesson(-1, lessonOf(from, note, settings.codes));
  };

  /** 메뉴에서 소리의 결을 고르면 지금 음을 그 소리로 들려준다 */
  const listen = (voice: VoiceKind) => {
    player.sound = voice; change({ voice, muted: false }); player.muted = false;
    player.unlock();
    void player.play(FINGERINGS[note].midi, { hold: 2.4 });
  };

  // 자판 단축키. 판이 열려 있으면 판의 것(Esc)만 듣는다
  const act = useRef<(e: KeyboardEvent) => void>(() => {});
  act.current = (e) => {
    if (document.querySelector('dialog[open]')) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target?.closest('input, textarea, select, [contenteditable]')) return;
    if (quizOn) {
      if (e.code === 'Escape') { e.preventDefault(); closeQuiz(); return; }
      if (quiz.key(e)) e.preventDefault();
      return;
    }
    const what = resolveShortcut(e, bank);
    if (!what) return;
    if (what.type === 'replay' && target?.closest('button, a, summary') && target.matches(':focus-visible')) return; // 자판으로 고른 단추는 Space 로 눌리게 둔다
    e.preventDefault();
    if (what.type === 'note') { if (lesson) closeLesson(); const id = BANKS[what.bank][what.index]; if (id) performer.select(id, what.bank); return; }
    if (what.type === 'help') { setPage('keys'); return; }
    if (what.type === 'escape') { if (run) performer.halt(); else if (lesson) closeLesson(); else if (klass) setKlass(false); else if (view !== 'front') setView('front'); return; }
    if (lesson) {
      if (what.type === 'replay') runLink();
      else if ((what.type === 'prev' || what.type === 'next') && lesson.index >= 0) openLesson((lesson.index + (what.type === 'next' ? 1 : LESSONS.length - 1)) % LESSONS.length);
      return;
    }
    if (what.type === 'replay') performer.replay();
    if (what.type === 'prev') performer.step(-1);
    if (what.type === 'next') performer.step(1);
    if (what.type === 'class') setKlass((on) => !on);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => act.current(e);
    // 마우스로 누른 단추에 초점이 남으면 Space 가 그 단추를 다시 누른다. 손을 떼면 초점도 놓는다
    const release = (e: MouseEvent) => { if (e.detail > 0 && !document.querySelector('dialog[open]')) (document.activeElement as HTMLElement | null)?.blur(); };
    addEventListener('keydown', key);
    addEventListener('click', release);
    return () => { removeEventListener('keydown', key); removeEventListener('click', release); performer.halt(); player.dispose(); };
  }, [performer, player]);

  const before = performer.neighbor(-1);
  const after = performer.neighbor(1);
  const screen = quizOn ? 'quiz' : linked ? 'link' : 'learn';
  return (
    <div className="oboe" data-screen={screen} data-quiz={quizOn ? quiz.layout : undefined} data-class={klass && screen === 'learn' ? 'on' : 'off'}>
      <header className="head">
        {screen === 'learn' ? (
          <>
            <h1 className="brand"><img src="./favicon.svg" alt="" width="40" height="40" />오보에 운지법<span className="long">&nbsp;배우기</span></h1>
            {klass ? <button className="nav-btn" onClick={() => setKlass(false)}><X />수업 종료</button> : <>
              <button className="nav-btn desktop" onClick={() => setPage('practice')}><ListMusic />이어 연주</button>
              <button className="nav-btn" onClick={openQuiz}><GraduationCap />퀴즈</button>
              <button className="nav-btn desktop" onClick={() => setPage('keys')}><Keyboard />단축키</button>
            </>}
            <span className="nav-line" />
          </>
        ) : <>
          <button className="icon" aria-label="음 배우기로 돌아가기" onClick={screen === 'link' ? closeLesson : closeQuiz}><ChevronLeft /></button>
          <h1>{screen === 'quiz' ? '퀴즈' : '이어 연주'}</h1>
          {screen === 'link' ? <span className="count">{lesson && lesson.index >= 0 ? `${lesson.index + 1} / ${LESSONS.length}` : '고른 두 음'}</span> : null}
          {screen === 'quiz' && quiz.state.phase === 'ask' ? <span className="count">{quiz.state.at + 1} / {quiz.state.questions.length}<small>맞힘 {quiz.state.score}</small></span> : null}
        </>}
        <button type="button" className="icon sound" disabled={!player.supported} title={settings.muted ? '소리 켜기' : '소리 끄기'} aria-label={settings.muted ? '소리 켜기' : '소리 끄기'} aria-pressed={!settings.muted} onClick={() => change({ muted: !settings.muted })}>
          {settings.muted || !player.supported ? <VolumeX /> : <Volume2 />}
        </button>
        {screen === 'quiz' ? null : <button type="button" className="icon" aria-label="설정 및 도움말" title="설정 및 도움말" onClick={() => setPage('menu')}><Settings2 /></button>}
      </header>

      <HandsView onLive={setLive} performer={performer} snap={snap} changed={quizOn ? quiz.stage?.changed ?? {} : changed} view={view} onView={setView} slow={slow} onSlow={() => setSlow(!slow)} onHelp={() => setPage('read')} flat={settings.flat} pair={linked?.chain ?? null} quiz={quiz.stage && quizOn ? quiz.stage : null} />

      {quizOn ? (
        <QuizPanels quiz={quiz} codes={settings.codes} muted={settings.muted} onQuit={closeQuiz} onLearn={learn} />
      ) : linked && lesson ? (
        <LinkPanel lesson={linked} index={lesson.index} running={run === 'link'} live={run === 'link' && live} view={view} onView={setView} onRun={runLink} onGo={openLesson} />
      ) : (
        <>
          <NoteCard id={note} from={from} codes={settings.codes} tuning={settings.tuning}
            practice={from !== null && lessonFor(from, note) >= 0} onPractice={practice} onDetail={() => setPage('detail')}
            live={live} onReplay={live ? () => performer.replay() : () => setPage('detail')} onListen={() => { performer.halt(); listen(settings.voice); }} supported={player.supported}
            running={!!run} sounding={sounding} onStop={() => { performer.halt(); player.stop(); }}
            stepper={<nav aria-label="음 넘기기" className="arrows">
              <button disabled={!before} aria-label={before ? `이전 음, ${noteOf(before).say}` : '이전 음 없음'} onClick={() => performer.step(-1)}><ChevronLeft /></button>
              <button disabled={!after} aria-label={after ? `다음 음, ${noteOf(after).say}` : '다음 음 없음'} onClick={() => performer.step(1)}><ChevronRight /></button>
            </nav>} />
          <Keypad slow={slow} onSlow={() => setSlow(!slow)} snap={snap} mac={mac} onPick={pick} onBank={openBank} onRun={runScale} />
        </>
      )}

      {page ? (
        <Sheet key={page} title={PAGE_TITLE[page]} onClose={() => setPage(null)} onBack={page === 'about' ? () => setPage('menu') : undefined}>
          {page === 'menu' ? <Menu settings={settings} note={note} klass={klass} install={install} onSettings={change} onListen={listen} onQuiz={openQuiz} onLesson={(i) => openLesson(i)} onClass={() => { setKlass(!klass); setPage(null); }} onPage={setPage} /> : null}
          {page === 'keys' ? <Keys mac={mac} /> : null}
          {page === 'read' ? <Read /> : null}
          {page === 'practice' ? <PracticeList onLesson={openLesson} /> : null}
          {page === 'about' ? <About /> : null}
          {page === 'detail' ? <Detail id={note} onWay={(w) => { performer.select(w); setPage(null); }} /> : null}
        </Sheet>
      ) : null}
    </div>
  );
}
