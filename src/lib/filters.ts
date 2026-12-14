// URL 쿼리 ↔ 필터 상태. 필터의 유일한 원천은 URL 쿼리다 (TRD FE5, 규칙은 §1.5).
// - 기본값은 URL 에서 생략한다
// - 모르는 값은 버리고 기본값을 쓴다
// - 허용 값 목록의 원천은 /api/meta 다 (FE9). 그래서 parse·serialize 모두 meta 를 받는다
// 정규화된 쿼리는 이름·값 그대로 API 에 넘긴다 (API2). 예외는 /budget 전용 키 (toBudgetApiParams).

import type { DealType, HouseType, Meta, PeriodMonths } from '../api/types';

export type SortOrder = 'high' | 'low' | 'count';
export type BudgetSort = 'count' | 'low';

export interface Filters {
  deal: DealType;
  /** meta.houseTypes 순서. 최소 하나 */
  house: HouseType[];
  size: string;
  period: PeriodMonths;
  renew: boolean;
  /** 월세 보증금 구간. 없으면 서버가 기본 구간을 골라 응답에 담는다 (API7) */
  dep: string | null;
  /** 월 부담액 금리(%). monthly-costs 호출에만 쓴다 */
  rate: number;
  sort: SortOrder;
}

/** 필터 정규화에 필요한 meta 부분 */
export type FilterMeta = Pick<
  Meta,
  'houseTypes' | 'dealTypes' | 'sizeBands' | 'depositBands' | 'defaultRate'
>;

/** 공통 필터 키. URL·API 에서 이 순서로 쓴다 */
export const FILTER_KEYS = [
  'deal',
  'house',
  'size',
  'period',
  'renew',
  'dep',
  'rate',
  'sort',
] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

/** 정규화된 필터 쿼리. API 파라미터·쿼리 키로 그대로 쓴다 */
export type FilterQuery = Partial<Record<FilterKey, string>>;

const SIZE_ALL = 'all';
const PERIODS: readonly PeriodMonths[] = [6, 12];
const SORTS: readonly SortOrder[] = ['high', 'low', 'count'];
const RATE_MIN = 0;
const RATE_MAX = 20; // API.md 4.7 rate 허용 범위

export function defaultFilters(meta: FilterMeta): Filters {
  return {
    deal: 'jeonse',
    house: meta.houseTypes.map((h) => h.code),
    size: SIZE_ALL,
    period: 12,
    renew: false,
    dep: null,
    rate: meta.defaultRate,
    sort: 'high',
  };
}

function parseRate(raw: string | null, fallback: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= RATE_MIN && n <= RATE_MAX ? n : fallback;
}

export function parseFilters(search: URLSearchParams, meta: FilterMeta): Filters {
  const d = defaultFilters(meta);

  const deal = search.get('deal');
  const size = search.get('size');
  const period = Number(search.get('period'));
  const dep = search.get('dep');
  const sort = search.get('sort');

  const houseRaw = search.get('house');
  const picked = houseRaw ? new Set(houseRaw.split(',')) : null;
  const house = picked ? d.house.filter((h) => picked.has(h)) : d.house;

  return {
    deal: meta.dealTypes.find((t) => t.code === deal)?.code ?? d.deal,
    house: house.length ? house : d.house,
    size: size !== null && meta.sizeBands.some((b) => b.code === size) ? size : d.size,
    period: PERIODS.find((p) => p === period) ?? d.period,
    renew: search.get('renew') === '1',
    dep: dep !== null && meta.depositBands.some((b) => b.code === dep) ? dep : d.dep,
    rate: parseRate(search.get('rate'), d.rate),
    sort: SORTS.find((s) => s === sort) ?? d.sort,
  };
}

/** 기본값을 뺀 정규화 쿼리. 키 순서는 FILTER_KEYS */
export function toFilterQuery(f: Filters, meta: FilterMeta): FilterQuery {
  const d = defaultFilters(meta);
  const q: FilterQuery = {};
  if (f.deal !== d.deal) q.deal = f.deal;
  const house = d.house.filter((h) => f.house.includes(h));
  if (house.length && house.length !== d.house.length) q.house = house.join(',');
  if (f.size !== d.size) q.size = f.size;
  if (f.period !== d.period) q.period = String(f.period);
  if (f.renew) q.renew = '1';
  if (f.dep) q.dep = f.dep;
  if (f.rate !== d.rate) q.rate = String(f.rate);
  if (f.sort !== d.sort) q.sort = f.sort;
  return q;
}

export function serializeFilters(f: Filters, meta: FilterMeta): URLSearchParams {
  return new URLSearchParams(toFilterQuery(f, meta));
}

/**
 * 필터 일부를 바꾼다.
 * - deal 을 바꾸면 dep 를 지운다 (§1.5)
 * - house 를 비우려 하면 바꾸지 않는다 (최소 하나)
 */
export function updateFilters(current: Filters, patch: Partial<Filters>): Filters {
  const next = { ...current, ...patch };
  if (patch.deal !== undefined && patch.deal !== current.deal && patch.dep === undefined) {
    next.dep = null;
  }
  if (patch.house !== undefined && patch.house.length === 0) next.house = current.house;
  return next;
}

/**
 * 현재 URL 쿼리에서 공통 필터 키만 새 값으로 바꾼다. 다른 키(/budget 전용 키 등)는 남긴다.
 * 공통 필터 키가 먼저, 나머지는 원래 순서로 뒤에 온다.
 */
