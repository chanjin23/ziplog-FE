// 지도 단계구분도 색 구간 (분위수 5단계). 서버 값을 다시 계산하지 않고 색 구간만 FE 가 정한다 (TRD FE10).
// 데모 quantileBins / binOf 와 같다.

export const BIN_COUNT = 5;

interface Valued {
  median: number | null;
  count: number;
}

/** 경계값 4개 (20·40·60·80% 분위). 값이 없으면 빈 배열 */
export function quantileBins(values: readonly number[]): number[] {
  const s = [...values].sort((a, b) => a - b);
  if (!s.length) return [];
  return [0.2, 0.4, 0.6, 0.8].map((q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]!);
}

/** 0~4 단계. 경계값 이상이면 한 단계씩 올라간다 */
export function binOf(value: number, thresholds: readonly number[]): number {
  return thresholds.filter((t) => value >= t).length;
}

/** 거래가 있는 항목만으로 경계값을 만든다 */
export function binsOfItems(items: readonly Valued[]): number[] {
  return quantileBins(
    items.flatMap((it) => (it.count > 0 && it.median !== null ? [it.median] : [])),
  );
}
