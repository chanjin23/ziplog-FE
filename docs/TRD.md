# TRD. ziplog-FE 기술 요구사항

| 항목 | 내용 |
|---|---|
| 상태 | Draft (아키텍처 결정 절만 작성). 앱 스켈레톤 반영 (2026-12-09), 화면 1차 구현 반영 (2026-12-14) |
| 작성일 | 2026-12-08 |
| 범위 | FE 앱 구조, 빌드·개발 환경, 라우팅·상태 관리, API 연동, 지도·차트, 품질 기준 |
| 스택 | Vite + React + TypeScript / React Router / TanStack Query / Tailwind CSS v4 / d3-geo / MSW(개발용) |
| 관련 문서 | 제품 요구사항 [`../ziplog-BE/docs/PRD.md`](../../ziplog-BE/docs/PRD.md), API 계약 [`../ziplog-BE/docs/API.md`](../../ziplog-BE/docs/API.md), 서버 아키텍처 [`../ziplog-BE/docs/TRD.md`](../../ziplog-BE/docs/TRD.md), 화면 데모 [`demo/README.md`](../demo/README.md) |

> 두 레포는 같은 부모 폴더에 형제로 체크아웃한다는 전제다 (`ziplog-BE/`, `ziplog-FE/`). PRD·API 문서는 BE 레포에만 두고 복사하지 않는다.

---

## 1. 아키텍처 결정

### 1.1 요약

FE 는 **정적 파일로 배포하는 SPA** 이고, 운영에서는 `/api` 와 **같은 도메인**에서 서비스한다. 필터 상태의 원천은 **URL 쿼리** 하나이며, 집계·판정은 서버가 하고 FE 는 표시만 한다(API5).

```mermaid
flowchart LR
    subgraph 운영
        B1[브라우저] -->|/ , /dong/... | N[nginx<br/>정적 파일 + SPA fallback]
        B1 -->|/api/*| N
        N -->|프록시| API[ziplog-api]
    end
    subgraph 로컬 개발
        B2[브라우저] --> V[Vite dev server]
        V -->|dev: /api 프록시| API2[ziplog-api localhost]
        V -.->|dev:mock| MSW[MSW<br/>데모 가짜 데이터]
    end
```

```
ziplog-FE/
├── demo/            단일 HTML 데모 (참고용, 빌드·린트 대상 아님)
├── docs/            TRD (이 문서)
├── public/          정적 파일: 경계 GeoJSON(geo/), mockServiceWorker.js
└── src/
    ├── main.tsx     MSW(mock 모드) → App
    ├── App.tsx      QueryClient → MetaGate → RouterProvider
    ├── router.tsx   라우트 정의 (FE4)
    ├── api/         client.ts(fetch 래퍼, ApiError), types.ts, queries.ts(엔드포인트별 query 훅), meta.ts
    ├── pages/       라우트 하나당 하나 (Landing, Map, Gu, Dong, Building, Budget, NotFound)
    ├── components/  공용 UI (AppLayout, FilterBar, Chip, QueryState, MetaGate, RouteError ...)
    ├── features/    화면 간 공유하는 덩어리 (filters, map, trend, deal-cards, ref-info ...)
    ├── lib/         순수 함수 (filters, format, colorBins)
    └── mocks/       MSW 핸들러 + 가짜 데이터
```

### 1.2 결정 표

