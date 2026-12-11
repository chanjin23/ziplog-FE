// API 응답 타입. ../ziplog-BE/docs/API.md 와 같은 이름·모양으로 둔다 (TRD FE8).
// API.md 가 바뀌면 같은 작업에서 이 파일과 src/mocks/ 를 함께 고친다.
// 금액은 모두 만원 단위 정수. 코드값(houseType, dep, size 등)은 소문자 코드이고 한글 라벨은 Meta 에서 받는다 (API8).

// ---------- 코드 ----------

export type DealType = 'sale' | 'jeonse' | 'wolse';
export type HouseType = 'apt' | 'villa' | 'officetel';
/** 크기 구간 코드. 허용 값은 Meta.sizeBands (+ 'all') */
export type SizeCode = string;
/** 월세 보증금 구간 코드. 허용 값은 Meta.depositBands */
export type DepCode = string;
export type PeriodMonths = 6 | 12;
export type JeonseRatioLevel = 'normal' | 'caution' | 'high';
export type ContractType = 'new' | 'renewal';

// ---------- 3. 공통 객체 ----------

/** 3.1 집계 기간 */
export interface Period {
  months: PeriodMonths;
  from: string; // yyyy-MM
  to: string; // yyyy-MM
}

/** 3.2 중위값 */
export interface Stat {
  median: number | null;
  count: number;
  sampleShortage: boolean;
}

/** 3.3 월별 추이 한 점. 배열은 항상 24개, 오래된 달부터 */
export interface TrendPoint {
  ym: string; // yyyy-MM
  median: number | null;
  count: number;
  reporting: boolean;
}

export interface StatWithTrend extends Stat {
  trend: TrendPoint[];
}

export interface WolseBandStat extends Stat {
  dep: DepCode;
}

/** 3.4 매매·전세·월세 카드 3개. 응답 최상위에 sale / jeonse / wolse 로 들어간다 */
export interface DealCards {
  sale: StatWithTrend;
  jeonse: StatWithTrend;
  wolse: {
    bands: WolseBandStat[];
    trendDep: DepCode;
    trend: TrendPoint[];
  };
}

/** 3.5 전세가율 */
export interface JeonseRatio {
  houseType: HouseType;
  size: SizeCode;
  ratio: number | null;
  level: JeonseRatioLevel | null;
  basis: 'building' | 'dong';
  saleCount: number;
  jeonseCount: number;
  sampleShortage: boolean;
}

/** 3.6 페이징 응답 */
export interface PageResponse<T> {
  content: T[];
  page: number;
  pageSize: number;
  totalElements: number;
  hasNext: boolean;
}

// ---------- 4. 화면 API ----------

/** 4.1 GET /api/regions/search */
export interface RegionSearchItem {
  sggCd: string;
  guName: string;
  bjdCd: string;
  dongName: string;
  tradeCount: number;
}

/** 4.2 GET /api/regions/seoul */
export interface SeoulSummaryResponse {
  period: Period;
  tradeCount: number;
  sale: Stat;
  jeonse: Stat;
  wolse: { bands: WolseBandStat[] };
}

/** 4.3 GET /api/regions/gus */
export interface GuListItem extends Stat {
  sggCd: string;
  name: string;
}

export interface GuListResponse {
  period: Period;
  deal: DealType;
  dep: DepCode | null;
  items: GuListItem[];
}

/** 4.4 GET /api/regions/gus/{sggCd} */
export interface GuDetailResponse extends DealCards {
  sggCd: string;
  name: string;
  dongCount: number;
  tradeCount24m: number;
  period: Period;
}

/** 4.5 GET /api/regions/dongs */
export interface DongListItem extends Stat {
  bjdCd: string;
  name: string;
  sggCd: string;
  guName: string;
}

export interface DongListResponse {
  period: Period;
  deal: DealType;
  dep: DepCode | null;
  items: DongListItem[];
}

/** 4.6 GET /api/regions/dongs/{bjdCd} */
export interface DongDetailResponse extends DealCards {
  bjdCd: string;
  name: string;
  sggCd: string;
  guName: string;
  buildingCount: number;
  tradeCount24m: number;
  period: Period;
  jeonseRatios: JeonseRatio[];
}

/** 4.7 / 4.10 GET .../monthly-costs */
export interface MonthlyCostsResponse {
  rate: number;
  jeonse: { median: number | null; count: number };
  wolse: { dep: DepCode; median: number | null; count: number };
}

/** 4.8 GET /api/buildings */
export interface BuildingListItem {
  buildingId: number;
  name: string;
  houseType: HouseType;
  jibun: string;
  sale: Stat;
  jeonse: Stat;
  wolse: WolseBandStat;
  jeonseRatio: JeonseRatio;
}

export type BuildingListResponse = PageResponse<BuildingListItem>;

/** 4.9 GET /api/buildings/{buildingId} */
export interface BuildingDetailResponse extends DealCards {
  buildingId: number;
  name: string;
  houseType: HouseType;
  sggCd: string;
  guName: string;
  bjdCd: string;
  dongName: string;
  jibun: string;
  tradeCount24m: number;
  areas: number[];
  period: Period;
  jeonseRatio: JeonseRatio;
}

/** 4.11 GET /api/buildings/{buildingId}/trades */
export type TradeTab = 'all' | DealType;

export interface BuildingTrade {
  dealDate: string; // yyyy-MM-dd
  dealType: DealType;
  floor: number | null;
  area: number;
  price: number | null;
  deposit: number | null;
  monthlyRent: number | null;
  contractType: ContractType | null;
  reporting: boolean;
}

export type BuildingTradesResponse = PageResponse<BuildingTrade>;

/** 4.12 GET /api/budget-recommendations */
export interface BudgetRecommendationItem {
  rank: number;
  bjdCd: string;
  dongName: string;
  sggCd: string;
  guName: string;
  count: number;
  median: number;
  sampleShortage: boolean;
  mainHouseType: HouseType;
  jeonseRatio: JeonseRatio | null;
}

export interface BudgetRecommendationResponse {
  period: Period;
  deal: DealType;
  totalCount: number;
  items: BudgetRecommendationItem[];
  gus: { sggCd: string; name: string; count: number }[];
}

// ---------- 5. 설정 API ----------

export interface CodeLabel<C extends string = string> {
  code: C;
  label: string;
}

export interface SizeBand extends CodeLabel<SizeCode> {
  minArea: number | null;
  maxArea: number | null;
}

export interface DepositBand extends CodeLabel<DepCode> {
  min: number | null;
  max: number | null;
}

/** 5.1 GET /api/meta */
export interface Meta {
  dataDate: string; // yyyy-MM-dd
  periodEndYm: string; // yyyy-MM
  trendMonths: number;
  houseTypes: CodeLabel<HouseType>[];
  dealTypes: CodeLabel<DealType>[];
  sizeBands: SizeBand[];
  depositBands: DepositBand[];
  jeonseRatio: { caution: number; high: number };
  defaultRate: number;
  minSample: number;
  minSampleBuilding: number;
  budgetDefaults: {
    maxPrice: number;
    jeonseMaxDeposit: number;
    wolseMaxDeposit: number;
    maxRent: number;
  };
}

// ---------- 7. 오류 ----------

/** 2.4 실패 응답 */
export interface ErrorResponse {
  success: false;
  code: string;
  message: string;
}
