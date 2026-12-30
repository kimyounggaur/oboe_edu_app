import { useEffect, useRef, type ReactNode } from 'react';

/** 아래에서 올라오는 판(좁은 화면)이자 가운데 뜨는 창(넓은 화면) */
export function Sheet({ title, onClose, onBack, children }: { readonly title: string; readonly onClose: () => void; readonly onBack?: () => void; readonly children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current;
    if (!d) return undefined;
    if (!d.open) d.showModal();
    d.querySelector('h2')?.focus(); // 판을 열면 제목부터 읽히게 한다. 그냥 두면 뒤로 단추에 초점이 간다
    return () => d.close();
  }, []);
  return (
    <dialog ref={box} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); (onBack ?? onClose)(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      <div>
        <header>
          {onBack ? <button type="button" className="icon" aria-label="뒤로" onClick={onBack}><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button> : null}
          <h2 tabIndex={-1}>{title}</h2>
          <button type="button" className="icon" aria-label="닫기" onClick={onClose}><svg className="line" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </header>
        <div className="body">{children}</div>
      </div>
    </dialog>
  );
}
