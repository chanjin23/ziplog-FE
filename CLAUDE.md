# CLAUDE.md

ziplog 의 프론트엔드. 서울 지역별 실거래가(매매·전세·월세)를 지도·목록·카드로 보여 주는 SPA.

- 현재 단계: **화면 1차 구현** (랜딩·시세 지도·구·동·건물·예산 6개 화면, 화면 API 전부 MSW). 지도는 경계 GeoJSON 대신 타일 단계구분도 (TRD FE24, FE-O1). BE API 는 미구현이라 `dev:mock` 으로 개발
- 스택: Vite, React, TypeScript(strict), React Router, TanStack Query, Tailwind CSS v4, d3-geo, MSW(개발용). Node 24, npm
- 결정 근거·대안: `docs/TRD.md` (결정 FE1~, 열린 이슈 FE-O1~)

## 문서

PRD·API 문서는 **BE 레포에만** 있다. 복사하지 말고 아래 경로를 읽는다. 두 레포는 같은 부모 폴더에 형제로 체크아웃한다.

| 문서 | 경로 | 언제 읽나 |
|---|---|---|
| 제품 요구사항 | `../ziplog-BE/docs/PRD.md` | 화면·기능 구현 전. 기능 번호 F1~F5, 공통 규칙 §7 |
| API 계약 | `../ziplog-BE/docs/API.md` | API 호출·타입 작성 전. 결정 API1~ |
| 서버 아키텍처 | `../ziplog-BE/docs/TRD.md` | 배포·연동 구조 확인 시. 결정 A1~ |
| FE 기술 결정 | `docs/TRD.md` | 구조·라이브러리·규칙 판단 시 |
| 배포 (Vercel ↔ OCI) | `docs/deploy.md` | 배포·`vercel.json`·API 연결 문제 확인 시 |
| 화면 데모 | `demo/README.md`, `demo/index.html` | 화면 구성·필터·URL 규칙 대조 |

ID 접두사가 문서마다 다르다: PRD 기능 `F1~`, BE TRD `A1~`, API `API1~`, FE TRD `FE1~`.

## 폴더

| 경로 | 내용 |
|---|---|
| `src/api/` | `client.ts`(fetch 래퍼·`ApiError`), `types.ts`(API.md 타입), `queries.ts`(엔드포인트별 쿼리 훅), `meta.ts`(`useMeta`) |
| `src/lib/` | 순수 함수 + 테스트: `filters`(URL ↔ 필터·예산), `format`(금액·월·면적), `colorBins`(지도 색 구간), `sort`, `naver`(검색 링크) |
| `src/features/` | 화면 간 공유 덩어리. `filters`(useFilters·useBudget·적용 보증금 구간), `map`(단계구분도·순위 목록), `trend`(24개월 추이), `deal-cards`(매매·전세·월세 카드), `ref-info`(전세가율·월 부담액), `search`(동 검색) |
| `src/components/` | 공용 UI: `AppLayout`, `FilterBar`, `Chip`, `Segmented`, `Card`, `PageHeader`, `Breadcrumb`, `NaverLink`, `SampleBadge`, `QueryState`(로딩·에러·404), `MetaGate`, `RouteError` |
| `src/pages/` | 라우트 하나당 하나. 라우트 정의는 `src/router.tsx` |
| `src/mocks/` | MSW 핸들러 + 가짜 데이터. `data/trades.ts`(데모 `buildData()` 이식), `data/aggregate.ts`(가짜 서버 집계), `data/regions.json`(데모에서 추출한 실제 법정동) |
| `public/geo/` | 구·동 경계 GeoJSON 자리 (FE-O1) |

## 명령어

```bash
npm ci                # 의존성 설치 (Node 24, .nvmrc)
npm run dev:mock      # MSW 가짜 데이터로 개발 (BE 없이) → http://localhost:5173
npm run dev           # Vite 프록시 → ziplog-api (VITE_API_PROXY_TARGET, 기본 http://localhost:8080)
npm run lint && npm run typecheck && npm run test && npm run build   # CI 와 같은 검사
npm run format        # Prettier 로 정리
python -m http.server 5180 --directory demo   # 데모 → http://127.0.0.1:5180
```

- 환경 변수는 `.env` (`.env.sample` 복사). 지금은 `VITE_API_PROXY_TARGET` 하나
- `dev:mock` 은 `vite --mode mock` 이다. MSW 핸들러가 없는 API 는 `501 MOCK-501` 로 응답한다
- 이 PC 는 Windows **Smart App Control** 이 rolldown(Vite 8 번들러) 네이티브 바이너리를 막는다 ("Cannot find native binding"). WASM 바인딩을 `node_modules` 에만 풀어 쓴다. **`npm ci`·`npm install` 뒤마다 다시** 한다 (`package.json`·lock 은 건드리지 않음, 버전은 `node_modules/rolldown/package.json` 과 맞춘다):
  ```bash
  V=$(node -p "require('rolldown/package.json').version") && npm pack @rolldown/binding-wasm32-wasi@$V --pack-destination /tmp \
    && mkdir -p node_modules/@rolldown/binding-wasm32-wasi \
    && tar -xzf /tmp/rolldown-binding-wasm32-wasi-$V.tgz -C node_modules/@rolldown/binding-wasm32-wasi --strip-components=1
  ```

