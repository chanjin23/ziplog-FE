import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { metaQuery } from '../api/queries';

/**
 * /api/meta 를 받은 뒤에 앱을 그린다. meta 없이는 라벨을 그릴 수 없어 실패하면 전체 화면 "다시 시도" (TRD §1.3, §1.6)
 */
export function MetaGate({ children }: { children: ReactNode }) {
  const { isPending, isError, refetch, isFetching } = useQuery(metaQuery);

  if (isPending && !isError) {
    return (
      <FullScreen>
        <p role="status" className="text-sm text-ink-2">
          불러오는 중…
        </p>
      </FullScreen>
    );
  }

  if (isError) {
    return (
      <FullScreen>
        <p className="font-semibold">서비스 정보를 불러오지 못했어요.</p>
        <p className="mt-1 text-sm text-ink-2">잠시 뒤 다시 시도해 주세요.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          다시 시도
        </button>
      </FullScreen>
    );
  }

  return children;
}

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      {children}
    </div>
  );
}
