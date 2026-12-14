import { describe, expect, it } from 'vitest';
import { mockMeta as meta } from '../mocks/data/meta';
import {
  defaultFilters,
  mergeBudgetSearch,
  mergeFilterSearch,
  parseBudget,
  parseFilters,
  pickQuery,
  searchOf,
  serializeFilters,
  toBudgetApiParams,
  toBudgetQuery,
  toFilterQuery,
  updateBudget,
  updateFilters,
} from './filters';

const parse = (qs: string) => parseFilters(new URLSearchParams(qs), meta);
const roundTrip = (qs: string) => serializeFilters(parse(qs), meta).toString();

describe('parseFilters', () => {
  it('빈 쿼리 : 기본값', () => {
    expect(parse('')).toEqual({
      deal: 'jeonse',
      house: ['apt', 'villa', 'officetel'],
      size: 'all',
      period: 12,
      renew: false,
      dep: null,
      rate: 4.0,
      sort: 'high',
    });
  });

  it('허용 값 : 그대로 읽는다', () => {
    expect(
      parse('deal=wolse&house=villa&size=r15&period=6&renew=1&dep=d2&rate=3.5&sort=count'),
    ).toEqual({
      deal: 'wolse',
      house: ['villa'],
      size: 'r15',
      period: 6,
      renew: true,
      dep: 'd2',
      rate: 3.5,
      sort: 'count',
    });
  });

  it('모르는 값 : 버리고 기본값', () => {
    const f = parse('deal=rent&size=r9&period=3&renew=yes&dep=d9&rate=abc&sort=up');
    expect(f).toEqual(defaultFilters(meta));
  });

  it('rate 범위 밖 : 기본 금리', () => {
    expect(parse('rate=-1').rate).toBe(4.0);
    expect(parse('rate=20.5').rate).toBe(4.0);
    expect(parse('rate=0').rate).toBe(0);
  });

  it('house : 모르는 값은 무시하고 meta 순서로 정렬, 중복 제거', () => {
    expect(parse('house=officetel,foo,apt,apt').house).toEqual(['apt', 'officetel']);
  });

  it('house : 모르는 값만 있으면 셋 다', () => {
    expect(parse('house=foo,bar').house).toEqual(['apt', 'villa', 'officetel']);
    expect(parse('house=').house).toEqual(['apt', 'villa', 'officetel']);
  });
});

describe('serializeFilters', () => {
  it('기본값 : 모두 생략', () => {
    expect(serializeFilters(defaultFilters(meta), meta).toString()).toBe('');
  });

  it('house 셋 다 : 생략', () => {
    expect(roundTrip('house=villa,apt,officetel')).toBe('');
  });

  it('키 순서가 고정이라 같은 조건이면 같은 쿼리', () => {
    expect(roundTrip('sort=low&period=6&deal=sale')).toBe('deal=sale&period=6&sort=low');
  });

  it('정규화 후 다시 파싱해도 같다', () => {
    const qs = 'deal=wolse&house=apt,villa&size=r2&period=6&renew=1&dep=d1&rate=3&sort=count';
    expect(roundTrip(roundTrip(qs))).toBe(roundTrip(qs));
    expect(roundTrip(qs)).toBe(
      'deal=wolse&house=apt%2Cvilla&size=r2&period=6&renew=1&dep=d1&rate=3&sort=count',
    );
  });
});

describe('updateFilters', () => {
  const wolse = parse('deal=wolse&dep=d2');

  it('deal 변경 : dep 제거', () => {
    expect(updateFilters(wolse, { deal: 'jeonse' }).dep).toBeNull();
  });

  it('deal 그대로 : dep 유지', () => {
    expect(updateFilters(wolse, { deal: 'wolse', size: 'r1' }).dep).toBe('d2');
  });

  it('house 를 비우려 하면 : 바꾸지 않는다', () => {
    expect(updateFilters(parse('house=villa'), { house: [] }).house).toEqual(['villa']);
  });
});

