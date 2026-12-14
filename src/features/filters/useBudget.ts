import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useMeta } from '../../api/meta';
import {
  mergeBudgetSearch,
  parseBudget,
  updateBudget,
  type BudgetFilters,
} from '../../lib/filters';

/** /budget 전용 키(bt·maxPrice·maxDep·maxRent·bsort) 읽기·쓰기. 원천은 URL 쿼리 (TRD §1.5) */
export function useBudget() {
  const meta = useMeta();
  const [search, setSearch] = useSearchParams();
  const budget = useMemo(() => parseBudget(search, meta), [search, meta]);

  const setBudget = useCallback(
    (patch: Partial<BudgetFilters>) => {
      setSearch(
        (current) =>
          mergeBudgetSearch(current, updateBudget(parseBudget(current, meta), patch, meta), meta),
        { preventScrollReset: true },
      );
    },
    [meta, setSearch],
  );

  return { budget, setBudget };
}
