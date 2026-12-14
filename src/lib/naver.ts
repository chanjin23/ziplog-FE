// 네이버부동산 바로가기 (PRD F5). 내부 ID·크롤링 없이 이름 검색 링크만 만든다 (F5-2, API12).
// 정확한 URL 형식은 열린 이슈다 (PRD P-O6). 데모와 같은 형식을 임시로 쓴다.

const NAVER_SEARCH = 'https://m.land.naver.com/search/result/';

/** 검색어 조각을 공백으로 잇고 인코딩한다. 빈 조각은 뺀다 */
export function naverSearchUrl(...parts: (string | null | undefined)[]): string {
  const query = parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(' ');
  return NAVER_SEARCH + encodeURIComponent(query);
}
