import { PageHeader, Todo } from '../components/PageHeader';

/** 예산으로 찾기 /budget — PRD F3, API 4.12 */
export function BudgetPage() {
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="예산으로 찾기" title="예산 안에서 거래가 많은 동" />
      <Todo>
        거래 유형별 예산 입력(bt·maxPrice·maxDep·maxRent, 기본값은 meta.budgetDefaults), 동 순위, 구
        지도 강조(상위 10개 동이 있는 구). parseBudget / toBudgetApiParams +
        useBudgetRecommendations 사용.
      </Todo>
    </div>
  );
}
