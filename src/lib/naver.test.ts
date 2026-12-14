import { describe, expect, it } from 'vitest';
import { naverSearchUrl } from './naver';

describe('naverSearchUrl', () => {
  it('조각을 공백으로 잇고 인코딩', () =>
    expect(naverSearchUrl('역삼동', '역삼그린빌')).toBe(
      'https://m.land.naver.com/search/result/%EC%97%AD%EC%82%BC%EB%8F%99%20%EC%97%AD%EC%82%BC%EA%B7%B8%EB%A6%B0%EB%B9%8C',
    ));
  it('빈 조각은 뺀다', () =>
    expect(naverSearchUrl(' 강남구 ', null, '')).toBe(
      'https://m.land.naver.com/search/result/%EA%B0%95%EB%82%A8%EA%B5%AC',
    ));
});