| ID | 결정 | 근거 |
|---|---|---|
| FE1 | **Vite + React + TypeScript(strict) SPA**. SSR(Next.js 등)은 쓰지 않는다 | PRD 에 검색 노출 요구가 없다. SSR 은 Node 서버 운영이 하나 늘어난다. BE TRD A1 도 Vite 전제 |
| FE2 | 패키지 매니저는 **npm**, `package-lock.json` 커밋. Node 는 **24(LTS)** 로 `.nvmrc`·`engines` 고정 | Node 에 포함되어 별도 설치·CI 단계가 없다. 의존성이 적어 pnpm 의 엄격성 이점이 작다 (§1.4) |
| FE3 | 운영은 FE 정적 파일과 `/api` 를 **같은 도메인**에서 서비스한다. FE 는 **Vercel** 에 배포하고 `vercel.json` rewrites 가 `/api/*` 를 OCI 의 ziplog-api(nginx)로 넘긴다 (BE SDD-005 D8). 로컬은 **Vite dev server 프록시** | 같은 출처라 BE 에 CORS 설정이 필요 없다. 백엔드 주소가 바뀌어도 `vercel.json` 한 곳만 고친다. BE 요청 제한이 Vercel IP 기준이 되는 문제는 BE SDD-005 O1 |
| FE4 | 라우팅은 **React Router 히스토리 모드**. 경로는 데모에서 `#` 만 뺀다: `/`, `/map`, `/gu/:sggCd`, `/dong/:bjdCd`, `/building/:buildingId`, `/budget`. 없는 경로·없는 ID 는 **404 페이지** | 공유 링크가 깔끔하다. `vercel.json` 의 `/(.*)` → `/index.html` rewrite 한 줄로 해결된다 (정적 파일이 있으면 파일이 먼저). 데모는 잘못된 ID 를 홈으로 보냈는데, 공유 링크가 깨진 걸 사용자가 알 수 없다 |
| FE5 | 필터 상태의 원천은 **URL 쿼리 하나**. 데모의 `readFilters`·`hrefOf` 규칙을 순수 함수 `parseFilters` / `serializeFilters` (`src/lib/filters.ts`) 로 옮기고 `useFilters()` 훅으로 감싼다. 전역 상태·URL 상태 라이브러리는 쓰지 않는다 | PRD §7.1·P12 (조건을 URL 로 공유). 파라미터 이름·값이 API 와 같아서(API2) 정규화한 쿼리를 그대로 API 에 넘긴다. 규칙은 §1.5 |
| FE6 | 서버 상태는 **TanStack Query**. 쿼리 키는 `[엔드포인트, 정규화된 파라미터]`. 호출은 `fetch` 래퍼 하나(`src/api/client.ts`)로 하고 에러 응답 `{code, message}` 를 `ApiError` 로 바꾼다. axios 는 쓰지 않는다 | 데이터는 정기 수집 주기로만 바뀌어 `staleTime` 을 길게 둘 수 있다. 같은 필터로 화면을 오갈 때 재요청이 없다 |
| FE7 | ETag 는 직접 다루지 않고 **브라우저 HTTP 캐시**에 맡긴다 | 브라우저가 `If-None-Match` 를 자동으로 붙인다. 서버 캐시 키가 데이터 기준일이라(API.md 캐싱 절) FE 가 할 일이 없다 |
| FE8 | API 타입은 `API.md` 를 보고 **수동 작성** (`src/api/types.ts`). 런타임 검증(zod 등)은 MVP 에서 하지 않는다 | BE 에 OpenAPI 가 없다. 응답 객체가 십여 개라 손으로 관리할 만하다. 자동 생성 전환은 FE-O2 |
| FE9 | **한글 라벨·설정값은 `/api/meta` 에서만** 받는다 (크기 구간, 보증금 구간, 전세가율 기준, 기본 금리, 표본 부족 기준). 앱 시작 시 meta 를 먼저 받고, 그동안 로딩 화면을 보인다 | API8, PRD §9 "설정으로 관리". FE 에 하드코딩하면 BE 설정 변경이 FE 배포를 요구한다 |
| FE10 | 집계·판정은 **서버 값을 그대로 표시**한다. 중위가, 표본 부족(`sampleShortage`), 전세가율 단계(`level`), 신고 진행 중(`reporting`)을 FE 에서 다시 계산하지 않는다. 지도 색 구간(분위수)과 정렬만 FE 가 한다 | API4·API5. 기준이 두 곳에 있으면 어긋난다 |
| FE11 | BE 없이 개발할 때는 **MSW** 로 `API.md` 응답을 흉내 낸다. 가짜 데이터는 데모의 `buildData()`·집계 함수를 `src/mocks/` 로 옮긴다. `npm run dev:mock` (`vite --mode mock`, `import.meta.env.MODE === 'mock'`) 일 때만 동적 import 로 켜서 운영 번들에 들어가지 않는다. 핸들러가 없는 API 는 `501 MOCK-501` | BE API 가 아직 미구현이다. 핸들러가 API 계약대로 응답하면 BE 완성 후 프록시 모드로 바꾸기만 하면 된다. 환경 변수 대신 모드로 켜면 `.env.mock` 파일(커밋 금지 대상)이나 OS 별 환경 변수 설정 도구(cross-env)가 필요 없다 |
| FE12 | 지도는 **d3-geo 로 그리는 SVG 단계구분도**. 경계 GeoJSON(용량이 크면 TopoJSON)은 `public/geo/` 에 정적 파일로 둔다. 색 5단계·표본 부족 해칭·범례·툴팁은 데모 `TileMap` 로직을 옮긴다. Leaflet·MapLibre 는 쓰지 않는다 | PRD 비목표 "지도 타일·핀 없음", §9 "경계 GeoJSON 은 정적 파일", API12 "GeoJSON 은 API 가 주지 않음". 출처·라이선스는 FE-O1 |
| FE13 | 차트는 **SVG 직접 구현**을 유지한다 (`Trend` 24개월 추이선). 차트 라이브러리는 쓰지 않는다 | 차트가 하나뿐이고, 마지막 달 "신고 진행 중" 점선·회색 구간은 라이브러리로 하면 오히려 손이 많이 간다. 종류가 늘면 다시 검토 |
| FE14 | 스타일은 **Tailwind CSS v4** (Vite 플러그인, CSS 우선 설정). 데모의 `brand` 색, `--seq-1..5`, `--nodata` 는 `@theme` 토큰으로 옮긴다. 아이콘은 **lucide-react**, 폰트는 **Pretendard**. 컴포넌트 라이브러리(shadcn 등)는 쓰지 않는다 | 필요한 UI 가 Chip·Segmented·Card 수준이라 데모 컴포넌트를 옮기는 게 빠르다 |
| FE15 | 폴더 구조는 §1.1 트리 (`api/` `pages/` `components/` `features/` `lib/` `mocks/`). FSD 같은 엄격한 계층 구조는 쓰지 않는다 | 1인·화면 7개 규모 |
| FE16 | 품질 도구는 **ESLint(flat config) + Prettier**. 테스트는 **Vitest 로 `src/lib/` 순수 함수만** (필터 파싱·직렬화, 색 구간, 금액 포맷, 정렬). 컴포넌트 테스트·E2E 는 MVP 에서 하지 않는다. 컴포넌트의 `fetch` 직접 호출은 ESLint `no-restricted-globals` 로 막는다 (`src/api/client.ts` 만 예외) | URL 규칙이 깨지면 공유 링크가 깨진다. 비용 대비 가장 효과가 큰 곳만 테스트한다. 확대는 FE-O3 |
| FE17 | 에러는 코드별로 처리한다 (§1.6). 화면 전체를 덮는 에러 경계는 최상위에 하나만 둔다 | 404 와 조건 오류와 일시 장애는 사용자가 할 수 있는 행동이 다르다 |
| FE18 | 브라우저는 **Vite 기본 대상**(에버그린 브라우저, 모바일 Safari 포함). 접근성 최소 기준: 키보드로 모든 화면 조작, 지도·차트에 `aria-label` 과 같은 정보를 담은 목록·표 제공, 색만으로 정보를 전달하지 않기(표본 부족은 해칭 + 라벨), `prefers-reduced-motion` 존중 | PRD 에 기준이 없다. 데모가 이미 지킨 수준을 기준선으로 삼는다 |
| FE19 | 운영용 재수집 화면은 **MVP 범위 밖** | PRD 에 해당 화면이 없고, BE TRD §1.3 도 수동 재수집 API 를 인증과 함께 2차 개발로 둔다. 2차에서 어디에 둘지는 FE-O4 |
| FE20 | Git·PR 규칙은 **BE 와 같다** (`CLAUDE.md` Git 절). PR 템플릿은 BE 것에서 "DB 변경"을 빼고 "화면 변경(스크린샷)"을 넣는다. CI 는 PR 마다 `npm ci → lint → typecheck → test → build` | 1인 프로젝트에서 두 레포 규칙이 다르면 헷갈리기만 한다 |
| FE21 | `demo/` 는 **그대로 둔다**. 앱은 레포 루트(`src/`, `package.json`)에 만들고 `demo/` 는 빌드·린트·타입체크 대상에서 뺀다 | 실제 앱 구현 중 화면·규칙을 대조하는 기준이다. 삭제 여부는 FE-O5 |
| FE22 | URL 에 `dep` 가 없을 때 필터 바의 보증금 칩 선택 표시는 **화면이 받은 응답의 `dep`(`wolse.trendDep`)** 를 쓴다. 화면이 `useReportAppliedDep` 로 알리고 필터 바가 `useAppliedDep` 로 읽는다 (React Context). URL 에는 쓰지 않는다 | 기본 구간은 서버가 정한다(API7·API21). FE 가 4.2 건수로 다시 고르면 FE10 위반이고, URL 에 써 넣으면 기본값 생략 규칙(§1.5)이 깨진다 |
| FE23 | 건물 목록(4.8)·거래 내역(4.11)의 페이지·정렬·거래 탭은 **화면 안 상태**로 두고 URL 에 넣지 않는다. "더 보기" 는 TanStack Query `useInfiniteQuery` 로 이어 받는다 | PRD §7.1 의 공유 대상은 필터·조건이다. 페이지 번호까지 URL 에 넣으면 공유 링크가 중간 페이지에서 열린다 |
| FE24 | 경계 GeoJSON 이 정해지기 전(FE-O1)까지 지도는 데모와 같은 **타일 단계구분도**(구: 지리 배치 타일 `features/map/guTiles.ts`, 동: 법정동코드 순 격자)로 그린다. 색 구간·해칭·범례·툴팁·키보드 조작은 FE12 그대로이고, 경계 파일이 생기면 `ChoroplethMap` 의 도형 그리기만 d3-geo 로 바꾼다. d3-geo 는 그때 설치한다 | 경계 파일 출처·라이선스가 정해지지 않았다. 지도 외 화면 구현을 막지 않는다 |