## 코드 규칙

- **필터 상태는 URL 쿼리가 유일한 원천**이다. 읽기·쓰기는 `src/lib/filters.ts` (`parseFilters` / `serializeFilters`) 와 `useFilters()` 로만 한다. 기본값은 URL 에서 생략한다. 규칙은 TRD §1.5
- 정규화된 필터 쿼리를 **그대로** API 에 넘긴다 (파라미터 이름·값이 같다, API2). 예외: `/budget` 의 `bt`·`maxDep`·`bsort` 는 이름을 바꿔 보낸다
- **한글 라벨·설정값을 하드코딩하지 않는다.** 크기 구간, 보증금 구간, 전세가율 기준, 기본 금리, 표본 부족 기준은 `/api/meta` 에서 받는다 (FE9)
- **서버가 계산한 값을 다시 계산하지 않는다**: 중위가, `sampleShortage`, 전세가율 `level`, `reporting`. FE 는 지도 색 구간과 정렬만 한다 (FE10)
- 금액은 **만원 단위 정수**, 표시는 `src/lib/format.ts` 로만 한다. `median: null` 은 "거래 없음" 으로 보인다
- PRD §7.5~7.7: 마지막 달은 "신고 진행 중", 표본 부족은 해칭 + 라벨, 모든 화면에 데이터 기준일·안내 문구
- API 호출은 `src/api/` 의 쿼리 훅으로만 한다. 컴포넌트에서 `fetch` 를 직접 부르지 않는다
- API 응답 타입은 `src/api/types.ts` 에 `API.md` 와 같은 이름으로 둔다. **API.md 가 바뀌면 같은 작업에서** 타입과 MSW 핸들러(`src/mocks/`)를 함께 고친다
- 지도·차트는 SVG 직접 구현 (d3-geo 는 투영·경로 계산에만). 지도 타일·차트 라이브러리를 추가하지 않는다
- 접근성: 키보드 조작, 지도·차트에 `aria-label` + 같은 정보의 목록·표, 색만으로 정보를 전달하지 않는다
- 테스트는 Vitest 로 `src/lib/` 순수 함수만 (필터, 색 구간, 포맷, 정렬). 파일은 옆에 `*.test.ts`
- `demo/` 는 참고용이다. 수정하지 않고 빌드·린트 대상에서 뺀다
- 기술 결정을 바꾸거나 새로 하면 `docs/TRD.md` 결정 표와 열린 이슈를 **같은 작업에서** 갱신한다

## Git

- `main` 에 직접 커밋하지 않는다. `feat/…`, `fix/…`, `docs/…`, `chore/…` 브랜치에서 작업 (이슈가 있으면 `feat/#12-설명`)
- 커밋 메시지: `type: 한글 요약` (`feat` / `fix` / `docs` / `chore` / `refactor` / `test`), 이슈가 있으면 `type: #12 한글 요약`. 본문에 변경 요점
- PR 본문은 `.github/PULL_REQUEST_TEMPLATE.md` 형식을 따른다. PR 마다 CI(`.github/workflows/pull-request.yml`)가 `npm ci → lint → typecheck → test → build` 를 돌린다
- PR 은 `gh pr create --base main` 으로 만들고 **merge commit** (`gh pr merge --merge`) 으로 머지
- **커밋·푸시·PR 은 요청받았을 때만** 한다
- `.env*` (`.env.sample` 제외) 는 커밋하지 않는다

## 콜드스타트 (새 세션·`/clear` 직후)

1. `git status` 로 브랜치 확인. `main` 이면 작업 브랜치부터 만든다
2. 작업과 관련된 문서만 읽는다: 화면·기능 → BE `docs/PRD.md`, API 호출·타입 → BE `docs/API.md`, 구조·라이브러리 → `docs/TRD.md`, 화면 구성·필터·URL → `demo/`
3. API 연동 작업이면 `git -C ../ziplog-BE log -3 -- docs/API.md` 로 계약 변경 여부를 본다. 바뀌었으면 `src/api/types.ts`·`src/mocks/` 부터 맞춘다
4. `node_modules` 가 없거나 `package-lock.json` 이 바뀌었으면 `npm ci`

## 검증 체크 (완료 보고 전)

- 직접 실행해서 확인한다. 최소 `npm run lint && npm run typecheck && npm run test && npm run build` 통과
- 화면을 바꿨으면 `npm run dev:mock` 으로 띄워 브라우저에서 확인한다: 필터 변경 → URL 반영, 새로고침·뒤로가기 시 복원, 키보드 조작, 콘솔 에러 없음, "거래 없음"·표본 부족·신고 진행 중 표시
- 보고에 실행한 명령과 결과를 적고, 확인하지 못한 것은 "미검증"으로 밝힌다
- 통과시키려고 테스트를 고치거나 건너뛰지 않는다. `any`·`@ts-ignore`·`eslint-disable` 로 우회하지 않는다

## 먼저 확인받을 작업

- **BE 레포(`../ziplog-BE`) 파일 수정**. 읽기는 자유, 쓰기는 확인 후
- 런타임 의존성 추가 (TRD 결정 표에 없는 라이브러리)
