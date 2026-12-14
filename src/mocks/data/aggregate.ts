// 가짜 서버 집계. 데모 stat()·trendOf()·ratioFor()·dominantBand() 를 API.md 응답 모양으로 옮겼다.
// 실제는 ziplog-api 가 core 를 직접 집계한다 (API.md §8). FE 앱 코드는 이 파일을 쓰지 않는다.

import type {
  DealCards,
  DealType,
  HouseType,
  JeonseRatio,
  MonthlyCostsResponse,
  Period,
  Stat,
  TrendPoint,
} from '../../api/types';
import { mockMeta } from './meta';
import { MONTHS, TREND_MONTHS, type MockTrade } from './trades';

export interface MockFilters {
  house: HouseType[];
  size: string;
  period: 6 | 12;
  renew: boolean;
  deal: DealType;
  dep: string | null;
}

export class BadRequest extends Error {}

const HOUSES = mockMeta.houseTypes.map((h) => h.code);

/** 공통 필터 파라미터 (API.md §2.1). 허용 값 밖이면 BadRequest → 400 COMMON-001 */
export function parseMockFilters(p: URLSearchParams): MockFilters {
  const houseRaw = p.get('house');
  const picked = houseRaw ? HOUSES.filter((h) => houseRaw.split(',').includes(h)) : HOUSES;
  const size = p.get('size') ?? 'all';
  if (size !== 'all' && !mockMeta.sizeBands.some((b) => b.code === size)) throw new BadRequest();
  const periodRaw = p.get('period') ?? '12';
  if (periodRaw !== '6' && periodRaw !== '12') throw new BadRequest();
  const deal = (p.get('deal') ?? 'jeonse') as DealType;
  if (!mockMeta.dealTypes.some((d) => d.code === deal)) throw new BadRequest();
  const dep = p.get('dep');
  if (dep !== null && !mockMeta.depositBands.some((b) => b.code === dep)) throw new BadRequest();
  return {
    house: picked.length ? picked : HOUSES,
    size,
    period: periodRaw === '6' ? 6 : 12,
    renew: p.get('renew') === '1',
    deal,
    dep,
  };
}

export function periodOf(months: 6 | 12): Period {
  return { months, from: MONTHS[TREND_MONTHS - months]!, to: MONTHS[TREND_MONTHS - 1]! };
}

/** 주거 유형·크기·계약 구분. 갱신만 뺀다, 빈 값은 신규 (API20) */
export function matchBase(t: MockTrade, f: MockFilters): boolean {
  if (!f.house.includes(t.house)) return false;
  if (f.size !== 'all' && t.size !== f.size) return false;
  if (!f.renew && t.renew) return false;
  return true;
}

export function inPeriod(t: MockTrade, f: Pick<MockFilters, 'period'>): boolean {
  return t.m >= TREND_MONTHS - f.period;
}

export function valueOf(t: MockTrade): number {
  return t.deal === 'sale' ? t.price! : t.deal === 'jeonse' ? t.deposit! : t.rent!;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const k = s.length >> 1;
  return Math.round(s.length % 2 ? s[k]! : (s[k - 1]! + s[k]!) / 2);
}

export function toStat(values: number[]): Stat {
  return {
    median: median(values),
    count: values.length,
    sampleShortage: values.length < mockMeta.minSample,
  };
}

function matchDeal(t: MockTrade, deal: DealType, dep: string | null): boolean {
  return t.deal === deal && (deal !== 'wolse' || dep === null || t.dep === dep);
}

export function statOf(
  trades: readonly MockTrade[],
  f: MockFilters,
  deal: DealType,
  dep: string | null = null,
): Stat {
  const v: number[] = [];
  for (const t of trades) {
    if (matchDeal(t, deal, dep) && inPeriod(t, f) && matchBase(t, f)) v.push(valueOf(t));
  }
  return toStat(v);
}

/** 24개월 추이. 기간 필터와 무관, 나머지 필터는 적용 (API.md 3.3) */
export function trendOf(
  trades: readonly MockTrade[],
  f: MockFilters,
  deal: DealType,
  dep: string | null = null,
): TrendPoint[] {
  const buckets = MONTHS.map(() => [] as number[]);
  for (const t of trades) {
    if (matchDeal(t, deal, dep) && matchBase(t, f)) buckets[t.m]!.push(valueOf(t));
  }
  return buckets.map((b, i) => ({
    ym: MONTHS[i]!,
    median: median(b),
    count: b.length,
    reporting: i === TREND_MONTHS - 1,
  }));
}

/** dep 생략 시 같은 필터로 서울 전체에서 월세 거래가 가장 많은 구간 (API7, API21) */
export function resolveDep(all: readonly MockTrade[], f: MockFilters): string {
  if (f.dep) return f.dep;
  const counts = new Map<string, number>();
  for (const t of all) {
    if (t.deal === 'wolse' && inPeriod(t, f) && matchBase(t, f))
      counts.set(t.dep!, (counts.get(t.dep!) ?? 0) + 1);
  }
  let best = mockMeta.depositBands[0]!.code;
  for (const b of mockMeta.depositBands) {
    if ((counts.get(b.code) ?? 0) > (counts.get(best) ?? 0)) best = b.code;
  }
  return best;
}

