import { useEffect, useState } from 'react';

/** 홈 화면 설치와 인터넷 없이 쓰기의 상태 */
interface InstallPrompt extends Event { prompt(): Promise<void> }

let waiting: InstallPrompt | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  // 브라우저가 설치를 권할 수 있게 되면 알려 온다. 앱의 단추로 설치할 수 있게 받아 둔다
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallPrompt; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { waiting = null; listeners.forEach((f) => f()); });
}

export interface Install {
  readonly on: boolean;
  /** 이미 홈 화면의 아이콘으로 열었는지 */
  readonly installed: boolean;
  /** 설치 창을 바로 띄울 수 있는지(안드로이드·PC 크롬, 엣지) */
  readonly ready: boolean;
  readonly ios: boolean;
  /** 받기를 마쳐 인터넷 없이도 열리는지 */
  readonly offline: boolean;
  readonly ask: () => void;
}

export function useInstall(on: boolean): Install {
  const [, redraw] = useState(0);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const f = () => redraw((n) => n + 1);
    listeners.add(f);
    const workers = navigator.serviceWorker;
    const checkReady = () => setOffline(workers.controller?.scriptURL === new URL('./sw.js', document.baseURI).href);
    workers.addEventListener('controllerchange', checkReady);
    checkReady();
    return () => { listeners.delete(f); workers.removeEventListener('controllerchange', checkReady); };
  }, [on]);
  const standalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
  const ios = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  return {
    on, installed: on && standalone, ready: on && waiting !== null, ios, offline,
    ask: () => { const now = waiting; waiting = null; redraw((n) => n + 1); now?.prompt().catch(() => {}); },
  };
}
