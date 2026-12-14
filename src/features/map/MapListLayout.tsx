import { BarChart3 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';

const TABS = [
  { code: 'list', label: '목록' },
  { code: 'map', label: '지도' },
] as const;

/**
 * 지도 + 순위 목록. 데스크톱은 나란히, 모바일은 목록이 먼저이고 지도는 탭으로 전환한다 (PRD F1-1).
 */
export function MapListLayout({
  title,
  map,
  list,
  status,
}: {
  title: string;
  map: ReactNode;
  list: ReactNode;
  /** 제목 아래 보조 줄 (집계 기간 등) */
  status?: ReactNode;
}) {
  const [tab, setTab] = useState<'list' | 'map'>('list');
  return (
    <section aria-label={title}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BarChart3 aria-hidden className="h-5 w-5 text-brand-600" />
            {title}
          </h2>
          {status && <p className="text-xs text-neutral-500">{status}</p>}
        </div>
        <div className="lg:hidden">
          <Segmented label="보기 방식" options={TABS} value={tab} onChange={setTab} size="sm" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-5 lg:items-start">
        <Card className={`lg:col-span-3 ${tab === 'map' ? '' : 'hidden lg:block'}`}>{map}</Card>
        <Card
          className={`lg:col-span-2 lg:max-h-[640px] lg:overflow-y-auto ${tab === 'list' ? '' : 'hidden lg:block'}`}
        >
          {list}
        </Card>
      </div>
    </section>
  );
}