export function wolseBands(trades: readonly MockTrade[], f: MockFilters) {
  return mockMeta.depositBands.map((b) => ({ dep: b.code, ...statOf(trades, f, 'wolse', b.code) }));
}

export function dealCardsOf(trades: readonly MockTrade[], f: MockFilters, dep: string): DealCards {
  return {
    sale: { ...statOf(trades, f, 'sale'), trend: trendOf(trades, f, 'sale') },
    jeonse: { ...statOf(trades, f, 'jeonse'), trend: trendOf(trades, f, 'jeonse') },
    wolse: { bands: wolseBands(trades, f), trendDep: dep, trend: trendOf(trades, f, 'wolse', dep) },
  };
}

// ---------- 전세가율 (API.md 3.5) ----------

/** size=all 이면 그 유형·계산 단위에서 전세 거래가 가장 많은 크기 구간 (API22) */
function dominantSize(trades: readonly MockTrade[], house: HouseType, f: MockFilters): string {
  if (f.size !== 'all') return f.size;
  const counts = new Map<string, number>();
  for (const t of trades) {
    if (t.house === house && t.deal === 'jeonse' && inPeriod(t, f))
      counts.set(t.size, (counts.get(t.size) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const [k, v] of counts) if (best === null || v > counts.get(best)!) best = k;
  return best ?? mockMeta.sizeBands[0]!.code;
}

function ratioParts(trades: readonly MockTrade[], house: HouseType, size: string, f: MockFilters) {
  const s: number[] = [];
  const j: number[] = [];
  for (const t of trades) {
    if (t.house !== house || t.size !== size || !inPeriod(t, f)) continue;
    if (t.deal === 'sale') s.push(t.price!);
    else if (t.deal === 'jeonse' && (f.renew || !t.renew)) j.push(t.deposit!);
  }
  return { sale: median(s), jeonse: median(j), saleCount: s.length, jeonseCount: j.length };
}

function toRatio(
  parts: ReturnType<typeof ratioParts>,
  house: HouseType,
  size: string,
  basis: 'building' | 'dong',
): JeonseRatio {
  const ratio =
    parts.sale && parts.jeonse ? Math.round((parts.jeonse / parts.sale) * 100) / 100 : null;
  const { caution, high } = mockMeta.jeonseRatio;
  return {
    houseType: house,
    size,
    ratio,
    level: ratio === null ? null : ratio >= high ? 'high' : ratio >= caution ? 'caution' : 'normal',
    basis,
    saleCount: parts.saleCount,
    jeonseCount: parts.jeonseCount,
    sampleShortage: parts.saleCount < mockMeta.minSample || parts.jeonseCount < mockMeta.minSample,
  };
}

export function dongRatio(
  dongTrades: readonly MockTrade[],
  house: HouseType,
  f: MockFilters,
): JeonseRatio {
  const size = dominantSize(dongTrades, house, f);
  return toRatio(ratioParts(dongTrades, house, size, f), house, size, 'dong');
}

/** 건물 우선. 건물 표본이 minSampleBuilding 미만이면 동 × 유형 × 크기 (F4-2) */
export function buildingRatio(
  buildingTrades: readonly MockTrade[],
  dongTrades: readonly MockTrade[],
  house: HouseType,
  f: MockFilters,
): JeonseRatio {
  const size = dominantSize(buildingTrades, house, f);
  const b = ratioParts(buildingTrades, house, size, f);
  const min = mockMeta.minSampleBuilding;
  if (b.sale && b.jeonse && b.saleCount >= min && b.jeonseCount >= min)
    return toRatio(b, house, size, 'building');
  return toRatio(ratioParts(dongTrades, house, size, f), house, size, 'dong');
}

// ---------- 월 부담액 (API.md 4.7) ----------

/** 월세 + 보증금 × 금리 ÷ 12. 거래마다 계산한 뒤 중위값 (API6) */
export function monthlyCostsOf(
  trades: readonly MockTrade[],
  f: MockFilters,
  rate: number,
  dep: string,
): MonthlyCostsResponse {
  const r = rate / 100;
  const j: number[] = [];
  const w: number[] = [];
  for (const t of trades) {
    if (!inPeriod(t, f) || !matchBase(t, f)) continue;
    if (t.deal === 'jeonse') j.push((t.deposit! * r) / 12);
    else if (t.deal === 'wolse' && t.dep === dep) w.push(t.rent! + (t.deposit! * r) / 12);
  }
  return {
    rate,
    jeonse: { median: median(j), count: j.length },
    wolse: { dep, median: median(w), count: w.length },
  };
}
