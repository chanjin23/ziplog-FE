import { CalendarDays, KeyRound, Tag } from 'lucide-react';
import { labelOf, useMeta } from '../../api/meta';
import type { DealCards as DealCardsData, Period, StatWithTrend } from '../../api/types';
import { Card, CardTitle } from '../../components/Card';
import { SampleBadge } from '../../components/SampleBadge';
import { formatCount, formatMan, formatYm, NO_DEAL } from '../../lib/format';
import { TrendChart } from '../trend/TrendChart';

/**
 * 매매 / 전세 / 월세 카드 3개 (PRD F2-2~F2-4). 구·동·건물 상세가 같이 쓴다 (API1).
 * 데스크톱은 가로로 나란히, 모바일은 세로로 쌓는다.
 */
export function DealCards({
  data,
  period,
  onSelectDep,
}: {
  data: DealCardsData;
  period: Period;
  onSelectDep: (dep: string) => void;
}) {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <PriceCard deal="sale" stat={data.sale} period={period} />
      <PriceCard deal="jeonse" stat={data.jeonse} period={period} />
      <WolseCard wolse={data.wolse} period={period} onSelectDep={onSelectDep} />
    </div>
  );
}

function periodText(p: Period) {
  return `${formatYm(p.from)}~${formatYm(p.to)}`;
}

function PriceCard({
  deal,
  stat,
  period,
}: {
  deal: 'sale' | 'jeonse';
  stat: StatWithTrend;
  period: Period;
}) {
  const meta = useMeta();
  const label = labelOf(meta.dealTypes, deal);
  const has = stat.count > 0 && stat.median !== null;
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <CardTitle as="h3" icon={deal === 'sale' ? Tag : KeyRound}>
          {label}
        </CardTitle>
        <span className="text-right text-xs text-neutral-500">
          {deal === 'sale' ? '매매가' : '보증금'} 중위값 · {period.months}개월
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums">
        {has ? formatMan(stat.median) : NO_DEAL}
      </p>
      <p className="text-sm text-neutral-500 tabular-nums">
        거래 {formatCount(stat.count)}
        <SampleBadge show={has && stat.sampleShortage} />
        <span className="ml-1 text-[11px] text-neutral-400">({periodText(period)})</span>
      </p>
      <div className="mt-3">
        <TrendChart data={stat.trend} label={`${label} 중위값`} />
      </div>
    </Card>
  );
}

function WolseCard({
  wolse,
  period,
  onSelectDep,
}: {
  wolse: DealCardsData['wolse'];
  period: Period;
  onSelectDep: (dep: string) => void;
}) {
  const meta = useMeta();
  const label = labelOf(meta.dealTypes, 'wolse');
  const trendBand = labelOf(meta.depositBands, wolse.trendDep);
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <CardTitle as="h3" icon={CalendarDays}>
          {label}
        </CardTitle>
        <span className="text-right text-xs text-neutral-500">
          보증금 구간별 월세 중위값 · {period.months}개월
        </span>
      </div>
      <ul role="group" aria-label="보증금 구간 (누르면 추이 구간이 바뀝니다)" className="mt-2">
        {wolse.bands.map((b) => {
          const selected = b.dep === wolse.trendDep;
          const has = b.count > 0 && b.median !== null;
          return (
            <li key={b.dep}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectDep(b.dep)}
                className={`flex w-full items-center gap-2 rounded-md border-b border-neutral-100 px-1.5 py-1.5 text-left text-sm tabular-nums last:border-0 focus-visible:outline-2 focus-visible:outline-brand-500 ${
                  selected ? 'bg-brand-50 font-medium' : 'hover:bg-neutral-50'
                }`}
              >
                <span className="flex-1 text-neutral-600">
                  보증금 {labelOf(meta.depositBands, b.dep)}
                </span>
                <span className="font-semibold">{has ? `월 ${formatMan(b.median)}` : NO_DEAL}</span>
                <span className="w-[86px] text-right text-xs text-neutral-500">
                  {formatCount(b.count)}
                  <SampleBadge show={has && b.sampleShortage} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-neutral-500">추이: 보증금 {trendBand} 구간</p>
      <TrendChart data={wolse.trend} label={`${label} 중위값 (보증금 ${trendBand})`} />
    </Card>
  );
}