### 1.3 실행 흐름

**앱 기동**

1. `main.tsx`: mock 모드(`npm run dev:mock`)면 MSW 워커를 먼저 기동한다
2. `/api/meta` 조회 → 끝날 때까지 로딩 화면. 실패하면 "다시 시도" 화면 (meta 없이는 라벨을 그릴 수 없다)
3. 라우터 렌더링 → 화면별 쿼리 실행

**필터 변경**

```mermaid
sequenceDiagram
    participant U as 사용자
    participant P as 화면 (useFilters)
    participant URL as URL 쿼리
    participant Q as TanStack Query
    participant API as /api

    U->>P: 칩 클릭 (예: deal=wolse)
    P->>URL: serializeFilters → navigate (기본값 생략, deal 바꾸면 dep 제거)
    URL->>P: parseFilters (모르는 값 버림 → 기본값)
    P->>Q: queryKey = [엔드포인트, 정규화된 필터]
    alt 캐시 있음 (staleTime 안)
        Q-->>P: 캐시 값
    else 없음
        Q->>API: GET ?deal=wolse&... (정규화된 쿼리 그대로)
        API-->>Q: 200 (dep 생략 시 서버가 고른 기본 구간 포함, API7)
    end
```

**로컬 개발 모드**

| 명령 | API 응답 출처 | 용도 |
|---|---|---|
| `npm run dev:mock` | MSW (`src/mocks/`) | BE 없이 화면 개발. BE 구현 전 기본 모드 |
| `npm run dev` | Vite 프록시 → `VITE_API_PROXY_TARGET` (기본 `http://localhost:8080`) | BE(`ziplog-api`) 를 띄우고 실제 연동 확인 |

