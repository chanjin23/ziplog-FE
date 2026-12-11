import { useParams } from 'react-router';
import { PageHeader, Todo } from '../components/PageHeader';
import { NotFoundPage } from './NotFoundPage';

const BJD_CD = /^\d{10}$/;

/** 동 상세 /dong/:bjdCd — PRD F2·F4·F5, API 4.6·4.7·4.8 */
export function DongPage() {
  const { bjdCd = '' } = useParams();
  if (!BJD_CD.test(bjdCd)) return <NotFoundPage />;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="동" title={`법정동 ${bjdCd}`} />
      <Todo>
        동 카드 3개, 전세가율(유형별), 월 부담액(금리 입력 시 4.7 만 재호출), 건물 목록(페이징),
        네이버부동산 바로가기. tradeCount24m=0 이면 &quot;거래 없음&quot; 화면. useDongDetail /
        useDongMonthlyCosts / useBuildingList 사용.
      </Todo>
    </div>
  );
}
