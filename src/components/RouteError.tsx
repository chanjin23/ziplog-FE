import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

/** 최상위 에러 경계 (TRD FE17). 렌더링 예외가 나면 레이아웃 대신 이 화면을 그린다 */
export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (!notFound) console.error(error);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="text-lg font-bold">
        {notFound ? '페이지를 찾을 수 없어요.' : '화면을 그리는 중 문제가 생겼어요.'}
      </p>
      <p className="mt-1 text-sm text-ink-2">
        {notFound ? '주소를 확인해 주세요.' : '새로고침하거나 처음 화면으로 돌아가 주세요.'}
      </p>
      <Link
        to="/"
        className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        처음으로
      </Link>
    </div>
  );
}