describe('mergeFilterSearch', () => {
  it('공통 필터만 바꾸고 다른 키는 남긴다', () => {
    const current = new URLSearchParams('bt=jeonse&deal=sale&maxDep=20000');
    const next = mergeFilterSearch(current, parse('size=r2'), meta);
    expect(next.toString()).toBe('size=r2&bt=jeonse&maxDep=20000');
  });
});

describe('pickQuery', () => {
  it('엔드포인트가 받는 키만', () => {
    const q = toFilterQuery(parse('deal=wolse&size=r2&rate=3&sort=low'), meta);
    expect(pickQuery(q, ['size', 'deal', 'dep'])).toEqual({ deal: 'wolse', size: 'r2' });
  });
});

describe('budget', () => {
  const parseB = (qs: string) => parseBudget(new URLSearchParams(qs), meta);

  it('빈 쿼리 : 월세 기본 예산', () => {
    expect(parseB('')).toEqual({
      bt: 'wolse',
      maxPrice: 60000,
      maxDep: 3000,
      maxRent: 60,
      bsort: 'count',
    });
  });

  it('전세 : 보증금 기본값이 전세용', () => {
    expect(parseB('bt=jeonse').maxDep).toBe(25000);
  });

  it('잘못된 금액 : 기본값', () => {
    expect(parseB('maxDep=-5&maxRent=1.5&maxPrice=0')).toMatchObject({
      maxDep: 3000,
      maxRent: 60,
      maxPrice: 60000,
    });
  });

  it('기본값은 쿼리에서 생략', () => {
    expect(toBudgetQuery(parseB('bt=jeonse&maxDep=25000'), meta)).toEqual({ bt: 'jeonse' });
    expect(toBudgetQuery(parseB('maxRent=50&bsort=low'), meta)).toEqual({
      maxRent: '50',
      bsort: 'low',
    });
  });

  it('API 파라미터 : 이름을 바꾸고 거래 유형별 상한만', () => {
    const common = toFilterQuery(parse('deal=sale&size=r15&sort=low&rate=3'), meta);
    expect(toBudgetApiParams(parseB('maxDep=2000'), common)).toEqual({
      size: 'r15',
      deal: 'wolse',
      sort: 'count',
      maxDeposit: '2000',
      maxRent: '60',
    });
    expect(toBudgetApiParams(parseB('bt=sale'), {})).toEqual({
      deal: 'sale',
      sort: 'count',
      maxPrice: '60000',
    });
    expect(toBudgetApiParams(parseB('bt=jeonse'), {})).toEqual({
      deal: 'jeonse',
      sort: 'count',
      maxDeposit: '25000',
    });
  });
});

describe('updateBudget', () => {
  const wolse = parseBudget(new URLSearchParams('maxDep=2000'), meta);

  it('bt 변경 : 보증금 상한을 새 거래 유형 기본값으로', () =>
    expect(updateBudget(wolse, { bt: 'jeonse' }, meta).maxDep).toBe(
      meta.budgetDefaults.jeonseMaxDeposit,
    ));
  it('bt 그대로 : 보증금 상한 유지', () =>
    expect(updateBudget(wolse, { maxRent: 50 }, meta).maxDep).toBe(2000));
});

describe('mergeBudgetSearch', () => {
  it('예산 키만 바꾸고 공통 필터 키는 남긴다, 기본값은 생략', () => {
    const current = new URLSearchParams('size=r15&bt=jeonse&maxDep=20000');
    const b = parseBudget(new URLSearchParams('maxRent=50'), meta);
    expect(mergeBudgetSearch(current, b, meta).toString()).toBe('size=r15&maxRent=50');
  });
});

describe('searchOf', () => {
  it('빈 값은 빼고 ? 를 붙인다', () =>
    expect(searchOf({ deal: 'wolse', dep: undefined, size: '' })).toBe('?deal=wolse'));
  it('비면 빈 문자열', () => expect(searchOf({})).toBe(''));
});
