// 목록 정렬. 구·구 안 동 목록은 서버가 전체를 주고 정렬은 FE 가 한다 (API4).

import type { SortOrder } from './filters';

interface Sortable {
  median: number | null;
  count: number;
}

/** high: 중위값 높은 순 / low: 낮은 순 / count: 거래 많은 순. 거래 없는 항목은 항상 뒤로 */
export function sortByMetric<T extends Sortable>(items: readonly T[], order: SortOrder): T[] {
  const hasValue = (it: T) => it.count > 0 && it.median !== null;
  return [...items].sort((a, b) => {
    const av = hasValue(a);
    const bv = hasValue(b);
    if (av !== bv) return av ? -1 : 1;
    if (order === 'count' || !av) return b.count - a.count;
    const diff = (a.median ?? 0) - (b.median ?? 0);
    return order === 'low' ? diff : -diff;
  });
}
