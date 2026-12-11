import { useMeta } from '../api/meta';
import { useFilters } from '../features/filters/useFilters';
import type { PeriodMonths } from '../api/types';
import { Chip } from './Chip';

const PERIODS: PeriodMonths[] = [6, 12];

/**
 * 공통 필터 바. 라벨은 모두 meta 에서 받는다 (FE9). 상태는 URL 쿼리에만 있다 (FE5).
 * TODO: 보증금 칩 옆 건수 (API.md 1.3, 4.2 wolse.bands), 모바일 접기
 */
export function FilterBar({ hideDeal = false }: { hideDeal?: boolean }) {
  const meta = useMeta();
  const { filters: f, setFilters } = useFilters();

  const toggleHouse = (code: (typeof f.house)[number]) =>
    setFilters({
      house: f.house.includes(code) ? f.house.filter((h) => h !== code) : [...f.house, code],
    });

  return (
    <section
      aria-label="조건"
      className="mt-4 space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5"
    >
      {!hideDeal && (
        <Row label="거래 유형">
          {meta.dealTypes.map((d) => (
            <Chip
              key={d.code}
              active={f.deal === d.code}
              onClick={() => setFilters({ deal: d.code })}
            >
              {d.label}
            </Chip>
          ))}
        </Row>
      )}

      {!hideDeal && f.deal === 'wolse' && (
        <Row label="보증금">
          {meta.depositBands.map((b) => (
            <Chip
              key={b.code}
              active={f.dep === b.code}
              onClick={() => setFilters({ dep: b.code })}
            >
              {b.label}
            </Chip>
          ))}
        </Row>
      )}

      <Row label="주거 유형">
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
      </Row>

      <Row label="크기">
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
      </Row>

      <Row label="기간">
        {PERIODS.map((p) => (
          <Chip key={p} active={f.period === p} onClick={() => setFilters({ period: p })}>
            최근 {p}개월
          </Chip>
        ))}
        <label className="ml-2 inline-flex items-center gap-1.5 text-sm text-neutral-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-600"
            checked={f.renew}
            onChange={(e) => setFilters({ renew: e.target.checked })}
          />
          갱신 계약 포함
        </label>
      </Row>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-16 shrink-0 text-xs font-semibold text-neutral-500">{label}</span>
      {children}
    </div>
  );
}
