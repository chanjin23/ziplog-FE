import type { ReactNode } from 'react';
import { useMeta } from '../api/meta';
import { useSeoulSummary } from '../api/queries';
import type { HouseType, PeriodMonths } from '../api/types';
import { useAppliedDep } from '../features/filters/appliedDep';
import { useFilters } from '../features/filters/useFilters';
import { formatAreaRange, formatYm } from '../lib/format';
import { Chip } from './Chip';
import { Segmented } from './Segmented';

const PERIODS: PeriodMonths[] = [12, 6];

/**
 * 공통 필터 바 (PRD §7.1). 라벨은 모두 meta 에서 받는다 (FE9). 상태는 URL 쿼리에만 있다 (FE5).
 * 크기 추정 기준·집계 기간·계약 구분을 항상 함께 보인다 (PRD §7.2, §7.5).
 */
export function FilterBar({ hideDeal = false }: { hideDeal?: boolean }) {
  const meta = useMeta();
  const { filters: f, query, setFilters } = useFilters();
  const appliedDep = useAppliedDep();
  const showDep = !hideDeal && f.deal === 'wolse';
  // 보증금 칩 옆 건수 (API.md 1.3: 월세일 때만 4.2 호출)
  const seoul = useSeoulSummary(query, showDep);
  const bandCounts = new Map(seoul.data?.wolse.bands.map((b) => [b.dep, b.count]));
  const activeDep = f.dep ?? appliedDep;

  const toggleHouse = (code: HouseType) =>
    setFilters({
      house: f.house.includes(code) ? f.house.filter((h) => h !== code) : [...f.house, code],
    });

  const band = meta.sizeBands.find((b) => b.code === f.size);

  return (
    <section
      aria-label="조건"
      className="sticky top-0 z-20 -mx-4 border-b border-neutral-200 bg-plane/90 px-4 py-3 backdrop-blur"
    >
      <div className="flex flex-col gap-2.5">
        {!hideDeal && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Segmented
              label="거래 유형"
              options={meta.dealTypes}
              value={f.deal}
              onChange={(deal) => setFilters({ deal })}
            />
            {showDep && (
              <div
                role="group"
                aria-label="월세 보증금 구간"
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
              >
                <span className="text-xs whitespace-nowrap text-neutral-500">보증금</span>
                {meta.depositBands.map((b) => (
                  <Chip
                    key={b.code}
                    active={activeDep === b.code}
                    onClick={() => setFilters({ dep: b.code })}
                  >
                    {b.label}
                    {bandCounts.has(b.code) && (
                      <span className="ml-1 tabular-nums opacity-70">
                        {bandCounts.get(b.code)!.toLocaleString('ko-KR')}
                        <span className="sr-only">건</span>
                      </span>
                    )}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
          <Group label="주거 유형">
            {meta.houseTypes.map((h) => (
              <Chip
                key={h.code}
                active={f.house.includes(h.code)}
                // 최소 하나는 남긴다 (TRD §1.5)
                disabled={f.house.length === 1 && f.house.includes(h.code)}
                onClick={() => toggleHouse(h.code)}
              >
                {h.label}
              </Chip>
            ))}
          </Group>
          <Divider />
          <Group label="크기">
            <Chip active={f.size === 'all'} onClick={() => setFilters({ size: 'all' })}>
              전체
            </Chip>
            {meta.sizeBands.map((b) => (
              <Chip
                key={b.code}
                active={f.size === b.code}
                onClick={() => setFilters({ size: b.code })}
              >
                {b.label}
              </Chip>
            ))}
          </Group>
          <Divider />
          <Group label="기간">
            {PERIODS.map((p) => (
              <Chip key={p} active={f.period === p} onClick={() => setFilters({ period: p })}>
                {p}개월
              </Chip>
            ))}
          </Group>
          <Divider />
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm whitespace-nowrap text-neutral-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-600"
              checked={f.renew}
              onChange={(e) => setFilters({ renew: e.target.checked })}
            />
            갱신 계약 포함
          </label>
        </div>

        <p className="text-[11px] text-neutral-500">
          {band ? (
            <b className="text-neutral-700">
              {band.label}: 전용 {formatAreaRange(band.minArea, band.maxArea)} 기준 추정
            </b>
          ) : (
            <>
              크기는 전용면적으로 추정합니다 (
              {meta.sizeBands
                .map((b) => `${b.label} ${formatAreaRange(b.minArea, b.maxArea)}`)
                .join(' · ')}
              )
            </>
          )}
          {' · '}기간은 지난달({formatYm(meta.periodEndYm)})까지 {f.period}개월
          {!f.renew && ' · 전월세 신규 계약만'}
        </p>
      </div>
    </section>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1.5">
      {children}
    </div>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-neutral-300" />;
}
