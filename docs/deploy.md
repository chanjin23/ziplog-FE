# 배포 가이드 (FE ↔ BE 연결)

| 항목 | 내용 |
|---|---|
| 작성일 | 2026-12-21 |
| 범위 | ziplog-FE 를 Vercel 에 배포하고 OCI 의 ziplog-api 와 연결하는 방법 |
| 관련 문서 | FE 결정 `docs/TRD.md` (FE3·FE4), BE 배포 `../ziplog-BE/docs/sdd/005-deploy.md` (D8·O1) |

## 1. 구조

```
브라우저
  │  https://<vercel 도메인>/...
  ▼
Vercel (정적 파일 dist/)
  ├─ /api/*   → rewrite → https://161-33-29-65.sslip.io/api/*   (OCI)
  │                          └─ nginx (HTTPS·캐시·요청 제한) → ziplog-api:8080
  └─ 그 외     → 정적 파일이 있으면 파일, 없으면 /index.html (SPA 라우팅)
```

- 브라우저는 **Vercel 도메인 하나만** 호출한다. `/api` 를 Vercel 이 서버에서 대신 넘겨주므로 같은 출처가 되어 **BE 에 CORS 설정이 필요 없다** (FE3, BE D8)
- FE 코드는 `fetch('/api/...')` 상대 경로로 호출한다 (`src/api/client.ts`). 환경별 API 주소 변수가 없다
- 백엔드 주소가 바뀌면 `vercel.json` 의 `destination` **한 곳만** 고친다

| 환경 | `/api` 를 받는 곳 | 명령 |
|---|---|---|
| 로컬 (가짜 데이터) | MSW (브라우저 안) | `npm run dev:mock` |
| 로컬 (실제 API) | Vite 프록시 → `VITE_API_PROXY_TARGET` (기본 `http://localhost:8080`) | `npm run dev` |
| 운영 | Vercel rewrite → OCI nginx | `main` 푸시 |

MSW 는 `--mode mock` 일 때만 동적 import 되므로 운영 번들에 들어가지 않는다 (FE11).

## 2. 설정 파일 `vercel.json`

레포 루트에 둔다. Vercel 은 **Root Directory 에 있는 `vercel.json` 만** 읽는다.

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://161-33-29-65.sslip.io/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

| 규칙 | 이유 |
|---|---|
| `/api/:path*` → OCI | FE·BE 를 같은 출처로 묶는다. 순서상 SPA 규칙보다 **먼저** 둔다 |
| `/(.*)` → `/index.html` | 히스토리 모드 라우팅(FE4). 없으면 `/dong/1168010100` 에서 새로고침할 때 404. `dist/` 에 실제 파일이 있는 경로(`/assets/...`)는 rewrite 전에 파일이 응답한다 |
| `framework`·`buildCommand`·`outputDirectory` | 대시보드 설정과 상관없이 빌드 방법을 코드로 고정한다 |

## 3. Vercel 프로젝트 설정 (대시보드에서만 가능)

Project → Settings → **Build and Deployment**

| 항목 | 값 | 비고 |
|---|---|---|
| Git 연결 | `chanjin23/ziplog-FE`, Production Branch `main` | |
| **Root Directory** | 비움 (레포 루트) | 데모 시절 값 `demo` 를 그대로 두면 `package.json` 이 없어 빌드 실패 |
| **Node.js Version** | `24.x` | `.nvmrc`·`engines` 와 맞춘다 (FE2) |
| Framework / Build / Output | `vercel.json` 이 덮어쓴다 | 건드리지 않아도 된다 |
| 환경 변수 | 없음 | `VITE_API_PROXY_TARGET` 은 로컬 `npm run dev` 전용 |

`demo/` 는 레포에 그대로 남아 있지만 배포되지 않는다 (FE21). 데모도 계속 띄우려면 Root Directory 를 `demo` 로 둔 Vercel 프로젝트를 따로 만든다.

## 4. 배포 절차

1. 작업 브랜치에서 PR 을 연다 (`gh pr create --base main`)
2. PR 마다 두 가지가 돈다
   - GitHub Actions `build`: `npm ci → lint → typecheck → test → build`
   - **Vercel Preview**: PR 전용 미리보기 URL 이 PR 코멘트에 달린다
