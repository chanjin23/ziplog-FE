import { describe, expect, it } from 'vitest';
import { binOf, binsOfItems, quantileBins } from './colorBins';

describe('quantileBins', () => {
  it('10개 값 : 20·40·60·80% 위치', () => {
    expect(quantileBins([10, 1, 9, 2, 8, 3, 7, 4, 6, 5])).toEqual([3, 5, 7, 9]);
  });
  it('빈 배열', () => expect(quantileBins([])).toEqual([]));
  it('값 하나', () => expect(quantileBins([7])).toEqual([7, 7, 7, 7]));
});

describe('binOf', () => {
  const th = [3, 5, 7, 9];
  it('최소', () => expect(binOf(1, th)).toBe(0));
  it('경계값은 위 단계', () => expect(binOf(5, th)).toBe(2));
  it('최대', () => expect(binOf(10, th)).toBe(4));
});

describe('binsOfItems', () => {
  it('거래 없는 항목은 빼고 계산', () => {
    const items = [
      { median: 100, count: 3 },
      { median: null, count: 0 },
      { median: 300, count: 1 },
      { median: 999, count: 0 },
    ];
    expect(binsOfItems(items)).toEqual([100, 100, 300, 300]);
  });
});
