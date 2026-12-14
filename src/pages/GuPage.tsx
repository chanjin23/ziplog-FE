import { Map as MapIcon } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { useMeta } from '../api/meta';
import { useDongList, useGuDetail } from '../api/queries';
import { Breadcrumb } from '../components/Breadcrumb';
import { NaverLink } from '../components/NaverLink';
import { PageHeader } from '../components/PageHeader';
import { QueryState } from '../components/QueryState';
import { DealCards } from '../features/deal-cards/DealCards';
import { useReportAppliedDep } from '../features/filters/appliedDep';
import { useFilters } from '../features/filters/useFilters';
import { ChoroplethMap } from '../features/map/ChoroplethMap';
import { MapListLayout } from '../features/map/MapListLayout';
import { metricFormat, metricLabel } from '../features/map/metric';
import { RankList } from '../features/map/RankList';
import { searchOf } from '../lib/filters';
import { formatCount, formatYm } from '../lib/format';
import { NotFoundPage } from './NotFoundPage';

const SGG_CD = /^\d{5}$/;

/** 구 상세 /gu/:sggCd — PRD F1-5·F2, API 4.4·4.5 */
export function GuPage() {
  const { sggCd = '' } = useParams();
  if (!SGG_CD.test(sggCd)) return <NotFoundPage />;
  return <GuView key={sggCd} sggCd={sggCd} />;
}

function GuView({ sggCd }: { sggCd: string }) {
  const meta = useMeta();
  const navigate = useNavigate();
  const { filters, query, setFilters } = useFilters();
  const search = searchOf(query);
  const detail = useGuDetail(sggCd, query);
  const dongs = useDongList(query, { sggCd });
  useReportAppliedDep(dongs.data?.dep ?? detail.data?.wolse.trendDep);

  return (
    <QueryState query={detail}>
      {(gu) => (
        <div className="space-y-5">
          <Breadcrumb search={search} items={[{ label: '서울', to: '/map' }, { label: gu.name }]} />
          <PageHeader
            icon={MapIcon}
            eyebrow="서울특별시"
            title={gu.name}
            subtitle={`법정동 ${gu.dongCount}개 · 최근 24개월 실거래 ${formatCount(gu.tradeCount24m)}`}
            right={<NaverLink parts={['서울', gu.name]} />}
          />
          <DealCards data={gu} period={gu.period} onSelectDep={(dep) => setFilters({ dep })} />
          <QueryState query={dongs}>
            {(data) => {
              const label = metricLabel(meta, data.deal, data.dep);
              const fmt = metricFormat(data.deal);
              const items = data.items.map((it) => ({ ...it, key: it.bjdCd }));
              return (
                <MapListLayout
                  title={`${gu.name} 동별 ${label}`}
                  status={`${formatYm(data.period.from)}~${formatYm(data.period.to)} · 법정동 전체 (거래 없는 동 포함)`}
                  map={
                    <ChoroplethMap
                      items={items}
                      mode="dong"
                      metricLabel={label}
                      formatShort={fmt.short}
                      formatFull={fmt.full}
                      onSelect={(k) => void navigate({ pathname: `/dong/${k}`, search })}
                      legendNote="동은 경계 대신 법정동코드 순 격자로 표시합니다."
                    />
                  }
                  list={
                    <RankList
                      items={items}
                      sort={filters.sort}
                      onSort={(sort) => setFilters({ sort })}
                      hrefOf={(it) => `/dong/${it.bjdCd}`}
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
      )}
    </QueryState>
  );
}
