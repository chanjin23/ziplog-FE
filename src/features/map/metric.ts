import { labelOf } from '../../api/meta';
import type { DealType, Meta } from '../../api/types';
import { formatMan, formatManShort } from '../../lib/format';

/** 지도·목록 지표 이름. 라벨은 meta 에서 (FE9) */
export function metricLabel(meta: Meta, deal: DealType, dep: string | null): string {
  if (deal === 'sale') return `${labelOf(meta.dealTypes, 'sale')} 중위가`;
  if (deal === 'jeonse') return `${labelOf(meta.dealTypes, 'jeonse')} 보증금 중위가`;
  const band = dep ? ` (보증금 ${labelOf(meta.depositBands, dep)})` : '';
  return `${labelOf(meta.dealTypes, 'wolse')} 중위값${band}`;
}

/** 거래 유형별 값 표시. 월세는 "월 62만" */
export function metricFormat(deal: DealType) {
  return deal === 'wolse'
    ? { full: (v: number) => `월 ${formatMan(v)}`, short: (v: number) => formatManShort(v) }
    : { full: (v: number) => formatMan(v), short: (v: number) => formatManShort(v) };
}