### 1.4 검토한 대안

**렌더링**

| 대안 | 판단 |
|---|---|
| **① Vite SPA (CSR)** | **채택**. 정적 파일만 배포 |
| ② Next.js (SSR/SSG) | 기각. 검색 노출 요구가 없고, Node 서버 또는 빌드 시 데이터 의존이 생긴다. 필요해지면 FE-O6 |

**패키지 매니저**

| 기준 | **npm** — 채택 | pnpm |
|---|---|---|
| 설치 | Node 에 포함 | 별도 설치 또는 corepack 필요 (Node 25 부터 corepack 기본 미포함) |
| CI | `setup-node` 의 `cache: npm` | `pnpm/action-setup` 단계 추가 |
| 팬텀 의존성 | 막지 않음 | 엄격한 `node_modules` 로 막음 (pnpm 의 실질 이점) |
| 판단 | 의존성 10여 개 규모라 pnpm 이점이 작다. 설치·CI 단계가 없는 쪽을 택한다 | |

**라우팅**

| 대안 | 판단 |
|---|---|
| ① 해시 라우팅 유지 (데모 방식) | 기각. 서버 설정은 필요 없지만 공유 링크에 `#` 이 남는다 |
| **② React Router 히스토리 모드** | **채택**. nginx fallback 한 줄이면 된다 (FE3 로 nginx 가 이미 있다) |

