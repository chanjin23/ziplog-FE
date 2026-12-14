// MSW 핸들러. API.md 계약대로 응답한다 (TRD FE11). API.md 가 바뀌면 같은 작업에서 고친다.
// 데이터는 데모 buildData() 를 옮긴 data/trades.ts, 집계는 data/aggregate.ts.

import { delay, http, HttpResponse } from 'msw';
import type {
  BudgetRecommendationItem,
  BudgetRecommendationResponse,
  BuildingDetailResponse,
  BuildingListItem,
  BuildingListResponse,
  BuildingTrade,
  BuildingTradesResponse,
  DealType,
  DongDetailResponse,
  DongListItem,
  DongListResponse,
  ErrorResponse,
  GuDetailResponse,
  GuListResponse,
  HouseType,
  PageResponse,
  RegionSearchItem,
  SeoulSummaryResponse,
} from '../api/types';
import {
  BadRequest,
  buildingRatio,
  dealCardsOf,
  dongRatio,
  inPeriod,
  matchBase,
  median,
  monthlyCostsOf,
  parseMockFilters,
  periodOf,
  resolveDep,
  statOf,
  valueOf,
  wolseBands,
  type MockFilters,
} from './data/aggregate';
import { mockMeta } from './data/meta';
import { contractTypeOf, mockData, MONTHS, TREND_MONTHS, type MockTrade } from './data/trades';

function error(status: number, code: string, message: string) {
  return HttpResponse.json<ErrorResponse>({ success: false, code, message }, { status });
}

const badRequest = () => error(400, 'COMMON-001', '잘못된 요청 파라미터입니다.');
const noGu = () => error(404, 'REGION-001', '해당 구를 찾을 수 없습니다.');
const noDong = () => error(404, 'REGION-002', '해당 동을 찾을 수 없습니다.');
const noBuilding = () => error(404, 'BUILDING-001', '해당 건물을 찾을 수 없습니다.');

/** 공통 필터를 읽고, 허용 값 밖이면 400 COMMON-001 */
async function withFilters(
  request: Request,
  fn: (f: MockFilters, p: URLSearchParams) => Response,
  ms = 250,
) {
  await delay(ms);
  const p = new URL(request.url).searchParams;
  try {
    return fn(parseMockFilters(p), p);
  } catch (e) {
    if (e instanceof BadRequest) return badRequest();
    throw e;
  }
}

function intParam(p: URLSearchParams, key: string, def: number, min: number, max: number): number {
  const raw = p.get(key);
  if (raw === null) return def;
  if (!/^\d+$/.test(raw)) throw new BadRequest();
  const n = Number(raw);
  if (n < min || n > max) throw new BadRequest();
  return n;
}

function paginate<T>(items: T[], p: URLSearchParams): PageResponse<T> {
  const page = intParam(p, 'page', 0, 0, 100000);
  const pageSize = intParam(p, 'pageSize', 30, 1, 100);
  const content = items.slice(page * pageSize, (page + 1) * pageSize);
  return {
    content,
    page,
    pageSize,
    totalElements: items.length,
    hasNext: (page + 1) * pageSize < items.length,
  };
}

const ymd = (t: MockTrade) => `${MONTHS[t.m]}-${String(t.day).padStart(2, '0')}`;

function withinBudget(t: MockTrade, deal: DealType, b: Record<string, number>): boolean {
  if (deal === 'sale') return t.price! <= b.maxPrice!;
  if (deal === 'jeonse') return t.deposit! <= b.maxDeposit!;
  return t.deposit! <= b.maxDeposit! && t.rent! <= b.maxRent!;
}

