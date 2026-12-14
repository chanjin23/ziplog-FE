import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { isBadRequestError, isNotFoundError } from '../api/client';
import { NotFoundPage } from '../pages/NotFoundPage';

interface QueryStateProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

/**
 * 쿼리 상태별 화면 (TRD §1.6).
 * 404 → 404 페이지 / 400 → 조건 확인 + 필터 초기화 / 그 밖 → 다시 시도
 */
export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  const { pathname } = useLocation();

  if (query.isPending) {
    return (
      <p role="status" className="py-10 text-center text-sm text-ink-2">
        불러오는 중…
      </p>
    );
  }

  if (query.isError) {
    if (isNotFoundError(query.error)) return <NotFoundPage />;
    if (isBadRequestError(query.error)) {
      return (
        <Notice>
          <p className="font-semibold">조건을 확인해 주세요.</p>
          <Link to={pathname} className="mt-3 inline-block text-sm text-brand-700 underline">
            필터 초기화
          </Link>
        </Notice>
      );
    }
    return (
      <Notice>
        <p className="font-semibold">데이터를 불러오지 못했어요.</p>
        <p className="mt-1 text-sm text-ink-2">{query.error.message}</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="mt-3 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-neutral-300 hover:bg-neutral-50 disabled:opacity-50"
        >
          다시 시도
        </button>
      </Notice>
    );
  }

  // 필터를 바꿔 새 결과를 받는 동안은 이전 결과를 흐리게 보인다 (keepPreviousData)
  if (query.isPlaceholderData) {
    return (
      <div aria-busy="true" className="opacity-60 transition-opacity">
        {children(query.data)}
      </div>
    );
  }
  return children(query.data);
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl bg-white p-6 text-center ring-1 ring-slate-900/5">
      {children}
    </div>
  );
}
