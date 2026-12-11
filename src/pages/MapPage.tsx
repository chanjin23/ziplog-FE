import { Link, useLocation } from 'react-router';
import { labelOf, useMeta } from '../api/meta';
import { useGuList } from '../api/queries';
import { Chip } from '../components/Chip';
import { PageHeader, Todo } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { useFilters } from '../features/filters/useFilters';
import type { SortOrder } from '../lib/filters';
import { formatCount, formatMan } from '../lib/format';
import { sortByMetric } from '../lib/sort';

const SORTS: { code: SortOrder; label: string }[] = [
  { code: 'high', label: '높은 순' },
  { code: 'low', label: '낮은 순' },
  { code: 'count', label: '거래 많은 순' },
];

/** 시세 지도 /map — PRD F1, API 4.3 */
export function MapPage() {
  const meta = useMeta();
  const { filters, query, setFilters } = useFilters();
  const { search } = useLocation();
  const gus = useGuList(query);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="시세 지도" title="서울 구별 중위가" />

      <Todo>
        d3-geo 구 경계 단계구분도 (TRD FE12, 경계 파일 출처는 FE-O1). 아래 목록이 지도와 같은 정보를
        담는 접근성 대체 목록이 된다.
      </Todo>

      <section aria-label="구 순위" className="rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="정렬">
          {SORTS.map((s) => (
            <Chip
              key={s.code}
              active={filters.sort === s.code}
              onClick={() => setFilters({ sort: s.code })}
            >
              {s.label}
            </Chip>
          ))}
        </div>

        <QueryState query={gus}>
          {(data) => (
            <>
              <p className="mt-3 text-xs text-ink-2">
                {labelOf(meta.dealTypes, data.deal)}
                {data.dep && ` · 보증금 ${labelOf(meta.depositBands, data.dep)}`} ·{' '}
                {data.period.from} ~ {data.period.to}
              </p>
              <ol className="mt-2 divide-y divide-neutral-100">
                {sortByMetric(data.items, filters.sort).map((it, i) => (
                  <li key={it.sggCd}>
                    <Link
                      to={{ pathname: `/gu/${it.sggCd}`, search }}
                      className="flex items-center gap-3 px-1 py-2.5 hover:bg-neutral-50"
                    >
                      <span className="w-6 text-right text-xs text-neutral-500 tabular-nums">
                        {i + 1}
                      </span>
                      <span className="flex-1 font-medium">{it.name}</span>
                      {it.sampleShortage && it.count > 0 && (
                        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600">
                          표본 부족
                        </span>
                      )}
                      <span className="text-right tabular-nums">
                        <span className="block text-sm font-semibold">{formatMan(it.median)}</span>
                        <span className="block text-[11px] text-neutral-500">
                          {formatCount(it.count)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </>
          )}
        </QueryState>
      </section>
    </div>
  );
}