3. Preview URL 에서 §5 를 확인한다
4. merge commit 으로 머지 (`gh pr merge --merge`) → `main` 이 Production 으로 자동 배포된다

되돌리기: Vercel → Deployments 에서 이전 Production 배포를 **Promote to Production** (Instant Rollback). 코드 revert 없이 즉시 돌아간다.

## 5. 배포 후 확인

| 확인 | 방법 | 기대 결과 |
|---|---|---|
| 백엔드 직접 | `curl -I https://161-33-29-65.sslip.io/api/meta` | `200` |
| Vercel 경유 API | `curl -s https://<vercel 도메인>/api/meta` | JSON (`dataDate` 등) |
| 첫 화면 | 브라우저로 `/` | 데이터 기준일이 실제 값, 로딩 후 숫자 표시 |
| SPA 새로고침 | `/dong/1168010100?deal=wolse` 에서 새로고침 | 404 없이 같은 화면, 필터 유지 |
| 없는 경로 | `/abc` | 앱의 404 페이지 (Vercel 404 가 아님) |
| 캐시 | `curl -sI https://<vercel 도메인>/api/regions/gus` 두 번 | 두 번째 `X-Cache-Status: HIT` (BE nginx 캐시) |

## 6. 문제 해결

### Vercel Preview / Production 빌드 실패

로그 확인: PR 의 Vercel 체크 링크, 또는 `npx vercel inspect <배포 ID> --logs`

| 증상 | 원인 | 조치 |
|---|---|---|
| `package.json` 을 찾지 못함, `npm run build` 실패 | Root Directory 가 `demo` | §3 대로 비운다 → Redeploy |
| Node 버전 관련 오류 | Node.js Version 이 24 미만 | `24.x` 로 바꾼다 |
| `tsc -b` 타입 오류 | 코드 문제 | 로컬에서 `npm run typecheck` 로 재현 후 수정 |

### 화면이 "네트워크 연결을 확인해 주세요" / API 5xx

먼저 `curl -I https://161-33-29-65.sslip.io/api/meta` 로 백엔드를 직접 본다. **연결 시간 초과**면 OCI 쪽 문제다 (BE SDD-005 §5.1).

1. OCI 콘솔: VCN → 서브넷 → Security List 에 Ingress `0.0.0.0/0` TCP **80**, **443** 규칙 2개
2. 서버 방화벽: `sudo firewall-cmd --list-services` 에 `http`·`https`
3. nginx 기동: `zc ps` — `--profile public` 으로 띄워야 nginx 가 뜬다 (`zcp up -d --build`)
4. 인증서: 없으면 nginx 가 bootstrap(80 만, `/api` 503)으로 뜬다. 발급 후 `zcp restart nginx`
5. api 상태: `zc logs -f --tail 100 api`

백엔드 직접 호출은 되는데 Vercel 경유만 실패하면 `vercel.json` 의 `destination` 주소와 `/api` 규칙 순서를 확인한다.

### API 429 (요청 제한)

모든 요청이 Vercel 서버 IP 로 nginx 에 들어가므로 IP별 제한(`limit_req zone=api_limit`)이 **사용자 전체에 함께** 걸린다 (BE SDD-005 O1). 429 가 보이면 BE 에서 ① 제한값을 올리거나 ② 브라우저가 API 를 직접 호출하도록 바꾸고 CORS 를 연다 (②는 FE3 변경이라 TRD 갱신 필요).

## 7. 열린 이슈

| ID | 내용 |
|---|---|
| BE O1 | Vercel IP 로 요청 제한이 묶이는 문제. 운영 로그로 429 빈도 확인 |
| — | 백엔드가 `sslip.io` 임시 도메인. 자체 도메인을 쓰게 되면 `vercel.json` destination 과 BE `.env` 의 `DOMAIN`·인증서를 함께 바꾼다 |
| — | Vercel 프로젝트 이름이 `ziplog-fe-demo`. 운영 도메인을 정할 때 이름·커스텀 도메인 정리 |
