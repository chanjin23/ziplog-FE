// MSW 핸들러. API.md 계약대로 응답한다 (TRD FE11). API.md 가 바뀌면 같은 작업에서 고친다.
// 지금은 meta·구 목록·동 검색만 있다. 나머지는 데모 buildData()·집계 함수를 옮기며 채운다.

import { delay, http, HttpResponse } from 'msw';
import type {
  DealType,
  ErrorResponse,
  GuListResponse,
  Period,
  RegionSearchItem,
} from '../api/types';
import { mockMeta } from './data/meta';
import regions from './data/regions.json';

interface MockGu {
  sggCd: string;
  name: string;
  dongs: { bjdCd: string; name: string }[];
}
const GUS: MockGu[] = regions;

/** 시드 고정 난수 (데모 hashStr 과 같은 FNV-1a). 같은 조건이면 같은 숫자 */
function seeded(seed: string): number {
  let h = 2166136261;
  for (const c of seed) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function periodOf(months: 6 | 12): Period {
  const [y, m] = mockMeta.periodEndYm.split('-').map(Number) as [number, number];
  const from = new Date(y, m - months, 1);
  return {
    months,
    from: `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}`,
    to: mockMeta.periodEndYm,
  };
}

const BASE_MEDIAN: Record<DealType, [number, number]> = {
  sale: [40000, 180000],
  jeonse: [18000, 70000],
  wolse: [45, 130],
};

function error(status: number, code: string, message: string) {
  return HttpResponse.json<ErrorResponse>({ success: false, code, message }, { status });
}

export const handlers = [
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
    const items = GUS.flatMap((g) =>
      g.dongs
        .filter((d) => `${g.name} ${d.name}`.includes(q))
        .map((d) => ({
          sggCd: g.sggCd,
          guName: g.name,
          bjdCd: d.bjdCd,
          dongName: d.name,
          tradeCount: Math.round(seeded(d.bjdCd) * 2000),
        })),
    )
      .sort((a, b) => b.tradeCount - a.tradeCount)
      .slice(0, limit);
    return HttpResponse.json(items);
  }),

  // 4.3 구별 지표 목록
  http.get('/api/regions/gus', async ({ request }) => {
    await delay(300);
    const p = new URL(request.url).searchParams;
    const deal = (p.get('deal') ?? 'jeonse') as DealType;
    if (!BASE_MEDIAN[deal]) return error(400, 'COMMON-001', '잘못된 요청 파라미터입니다.');
    const months = p.get('period') === '6' ? 6 : 12;
    const dep = deal === 'wolse' ? (p.get('dep') ?? 'd1') : null;
    const [lo, hi] = BASE_MEDIAN[deal];
    const key = [...p.entries()].sort().join('&');

    const body: GuListResponse = {
      period: periodOf(months),
      deal,
      dep,
      items: GUS.map((g) => {
        const count = Math.round(seeded(`${g.sggCd}|${key}|n`) * 400 * (months / 12));
        const median = count ? Math.round(lo + seeded(`${g.sggCd}|${key}|m`) * (hi - lo)) : null;
        return {
          sggCd: g.sggCd,
          name: g.name,
          median,
          count,
          sampleShortage: count < mockMeta.minSample,
        };
      }),
    };
    return HttpResponse.json(body);
  }),

  // 아직 흉내 내지 않은 API. 실제 서버 코드가 아님을 알 수 있게 MOCK- 접두사를 쓴다
  http.all('/api/*', () => error(501, 'MOCK-501', '가짜 데이터가 아직 없는 API 입니다.')),
];
