// 가짜 실거래 데이터. 데모 index.html 의 buildData() 를 옮겼다 (TRD FE11).
// 숫자·건물명·지번은 시드 고정 난수로 만든 가상 값이다. 법정동 이름·코드만 실제 값이다.

import type { ContractType, DealType, HouseType } from '../../api/types';
import { mockMeta } from './meta';
import regions from './regions.json';

export interface MockTrade {
  building: MockBuilding;
  house: HouseType;
  deal: DealType;
  area: number;
  /** 크기 구간 코드 (meta.sizeBands) */
  size: string;
  /** 0 = 가장 오래된 달, TREND_MONTHS - 1 = 집계 마지막 달 (신고 진행 중) */
  m: number;
  day: number;
  floor: number;
  renew: boolean;
  /** contractType 원천 값이 빈 거래. 신규로 본다 (API20) */
  blankContract: boolean;
  price?: number;
  deposit?: number;
  rent?: number;
  /** 월세 보증금 구간 코드 (meta.depositBands) */
  dep?: string;
}

export interface MockBuilding {
  buildingId: number;
  name: string;
  house: HouseType;
  jibun: string;
  dong: MockDong;
  trades: MockTrade[];
}

export interface MockDong {
  bjdCd: string;
  name: string;
  gu: MockGu;
  buildings: MockBuilding[];
  trades: MockTrade[];
}

export interface MockGu {
  sggCd: string;
  name: string;
  dongs: MockDong[];
  trades: MockTrade[];
}

export interface MockData {
  gus: MockGu[];
  guMap: Map<string, MockGu>;
  dongMap: Map<string, MockDong>;
  buildingMap: Map<number, MockBuilding>;
  all: MockTrade[];
}

export const TREND_MONTHS = mockMeta.trendMonths;