export function mergeFilterSearch(
  current: URLSearchParams,
  f: Filters,
  meta: FilterMeta,
): URLSearchParams {
  const next = serializeFilters(f, meta);
  const keys: readonly string[] = FILTER_KEYS;
  for (const [key, value] of current) {
    if (!keys.includes(key)) next.append(key, value);
  }
  return next;
}

/** 엔드포인트가 받는 키만 고른다. 쿼리 키·API 파라미터로 쓴다 */
export function pickQuery<K extends FilterKey>(q: FilterQuery, keys: readonly K[]): FilterQuery {
  const out: FilterQuery = {};
  for (const k of keys) {
    const v = q[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// ---------- /budget 전용 키 ----------

export interface BudgetFilters {
  bt: DealType;
  maxPrice: number;
  maxDep: number;
  maxRent: number;
  bsort: BudgetSort;
}

export type BudgetMeta = Pick<Meta, 'dealTypes' | 'budgetDefaults'>;

export const BUDGET_KEYS = ['bt', 'maxPrice', 'maxDep', 'maxRent', 'bsort'] as const;
const BUDGET_SORTS: readonly BudgetSort[] = ['count', 'low'];

export function defaultBudget(meta: BudgetMeta, bt: DealType = 'wolse'): BudgetFilters {
  const b = meta.budgetDefaults;
  return {
    bt,
    maxPrice: b.maxPrice,
    maxDep: bt === 'jeonse' ? b.jeonseMaxDeposit : b.wolseMaxDeposit,
    maxRent: b.maxRent,
    bsort: 'count',
  };
}

function parseAmount(raw: string | null, fallback: number): number {
  if (raw === null || !/^\d+$/.test(raw)) return fallback;
  const n = Number(raw);
  return n > 0 ? n : fallback;
}

export function parseBudget(search: URLSearchParams, meta: BudgetMeta): BudgetFilters {
  const btRaw = search.get('bt');
  const bt = meta.dealTypes.find((t) => t.code === btRaw)?.code ?? 'wolse';
  const d = defaultBudget(meta, bt);
  const bsort = search.get('bsort');
  return {
    bt,
    maxPrice: parseAmount(search.get('maxPrice'), d.maxPrice),
    maxDep: parseAmount(search.get('maxDep'), d.maxDep),
    maxRent: parseAmount(search.get('maxRent'), d.maxRent),
    bsort: BUDGET_SORTS.find((s) => s === bsort) ?? d.bsort,
  };
}

/** 기본값을 뺀 /budget 전용 쿼리. 기본 보증금은 bt 에 따라 다르다 */
export function toBudgetQuery(b: BudgetFilters, meta: BudgetMeta): Record<string, string> {
  const d = defaultBudget(meta, b.bt);
  const q: Record<string, string> = {};
  if (b.bt !== 'wolse') q.bt = b.bt;
  if (b.maxPrice !== d.maxPrice) q.maxPrice = String(b.maxPrice);
  if (b.maxDep !== d.maxDep) q.maxDep = String(b.maxDep);
  if (b.maxRent !== d.maxRent) q.maxRent = String(b.maxRent);
  if (b.bsort !== d.bsort) q.bsort = b.bsort;
  return q;
}

/**
 * GET /api/budget-recommendations 파라미터 (API.md 4.12).
 * 이름을 바꿔 보낸다: bt→deal, maxDep→maxDeposit, bsort→sort. 거래 유형별 필수 상한만 넣는다.
 */
export function toBudgetApiParams(b: BudgetFilters, common: FilterQuery): Record<string, string> {
  const p: Record<string, string> = {
    ...pickQuery(common, ['house', 'size', 'period', 'renew']),
    deal: b.bt,
    sort: b.bsort,
  };
  if (b.bt === 'sale') p.maxPrice = String(b.maxPrice);
  else p.maxDeposit = String(b.maxDep);
  if (b.bt === 'wolse') p.maxRent = String(b.maxRent);
  return p;
}

/**
 * 예산 조건 일부를 바꾼다.
 * - bt 를 바꾸면 보증금 상한은 새 거래 유형의 기본값으로 돌린다 (전세·월세 기본값이 다르다, §1.5)
 */
export function updateBudget(
  current: BudgetFilters,
  patch: Partial<BudgetFilters>,
  meta: BudgetMeta,
): BudgetFilters {
  const next = { ...current, ...patch };
  if (patch.bt !== undefined && patch.bt !== current.bt && patch.maxDep === undefined) {
    next.maxDep = defaultBudget(meta, patch.bt).maxDep;
  }
  return next;
}

/** 현재 URL 쿼리에서 /budget 전용 키만 새 값으로 바꾼다. 공통 필터 키는 남긴다 */
export function mergeBudgetSearch(
  current: URLSearchParams,
  b: BudgetFilters,
  meta: BudgetMeta,
): URLSearchParams {
  const keys: readonly string[] = BUDGET_KEYS;
  const next = new URLSearchParams();
  for (const [key, value] of current) {
    if (!keys.includes(key)) next.append(key, value);
  }
  for (const [key, value] of Object.entries(toBudgetQuery(b, meta))) next.set(key, value);
  return next;
}

/** 쿼리 객체 → "?a=1&b=2" (비면 ""). 링크의 search 로 쓴다 */
export function searchOf(q: Record<string, string | undefined>): string {
  const s = new URLSearchParams();
  for (const [key, value] of Object.entries(q)) {
    if (value !== undefined && value !== '') s.set(key, value);
  }
  const qs = s.toString();
  return qs ? `?${qs}` : '';
}
