import { describe, expect, it } from 'vitest';
import { sortByMetric } from './sort';

const items = [
  { id: 'a', median: 200, count: 5 },
  { id: 'b', median: null, count: 0 },
  { id: 'c', median: 100, count: 9 },
  { id: 'd', median: 300, count: 1 },
];
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe('sortByMetric', () => {
  it('high : 중위값 높은 순, 거래 없음은 뒤', () => {
    expect(ids(sortByMetric(items, 'high'))).toEqual(['d', 'a', 'c', 'b']);
  });
  it('low : 낮은 순, 거래 없음은 뒤', () => {
    expect(ids(sortByMetric(items, 'low'))).toEqual(['c', 'a', 'd', 'b']);
  });
  it('count : 거래 많은 순', () => {
    expect(ids(sortByMetric(items, 'count'))).toEqual(['c', 'a', 'd', 'b']);
  });
  it('원본을 바꾸지 않는다', () => {
    sortByMetric(items, 'high');
    expect(ids(items)).toEqual(['a', 'b', 'c', 'd']);
  });
});
