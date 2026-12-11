import { useParams } from 'react-router';
import { PageHeader, Todo } from '../components/PageHeader';
import { NotFoundPage } from './NotFoundPage';

const BUILDING_ID = /^\d+$/;

/** 건물 상세 /building/:buildingId — PRD F2-6·F4-2, API 4.9·4.10·4.11 */
export function BuildingPage() {
  const { buildingId = '' } = useParams();
  if (!BUILDING_ID.test(buildingId)) return <NotFoundPage />;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="건물" title={`건물 ${buildingId}`} />
      <Todo>
        건물 카드 3개, 전세가율(건물 / 동 기준 basis 표시), 월 부담액, 개별 실거래 내역(거래 탭·더
        보기). useBuildingDetail / useBuildingMonthlyCosts / useBuildingTrades 사용.
      </Todo>
    </div>
  );
}
