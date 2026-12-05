import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { router } from '@/app/router';
import { queryClient } from '@/lib/queryClient';
import { bindSyncListeners } from '@/lib/sync';
import { applyUpdateIfSafe, watchForUpdates } from '@/lib/appUpdate';
import './styles/index.css';

bindSyncListeners();
watchForUpdates();
// 화면이 바뀔 때마다 살핀다 — 활동에서 홈으로 돌아오는 순간이 새것을 들여놓기
// 가장 좋은 때다.
router.subscribe(() => applyUpdateIfSafe());

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root 를 찾을 수 없습니다');

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      {/*
        개발용 도구. 화면 오른쪽 아래에 동그란 단추로 떠 있다.

        **인쇄할 때는 감춘다.** 영숙님이 쓰기 종이를 뽑아 보고 알려 주었다 —
        "프린트 하면 오른쪽 하단에 동그라미 그림은 왜 생기는 거여..??"
        이 단추가 종이에 같이 찍히고 있었다. 배포본에는 없지만 인쇄 모양을
        로컬에서 확인하므로 가려 두어야 한다.
      */}
      {import.meta.env.DEV ? (
        <div className="print:hidden">
          <ReactQueryDevtools initialIsOpen={false} />
        </div>
      ) : null}
    </QueryClientProvider>
  </StrictMode>,
);
