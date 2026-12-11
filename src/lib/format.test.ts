import { describe, expect, it } from 'vitest';
import { formatCount, formatMan, formatManShort, formatPercent } from './format';

describe('formatMan', () => {
  it('억 + 만', () => expect(formatMan(98500)).toBe('9억 8,500만'));
  it('억 딱 떨어짐', () => expect(formatMan(10000)).toBe('1억'));
  it('만 단위', () => expect(formatMan(750)).toBe('750만'));
  it('천 단위 콤마', () => expect(formatMan(3000)).toBe('3,000만'));
  it('반올림', () => expect(formatMan(68.5)).toBe('69만'));
  it('null : 거래 없음', () => expect(formatMan(null)).toBe('거래 없음'));
});

describe('formatManShort', () => {
  it('억', () => expect(formatManShort(98000)).toBe('9.8억'));
  it('만', () => expect(formatManShort(4500)).toBe('4,500만'));
  it('null', () => expect(formatManShort(null)).toBe('-'));
});

describe('formatPercent', () => {
  it('비율', () => expect(formatPercent(0.74)).toBe('74%'));
  it('null', () => expect(formatPercent(null)).toBe('-'));
});

describe('formatCount', () => {
  it('건수', () => expect(formatCount(1843)).toBe('1,843건'));
});
