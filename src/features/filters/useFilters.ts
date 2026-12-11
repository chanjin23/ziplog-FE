import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useMeta } from '../../api/meta';
import {
  mergeFilterSearch,
  parseFilters,
  toFilterQuery,
  updateFilters,
  type FilterQuery,
  type Filters,
} from '../../lib/filters';

interface UseFilters {
  /** 정규화된 필터 */
  filters: Filters;
  /** 기본값을 뺀 정규화 쿼리. API 훅에 그대로 넘긴다 */
  query: FilterQuery;
  /** 필터 일부를 바꿔 URL 에 쓴다. 기본값은 URL 에서 빠진다 */
  setFilters: (patch: Partial<Filters>) => void;
}

/** 공통 필터 읽기·쓰기. 필터의 유일한 원천은 URL 쿼리다 (TRD FE5) */
export function useFilters(): UseFilters {
  const meta = useMeta();
  const [search, setSearch] = useSearchParams();

  const filters = useMemo(() => parseFilters(search, meta), [search, meta]);
  const query = useMemo(() => toFilterQuery(filters, meta), [filters, meta]);

  const setFilters = useCallback(
    (patch: Partial<Filters>) => {
      setSearch((current) =>
        mergeFilterSearch(current, updateFilters(parseFilters(current, meta), patch), meta),
      );
    },
    [meta, setSearch],
  );

  return { filters, query, setFilters };
}
