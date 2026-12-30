import { Box, ChevronDown, CircleHelp, Hand, Maximize, Minimize, Minus, Plus, Rotate3D, Scan, Turtle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { noteOf } from '../data/notes';
import type { Performer, Snapshot } from '../model/performer';
import type { CreateStage, Stage } from '../model/stage';
import type { KeyId, Spot } from '../model/types';
import { KeyMap } from './KeyMap';
import { Sol } from './Sol';

export type ViewName = 'front' | 'left' | 'whole' | 'player' | 'thumb' | 'right' | `key-${Spot}`;
export const SPOT_NAME: Readonly<Record<Spot, string>> = { pinkyL: '새끼 키', pinkyR: '새끼 키', half: '반 구멍', oct1: '1번 키', oct2: '2번 키', gsR: '솔♯ 키', fR: '파 키' };
const VIEWS: readonly (readonly [ViewName, string])[] = [['front', '정면'], ['player', '연주자 시점'], ['left', '왼손 확대'], ['right', '오른손 확대'], ['thumb', '엄지 쪽'], ['whole', '악기 전체']];
type Status = 'loading' | 'ready' | 'failed' | 'off';

/** 3D 무대를 띄운다. 자료를 다 받을 때까지, 그리고 3D 를 켤 수 없는 기기에서는 그림을 보여 준다 */
function useHands(performer: Performer, flat: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [status, setStatus] = useState<Status>(flat ? 'off' : 'loading');
  const [free, setFree] = useState(false);
  const [progress, setProgress] = useState(0);
  const [tell, setTell] = useState(false); // 3D 를 못 켰다는 말은 잠깐만 보여 준다
  useEffect(() => {
    if (flat) { setStatus('off'); return undefined; }
    let gone = false;
    let made: Stage | null = null;
    setStatus('loading');
    (async () => {
      // 3D 엔진은 묶지 않고 public/ 의 파일을 그대로 부른다(Vite 와 Next.js 의 묶음 도구가 건드리지 않게 표시)
      const { createStage } = (await import(/* @vite-ignore */ /* webpackIgnore: true */ /* turbopackIgnore: true */ new URL('hands3d/stage.js', document.baseURI).href)) as { createStage: CreateStage };
      if (gone || !canvas.current) return;
      made = await createStage(canvas.current, { onOrbit: () => setFree(true), onProgress: (x) => { if (!gone) setProgress(x); }, onMove: performer.onMove, onHurry: performer.onHurry, onArrive: performer.onArrive });
      made.setView('front', { instant: true });
      await made.learnRest();
      if (gone) { made.dispose(); return; }
      performer.attach(made);
      setStage(made);
      setStatus('ready');
    })().catch((error: unknown) => { console.error(error); if (!gone) { setStatus('failed'); setTell(true); setTimeout(() => setTell(false), 6000); } });
    return () => { gone = true; performer.attach(null); setStage(null); made?.dispose(); };
  }, [performer, flat]);
  // 첫 화면이 나왔다고 알린다(저장소의 앱은 이때부터 나머지 파일을 받아 둔다)
  useEffect(() => { if (status !== 'loading') window.dispatchEvent(new Event('oboe:shown')); }, [status]);
  return { canvas, stage, status, progress, tell, free, setFree };
}

interface Props {
  readonly performer: Performer;
  readonly snap: Snapshot;
  readonly changed: Partial<Record<KeyId, 1 | -1>>;
  readonly view: ViewName;
  readonly onView: (view: ViewName) => void;
  readonly slow: boolean;
  readonly onHelp: () => void;
  readonly onLive: (ready: boolean) => void;
  readonly onSlow: () => void;
  readonly flat: boolean;
  /** 이어 연주에서 나란히 볼 운지들. 없으면 음 배우기 */
  readonly pair: readonly FingeringId[] | null;
  /** 퀴즈에서 보여 줄 손. secret 이면 음 이름이 드러나는 말을 감춘다 */
  readonly quiz?: { readonly id: FingeringId; readonly secret: boolean } | null;
}

export function HandsView({ performer, snap, changed, view, onView, slow, onSlow, onHelp, onLive, flat, pair, quiz = null }: Props) {
  const { canvas, stage, status, progress, tell, free, setFree } = useHands(performer, flat);
  const { heard, run } = snap;
  const id = quiz?.id ?? snap.note;
  const note = noteOf(id);
  const said = quiz?.secret ? '문제의' : `${note.say} ${note.name}`;
  const fingering = FINGERINGS[id];
  const live = status === 'ready';
  useEffect(() => onLive(live), [live, onLive]);
  const showPair = pair !== null && !(live && run === 'link');
  const [ghost, setGhost] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const reset = () => { stage?.setView(view); setFree(false); };
  useEffect(() => { stage?.setView(view); setFree(false); }, [stage, view, setFree]);
  useEffect(() => { stage?.setGhost(ghost); }, [stage, ghost]);
  useEffect(() => {
    if (!expanded) return;
    const main = scene.current?.closest('.oboe');
    const hidden = main?.querySelectorAll<HTMLElement>(':scope > :not(.view,dialog)');
    hidden?.forEach(el => { el.inert = true; });
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !document.querySelector('dialog[open]')) {
        e.stopImmediatePropagation(); e.preventDefault(); setExpanded(false);
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      hidden?.forEach(el => { el.inert = false; });
    };
  }, [expanded]);
  useEffect(() => { setExpanded(false); }, [pair, !!quiz]);
  const base = document.baseURI;
  const spots: readonly Spot[] = pair ? [] : fingering.spots;
  const guides = !pair && !quiz && (!live || !free) && view === 'front';
  const cameras = [...VIEWS, ...spots.map(s => [`key-${s}` as ViewName, quiz?.secret ? '키 확대' : SPOT_NAME[s] + ' 확대'] as const)];
  const camera = cameras.find(([id]) => id === view)?.[1] ?? '키 확대';
  return (
    <section className={`view${pair ? ' linked' : ''}${expanded ? ' expanded' : ''}`} aria-label="손 모양">
      <div ref={scene} className={`scene ${status}`} data-ready={status}>
        <canvas ref={canvas} key={flat ? 'flat' : 'live'} aria-label="오보에와 두 손의 3D 그림. 끌면 돌아가고, 두 손가락으로 키울 수 있어요." role="img" />
        {live ? null : <img className="pic" draggable="false" src={new URL(`pic/${id}.webp`, base).href} alt={quiz?.secret ? '문제의 두 손 그림' : `${said}를 잡은 두 손의 그림`} />}
        {showPair ? (
          <div className="pair">
            {pair.map((p, i) => (
              <figure key={p} className={run === 'link' && p === heard ? 'active-pose' : undefined}>
                <img src={new URL(`pic/${p}.webp`, base).href} alt={`${noteOf(p).say} ${noteOf(p).name}를 잡은 두 손의 그림`} />
                <figcaption><Sol>{FINGERINGS[p].way || (pair.some((q) => FINGERINGS[q].way) ? '기본 운지' : noteOf(p).say)}</Sol> <small><Sol>{noteOf(p).name}</Sol></small></figcaption>
                {i > 0 ? <svg className="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg> : null}
              </figure>
            ))}
          </div>
        ) : null}
        {pair && !showPair ? <p className="playing"><b><Sol>{noteOf(heard).say}</Sol></b> <Sol>{FINGERINGS[heard].way || noteOf(heard).name}</Sol></p> : null}
        {status === 'loading' ? <p className="wait" role="status"><span style={{ width: `${Math.round(progress * 100)}%` }} />3D 움직임을 불러오는 중 {Math.round(progress * 100)}%</p> : null}
        {tell ? <p className="wait">3D를 켤 수 없어 그림으로 보여 드려요</p> : null}
        {guides && (
          <div className="callouts" aria-hidden="true">
            <div className="label-left"><b>왼손</b><i /></div>
            <div className="label-right"><b>오른손</b><i /></div>
          </div>
        )}
        {live && !showPair ? <>
          <div className="view-picker">
            <Box /><span>{free ? '자유 회전' : camera}</span><ChevronDown />
            <select aria-label="보는 방향" value={free ? 'free' : view}
              onChange={e => {
                if (!e.target.matches(':focus-visible')) e.target.blur();
                if (e.target.value === view) reset(); else onView(e.target.value as ViewName);
              }}>
              {free ? <option value="free" disabled>자유 회전</option> : null}
              {!cameras.some(([id]) => id === view) ? <option value={view}>키 확대</option> : null}
              {cameras.map(([id, text]) => <option value={id} key={id}>{text}</option>)}
            </select>
          </div>
          {!pair && <div className="tools">
            <button title="손을 반투명하게 보기" aria-label="손을 반투명하게 보기" aria-pressed={ghost} onClick={() => setGhost(!ghost)}><Hand /></button>
            <button title={expanded ? '원래 크기' : '크게 보기'} aria-label={expanded ? '원래 크기' : '크게 보기'} onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize /> : <Maximize />}</button>
          </div>}
          <div className="camera-tools">
            <button aria-label="축소" title="축소" onClick={() => { stage?.zoomBy(1.25); setFree(true); }}><Minus /></button>
            <button aria-label="확대" title="확대" onClick={() => { stage?.zoomBy(0.8); setFree(true); }}><Plus /></button>
            <button aria-label="시점 초기화" title="시점 초기화" onClick={() => { if (view === 'front') reset(); else onView('front'); }}><Scan /></button>
          </div>
          {!pair && !quiz ? <div className="rotate-tip"><Rotate3D /><span>드래그하여 회전</span></div> : null}
        </> : null}
        {pair && !quiz ? <button className="pill slow" aria-pressed={slow} onClick={onSlow}><Turtle size={18} />천천히</button> : null}
        {expanded && !quiz ? <span className="expanded-name"><Sol>{said}</Sol></span> : null}
      </div>
      {pair ? null : (
        <div className="map">
          <button className="map-title" onClick={onHelp} aria-label="운지표 읽는 법">운지표<CircleHelp /></button>
          <KeyMap fingering={fingering} changed={changed} secret={quiz?.secret} label={quiz?.secret ? '문제의 운지 그림' : `${said} ${fingering.way || '기본 운지'}의 운지 그림`} />
          <div className="legend"><span><i />누름</span><span><i className="off" />뗌</span>{fingering.half && <span><i className="half" />반홀</span>}</div>
        </div>
      )}
    </section>
  );
}
