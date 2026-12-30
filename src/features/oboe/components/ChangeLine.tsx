import { useLayoutEffect, useRef } from 'react';
import { FINGERINGS, type FingeringId } from '../data/fingerings';
import { noteOf } from '../data/notes';
import { changeBrief, changeSentence, changesBetween } from '../model/change';
import { Sol } from './Sol';

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const LEVELS = 6; // 0 긴 말 큰 글자, 1 긴 말, 2 짧은 말, 3 짧은 말 작은 글자, 4 그보다 작게, 5 몇 곳인지만. 모습은 oboe.css 의 data-level

interface Props {
  readonly from: FingeringId | null;
  readonly to: FingeringId;
  readonly codes: boolean;
  /** 다섯 연습 가운데 하나인 짝 */
  readonly practice: boolean;
  readonly onPractice: () => void;
}

/** 앞 음에서 바꾸는 손가락 한 줄. 칸의 크기는 그대로 두고, 들어가는 가운데 가장 읽기 좋은 말과 글자 크기를 고른다. 칸 어디를 눌러도 두 음을 이어서 연습한다 */
export function ChangeLine({ from, to, codes, practice, onPractice }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const pair = from && from !== to ? from : null;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(el);
      const spare = Math.max(4, parseFloat(paddingTop) + parseFloat(paddingBottom)); // 글자가 칸의 위아래에 닿지 않게
      for (let level = 0; level < LEVELS; level += 1) {
        el.dataset.level = String(level);
        const text = [...el.children].find((p) => p instanceof HTMLElement && p.tagName === 'P' && p.offsetHeight > 0) as HTMLElement | undefined;
        if (!text || text.offsetHeight <= el.clientHeight - spare) return;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [pair, to, codes]);
  if (!pair) return <div ref={box} className="change none" aria-live="polite"><p>음을 하나 더 고르면 바꿀 손가락을 알려 드려요</p></div>;
  const [a, b] = [FINGERINGS[pair], FINGERINGS[to]];
  const head = noteOf(pair).id === noteOf(to).id ? '운지를 바꿀 때' : `${noteOf(pair).say}에서 올 때`;
  const count = changesBetween(a, b).length;
  const link = practice || count >= 3;
  return (
    <div ref={box} className={`change${link ? ' link' : ''}`} aria-live="polite">
      <p className="full"><b><Sol>{head}</Sol></b> <Sol>{changeSentence(a, b, codes)}</Sol></p>
      <p className="brief"><b><Sol>{head}</Sol></b> <Sol>{changeBrief(a, b)}</Sol></p>
      <p className="count"><b><Sol>{head}</Sol></b> {COUNT[count] ?? count} 곳을 바꿔요. 눌러서 하나씩 보세요</p>
      {link ? <button type="button" onClick={onPractice} aria-label="두 음을 이어서 연습"><span>이어서<br />연습</span><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg></button> : null}
    </div>
  );
}
