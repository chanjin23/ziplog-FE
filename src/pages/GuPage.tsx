import { useParams } from 'react-router';
import { PageHeader, Todo } from '../components/PageHeader';
import { NotFoundPage } from './NotFoundPage';

const SGG_CD = /^\d{5}$/;

/** 구 상세 /gu/:sggCd — PRD F1-5·F2, API 4.4·4.5 */
export function GuPage() {
  const { sggCd = '' } = useParams();
  if (!SGG_CD.test(sggCd)) return <NotFoundPage />;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="구" title={`시군구 ${sggCd}`} />
      <Todo>
        머리글(구 이름·동 수·24개월 거래 수), 매매·전세·월세 카드 3개(DealCards + 24개월 추이), 동별
        지도·목록. useGuDetail / useDongList(sggCd) 사용.
      </Todo>
    </div>
  );
}
