import { useEffect, useState } from 'react';
import type { Tuning } from '../audio/player';
import type { VoiceKind } from '../audio/synth';
import type { Install } from '../hooks/useInstall';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { LESSONS } from '../data/lessons';
import { OCTAVE_TEXT, WAYS, noteOf, octaveKey } from '../data/notes';
import type { Settings } from '../hooks/useSettings';
import { Sol } from './Sol';
import { StaffNote } from './StaffNote';

export type Page = 'menu' | 'keys' | 'read' | 'practice' | 'about' | 'detail';
export const PAGE_TITLE: Readonly<Record<Page, string>> = { menu: '설정 및 도움말', keys: '단축키 안내', read: '운지 읽는 법', practice: '이어 연주', about: '이 앱에 쓴 자료', detail: '음 설명' };

const Toggle = ({ on, text, note, onChange }: { readonly on: boolean; readonly text: string; readonly note?: string; readonly onChange: (on: boolean) => void }) => (
  <button type="button" className="row" role="switch" aria-checked={on} onClick={() => onChange(!on)}><span>{text}{note ? <small>{note}</small> : null}</span><i aria-hidden="true" /></button>
);

const VOICES: readonly (readonly [VoiceKind, string, string])[] = [['vib', '떨림 있는 소리', '연주자가 불듯이 살짝 떨려요'], ['sus', '곧은 소리', '떨림 없이 곧게 뻗어요'], ['old', '기본 합성음', '일정한 음색으로 음높이를 비교해요']];

interface MenuProps {
  readonly settings: Settings;
  readonly note: FingeringId;
  readonly klass: boolean;
  readonly install: Install;
  readonly onSettings: (patch: Partial<Settings>) => void;
  readonly onListen: (voice: VoiceKind) => void;
  readonly onQuiz: () => void;
  readonly onLesson: (index: number) => void;
  readonly onClass: () => void;
  readonly onPage: (page: Page) => void;
}

export function Menu({ settings, note, klass, install, onSettings, onListen, onQuiz, onLesson, onClass, onPage }: MenuProps) {
  return (
    <>
      <button type="button" className="row quiz-row" onClick={onQuiz}><span>퀴즈 풀기<small>손 보고 음 맞히기, 손가락 직접 눌러 보기</small></span><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg></button>
      <h3>소리</h3>
      <p className="hint">누르면 지금 음(<Sol>{noteOf(note).say}</Sol>)이 그 소리로 나요. 마음에 드는 쪽을 골라 두세요.</p>
      <div className="choice">
        {VOICES.map(([voice, name, text]) => (
          <button key={voice} type="button" className={voice === 'old' ? 'wide' : undefined} aria-pressed={settings.voice === voice} onClick={() => onListen(voice)}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" /></svg><b>{name}</b><small>{text}</small>
          </button>
        ))}
      </div>
      <div className="row"><span>라의 높이</span><div className="pick" role="group" aria-label="라의 높이">{([440, 442] as readonly Tuning[]).map((hz) => <button key={hz} type="button" aria-pressed={settings.tuning === hz} onClick={() => onSettings({ tuning: hz })}>{hz}Hz</button>)}</div></div>
      <p className="hint">소리가 안 들리면 휴대전화의 무음 모드와 소리 크기를 확인해 주세요.</p>
      <h3>이어 연주</h3>
      <PracticeList onLesson={onLesson} />
      <h3>보기</h3>
      <Toggle on={klass} text="수업 모드" note="손과 음 이름을 크게 보여 줘요" onChange={onClass} />
      <Toggle on={settings.codes} text="손가락 번호 함께 적기" note="오른손 약지(R3)처럼 교재의 번호를 적어요" onChange={(codes) => onSettings({ codes })} />
      <Toggle on={settings.flat} text="3D 대신 그림으로 보기" note="화면이 느린 기기에서 켜 보세요" onChange={(flat) => onSettings({ flat })} />
      {install.on ? (
        <>
          <h3>앱처럼 쓰기</h3>
          <p className="hint">{install.offline ? '받기를 마쳤어요. 이제 인터넷이 없어도 열려요.' : '처음 한 번은 인터넷이 있는 곳에서 잠시 열어 두세요. 다 받으면 인터넷 없이도 열려요.'}</p>
          {install.installed ? null : install.ready ? <button type="button" className="row" onClick={install.ask}><span>홈 화면에 추가<small>아이콘을 눌러 바로 열 수 있어요</small></span></button>
            : <p className="hint">{install.ios ? '홈 화면에 두려면 사파리에서 공유 단추(네모에서 위로 향한 화살표)를 누르고 「홈 화면에 추가」를 고르세요.' : '홈 화면에 두려면 브라우저 메뉴(⋮)에서 「홈 화면에 추가」나 「앱 설치」를 고르세요.'}</p>}
        </>
      ) : null}
      <h3>안내</h3>
      <ul className="list plain">{(['read', 'keys', 'about'] as const).map((page) => <li key={page}><button type="button" onClick={() => onPage(page)}><span><b>{PAGE_TITLE[page]}</b></span></button></li>)}</ul>
    </>
  );
}

