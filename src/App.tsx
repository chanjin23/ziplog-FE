import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { ApiError } from './api/client';
import { MetaGate } from './components/MetaGate';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 데이터는 정기 수집 때만 바뀐다. 같은 조건으로 화면을 오갈 때 다시 받지 않는다 (TRD FE6)
      staleTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      // 4xx 는 다시 시도해도 같다
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
        failureCount < 2,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MetaGate>
        <RouterProvider router={router} />
      </MetaGate>
    </QueryClientProvider>
  );
}
