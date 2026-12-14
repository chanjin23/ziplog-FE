import { Map as MapIcon, Wallet } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useMeta } from '../api/meta';
import { useGuList } from '../api/queries';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { useReportAppliedDep } from '../features/filters/appliedDep';
import { useFilters } from '../features/filters/useFilters';
import { ChoroplethMap } from '../features/map/ChoroplethMap';
import { MapListLayout } from '../features/map/MapListLayout';
import { metricFormat, metricLabel } from '../features/map/metric';
import { RankList } from '../features/map/RankList';
import { searchOf } from '../lib/filters';
import { formatYm } from '../lib/format';

/** 시세 지도 /map — PRD F1, API 4.3 */
export function MapPage() {
  const meta = useMeta();
  const navigate = useNavigate();
  const { filters, query, setFilters } = useFilters();
  const search = searchOf(query);
  const gus = useGuList(query);
  useReportAppliedDep(gus.data?.dep);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={MapIcon}
        eyebrow="시세 지도"
        title="서울 지역별 실거래 시세"
        subtitle="구를 누르면 동 단위로 내려갑니다. 매물 사이트에서 본 가격과 비교해 보세요."
        right={
          <Link
            to={{ pathname: '/budget', search }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-neutral-700"
          >
            <Wallet aria-hidden className="h-4 w-4" />
            예산으로 동네 찾기
          </Link>
        }
      />
      <QueryState query={gus}>
        {(data) => {
          const label = metricLabel(meta, data.deal, data.dep);
          const fmt = metricFormat(data.deal);
          const items = data.items.map((it) => ({ ...it, key: it.sggCd }));
          return (
            <MapListLayout
              title={`서울 구별 ${label}`}
              status={`${formatYm(data.period.from)}~${formatYm(data.period.to)} · ${data.period.months}개월`}
              map={
                <ChoroplethMap
                  items={items}
                  mode="gu"
                  metricLabel={label}
                  formatShort={fmt.short}
                  formatFull={fmt.full}
                  onSelect={(k) => void navigate({ pathname: `/gu/${k}`, search })}
                  legendNote="구 위치는 대략적인 배치입니다. 경계 지도는 준비 중입니다."
                />
              }
              list={
                <RankList
                  items={items}
                  sort={filters.sort}
                  onSort={(sort) => setFilters({ sort })}
                  hrefOf={(it) => `/gu/${it.sggCd}`}
                  hrefSearch={search}
                  formatFull={fmt.full}
                  valueLabel={label}
                />
              }
            />
          );
        }}
      </QueryState>
    </div>
  );
}