export function Keys({ mac }: { readonly mac: boolean }) {
  const [ctrl, alt] = mac ? ['Control', 'Option'] : ['Ctrl', 'Alt'];
  const rows: readonly (readonly [readonly string[], string])[] = [
    [[ctrl, '1~8'], '낮은 계이름 (도 C4 ~ 높은 도 C5)'], [['Shift', '1~8'], '높은 계이름 (도 C5 ~ 도 C6)'], [[alt, '1~5'], '낮은 반음 (도♯ 미♭ 파♯ 솔♯ 시♭)'], [[alt, '6~9, 0'], '높은 반음 (도♯ 미♭ 파♯ 솔♯ 시♭)'],
    [['1~8'], '지금 보이는 묶음의 음 (반음은 1~9, 0)'], [['←', '→'], '이전 음, 다음 음'], [['Space'], '다시 보기·듣기'], [['T'], '수업 모드'], [['?'], '이 안내'], [['Esc'], '닫기'],
    [['1~4'], '퀴즈에서 보기 고르기'], [['Enter'], '퀴즈에서 확인, 다음 문제'],
  ];
  return (
    <>
      <p className="hint">PC나 교실 화면에서 자판으로 음을 골라요. 숫자는 글자판 윗줄의 숫자예요.</p>
      <table className="keys"><tbody>{rows.map(([keys, text]) => <tr key={text}><th scope="row">{keys.map((k, i) => <span key={k}>{i > 0 && k !== '→' ? ' + ' : ' '}<kbd>{k}</kbd></span>)}</th><td><Sol>{text}</Sol></td></tr>)}</tbody></table>
      <p className="hint">브라우저가 Ctrl+숫자로 탭을 바꾸거나 기기가 단축키를 먼저 실행하면, 음역을 선택한 뒤 <b>숫자만</b> 눌러도 돼요. 한글 자판의 오른쪽 Alt는 한/영 키일 수 있으니 왼쪽 Alt를 쓰세요.</p>
    </>
  );
}

