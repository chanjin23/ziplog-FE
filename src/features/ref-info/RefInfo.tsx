import type { UseQueryResult } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { labelOf, useMeta } from '../../api/meta';
import type { JeonseRatio, MonthlyCostsResponse } from '../../api/types';
import { Card, CardTitle } from '../../components/Card';
import { SampleBadge } from '../../components/SampleBadge';
import { formatAreaRange, formatMan, formatPercent, NO_DEAL } from '../../lib/format';
import { RatioBadge } from './RatioBadge';

const RATE_MIN = 0;
const RATE_MAX = 20; // API.md 4.7

interface RefInfoProps {
  ratios: JeonseRatio[];
  /** 크기 필터가 전체면 전세 거래가 가장 많은 구간으로 계산했다는 안내를 붙인다 (F4-7) */
  sizeAll: boolean;
  costs: UseQueryResult<MonthlyCostsResponse>;
  rate: number;
  onRateChange: (rate: number) => void;
}

/** 참고 정보: 전세가율 + 월 부담액 추정 (PRD F4) */
export function RefInfo({ ratios, sizeAll, costs, rate, onRateChange }: RefInfoProps) {
  const meta = useMeta();
  const { caution, high } = meta.jeonseRatio;

  return (
    <Card>
      <CardTitle icon={ShieldCheck}>참고 정보</CardTitle>
      <div className="mt-3 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium text-neutral-700">
            전세가율{' '}
            <span className="text-xs font-normal text-neutral-500">
              = 전세 중위가 ÷ 매매 중위가
            </span>
          </h3>
          <ul className="mt-2 space-y-1.5">
            {ratios.map((r) => (
              <RatioRow key={`${r.houseType}-${r.size}-${r.basis}`} r={r} />
            ))}
            {ratios.length === 0 && (
              <li className="rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
                계산할 주거 유형이 없습니다.
              </li>
            )}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-neutral-500">
            {formatPercent(caution)} 미만 일반 · {formatPercent(caution)}~{formatPercent(high)} 주의
            · {formatPercent(high)} 이상 높음. 같은 주거 유형·크기끼리 계산합니다
            {sizeAll && ' (크기 전체면 전세 거래가 가장 많은 크기 기준)'}.
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
            지역·건물 실거래 기반 참고 지표입니다. 계약 전 등기부등본, 선순위 채권, 전세보증보험
            가입 가능 여부를 확인하세요.
          </p>
        </div>

        <MonthlyCosts costs={costs} rate={rate} onRateChange={onRateChange} />
      </div>
    </Card>
  );
}

function RatioRow({ r }: { r: JeonseRatio }) {
  const meta = useMeta();
  const band = meta.sizeBands.find((b) => b.code === r.size);
  const label = `${labelOf(meta.houseTypes, r.houseType)} · ${band?.label ?? r.size}${
    band ? ` (전용 ${formatAreaRange(band.minArea, band.maxArea)})` : ''
  }`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2">
      <span className="text-sm text-neutral-700">{label}</span>
      {r.ratio !== null ? (
        <span className="flex flex-wrap items-center gap-2">
          <RatioBadge ratio={r.ratio} level={r.level} />
          <span className="text-[11px] text-neutral-500">
            {r.basis === 'building' ? '건물 기준' : '동 평균 기준'} (매매 {r.saleCount} · 전세{' '}
            {r.jeonseCount}건)
            <SampleBadge show={r.sampleShortage} />
          </span>
        </span>
      ) : (
        <span className="text-xs text-neutral-500">
          매매·전세 거래가 부족해 계산할 수 없습니다 (매매 {r.saleCount} · 전세 {r.jeonseCount}건)
        </span>
      )}
    </li>
  );
}

function MonthlyCosts({
  costs,
  rate,
  onRateChange,
}: Pick<RefInfoProps, 'costs' | 'rate' | 'onRateChange'>) {
  const meta = useMeta();
  // 입력 중인 값. 유효할 때만 URL 에 쓰고, 칸을 벗어나면 URL 값으로 되돌린다
  const [draft, setDraft] = useState<string | null>(null);
  const data = costs.data;

  const change = (raw: string) => {
    setDraft(raw);
    const n = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(n) && n >= RATE_MIN && n <= RATE_MAX) onRateChange(n);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-neutral-700">월 부담액 추정</h3>
        <label className="flex items-center gap-1 text-xs text-neutral-500">
          금리
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min={RATE_MIN}
            max={RATE_MAX}
            value={draft ?? String(rate)}
            onChange={(e) => change(e.target.value)}
            onBlur={() => setDraft(null)}
            className="w-16 rounded-md border border-neutral-300 bg-white px-1.5 py-0.5 text-right tabular-nums"
          />
          %
        </label>
      </div>
      <dl
        aria-busy={costs.isFetching}
        className={`mt-2 space-y-1.5 text-sm tabular-nums transition-opacity ${
          costs.isPlaceholderData ? 'opacity-60' : ''
        }`}
      >
        {costs.isPending ? (
          <p role="status" className="px-3 py-2 text-xs text-neutral-500">
            불러오는 중…
          </p>
        ) : costs.isError ? (
          <div role="alert" className="rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
            월 부담액을 불러오지 못했어요.{' '}
            <button type="button" className="underline" onClick={() => void costs.refetch()}>
              다시 시도
            </button>
          </div>
        ) : (
          data && (
            <>
              <CostRow
                label={labelOf(meta.dealTypes, 'jeonse')}
                median={data.jeonse.median}
                count={data.jeonse.count}
              />
              <CostRow
                label={`${labelOf(meta.dealTypes, 'wolse')} (보증금 ${labelOf(meta.depositBands, data.wolse.dep)})`}
                median={data.wolse.median}
                count={data.wolse.count}
              />
            </>
          )
        )}
      </dl>
      <p className="mt-2 text-[11px] leading-relaxed text-neutral-500">
        월세 + 보증금 × 금리 ÷ 12 (전세는 월세 0). 거래마다 계산한 값의 중위값입니다. 기본 금리{' '}
        {meta.defaultRate}%는 전세자금대출 평균 수준 가정값입니다.
      </p>
    </div>
  );
}

function CostRow({
  label,
  median,
  count,
}: {
  label: string;
  median: number | null;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2">
      <dt className="text-neutral-600">{label}</dt>
      <dd className="text-right">
        {median === null ? (
          <span className="text-neutral-400">{NO_DEAL}</span>
        ) : (
          <>
            월 <b>{formatMan(median)}</b>원 수준
          </>
        )}
        <span className="ml-1.5 text-[11px] text-neutral-500">{count}건</span>
      </dd>
    </div>
  );
}
