import { Map, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { Todo } from '../components/PageHeader';

/** 랜딩 / — PRD §5, §7.7, API 4.1·4.2·4.3·4.5 */
export function LandingPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-gradient-to-br from-brand-50 via-white to-sky-50 p-8 ring-1 ring-brand-100 md:p-12">
        <h1 className="text-3xl font-black leading-tight tracking-tight md:text-4xl">
          이 동네 집값,
          <br />
          <span className="text-brand-600">실거래가</span>로 확인하세요
        </h1>
        <p className="mt-3 text-neutral-600">
          서울 구·동·건물별 매매·전세·월세 중위가를 국토교통부 실거래 기준으로 보여 드려요.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            to="/map"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-700/25 hover:bg-brand-700"
          >
            <Map aria-hidden className="h-4 w-4" />
            시세 지도 보기
          </Link>
          <Link
            to="/budget"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-800 ring-1 ring-neutral-200 hover:ring-brand-300"
          >
            <Wallet aria-hidden className="h-4 w-4 text-brand-600" />
            예산으로 동네 찾기
          </Link>
        </div>
      </section>

      <Todo>
        동 검색(4.1), 지도 미리보기(4.3), 지금 서울은(4.2), 사용 시나리오 S1~S3, 조건별 TOP 5(4.5),
        데이터 원칙. 화면 구성은 데모 LandingPage 참고.
      </Todo>
    </div>
  );
}
