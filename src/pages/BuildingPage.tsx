import { Building2, Receipt } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { labelOf, useMeta } from '../api/meta';
import { useBuildingDetail, useBuildingMonthlyCosts, useBuildingTrades } from '../api/queries';
import type { BuildingTrade, TradeTab } from '../api/types';
import { Breadcrumb } from '../components/Breadcrumb';
import { Card, CardTitle } from '../components/Card';
import { NaverLink } from '../components/NaverLink';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { ReportingBadge } from '../components/SampleBadge';
import { Segmented } from '../components/Segmented';
import { DealCards } from '../features/deal-cards/DealCards';
import { useReportAppliedDep } from '../features/filters/appliedDep';
import { useFilters } from '../features/filters/useFilters';
import { RefInfo } from '../features/ref-info/RefInfo';
import { searchOf, type FilterQuery } from '../lib/filters';
import { formatArea, formatCount, formatDate, formatMan } from '../lib/format';
import { NotFoundPage } from './NotFoundPage';

const BUILDING_ID = /^\d+$/;

// 계약 구분 표시 이름. meta 에 라벨이 없어 PRD §7.4 의 이름을 쓴다
const CONTRACT_LABEL = { new: '신규', renewal: '갱신' } as const;

/** 건물 상세 /building/:buildingId — PRD F2-6·F4-2, API 4.9·4.10·4.11 */
export function BuildingPage() {
  const { buildingId = '' } = useParams();
  if (!BUILDING_ID.test(buildingId)) return <NotFoundPage />;
  return <BuildingView key={buildingId} buildingId={buildingId} />;
}

function BuildingView({ buildingId }: { buildingId: string }) {
  const meta = useMeta();
  const { filters, query, setFilters } = useFilters();
  const search = searchOf(query);
  const detail = useBuildingDetail(buildingId, query);
  const costs = useBuildingMonthlyCosts(buildingId, query);
  useReportAppliedDep(detail.data?.wolse.trendDep);

  return (
    <QueryState query={detail}>
      {(b) => {
        const house = labelOf(meta.houseTypes, b.houseType);
        return (
          <div className="space-y-5">
            <Breadcrumb
              search={search}
              items={[
                { label: '서울', to: '/map' },
                { label: b.guName, to: `/gu/${b.sggCd}` },
                { label: b.dongName, to: `/dong/${b.bjdCd}` },
                { label: b.name },
              ]}
            />
            <PageHeader
              icon={Building2}
              eyebrow={`${house} · 서울 ${b.guName} ${b.dongName} ${b.jibun}`}
              title={b.name}
              subtitle={`최근 24개월 실거래 ${formatCount(b.tradeCount24m)}${
                b.areas.length ? ` · 전용 ${b.areas.map((a) => a.toFixed(1)).join(' / ')}㎡` : ''
              }`}
              right={<NaverLink parts={[b.dongName, b.name]} />}
            >
              {!filters.house.includes(b.houseType) && (
                <p role="note" className="text-xs text-amber-800">
                  현재 주거 유형 필터에 {house}가 빠져 있어 거래가 보이지 않습니다.{' '}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => setFilters({ house: [...filters.house, b.houseType] })}
                  >
                    {house} 포함하기
                  </button>
                </p>
              )}
            </PageHeader>
            <DealCards data={b} period={b.period} onSelectDep={(dep) => setFilters({ dep })} />
            <RefInfo
              ratios={[b.jeonseRatio]}
              sizeAll={filters.size === 'all'}
              costs={costs}
              rate={filters.rate}
              onRateChange={(rate) => setFilters({ rate }, { replace: true })}
            />
            <TradeTable buildingId={buildingId} query={query} />
          </div>
        );
      }}
    </QueryState>
  );
}

/** 개별 실거래 내역 (PRD F2-6, API 4.11). 기간은 항상 최근 24개월. 30건씩 "더 보기" */
function TradeTable({ buildingId, query }: { buildingId: string; query: FilterQuery }) {
  const meta = useMeta();
  const [tab, setTab] = useState<TradeTab>('all');
  const trades = useBuildingTrades(buildingId, query, { type: tab });
  const rows = trades.data?.pages.flatMap((p) => p.content) ?? [];
  const total = trades.data?.pages[0]?.totalElements ?? 0;
  const tabs = [{ code: 'all' as const, label: '전체' }, ...meta.dealTypes];

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle icon={Receipt}>
          개별 실거래 내역
          <span className="text-sm font-normal text-neutral-500">
            최근 24개월{trades.data && ` · ${formatCount(total)}`}
          </span>
        </CardTitle>
        <Segmented label="거래 유형" options={tabs} value={tab} onChange={setTab} size="sm" />
      </div>

      {trades.isPending ? (
        <p role="status" className="py-8 text-center text-sm text-neutral-500">
          불러오는 중…
        </p>
      ) : trades.isError && !trades.data ? (
        <div role="alert" className="py-8 text-center text-sm text-neutral-600">
          거래 내역을 불러오지 못했어요.{' '}
          <button type="button" className="underline" onClick={() => void trades.refetch()}>
            다시 시도
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500">조건에 맞는 거래가 없습니다.</p>
      ) : (
        <div
          aria-busy={trades.isFetching}
          className={`overflow-x-auto ${trades.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <table className="w-full min-w-[600px] text-sm tabular-nums">
            <caption className="sr-only">개별 실거래 내역, 계약일 최신순</caption>
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th scope="col" className="py-2 font-medium">
                  계약일
                </th>
                <th scope="col" className="font-medium">
                  거래
                </th>
                <th scope="col" className="text-right font-medium">
                  층
                </th>
                <th scope="col" className="text-right font-medium">
                  전용면적
                </th>
                <th scope="col" className="text-right font-medium">
                  금액
                </th>
                <th scope="col" className="text-right font-medium">
                  계약 구분
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t, i) => (
                <tr key={i} className="border-b border-neutral-100">
                  <td className="py-2">
                    {formatDate(t.dealDate)}
                    {t.reporting && <ReportingBadge />}
                  </td>
                  <td>
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
                      {labelOf(meta.dealTypes, t.dealType)}
                    </span>
                  </td>
                  <td className="text-right">{t.floor === null ? '-' : `${t.floor}층`}</td>
                  <td className="text-right">{formatArea(t.area)}</td>
                  <td className="text-right font-semibold">{amountOf(t)}</td>
                  <td className="text-right text-neutral-600">
                    {t.contractType ? CONTRACT_LABEL[t.contractType] : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {trades.hasNextPage && (
        <button
          type="button"
          disabled={trades.isFetchingNextPage}
          onClick={() => void trades.fetchNextPage()}
          className="mt-3 w-full rounded-lg bg-neutral-100 py-2 text-sm hover:bg-neutral-200 disabled:opacity-50"
        >
          {trades.isFetchingNextPage
            ? '불러오는 중…'
            : `더 보기 (${(total - rows.length).toLocaleString()}건 남음)`}
        </button>
      )}
    </Card>
  );
}

function amountOf(t: BuildingTrade): string {
  if (t.dealType === 'sale') return formatMan(t.price);
  if (t.dealType === 'jeonse') return formatMan(t.deposit);
  return `${formatMan(t.deposit)} / 월 ${formatMan(t.monthlyRent)}`;
}
