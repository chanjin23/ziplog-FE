import type { ErrorResponse } from './types';

/** 쿼리 파라미터. 값이 없는 키는 보내지 않는다 */
export type QueryParams = Record<string, string | number | undefined>;

/** 서버 오류 응답 `{code, message}` 또는 네트워크 오류. status 0 은 네트워크 오류 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** 404 코드 (REGION-001, REGION-002, BUILDING-001) → 404 페이지 (TRD §1.6) */
export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/** 400 코드 (COMMON-001, BUDGET-001) → "조건을 확인해 주세요" (TRD §1.6) */
export function isBadRequestError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 400;
}

function toSearch(params: QueryParams | undefined): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/** GET /api{path}. 모든 API 호출은 이 함수를 거친다 (TRD FE6). ETag 는 브라우저 캐시에 맡긴다 (FE7) */
export async function apiGet<T>(
  path: string,
  params?: QueryParams,
  signal?: AbortSignal,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}${toSearch(params)}`, {
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiError(0, null, '네트워크 연결을 확인해 주세요.');
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as Partial<ErrorResponse> | null;
    throw new ApiError(
      res.status,
      body?.code ?? null,
      body?.message ?? `요청을 처리하지 못했습니다. (${res.status})`,
    );
  }
  return (await res.json()) as T;
}