export function Read() {
  return (
    <>
      <p>정면에서는 연주자의 왼손이 화면 오른쪽 위에, 오른손이 왼쪽 아래에 보여요. 정면 메뉴에서 <b>연주자 시점</b>을 선택하면 악기를 내려다보는 방향으로 볼 수 있어요.</p>
      <ul className="marks">
        <li><i className="dot on">1</i><span><b>색이 찬 원</b> 눌러요. 1·2·3은 검지·중지·약지예요.</span></li>
        <li><i className="dot off">2</i><span><b>빈 원</b> 놓아요.</span></li>
        <li><i className="dot half">1</i><span><b>반만 찬 원</b> 반 구멍(하프홀)이에요. 키는 누른 채 작은 구멍만 열어요. 검지를 통째로 떼거나 정확히 절반만 여는 뜻이 아니에요.</span></li>
        <li><i className="dot on new">3</i><span><b>주황 고리</b> 앞 음에서 바뀐 곳이에요. 3D에서는 그 키가 잠깐 주황색이 돼요.</span></li>
      </ul>
      <p>1번 옥타브 키는 왼손 엄지로, 2번 옥타브 키는 왼손 검지 옆면으로 눌러요.</p>
      <p>운지표에 옅은 점선으로 나오는 1번 옥타브 키는 2번 키를 누를 때 악기에 따라 함께 누를 수 있어요.</p>
      <p>파 키(F 레버)는 오른손 약지로 따로 눌러요. 도, <Sol>도♯, 미♭</Sol> 키는 오른손 새끼로 눌러요.</p>
      <h3>동작 따라 하기</h3>
      <p>아래에서 음을 고른 뒤 손가락이 닿는 위치를 확인하세요. 손 모양 버튼을 누르면 손이 반투명해져서 아래의 키가 보여요. 두 손가락을 벌리면 확대돼요.</p>
      <p>거북이 버튼을 켜고 ‘동작 다시 보기’를 눌러 앞 음에서 바뀌는 손가락을 따라 해 보세요. 재생 버튼을 누르면 선택한 음역을 차례로 연주해요.</p>
      <p>주 키 여섯 개만 보지 말고 옥타브 키, 파 키, 새끼 키를 함께 확인하세요. 키의 모양과 자리는 악기마다 조금씩 달라요. 세미 오토매틱 오보에를 기준으로 했어요.</p>
    </>
  );
}

export function PracticeList({ onLesson }: { readonly onLesson: (index: number) => void }) {
  return <ul className="list">{LESSONS.map((lesson, i) => <li key={lesson.id}><button type="button" onClick={() => onLesson(i)}><i>{i + 1}</i><span><b><Sol>{lesson.title}</Sol></b><small>{lesson.lead}</small></span></button></li>)}</ul>;
}

export function Detail({ id, onWay }: { readonly id: FingeringId; readonly onWay: (id: FingeringId) => void }) {
  const note = noteOf(id);
  return (
    <>
      <div className="big"><b><Sol>{note.sol}</Sol></b><span><Sol>{note.other ? `${note.name} · ${note.other}` : note.name}</Sol><small>{OCTAVE_TEXT[octaveKey(id)]}</small></span><StaffNote notes={[note]} label={`오선에서 ${note.say}의 자리`} /></div>
      {note.lines.map((line) => <p key={line}><Sol>{line}</Sol></p>)}
      {note.ways.length > 1 ? (
        <>
          <h3>운지 고르기</h3>
          <ul className="list">
            {note.ways.map((w) => <li key={w}><button type="button" aria-pressed={w === id} onClick={() => onWay(w)}><span><b><Sol>{FINGERINGS[w].way || '기본 운지'}</Sol></b>{(WAYS[w]?.lines ?? [note.id[0] === 'F' && note.id.length === 2 ? '미와 파를 이을 때 쓰는 기본형이에요.' : '먼저 익히는 운지예요.']).map((t) => <small key={t}><Sol>{t}</Sol></small>)}</span></button></li>)}
          </ul>
        </>
      ) : null}
    </>
  );
}

export function About() {
  const [text, setText] = useState('');
  useEffect(() => { fetch(new URL('LICENSES.txt', document.baseURI)).then((r) => (r.ok ? r.text() : '')).then(setText).catch(() => {}); }, []);
  return (
    <>
      <p>운지는 야마하 오보에 사용설명서를 기준으로 하고 다른 두 자료와 맞춰 본 확인표를 따라요. 손 모양은 오보에 선생님의 확인을 받기 전이에요.</p>
      <p>소리는 계산해서 만들어요. 실제 오보에 녹음(Versilian Studios의 VSCO 2 Community Edition, CC0)에서 배음 하나하나가 시간에 따라 변하는 모습을 재어 그대로 되살려요. 녹음 자체는 들어 있지 않아요.</p>
      <p>악보 기호는 Steinberg의 Bravura 글꼴(SIL Open Font License 1.1)에서 가져왔어요.</p>
      {text ? <details><summary>쓴 공개 자료의 이용 조건 모두 보기</summary><pre>{text}</pre></details> : null}
    </>
  );
}
