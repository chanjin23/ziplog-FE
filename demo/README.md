# ziplog-FE 데모

`docs/PRD.md`(ziplog-BE) 화면 흐름을 확인하기 위한 **단일 HTML 데모**. 실제 FE(Vite + React + Tailwind)를 만들기 전에 화면 구성·필터·URL 규칙을 검증하는 용도다.

## 실행

`index.html` 을 브라우저로 직접 열면 된다 (React·Babel·Tailwind 를 CDN 에서 불러오므로 인터넷 연결 필요).
로컬 서버로 띄우려면:

```bash
python -m http.server 5180   # → http://127.0.0.1:5180
```

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 앱 전체 (React 컴포넌트 + 가상 데이터 생성 + 집계) |
| `regions.js` | 서울 25개 구·법정동 목록. ziplog-BE `V4__seed_legal_dong.sql` 에서 추출 (실제 값) |

## 화면 ↔ PRD

| 경로 (해시) | 화면 | PRD |
|---|---|---|
| `#/` | 랜딩(홈): 동 검색, 지도 미리보기, 서울 핵심 숫자, 사용 시나리오(S1~S3), 조건별 TOP 5, 데이터 원칙 | §5, §7.7 |
| `#/map` | 서울 구별 단계구분도 + 순위 목록 | F1 |
| `#/gu/{sggCd}` | 구 카드 3개 + 동별 지도·목록 | F1-5, F2 |
| `#/dong/{bjdCd}` | 동 카드 3개, 전세가율·월 부담액, 건물 목록, 네이버 바로가기 | F2, F4, F5 |
| `#/building/{id}` | 건물 카드 3개, 전세가율(건물 / 동 평균 기준), 개별 실거래 내역 | F2-6, F4-2 |
| `#/budget` | 예산으로 찾기 (거래 유형별 예산 입력, 동 순위, 구 지도 강조) | F3 |

공통 필터(거래 유형, 월세 보증금 구간, 주거 유형, 크기, 기간, 갱신 포함)와 금리·정렬은 모두 URL 쿼리에 담긴다 (§7.1).
예: `#/dong/1168010100?deal=wolse&dep=d2&size=r15&period=6`

## 디자인

- 폰트 Pretendard, 브랜드 컬러 `brand` (지도 순차 팔레트와 같은 파랑 계열, `tailwind.config` 에 정의)
- 아이콘은 `ICONS` 에 인라인 SVG 로 모았다. 실제 FE 에서는 lucide-react 등으로 교체 가능
- 공통 컴포넌트: `Logo`, `PageHeader`(상세 화면 머리), `CardTitle`, `StatTile`, `DongSearch`

## 데모라서 실제와 다른 점

- **숫자·건물명·지번은 전부 가상 데이터**다 (시드 고정 난수). 법정동 이름·코드만 실제 값이다.
- 지도는 경계 GeoJSON 대신 **타일 단계구분도**로 대신했다 (P-O5 미정). 구는 대략적인 지리 배치, 동은 격자.
- 집계(중위가·전세가율·예산 순위)를 브라우저에서 계산한다. 실제는 ziplog-api 가 mart 에서 내려준다.
- 네이버부동산 링크 형식은 임시값이다 (P-O6).
- 크기 구간, 보증금 구간, 전세가율 기준, 기본 금리(4.0%), 표본 부족 기준은 `index.html` 상단 `CONFIG` 에 모아 두었다.

## 실제 FE 로 옮길 때

- `CONFIG` → 서버 설정 조회 API 또는 환경설정
- `buildData()`·`stat()`·`trendOf()`·`ratioFor()` → 조회 API 호출로 교체 (필요한 API 목록이 곧 API 설계 문서의 입력)
- 컴포넌트(`FilterBar`, `TileMap`, `DealCards`, `RefInfo`, `RankList` 등)는 그대로 파일로 분리
- 해시 라우팅 → React Router, URL 쿼리 동기화 유지
