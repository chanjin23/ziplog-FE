import { Link } from 'react-router';

/** 없는 경로·없는 ID (TRD FE4, §1.6). 데모처럼 홈으로 보내지 않고 깨진 링크임을 알린다 */
export function NotFoundPage() {
  return (
    <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-slate-900/5">
      <p className="text-lg font-bold">페이지를 찾을 수 없어요.</p>
      <p className="mt-1 text-sm text-ink-2">주소가 바뀌었거나 없는 지역·건물일 수 있어요.</p>
      <Link
        to="/"
        className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        처음으로
      </Link>
    </div>
  );
}
