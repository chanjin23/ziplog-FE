import { ChevronRight, Map as MapIcon, MapPin, Wallet } from 'lucide-react';
import { useId } from 'react';
import { Link, useNavigate } from 'react-router';
import { labelOf, useMeta } from '../api/meta';
import { useBudgetRecommendations } from '../api/queries';
import type { BudgetRecommendationItem, DealType } from '../api/types';
import { Breadcrumb } from '../components/Breadcrumb';
import { Card, CardTitle } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { SampleBadge } from '../components/SampleBadge';
import { Segmented } from '../components/Segmented';
import { useBudget } from '../features/filters/useBudget';
import { useFilters } from '../features/filters/useFilters';
import { ChoroplethMap } from '../features/map/ChoroplethMap';
import { RatioBadge } from '../features/ref-info/RatioBadge';
import { searchOf, toBudgetApiParams, type BudgetFilters, type BudgetSort } from '../lib/filters';
import { formatCount, formatMan, formatYm } from '../lib/format';

const BSORTS: { code: BudgetSort; label: string }[] = [
  { code: 'count', label: '예산 안 거래 많은 순' },
  { code: 'low', label: '중위가 낮은 순' },
];

/** 지도에서 강조할 상위 동 수 (API.md 4.12: 상위 10개 동이 있는 구) */
const HIGHLIGHT_TOP = 10;

/** 예산으로 찾기 /budget — PRD F3, API 4.12 */
export function BudgetPage() {
  const meta = useMeta();
  const navigate = useNavigate();
  const { query } = useFilters();
  const { budget, setBudget } = useBudget();
  const result = useBudgetRecommendations(toBudgetApiParams(budget, query));
  const mapSearch = searchOf(query);
  // 동 상세로 갈 때는 공통 필터 + 예산의 거래 유형 (기본값 전세면 생략)
  const dongSearch = searchOf({ ...query, deal: budget.bt === 'jeonse' ? undefined : budget.bt });

  return (
    <div className="space-y-5">
      <Breadcrumb
        search={mapSearch}
        items={[{ label: '서울', to: '/map' }, { label: '예산으로 찾기' }]}
      />
      <PageHeader
        icon={Wallet}
        eyebrow="부가 기능"
        title="예산으로 동네 찾기"
        subtitle="예산 안에 들어오는 실거래가 많은 동을 찾아 드려요."
      />

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-neutral-600">거래 유형</span>
            <Segmented
              label="예산 거래 유형"
              options={meta.dealTypes}
              value={budget.bt}
              onChange={(bt) => setBudget({ bt })}
            />
          </div>
          <div className="flex flex-wrap gap-5">
            {budget.bt === 'sale' && (
              <AmountInput
                label="매매가 상한"
                field="maxPrice"
                budget={budget}
                onCommit={setBudget}
              />
            )}
            {budget.bt !== 'sale' && (
              <AmountInput
                label="보증금 상한"
                field="maxDep"
                budget={budget}
                onCommit={setBudget}
              />
            )}
            {budget.bt === 'wolse' && (
              <AmountInput label="월세 상한" field="maxRent" budget={budget} onCommit={setBudget} />
            )}
          </div>
          <p className="text-xs text-neutral-500">
            주거 유형·크기·기간·갱신 계약은 위 공통 필터를 따릅니다. 입력 후 Enter 또는 칸 밖을
            누르면 반영됩니다.
          </p>
        </div>
      </Card>

      <QueryState query={result}>
        {(data) => {
          const top = new Set(data.items.slice(0, HIGHLIGHT_TOP).map((it) => it.sggCd));
          const guItems = data.gus.map((g) => ({
            key: g.sggCd,
            name: g.name,
            // 지도는 예산 안 거래 수로 칠한다
            median: g.count > 0 ? g.count : null,
            count: g.count,
            sampleShortage: false,
          }));
          return (
            <section className="grid gap-4 lg:grid-cols-5" aria-label="예산 추천 결과">
              <Card className="lg:col-span-2">
                <div className="mb-3">
                  <CardTitle icon={MapIcon}>구별 예산 안 거래 수</CardTitle>
                </div>
                <ChoroplethMap
                  items={guItems}
                  mode="gu"
                  metricLabel="예산 안 실거래 수"
                  formatShort={(v) => `${v.toLocaleString('ko-KR')}건`}
                  formatFull={(v) => formatCount(v)}
                  highlight={top}
                  onSelect={(k) => void navigate({ pathname: `/gu/${k}`, search: dongSearch })}
                  legendNote={`굵은 테두리 = 상위 ${HIGHLIGHT_TOP}개 동이 있는 구`}
                />
              </Card>
              <Card className="lg:col-span-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <CardTitle icon={MapPin}>
                    추천 동
                    <span className="text-sm font-normal text-neutral-500">
                      {data.totalCount.toLocaleString()}곳
                      {data.totalCount > data.items.length && ` 중 상위 ${data.items.length}곳`}
                    </span>
                  </CardTitle>
                  <label className="text-xs">
                    <span className="sr-only">정렬</span>
                    <select
                      value={budget.bsort}
                      onChange={(e) => setBudget({ bsort: e.target.value as BudgetSort })}
                      className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs"
                    >
                      {BSORTS.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="mb-1 text-[11px] text-neutral-500">
                  {formatYm(data.period.from)}~{formatYm(data.period.to)} · {data.period.months}개월
                  · {labelOf(meta.dealTypes, data.deal)}
                </p>
                {data.items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-neutral-500">
                    예산 안에 들어오는 실거래가 없습니다. 예산이나 조건을 조정해 보세요.
                  </p>
                ) : (
                  <ol className="max-h-[560px] divide-y divide-neutral-100 overflow-y-auto">
                    {data.items.map((it) => (
                      <BudgetRow key={it.bjdCd} it={it} deal={data.deal} search={dongSearch} />
                    ))}
                  </ol>
                )}
                <p className="mt-2 text-[11px] text-neutral-500">
                  순위는 예산 안 실거래 수만으로 정합니다. 전세가율은 참고로만 표시하며 순위에
                  반영하지 않습니다.
                </p>
              </Card>
            </section>
          );
        }}
      </QueryState>
    </div>
  );
}