/** 추이 월 목록 (오래된 달부터). 끝 달은 meta.periodEndYm */
export const MONTHS: string[] = (() => {
  const [y, m] = mockMeta.periodEndYm.split('-').map(Number) as [number, number];
  return Array.from({ length: TREND_MONTHS }, (_, i) => {
    const d = new Date(y, m - TREND_MONTHS + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
})();

// ---------- 시드 난수 (데모 hashStr / rngOf) ----------

function hashStr(s: string): number {
  let h = 2166136261;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type Rng = () => number;

function rngOf(seed: string): Rng {
  let a = hashStr(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(r: Rng, arr: readonly T[]): T {
  return arr[Math.floor(r() * arr.length)]!;
}

function pickW<T>(r: Rng, entries: readonly (readonly [T, number])[]): T {
  const sum = entries.reduce((a, e) => a + e[1], 0);
  let x = r() * sum;
  for (const [v, w] of entries) {
    x -= w;
    if (x < 0) return v;
  }
  return entries[entries.length - 1]![0];
}

const noise = (r: Rng, k: number) => 1 + (r() + r() + r() - 1.5) * k;

// ---------- 가격 수준 ----------

const GU_LEVEL: Record<string, number> = {
  강남구: 2.6,
  서초구: 2.5,
  송파구: 2.0,
  용산구: 2.1,
  성동구: 1.7,
  마포구: 1.6,
  광진구: 1.4,
  양천구: 1.4,
  강동구: 1.4,
  영등포구: 1.3,
  동작구: 1.35,
  종로구: 1.3,
  중구: 1.3,
  서대문구: 1.1,
  동대문구: 1.05,
  성북구: 1.0,
  강서구: 1.05,
  은평구: 0.95,
  관악구: 0.95,
  구로구: 0.9,
  노원구: 0.85,
  중랑구: 0.8,
  금천구: 0.8,
  강북구: 0.78,
  도봉구: 0.75,
};
const BASE_PPM = 1100; // 만원/㎡ (아파트 매매, 구 계수 1.0 기준)
const HOUSE_PPM: Record<HouseType, number> = { apt: 1, villa: 0.45, officetel: 0.55 };
const APT_BRANDS = [
  '래미안',
  '자이',
  '푸르지오',
  'e편한세상',
  '힐스테이트',
  '아이파크',
  '롯데캐슬',
  '더샵',
  'SK뷰',
  '현대',
  '한신',
  '우성',
  '두산위브',
];
const VILLA_PRE = ['그린', '해피', '청솔', '한빛', '동원', '대림', '미소', '하늘', '새롬', '은하'];
const VILLA_SUF = ['빌라', '하이츠', '맨션', '빌', '파크빌', '캐슬', '하우스', '빌리지'];
const OFFI_SUF = ['오피스텔', '타워', '센트럴', '스카이', '시티', '리버뷰', '스위트'];
const AREA_POOL: Record<HouseType, number[]> = {
  apt: [39.9, 49.7, 59.9, 74.8, 84.9, 101.2, 114.6],
  villa: [19.5, 24.8, 29.6, 33.1, 38.5, 44.2, 49.8, 55.3, 63.7, 72.4],
  officetel: [17.8, 21.4, 24.9, 28.3, 33.6, 39.2, 46.5, 58.1],
};
const DEAL_MIX: Record<HouseType, [DealType, number][]> = {
  apt: [
    ['sale', 0.35],
    ['jeonse', 0.35],
    ['wolse', 0.3],
  ],
  villa: [
    ['sale', 0.2],
    ['jeonse', 0.4],
    ['wolse', 0.4],
  ],
  officetel: [
    ['sale', 0.15],
    ['jeonse', 0.3],
    ['wolse', 0.55],
  ],
};

/** 하한 초과 · 상한 이하. null 은 제한 없음 (API.md 5.1) */
function inBand(v: number, min: number | null, max: number | null): boolean {
  return (min === null || v > min) && (max === null || v <= max);
}

export function sizeOf(area: number): string {
  return mockMeta.sizeBands.find((b) => inBand(area, b.minArea, b.maxArea))!.code;
}

export function depOf(deposit: number): string {
  return mockMeta.depositBands.find((b) => inBand(deposit, b.min, b.max))!.code;
}

// ---------- 생성 ----------

function buildData(): MockData {
  const gus: MockGu[] = [];
  const dongMap = new Map<string, MockDong>();
  const buildingMap = new Map<number, MockBuilding>();
  const all: MockTrade[] = [];
  const last = TREND_MONTHS - 1;
  let nextBuildingId = 10001;

  for (const g of regions) {
    const r = rngOf('gu' + g.sggCd);
    const level = GU_LEVEL[g.name] ?? 1;
    const total = Math.round(3000 * (0.7 + r() * 0.6));
    const zeroP = g.dongs.length > 15 ? 0.3 : 0.08;
    const weights = g.dongs.map(() => (r() < zeroP ? 0 : 0.15 + r() * r()));
    const wsum = weights.reduce((a, b) => a + b, 0) || 1;
    const gu: MockGu = { sggCd: g.sggCd, name: g.name, dongs: [], trades: [] };

    g.dongs.forEach((dd, di) => {
      const dr = rngOf('dong' + dd.bjdCd);
      const n = Math.round((total * weights[di]!) / wsum);
      const dong: MockDong = { bjdCd: dd.bjdCd, name: dd.name, gu, buildings: [], trades: [] };
      const stem = dd.name
        .replace(/[0-9]+가$/, '')
        .replace(/[0-9]*동$/, '')
        .replace(/[0-9]+$/, '');
      const dongLevel = 0.85 + dr() * 0.3;

      if (n > 0) {
        const nb = Math.max(1, Math.min(40, Math.round(n / 30)));
        const used = new Set<string>();
        const specs: {
          b: MockBuilding;
          mult: number;
          areas: number[];
          jr: number;
          w: number;
          maxFloor: number;
        }[] = [];
        for (let i = 0; i < nb; i++) {
          const h = pickW<HouseType>(dr, [
            ['apt', 0.35],
            ['villa', 0.45],
            ['officetel', 0.2],
          ]);
          let name: string;
          if (h === 'apt')
            name =
              dr() < 0.6
                ? `${stem}${pick(dr, APT_BRANDS)}`
                : `${pick(dr, APT_BRANDS)} ${1 + Math.floor(dr() * 5)}단지`;
          else if (h === 'villa')
            name =
              dr() < 0.5
                ? `${pick(dr, VILLA_PRE)}${pick(dr, VILLA_SUF)}`
                : `${stem}${pick(dr, VILLA_SUF)}`;
          else
            name =
              dr() < 0.3
                ? `${pick(dr, ['푸르지오', 'e편한세상', '힐스테이트'])}시티`
                : `${stem}${pick(dr, OFFI_SUF)}`;
          let k = 2;
          const base = name;
          while (used.has(name)) name = `${base} ${k++}차`;
          used.add(name);

          const b: MockBuilding = {
            buildingId: nextBuildingId++,
            name,
            house: h,
            jibun: `${1 + Math.floor(dr() * 900)}${dr() < 0.6 ? '-' + (1 + Math.floor(dr() * 40)) : ''}`,
            dong,
            trades: [],
          };
          specs.push({
            b,
            mult: dongLevel * (0.75 + dr() * 0.55),
            areas: Array.from({ length: 2 + Math.floor(dr() * 2) }, () => pick(dr, AREA_POOL[h])),
            jr:
              h === 'apt'
                ? 0.48 + dr() * 0.17
                : h === 'villa'
                  ? 0.62 + dr() * 0.3
                  : 0.68 + dr() * 0.22,
            w: 0.3 + dr(),
            maxFloor: h === 'apt' ? 25 : h === 'villa' ? 5 : 20,
          });
          dong.buildings.push(b);
          buildingMap.set(b.buildingId, b);
        }

        const bw = specs.map((s) => [s, s.w] as const);
        // 최근 1개월은 신고 진행 중이라 적게
        const mw = Array.from(
          { length: TREND_MONTHS },
          (_, m) => [m, m === last ? 0.55 : 1] as const,
        );
        for (let i = 0; i < n; i++) {
          const s = pickW(dr, bw);
          const area = pick(dr, s.areas);
          const m = pickW(dr, mw);
          const deal = pickW(dr, DEAL_MIX[s.b.house]);
          const trend = 1 + 0.005 * (m - last);
          const saleP =
            area * BASE_PPM * HOUSE_PPM[s.b.house] * level * s.mult * trend * noise(dr, 0.12);
          const renew = deal !== 'sale' && dr() < 0.25;
          const t: MockTrade = {
            building: s.b,
            house: s.b.house,
            deal,
            area,
            size: sizeOf(area),
            m,
            day: 1 + Math.floor(dr() * 28),
            floor: 1 + Math.floor(dr() * s.maxFloor),
            renew,
            blankContract: deal !== 'sale' && !renew && dr() < 0.05,
          };
          if (deal === 'sale') t.price = Math.round(saleP / 10) * 10;
          else {
            const jeonse = saleP * s.jr * noise(dr, 0.08) * (renew ? 0.93 : 1);
            if (deal === 'jeonse') t.deposit = Math.round(jeonse / 100) * 100;
            else {
              const choices = [300, 500, 1000, 1000, 2000, 3000, 5000, 10000].filter(
                (d) => d < jeonse * 0.8,
              );
              // 아파트 월세는 보증금이 큰 반전세가 많다
              t.deposit =
                s.b.house === 'apt' && dr() < 0.7
                  ? Math.max(1000, Math.round((jeonse * (0.2 + dr() * 0.5)) / 1000) * 1000)
                  : choices.length
                    ? pick(dr, choices)
                    : 300;
              t.rent = Math.max(
                20,
                Math.round((((jeonse - t.deposit) * 0.055) / 12) * (renew ? 0.95 : 1)),
              );
              t.dep = depOf(t.deposit);
            }
          }
          dong.trades.push(t);
          s.b.trades.push(t);
          gu.trades.push(t);
          all.push(t);
        }
      }
      gu.dongs.push(dong);
      dongMap.set(dd.bjdCd, dong);
    });
    gus.push(gu);
  }

  return { gus, guMap: new Map(gus.map((g) => [g.sggCd, g])), dongMap, buildingMap, all };
}

let cache: MockData | null = null;

/** 첫 요청 때 한 번 만든다 */
export function mockData(): MockData {
  cache ??= buildData();
  return cache;
}

export function contractTypeOf(t: MockTrade): ContractType | null {
  if (t.deal === 'sale' || t.blankContract) return null;
  return t.renew ? 'renewal' : 'new';
}
