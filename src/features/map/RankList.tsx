import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SampleBadge } from '../../components/SampleBadge';
import type { SortOrder } from '../../lib/filters';
import { formatCount, NO_DEAL } from '../../lib/format';
import { sortByMetric } from '../../lib/sort';
import type { MapItem } from './ChoroplethMap';

const SORTS: { code: SortOrder; label: string }[] = [
  { code: 'high', label: '중위가 높은 순' },
  { code: 'low', label: '중위가 낮은 순' },
  { code: 'count', label: '거래 많은 순' },
];

interface RankListProps<T extends MapItem> {
  items: T[];
  sort: SortOrder;
  onSort: (sort: SortOrder) => void;
  /** 항목 링크 경로 (search 는 hrefSearch) */
  hrefOf: (it: T) => string;
  hrefSearch: string;
  formatFull: (v: number) => string;
  valueLabel: string;
  extra?: (it: T) => ReactNode;
}

/** 순위 목록. 지도와 같은 정보를 담아 지도의 접근성 대체 목록이 된다 (FE18) */
export function RankList<T extends MapItem>({
  items,
  sort,
  onSort,
  hrefOf,
  hrefSearch,
  formatFull,
  valueLabel,
  extra,
}: RankListProps<T>) {
  const sorted = sortByMetric(items, sort);
  const max = Math.max(
    1,
    ...items.flatMap((it) => (it.count > 0 && it.median !== null ? [it.median] : [])),
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-neutral-500">{valueLabel}</span>
        <label className="flex items-center gap-1 text-xs text-neutral-500">
          <span className="sr-only">정렬</span>
          <select
            value={sort}
            onChange={(e) => onSort(e.target.value as SortOrder)}
            className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-800"
          >
            {SORTS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="divide-y divide-neutral-100">
        {sorted.map((it, i) => {
          const valued = it.count > 0 && it.median !== null;
          return (
            <li key={it.key}>
              <Link
                to={{ pathname: hrefOf(it), search: hrefSearch }}
                className="group flex w-full items-center gap-3 rounded-lg px-1 py-2.5 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <span className="w-6 text-right text-xs text-neutral-400 tabular-nums">
                  {valued ? i + 1 : ''}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center text-sm font-medium">
                    {it.name}
                    <SampleBadge show={valued && it.sampleShortage} />
                  </span>
                  {valued && (
                    <span aria-hidden className="mt-1 block h-1.5 rounded-full bg-neutral-100">
                      <span
                        className="block h-1.5 rounded-full bg-seq-2"
                        style={{ width: `${(it.median! / max) * 100}%` }}
                      />
                    </span>
                  )}
                  {extra?.(it)}
                </span>
                <span className="text-right tabular-nums">
                  <span className="block text-sm font-semibold">
                    {valued ? (
                      formatFull(it.median!)
                    ) : (
                      <span className="font-normal text-neutral-400">{NO_DEAL}</span>
                    )}
                  </span>
                  <span className="block text-[11px] text-neutral-500">
                    {formatCount(it.count)}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="h-4 w-4 text-neutral-300 group-hover:text-neutral-600"
                />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
