// 금액·비율 표시. 금액은 모두 만원 단위 정수다. 화면에서 금액을 표시할 때는 이 파일만 쓴다.

const num = new Intl.NumberFormat('ko-KR');

/** 거래가 없을 때(median: null) 표시 */
export const NO_DEAL = '거래 없음';

/** 98500 → "9억 8,500만", 10000 → "1억", 750 → "750만", null → "거래 없음" */
export function formatMan(value: number | null): string {
  if (value === null) return NO_DEAL;
  const v = Math.round(value);
  if (v >= 10000) {
    const eok = Math.floor(v / 10000);
    const rest = v % 10000;
    return rest ? `${eok}억 ${num.format(rest)}만` : `${eok}억`;
  }
  return `${num.format(v)}만`;
}

/** 지도 범례·축 등 좁은 곳. 98500 → "9.9억", 750 → "750만" */
export function formatManShort(value: number | null): string {
  if (value === null) return '-';
  return value >= 10000 ? `${(value / 10000).toFixed(1)}억` : `${num.format(Math.round(value))}만`;
}

/** 0.74 → "74%", null → "-" */
export function formatPercent(ratio: number | null): string {
  if (ratio === null) return '-';
  return `${Math.round(ratio * 100)}%`;
}

/** 거래 수. 1843 → "1,843건" */
export function formatCount(count: number): string {
  return `${num.format(count)}건`;
}

/** 월. "2026-10" → "2026.10" */
export function formatYm(ym: string): string {
  return ym.replace('-', '.');
}

/** 좁은 축 라벨용 월. "2026-10" → "26.10" */
export function formatYmShort(ym: string): string {
  return ym.slice(2).replace('-', '.');
}

/** 계약일. "2026-10-12" → "2026.10.12" */
export function formatDate(date: string): string {
  return date.replaceAll('-', '.');
}

/** 전용면적. 33.1 → "33.10㎡" (API 는 소수 둘째 자리) */
export function formatArea(area: number): string {
  return `${area.toFixed(2)}㎡`;
}

/**
 * 면적 구간 (하한 초과 · 상한 이하, null 은 제한 없음).
 * (26, 36) → "26~36㎡", (null, 26) → "~26㎡", (50, null) → "50㎡~"
 */
export function formatAreaRange(min: number | null, max: number | null): string {
  if (min === null && max === null) return '전체 면적';
  if (min === null) return `~${max}㎡`;
  if (max === null) return `${min}㎡~`;
  return `${min}~${max}㎡`;
}