function BudgetRow({
  it,
  deal,
  search,
}: {
  it: BudgetRecommendationItem;
  deal: DealType;
  search: string;
}) {
  const meta = useMeta();
  const house = labelOf(meta.houseTypes, it.mainHouseType);
  const r = it.jeonseRatio;
  return (
    <li>
      <Link
        to={{ pathname: `/dong/${it.bjdCd}`, search }}
        className="group flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        <span className="w-6 text-right text-xs text-neutral-400 tabular-nums">{it.rank}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center text-sm font-medium">
            {it.guName} {it.dongName}
            <SampleBadge show={it.sampleShortage} />
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500">
            주로 {house}
            {r && r.ratio !== null && (
              <span className="inline-flex items-center gap-1">
                · 전세가율 <RatioBadge ratio={r.ratio} level={r.level} />
                <span>
                  ({house}·{meta.sizeBands.find((b) => b.code === r.size)?.label ?? r.size}, 참고)
                </span>
              </span>
            )}
          </span>
        </span>
        <span className="text-right tabular-nums">
          <span className="block text-sm font-semibold">{formatCount(it.count)}</span>
          <span className="block text-[11px] text-neutral-500">
            중위 {deal === 'wolse' ? `월 ${formatMan(it.median)}` : formatMan(it.median)}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="h-4 w-4 text-neutral-300 group-hover:text-neutral-600"
        />
      </Link>
    </li>
  );
}

const AMOUNT_UNIT: Record<'maxPrice' | 'maxDep' | 'maxRent', number> = {
  maxPrice: 1000,
  maxDep: 500,
  maxRent: 5,
};

/**
 * 금액 입력 (만원). 입력 중에는 URL 을 바꾸지 않고 Enter·칸 밖에서 반영한다.
 * 잘못된 값이면 URL 값으로 되돌린다. URL 값이 바뀌면 key 로 다시 그린다.
 */
function AmountInput({
  label,
  field,
  budget,
  onCommit,
}: {
  label: string;
  field: 'maxPrice' | 'maxDep' | 'maxRent';
  budget: BudgetFilters;
  onCommit: (patch: Partial<BudgetFilters>) => void;
}) {
  const id = useId();
  const value = budget[field];
  const commit = (el: HTMLInputElement) => {
    const n = Number(el.value);
    if (/^\d+$/.test(el.value) && n > 0) {
      if (n !== value) onCommit({ [field]: n });
    } else el.value = String(value);
  };
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor={id} className="text-neutral-600">
        {label}
      </label>
      <span className="flex items-center gap-1.5">
        <input
          key={`${budget.bt}-${value}`}
          id={id}
          type="number"
          inputMode="numeric"
          min="1"
          step={AMOUNT_UNIT[field]}
          defaultValue={value}
          onBlur={(e) => commit(e.currentTarget)}
          onKeyDown={(e) => e.key === 'Enter' && commit(e.currentTarget)}
          className="w-36 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-right tabular-nums"
        />
        <span className="text-neutral-500">만원</span>
        <span className="text-xs text-neutral-400 tabular-nums">({formatMan(value)})</span>
      </span>
    </div>
  );
}