**필터 상태**

| 대안 | 판단 |
|---|---|
| **① URL 쿼리 + 순수 함수 파서** | **채택**. 원천이 하나라 공유·뒤로 가기가 자연스럽다 |
| ② 전역 스토어(Zustand 등) + URL 동기화 | 기각. 원천이 둘이 되어 동기화 버그가 생긴다 |
| ③ URL 상태 라이브러리(nuqs 등) | 기각. 기본값 생략·`deal` 변경 시 `dep` 초기화 같은 규칙을 어차피 직접 써야 한다 |

**지도**

| 대안 | 판단 |
|---|---|
| ① 데모 타일 단계구분도 유지 | 기각. PRD F1-1 은 경계 GeoJSON 단계구분도다 |
| **② d3-geo + SVG** | **채택**. 타일·서버 없이 정적 GeoJSON 만으로 그린다. 데모의 색 구간·해칭 로직을 그대로 쓴다 |
| ③ Leaflet / MapLibre | 기각. 타일·핀이 PRD 비목표이고 번들이 크다 |

**BE 없이 개발**

| 대안 | 판단 |
|---|---|
| **① MSW** | **채택**. 실제 `fetch` 경로를 그대로 타서 BE 연동 시 바꿀 코드가 없다 |
| ② 컴포넌트에 가짜 데이터 주입 | 기각. API 클라이언트·쿼리 훅·에러 처리를 검증하지 못한다 |
| ③ BE 구현까지 대기 | 기각. FE·BE 가 순차 진행되어 일정이 늘어난다 |

### 1.5 URL 쿼리 규칙

데모 `index.html` 의 `readFilters` 와 같다. **기본값은 URL 에서 생략**하고, **모르는 값은 버리고 기본값**을 쓴다. 이 표가 `src/lib/filters.ts` 와 그 테스트의 기준이다. 허용 값 목록의 원천은 `/api/meta` 다 (FE9).

| 키 | 값 | 기본값 (생략) | 규칙 |
|---|---|---|---|
| `deal` | `sale` / `jeonse` / `wolse` | `jeonse` | 바꾸면 `dep` 제거 |
| `house` | `apt`,`villa`,`officetel` 콤마 목록 | 셋 다 | 최소 하나는 남긴다. 모르는 값만 있으면 셋 다 |
| `size` | `all` / `r1` / `r15` / `r2` / `r3` | `all` | |
| `period` | `6` / `12` | `12` | |
| `renew` | `1` | 꺼짐 | |
| `dep` | `d1` / `d2` / `d3` | 없음 | `deal=wolse` 일 때만 의미. 없으면 서버가 기본 구간을 골라 응답에 담는다 (API7) |
| `rate` | 숫자 (%) | meta 의 기본 금리 | `monthly-costs` 호출에만 쓴다 |
| `sort` | `high` / `low` / `count` | `high` | |

