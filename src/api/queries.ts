// 엔드포인트별 TanStack Query 훅. 컴포넌트는 fetch 대신 이 훅만 쓴다.
// 쿼리 키는 [엔드포인트, 정규화된 파라미터] (TRD FE6). 파라미터는 useFilters().query 를 그대로 받는다 (API2).
// 필터를 바꾸는 동안에는 이전 결과를 흐리게 보인다(keepPreviousData). 상세 화면은 ID 마다 컴포넌트를 새로
// 만들어(key) 다른 지역의 이전 결과가 보이지 않게 한다.

import { keepPreviousData, queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { pickQuery, type FilterKey, type FilterQuery } from '../lib/filters';
import { apiGet, type QueryParams } from './client';
import type {
  BuildingDetailResponse,
  BuildingListResponse,
  BuildingTradesResponse,
  BudgetRecommendationResponse,
  DongDetailResponse,
  DongListResponse,
  GuDetailResponse,
  GuListResponse,
  Meta,
  MonthlyCostsResponse,
  RegionSearchItem,
  SeoulSummaryResponse,
  TradeTab,
} from './types';

/** 엔드포인트마다 받는 공통 필터 키 (API.md 각 절의 Query Parameters) */
const BASE: FilterKey[] = ['house', 'size', 'period', 'renew'];
const KEYS = {
  seoul: BASE,
  list: [...BASE, 'deal', 'dep'],
  detail: [...BASE, 'dep'],
  monthlyCosts: [...BASE, 'dep', 'rate'],
  trades: ['house', 'size', 'renew'],
} satisfies Record<string, FilterKey[]>;

function get<T>(path: string, params?: QueryParams) {
  return queryOptions({
    queryKey: [path, params ?? {}] as const,
    queryFn: ({ signal }) => apiGet<T>(path, params, signal),
  });
}

// ---------- 5.1 설정 ----------

/** 앱 시작 시 한 번 받고 세션 동안 다시 받지 않는다 (API.md 1.3) */
export const metaQuery = queryOptions({
  ...get<Meta>('/meta'),
  staleTime: Infinity,
  gcTime: Infinity,
});

// ---------- 4. 화면 ----------

/** 4.1 동 이름 검색. 필터와 무관 */
export function useRegionSearch(q: string, limit = 8) {
  const query = q.trim();
  return useQuery({
    ...get<RegionSearchItem[]>('/regions/search', { q: query, limit }),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });
}

/** 4.2 서울 전체 요약. 필터 바는 월세일 때만 부른다 (보증금 칩 옆 건수, API.md 1.3) */
export function useSeoulSummary(f: FilterQuery, enabled = true) {
  return useQuery({
    ...get<SeoulSummaryResponse>('/regions/seoul', pickQuery(f, KEYS.seoul)),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** 4.3 구별 지표 목록 (25개 구 전부. 정렬·색 구간은 FE) */
export function useGuList(f: FilterQuery) {
  return useQuery({
    ...get<GuListResponse>('/regions/gus', pickQuery(f, KEYS.list)),
    placeholderData: keepPreviousData,
  });
}

/** 4.4 구 상세 */
export function useGuDetail(sggCd: string, f: FilterQuery) {
  return useQuery({
    ...get<GuDetailResponse>(`/regions/gus/${sggCd}`, pickQuery(f, KEYS.detail)),
    placeholderData: keepPreviousData,
  });
}

/** 4.5 동별 지표 목록. sggCd 가 없으면 서울 전체 상위 N (sort·limit 필수) */
export function useDongList(
  f: FilterQuery,
  opts: { sggCd?: string; sort?: string; limit?: number; minCount?: number } = {},
) {
  return useQuery({
    ...get<DongListResponse>('/regions/dongs', { ...pickQuery(f, KEYS.list), ...opts }),
    placeholderData: keepPreviousData,
  });
}

/** 4.6 동 상세 */
export function useDongDetail(bjdCd: string, f: FilterQuery) {
  return useQuery({
    ...get<DongDetailResponse>(`/regions/dongs/${bjdCd}`, pickQuery(f, KEYS.detail)),
    placeholderData: keepPreviousData,
  });
}

/** 4.7 동 월 부담액. 금리만 바뀌면 이것만 다시 부른다 (API6) */
export function useDongMonthlyCosts(bjdCd: string, f: FilterQuery) {
  return useQuery({
    ...get<MonthlyCostsResponse>(
      `/regions/dongs/${bjdCd}/monthly-costs`,
      pickQuery(f, KEYS.monthlyCosts),
    ),
    placeholderData: keepPreviousData,
  });
}

/** 4.8 동의 건물 목록. "더 보기" 로 다음 페이지를 이어 받는다 */
export function useBuildingList(
  bjdCd: string,
  f: FilterQuery,
  opts: { sort?: 'count' | 'name'; pageSize?: number } = {},
) {
  const params = { bjdCd, ...pickQuery(f, KEYS.detail), ...opts };
  return useInfiniteQuery({
    queryKey: ['/buildings', params] as const,
    queryFn: ({ pageParam, signal }) =>
      apiGet<BuildingListResponse>('/buildings', { ...params, page: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** 4.9 건물 상세 */
export function useBuildingDetail(buildingId: string, f: FilterQuery) {
  return useQuery({
    ...get<BuildingDetailResponse>(`/buildings/${buildingId}`, pickQuery(f, KEYS.detail)),
    placeholderData: keepPreviousData,
  });
}

/** 4.10 건물 월 부담액 */
export function useBuildingMonthlyCosts(buildingId: string, f: FilterQuery) {
  return useQuery({
    ...get<MonthlyCostsResponse>(
      `/buildings/${buildingId}/monthly-costs`,
      pickQuery(f, KEYS.monthlyCosts),
    ),
    placeholderData: keepPreviousData,
  });
}

/** 4.11 건물 개별 실거래 내역. 기간은 항상 24개월이라 period 를 보내지 않는다. "더 보기" 로 이어 받는다 */
export function useBuildingTrades(
  buildingId: string,
  f: FilterQuery,
  opts: { type?: TradeTab; pageSize?: number } = {},
) {
  const path = `/buildings/${buildingId}/trades`;
  const params = { ...pickQuery(f, KEYS.trades), ...opts };
  return useInfiniteQuery({
    queryKey: [path, params] as const,
    queryFn: ({ pageParam, signal }) =>
      apiGet<BuildingTradesResponse>(path, { ...params, page: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** 4.12 예산으로 동 찾기. 파라미터는 toBudgetApiParams 로 만든다 */
export function useBudgetRecommendations(params: Record<string, string>) {
  return useQuery({
    ...get<BudgetRecommendationResponse>('/budget-recommendations', params),
    placeholderData: keepPreviousData,
  });
}
