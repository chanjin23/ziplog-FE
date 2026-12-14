import { Check, CircleAlert, TriangleAlert } from 'lucide-react';
import type { JeonseRatioLevel } from '../../api/types';
import { formatPercent } from '../../lib/format';

// 단계 라벨은 PRD F4-3 의 표시 이름이다. meta 는 단계 기준값만 준다 (jeonseRatio.caution/high).
const LEVEL = {
  normal: { label: '일반', Icon: Check, className: 'bg-good text-white' },
  caution: { label: '주의', Icon: TriangleAlert, className: 'bg-warning text-ink' },
  high: { label: '높음', Icon: CircleAlert, className: 'bg-critical text-white' },
} as const satisfies Record<JeonseRatioLevel, unknown>;

/** 전세가율 + 단계. 단계는 서버 level 그대로 (FE10), 색·아이콘·글자를 함께 쓴다 (FE18) */
export function RatioBadge({ ratio, level }: { ratio: number; level: JeonseRatioLevel | null }) {
  const lv = level ? LEVEL[level] : null;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
      {lv && (
        <span
          aria-hidden
          className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${lv.className}`}
        >
          <lv.Icon className="h-3 w-3" strokeWidth={3} />
        </span>
      )}
      <b className="tabular-nums">{formatPercent(ratio)}</b>
      {lv && <span className="text-neutral-600">{lv.label}</span>}
    </span>
  );
}
