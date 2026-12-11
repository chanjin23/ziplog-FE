import type { Meta } from '../../api/types';

/** GET /api/meta 가짜 응답. API.md 5.1 예시와 같다 (데모 CONFIG 값) */
export const mockMeta: Meta = {
  dataDate: '2026-11-28',
  periodEndYm: '2026-10',
  trendMonths: 24,
  houseTypes: [
    { code: 'apt', label: '아파트' },
    { code: 'villa', label: '빌라' },
    { code: 'officetel', label: '오피스텔' },
  ],
  dealTypes: [
    { code: 'sale', label: '매매' },
    { code: 'jeonse', label: '전세' },
    { code: 'wolse', label: '월세' },
  ],
  sizeBands: [
    { code: 'r1', label: '원룸', minArea: null, maxArea: 26 },
    { code: 'r15', label: '1.5룸', minArea: 26, maxArea: 36 },
    { code: 'r2', label: '투룸', minArea: 36, maxArea: 50 },
    { code: 'r3', label: '쓰리룸 이상', minArea: 50, maxArea: null },
  ],
  depositBands: [
    { code: 'd1', label: '1천만 이하', min: null, max: 1000 },
    { code: 'd2', label: '1천~5천만', min: 1000, max: 5000 },
    { code: 'd3', label: '5천만 초과', min: 5000, max: null },
  ],
  jeonseRatio: { caution: 0.7, high: 0.8 },
  defaultRate: 4.0,
  minSample: 5,
  minSampleBuilding: 3,
  budgetDefaults: { maxPrice: 60000, jeonseMaxDeposit: 25000, wolseMaxDeposit: 3000, maxRent: 60 },
};