`/budget` 전용 키는 `bt`(기본 `wolse`), `maxPrice`, `maxDep`, `maxRent`, `bsort`(기본 `count`) 다. API 호출 시 이름을 바꾼다: `bt→deal`, `maxDep→maxDeposit`, `bsort→sort` (API.md 4.13). 기본 금액은 `/api/meta` 의 `budgetDefaults` 다 (API.md 5.1). 보증금 기본값은 `bt` 에 따라 다르다 (전세 `jeonseMaxDeposit`, 월세 `wolseMaxDeposit`). 기본값이면 URL 에서 생략한다.

### 1.6 에러 처리

| 상황 | 코드 | 화면 |
|---|---|---|
| 없는 지역·건물 | `REGION-001`, `REGION-002`, `BUILDING-001` (404) | 404 페이지 (라우트 불일치와 같은 화면) |
| 잘못된 조건 | `COMMON-001`, `BUDGET-001` (400) | 해당 영역에 "조건을 확인해 주세요" + 필터 초기화 링크. FE5 정규화로 정상 경로에서는 나오지 않아야 한다 |
| 네트워크 오류·5xx | — | 해당 영역에 "다시 시도" 버튼 (쿼리 `refetch`) |
| meta 조회 실패 | — | 전체 화면 "다시 시도" (§1.3) |
| 렌더링 예외 | — | 최상위 에러 경계 하나 |

### 1.7 다른 문서로 넘긴 항목

| 항목 | 넘긴 곳 |
|---|---|
| 화면별 구성·상태(로딩·빈 값·표본 부족) 명세 | `docs/screens.md` (구현 시작 시 작성. 그 전에는 `demo/README.md` 의 화면 ↔ PRD 표) |
| FE 배포 절차·Vercel 설정·문제 해결 | `docs/deploy.md`. 설정 파일은 레포 루트 `vercel.json` (FE3) |
| 백엔드 배포·`/api` 공개(HTTPS·nginx) | BE `docs/sdd/005-deploy.md` |

### 1.8 열린 이슈

| ID | 이슈 | 확인 방법 |
|---|---|---|
| FE-O1 | 서울 구·법정동 경계 GeoJSON 출처와 라이선스, TopoJSON 변환 여부 (PRD P-O5). 그 전까지는 타일 지도 (FE24) | 공개 데이터 조사 후 파일 크기 측정 |
| FE-O2 | BE 가 springdoc 을 도입하면 `openapi-typescript` 로 타입 자동 생성 전환 | BE API 구현 시 결정 |
| FE-O3 | 컴포넌트 테스트·E2E(Playwright) 도입 시점 | MVP 출시 전 회귀가 잦으면 도입 |
| FE-O4 | 2차 관리자 기능(수동 재수집, BE TRD §1.3) 화면을 이 SPA 에 둘지 별도로 둘지 | 2차 인증 설계 시 |
| FE-O5 | `demo/` 를 출시 시 삭제할지 | MVP 출시 시 |
| FE-O6 | 검색 노출(SEO)이 필요해질 경우 사전 렌더링 방식 | 출시 후 유입 경로 확인 (분석은 PRD 상 2차) |
| ~~FE-O7~~ | ~~`/budget` 기본 금액을 meta 로 옮길지~~ | **해결**: API.md 5.1 `budgetDefaults` 로 받는다 (§1.5) |

### 1.9 후속 반영

- **BE 레포** (이 작업에서는 수정하지 않음): `docs/PRD.md`·`docs/TRD.md` 의 "관련 문서" 에 FE TRD 링크 추가
- ~~**앱 초기 설정 PR** (`chore/init-app`)~~ 반영: Vite·TS·ESLint·Prettier·Vitest·Tailwind 설정, `.nvmrc`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/workflows/pull-request.yml`, `CLAUDE.md` 명령어 절, 앱 스켈레톤(라우트·필터·API 훅·MSW meta/구 목록/동 검색)
- ~~화면별 구현과 MSW 가짜 데이터 확장~~ 반영 (`feat/screens`): 6개 화면, 화면 API 4.1~4.12 MSW 핸들러(데모 `buildData()`·집계 이식, `src/mocks/data/`), FE22~FE24
- **다음**: 경계 GeoJSON 확정 후 d3-geo 지도 (FE-O1, FE24), `docs/screens.md` 작성 (§1.7), BE API 구현 후 `npm run dev` 로 실제 연동 확인