export const handlers = [
  // 5.1 설정값·기준일
  http.get('/api/meta', async () => {
    await delay(150);
    return HttpResponse.json(mockMeta);
  }),

  // 4.1 동 이름 검색
  http.get('/api/regions/search', async ({ request }) => {
    await delay(100);
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 8) || 8, 20);
    if (!q) return HttpResponse.json<RegionSearchItem[]>([]);
    const items = mockData()
      .gus.flatMap((g) =>
        g.dongs
          .filter((d) => `${g.name} ${d.name}`.includes(q))
          .map((d) => ({
            sggCd: g.sggCd,
            guName: g.name,
            bjdCd: d.bjdCd,
            dongName: d.name,
            tradeCount: d.trades.length,
          })),
      )
      .sort((a, b) => b.tradeCount - a.tradeCount)
      .slice(0, limit);
    return HttpResponse.json(items);
  }),

  // 4.2 서울 전체 요약
  http.get('/api/regions/seoul', ({ request }) =>
    withFilters(request, (f) => {
      const all = mockData().all;
      const body: SeoulSummaryResponse = {
        period: periodOf(f.period),
        tradeCount: all.filter((t) => inPeriod(t, f) && matchBase(t, f)).length,
        sale: statOf(all, f, 'sale'),
        jeonse: statOf(all, f, 'jeonse'),
        wolse: { bands: wolseBands(all, f) },
      };
      return HttpResponse.json(body);
    }),
  ),

  // 4.3 구별 지표 목록
  http.get('/api/regions/gus', ({ request }) =>
    withFilters(request, (f) => {
      const data = mockData();
      const dep = f.deal === 'wolse' ? resolveDep(data.all, f) : null;
      const body: GuListResponse = {
        period: periodOf(f.period),
        deal: f.deal,
        dep,
        items: data.gus.map((g) => ({
          sggCd: g.sggCd,
          name: g.name,
          ...statOf(g.trades, f, f.deal, dep),
        })),
      };
      return HttpResponse.json(body);
    }),
  ),

  // 4.4 구 상세
  http.get('/api/regions/gus/:sggCd', ({ request, params }) =>
    withFilters(request, (f) => {
      const data = mockData();
      const gu = data.guMap.get(String(params.sggCd));
      if (!gu) return noGu();
      const body: GuDetailResponse = {
        sggCd: gu.sggCd,
        name: gu.name,
        dongCount: gu.dongs.length,
        tradeCount24m: gu.trades.length,
        period: periodOf(f.period),
        ...dealCardsOf(gu.trades, f, resolveDep(data.all, f)),
      };
      return HttpResponse.json(body);
    }),
  ),

  // 4.5 동별 지표 목록
  http.get('/api/regions/dongs', ({ request }) =>
    withFilters(request, (f, p) => {
      const data = mockData();
      const dep = f.deal === 'wolse' ? resolveDep(data.all, f) : null;
      const sggCd = p.get('sggCd');
      const toItem = (d: (typeof data.gus)[number]['dongs'][number]): DongListItem => ({
        bjdCd: d.bjdCd,
        name: d.name,
        sggCd: d.gu.sggCd,
        guName: d.gu.name,
        ...statOf(d.trades, f, f.deal, dep),
      });
      const minCount = intParam(p, 'minCount', 0, 0, 1000000);
      let items: DongListItem[];
      if (sggCd) {
        const gu = data.guMap.get(sggCd);
        if (!gu) return noGu();
        items = gu.dongs.map(toItem).filter((it) => it.count >= minCount);
      } else {
        const sort = p.get('sort');
        if (sort !== 'high' && sort !== 'low' && sort !== 'count') return badRequest();
        const limit = intParam(p, 'limit', -1, 1, 50);
        if (limit < 0) return badRequest();
        items = data.gus
          .flatMap((g) => g.dongs.map(toItem))
          .filter((it) => it.count > 0 && it.count >= minCount)
          .sort((a, b) =>
            sort === 'count'
              ? b.count - a.count
              : sort === 'low'
                ? a.median! - b.median!
                : b.median! - a.median!,
          )
          .slice(0, limit);
      }
      const body: DongListResponse = { period: periodOf(f.period), deal: f.deal, dep, items };
      return HttpResponse.json(body);
    }),
  ),

  // 4.6 동 상세
  http.get('/api/regions/dongs/:bjdCd', ({ request, params }) =>
    withFilters(request, (f) => {
      const data = mockData();
      const dong = data.dongMap.get(String(params.bjdCd));
      if (!dong) return noDong();
      const body: DongDetailResponse = {
        bjdCd: dong.bjdCd,
        name: dong.name,
        sggCd: dong.gu.sggCd,
        guName: dong.gu.name,
        buildingCount: dong.buildings.filter((b) => b.trades.length > 0).length,
        tradeCount24m: dong.trades.length,
        period: periodOf(f.period),
        ...dealCardsOf(dong.trades, f, resolveDep(data.all, f)),
        jeonseRatios: f.house.map((h) => dongRatio(dong.trades, h, f)),
      };
      return HttpResponse.json(body);
    }),
  ),

  // 4.7 동 월 부담액
  http.get('/api/regions/dongs/:bjdCd/monthly-costs', ({ request, params }) =>
    withFilters(
      request,
      (f, p) => {
        const data = mockData();
        const dong = data.dongMap.get(String(params.bjdCd));
        if (!dong) return noDong();
        const rate = rateParam(p);
        return HttpResponse.json(monthlyCostsOf(dong.trades, f, rate, resolveDep(data.all, f)));
      },
      120,
    ),
  ),

  // 4.8 동의 건물 목록
  http.get('/api/buildings', ({ request }) =>
    withFilters(request, (f, p) => {
      const data = mockData();
      const bjdCd = p.get('bjdCd');
      if (!bjdCd) return badRequest();
      const dong = data.dongMap.get(bjdCd);
      if (!dong) return noDong();
      const sort = p.get('sort') ?? 'count';
      if (sort !== 'count' && sort !== 'name') return badRequest();
      const dep = resolveDep(data.all, f);
      const rows = dong.buildings
        .map((b) => {
          const item: BuildingListItem = {
            buildingId: b.buildingId,
            name: b.name,
            houseType: b.house,
            jibun: b.jibun,
            sale: statOf(b.trades, f, 'sale'),
            jeonse: statOf(b.trades, f, 'jeonse'),
            wolse: { dep, ...statOf(b.trades, f, 'wolse', dep) },
            jeonseRatio: buildingRatio(b.trades, dong.trades, b.house, f),
          };
          return { item, total: item.sale.count + item.jeonse.count + item.wolse.count };
        })
        .filter((r) => r.total > 0)
        .sort((a, b) =>
          sort === 'name' ? a.item.name.localeCompare(b.item.name, 'ko') : b.total - a.total,
        )
        .map((r) => r.item);
      const body: BuildingListResponse = paginate(rows, p);
      return HttpResponse.json(body);
    }),
  ),

  // 4.9 건물 상세
  http.get('/api/buildings/:buildingId', ({ request, params }) =>
    withFilters(request, (f) => {
      const data = mockData();
      const b = data.buildingMap.get(Number(params.buildingId));
      if (!b) return noBuilding();
      const body: BuildingDetailResponse = {
        buildingId: b.buildingId,
        name: b.name,
        houseType: b.house,
        sggCd: b.dong.gu.sggCd,
        guName: b.dong.gu.name,
        bjdCd: b.dong.bjdCd,
        dongName: b.dong.name,
        jibun: b.jibun,
        tradeCount24m: b.trades.length,
        areas: [...new Set(b.trades.map((t) => t.area))].sort((x, y) => x - y),
        period: periodOf(f.period),
        ...dealCardsOf(b.trades, f, resolveDep(data.all, f)),
        jeonseRatio: buildingRatio(b.trades, b.dong.trades, b.house, f),
      };
      return HttpResponse.json(body);
    }),
  ),

  // 4.10 건물 월 부담액
  http.get('/api/buildings/:buildingId/monthly-costs', ({ request, params }) =>
    withFilters(
      request,
      (f, p) => {
        const data = mockData();
        const b = data.buildingMap.get(Number(params.buildingId));
        if (!b) return noBuilding();
        return HttpResponse.json(
          monthlyCostsOf(b.trades, f, rateParam(p), resolveDep(data.all, f)),
        );
      },
      120,
    ),
  ),

  // 4.11 건물 개별 실거래 내역. 기간은 항상 24개월
  http.get('/api/buildings/:buildingId/trades', ({ request, params }) =>
    withFilters(
      request,
      (f, p) => {
        const b = mockData().buildingMap.get(Number(params.buildingId));
        if (!b) return noBuilding();
        const type = p.get('type') ?? 'all';
        if (!['all', 'sale', 'jeonse', 'wolse'].includes(type)) return badRequest();
        const rows = b.trades
          .filter((t) => matchBase(t, f) && (type === 'all' || t.deal === type))
          .sort((x, y) => y.m - x.m || y.day - x.day)
          .map((t): BuildingTrade => ({
            dealDate: ymd(t),
            dealType: t.deal,
            floor: t.floor,
            area: t.area,
            price: t.deal === 'sale' ? t.price! : null,
            deposit: t.deal === 'sale' ? null : t.deposit!,
            monthlyRent: t.deal === 'sale' ? null : t.deal === 'jeonse' ? 0 : t.rent!,
            contractType: contractTypeOf(t),
            reporting: t.m === TREND_MONTHS - 1,
          }));
        const body: BuildingTradesResponse = paginate(rows, p);
        return HttpResponse.json(body);
      },
      150,
    ),
  ),

  // 4.12 예산으로 동 찾기
  http.get('/api/budget-recommendations', ({ request }) =>
    withFilters(
      request,
      (f, p) => {
        const deal = p.get('deal') as DealType | null;
        if (deal !== 'sale' && deal !== 'jeonse' && deal !== 'wolse') return badRequest();
        const budget: Record<string, number> = {};
        const required =
          deal === 'sale'
            ? ['maxPrice']
            : deal === 'jeonse'
              ? ['maxDeposit']
              : ['maxDeposit', 'maxRent'];
        for (const k of required) {
          const raw = p.get(k);
          if (raw === null || !/^\d+$/.test(raw))
            return error(400, 'BUDGET-001', '거래 유형에 맞는 예산을 입력해 주세요.');
          budget[k] = Number(raw);
        }
        const sort = p.get('sort') ?? 'count';
        if (sort !== 'count' && sort !== 'low') return badRequest();
        const limit = intParam(p, 'limit', 50, 1, 100);

        const data = mockData();
        const guCounts = new Map<string, number>();
        const rows: Omit<BudgetRecommendationItem, 'rank'>[] = [];
        for (const g of data.gus) {
          for (const d of g.dongs) {
            const v: number[] = [];
            const hc = new Map<HouseType, number>();
            for (const t of d.trades) {
              if (t.deal !== deal || !inPeriod(t, f) || !matchBase(t, f)) continue;
              if (!withinBudget(t, deal, budget)) continue;
              v.push(valueOf(t));
              hc.set(t.house, (hc.get(t.house) ?? 0) + 1);
            }
            if (!v.length) continue;
            guCounts.set(g.sggCd, (guCounts.get(g.sggCd) ?? 0) + v.length);
            const main = [...hc].sort((a, b) => b[1] - a[1])[0]![0];
            const ratio = dongRatio(d.trades, main, f);
            rows.push({
              bjdCd: d.bjdCd,
              dongName: d.name,
              sggCd: g.sggCd,
              guName: g.name,
              count: v.length,
              median: median(v)!,
              sampleShortage: v.length < mockMeta.minSample,
              mainHouseType: main,
              jeonseRatio: ratio.ratio === null ? null : ratio,
            });
          }
        }
        rows.sort((a, b) =>
          sort === 'low' ? a.median - b.median || b.count - a.count : b.count - a.count,
        );
        const body: BudgetRecommendationResponse = {
          period: periodOf(f.period),
          deal,
          totalCount: rows.length,
          items: rows.slice(0, limit).map((r, i) => ({ rank: i + 1, ...r })),
          gus: data.gus.map((g) => ({
            sggCd: g.sggCd,
            name: g.name,
            count: guCounts.get(g.sggCd) ?? 0,
          })),
        };
        return HttpResponse.json(body);
      },
      350,
    ),
  ),

  // 흉내 내지 않은 API (관리자 API 등). 실제 서버 코드가 아님을 알 수 있게 MOCK- 접두사를 쓴다
  http.all('/api/*', () => error(501, 'MOCK-501', '가짜 데이터가 아직 없는 API 입니다.')),
];

/** rate 0~20 (%), 없으면 설정 defaultRate (API.md 4.7) */
function rateParam(p: URLSearchParams): number {
  const raw = p.get('rate');
  if (raw === null) return mockMeta.defaultRate;
  const n = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(n) || n < 0 || n > 20) throw new BadRequest();
  return n;
}
