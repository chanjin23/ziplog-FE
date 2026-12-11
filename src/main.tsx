import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

/** npm run dev:mock 일 때만 MSW 를 켠다. 동적 import 라 운영 번들에 들어가지 않는다 (TRD FE11) */
async function enableMocking() {
  if (import.meta.env.MODE !== 'mock') return;
  const { worker } = await import('./mocks/browser');
  // /api 밖 요청(정적 파일·HMR)은 그대로 통과. /api 는 handlers 의 마지막 핸들러가 모두 받는다
  await worker.start({ onUnhandledFrame: 'bypass' });
}

void enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
