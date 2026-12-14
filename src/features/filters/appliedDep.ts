import { createContext, useContext, useEffect } from 'react';

// 월세 보증금 구간은 항상 하나가 선택돼 있다 (PRD F1-4). URL 에 dep 가 없으면 서버가 고른 구간이
// 응답(dep / wolse.trendDep)에 온다 (API7). 화면이 그 값을 알려 주면 필터 바가 그 칩을 선택 상태로 보인다.
// 서버 규칙을 FE 에서 다시 계산하지 않기 위한 장치다 (FE10).

export interface AppliedDepState {
  dep: string | null;
  setDep: (dep: string | null) => void;
}

export const AppliedDepContext = createContext<AppliedDepState>({ dep: null, setDep: () => {} });

/** 필터 바: 지금 화면에 적용된 보증금 구간 */
export function useAppliedDep(): string | null {
  return useContext(AppliedDepContext).dep;
}

/** 화면: 응답에 담긴 보증금 구간을 필터 바에 알린다 */
export function useReportAppliedDep(dep: string | null | undefined) {
  const { setDep } = useContext(AppliedDepContext);
  useEffect(() => {
    setDep(dep ?? null);
    return () => setDep(null);
  }, [dep, setDep]);
}
