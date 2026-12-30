import { createRoot } from 'react-dom/client';
import { OboeApp } from './features/oboe/OboeApp';

const box = document.getElementById('app');
const installable = import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator;
if (installable) {
  // 첫 화면이 뜬 뒤 나머지 운지 자료를 받는다. 업데이트는 열린 학습 창을 모두 닫은 뒤에 적용한다.
  const register = () => {
    clearTimeout(timeout);
    window.removeEventListener('oboe:shown', register);
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.warn('오프라인 저장 실패', error));
  };
  const timeout = setTimeout(register, 30_000);
  window.addEventListener('oboe:shown', register);
}
if (box) createRoot(box).render(<OboeApp installable={installable} />);
