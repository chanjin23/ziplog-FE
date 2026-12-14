import { describe, expect, it } from 'vitest';
import {
  formatArea,
  formatAreaRange,
  formatCount,
  formatDate,
  formatMan,
  formatManShort,
  formatPercent,
  formatYm,
  formatYmShort,
} from './format';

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

describe('월·날짜', () => {
  it('formatYm', () => expect(formatYm('2026-10')).toBe('2026.10'));
  it('formatYmShort', () => expect(formatYmShort('2026-10')).toBe('26.10'));
  it('formatDate', () => expect(formatDate('2026-10-02')).toBe('2026.10.02'));
});

describe('formatArea', () => {
  it('소수 둘째 자리', () => expect(formatArea(33.1)).toBe('33.10㎡'));
});

describe('formatAreaRange', () => {
  it('하한~상한', () => expect(formatAreaRange(26, 36)).toBe('26~36㎡'));
  it('하한 없음', () => expect(formatAreaRange(null, 26)).toBe('~26㎡'));
  it('상한 없음', () => expect(formatAreaRange(50, null)).toBe('50㎡~'));
  it('둘 다 없음', () => expect(formatAreaRange(null, null)).toBe('전체 면적'));
});
