import { Building2, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { labelOf, useMeta } from '../api/meta';
import { useBuildingList, useDongDetail, useDongMonthlyCosts } from '../api/queries';
import type { BuildingListItem, Stat } from '../api/types';
import { Breadcrumb } from '../components/Breadcrumb';
import { Card, CardTitle } from '../components/Card';
import { NaverLink } from '../components/NaverLink';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { SampleBadge } from '../components/SampleBadge';
import { Segmented } from '../components/Segmented';
import { DealCards } from '../features/deal-cards/DealCards';
import { useReportAppliedDep } from '../features/filters/appliedDep';
import { useFilters } from '../features/filters/useFilters';
import { RatioBadge } from '../features/ref-info/RatioBadge';
import { RefInfo } from '../features/ref-info/RefInfo';
import { searchOf, type FilterQuery } from '../lib/filters';
import { formatCount, formatMan, NO_DEAL } from '../lib/format';
import { NotFoundPage } from './NotFoundPage';

const BJD_CD = /^\d{10}$/;

const BUILDING_SORTS = [
  { code: 'count', label: '거래 많은 순' },
  { code: 'name', label: '이름 순' },
] as const;

/** 동 상세 /dong/:bjdCd — PRD F2·F4·F5, API 4.6·4.7·4.8 */
export function DongPage() {
  const { bjdCd = '' } = useParams();
  if (!BJD_CD.test(bjdCd)) return <NotFoundPage />;
  return <DongView key={bjdCd} bjdCd={bjdCd} />;
}

function DongView({ bjdCd }: { bjdCd: string }) {
  const { filters, query, setFilters } = useFilters();
  const search = searchOf(query);
  const detail = useDongDetail(bjdCd, query);
  // 금리만 바뀌면 이것만 다시 부른다 (API6)
  const costs = useDongMonthlyCosts(bjdCd, query);
  useReportAppliedDep(detail.data?.wolse.trendDep);

  return (
    <QueryState query={detail}>
      {(dong) => (
        <div className="space-y-5">
          <Breadcrumb
            search={search}
            items={[
              { label: '서울', to: '/map' },
              { label: dong.guName, to: `/gu/${dong.sggCd}` },
              { label: dong.name },
            ]}
          />
          <PageHeader
            icon={MapPin}
            eyebrow={`서울 ${dong.guName}`}
            title={dong.name}
            subtitle={`법정동코드 ${dong.bjdCd} · 건물 ${dong.buildingCount}곳 · 최근 24개월 실거래 ${formatCount(dong.tradeCount24m)}`}
            right={<NaverLink parts={[dong.guName, dong.name]} />}
          />
          {dong.tradeCount24m === 0 ? (
            <Card>
              <p className="py-8 text-center text-sm text-neutral-500">
                최근 24개월 동안 신고된 거래가 없습니다.
              </p>
            </Card>
          ) : (
            <>
              <DealCards
                data={dong}
                period={dong.period}
                onSelectDep={(dep) => setFilters({ dep })}
              />
              <RefInfo
                ratios={dong.jeonseRatios}
                sizeAll={filters.size === 'all'}
                costs={costs}
                rate={filters.rate}
                onRateChange={(rate) => setFilters({ rate }, { replace: true })}
              />
              <BuildingTable
                bjdCd={bjdCd}
                dongName={dong.name}
                query={query}
                search={search}
                months={dong.period.months}
              />
            </>
          )}
        </div>
      )}
    </QueryState>
  );
}

/** 동의 건물(단지) 목록 (PRD F2-5, API 4.8). 30곳씩 "더 보기" */
function BuildingTable({
  bjdCd,
  dongName,
  query,
  search,
  months,
}: {
  bjdCd: string;
  dongName: string;
  query: FilterQuery;
  search: string;
  months: number;
}) {
  const meta = useMeta();
  const navigate = useNavigate();
  const [sort, setSort] = useState<'count' | 'name'>('count');
  const list = useBuildingList(bjdCd, query, { sort });
  const rows = list.data?.pages.flatMap((p) => p.content) ?? [];
  const total = list.data?.pages[0]?.totalElements ?? 0;
  const dep = rows[0]?.wolse.dep;

  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <CardTitle icon={Building2}>
          건물 목록
          {list.data && (
            <span className="text-sm font-normal text-neutral-500">{total.toLocaleString()}곳</span>
          )}
        </CardTitle>
        <Segmented
          label="건물 정렬"
          options={BUILDING_SORTS}
          value={sort}
          onChange={setSort}
          size="sm"
        />
      </div>
      <p className="mb-2 text-xs text-neutral-500">
        최근 {months}개월 · 중위값과 거래 수
        {dep && ` · 월세는 보증금 ${labelOf(meta.depositBands, dep)} 구간`} · 기간 안 거래가 없는
        건물은 빠집니다
      </p>

      {list.isPending ? (
        <p role="status" className="py-8 text-center text-sm text-neutral-500">
          불러오는 중…
        </p>
      ) : list.isError && !list.data ? (
        <div role="alert" className="py-8 text-center text-sm text-neutral-600">
          건물 목록을 불러오지 못했어요.{' '}
          <button type="button" className="underline" onClick={() => void list.refetch()}>
            다시 시도
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500">
          조건에 맞는 거래가 있는 건물이 없습니다.
        </p>
      ) : (
        <div
          aria-busy={list.isFetching}
          className={`overflow-x-auto ${list.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <table className="w-full min-w-[680px] text-sm tabular-nums">
            <caption className="sr-only">
              {dongName} 건물별 거래 유형별 중위값·거래 수·전세가율
            </caption>
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th scope="col" className="py-2 font-medium">
                  건물
                </th>
                <th scope="col" className="font-medium">
                  유형
                </th>
                {meta.dealTypes.map((d) => (
                  <th key={d.code} scope="col" className="text-right font-medium">
                    {d.label}
                  </th>
                ))}
                <th scope="col" className="text-right font-medium">
                  전세가율
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <BuildingRow
                  key={b.buildingId}
                  b={b}
                  dongName={dongName}
                  search={search}
                  onOpen={() => void navigate({ pathname: `/building/${b.buildingId}`, search })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {list.hasNextPage && (
        <button
          type="button"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
          className="mt-3 w-full rounded-lg bg-neutral-100 py-2 text-sm hover:bg-neutral-200 disabled:opacity-50"
        >
          {list.isFetchingNextPage
            ? '불러오는 중…'
            : `더 보기 (${(total - rows.length).toLocaleString()}곳 남음)`}
        </button>
      )}
    </Card>
  );
}

function BuildingRow({
  b,
  dongName,
  search,
  onOpen,
}: {
  b: BuildingListItem;
  dongName: string;
  search: string;
  onOpen: () => void;
}) {
  const meta = useMeta();
  const r = b.jeonseRatio;
  return (
    <tr className="cursor-pointer border-b border-neutral-100 hover:bg-neutral-50" onClick={onOpen}>
      <td className="py-2.5">
        <Link
          to={{ pathname: `/building/${b.buildingId}`, search }}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          {b.name}
        </Link>
        <div className="text-[11px] text-neutral-500">
          {dongName} {b.jibun}
        </div>
      </td>
      <td className="text-neutral-600">{labelOf(meta.houseTypes, b.houseType)}</td>
      <StatCell s={b.sale} />
      <StatCell s={b.jeonse} />
      <StatCell s={b.wolse} prefix="월 " />
      <td className="text-right">
        {r.ratio !== null ? (
          <span className="inline-flex flex-col items-end text-xs">
            <RatioBadge ratio={r.ratio} level={r.level} />
            <span className="text-[10px] text-neutral-500">
              {r.basis === 'building' ? '건물 기준' : '동 평균 기준'}
            </span>
          </span>
        ) : (
          <span className="text-neutral-300">-</span>
        )}
      </td>
    </tr>
  );
}

function StatCell({ s, prefix = '' }: { s: Stat; prefix?: string }) {
  const has = s.count > 0 && s.median !== null;
  return (
    <td className="text-right">
      {has ? (
        <>
          <div className="font-medium">
            {prefix}
            {formatMan(s.median)}
          </div>
          <div className="text-[11px] text-neutral-500">
            {formatCount(s.count)}
            <SampleBadge show={s.sampleShortage} />
          </div>
        </>
      ) : (
        <span className="text-[11px] text-neutral-400">{NO_DEAL}</span>
      )}
    </td>
  );
}
