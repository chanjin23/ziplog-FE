import { Calendar, Home, Map, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useMeta } from '../api/meta';
import { AppliedDepProvider } from '../features/filters/AppliedDepProvider';
import { useFilters } from '../features/filters/useFilters';
import { searchOf } from '../lib/filters';
import { FilterBar } from './FilterBar';

const NAV = [
  { to: '/map', label: '시세 지도', Icon: Map, match: ['/map', '/gu/', '/dong/', '/building/'] },
  { to: '/budget', label: '예산으로 찾기', Icon: Wallet, match: ['/budget'] },
] as const;

/** 머리글·필터 바·바닥글. 모든 화면에 데이터 기준일과 안내 문구를 보인다 (PRD §7.7) */
export function AppLayout() {
  const meta = useMeta();
  const { pathname } = useLocation();
  const { query } = useFilters();
  const landing = pathname === '/';
  // 화면을 옮겨도 공통 필터는 유지한다. /budget 전용 키는 넘기지 않는다. 랜딩에서 갈 때는 기본 조건으로
  const navSearch = landing ? '' : searchOf(query);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <AppliedDepProvider>
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-slate-900/5 bg-white/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link to="/" className="flex items-baseline gap-2.5">
              <Logo />
              <span className="hidden text-xs text-neutral-500 md:inline">
                서울 실거래가 보조 사이트
              </span>
            </Link>
            <nav aria-label="주요 메뉴" className="flex items-center gap-1">
              {NAV.map(({ to, label, Icon, match }) => {
                const active = match.some((m) => pathname.startsWith(m));
                return (
                  <NavLink
                    key={to}
                    to={{ pathname: to, search: navSearch }}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      active
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                    }`}
                  >
                    <Icon aria-hidden className="h-4 w-4" />
                    <span className="hidden sm:inline">{label}</span>
                  </NavLink>
                );
              })}
              <span className="ml-2 hidden items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600 lg:inline-flex">
                <Calendar aria-hidden className="h-3.5 w-3.5" />
                기준일 {meta.dataDate}
              </span>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10">
          {!landing && <FilterBar hideDeal={pathname === '/budget'} />}
          <div key={pathname} className="fade-up mt-5">
            <Outlet />
          </div>
        </main>

        <footer className="mt-6 border-t border-slate-900/5 bg-white">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-xs text-neutral-500 md:grid-cols-3">
            <div>
              <Logo />
              <p className="mt-3 leading-relaxed">
                서울 지역별 실거래가 보조 사이트.
                <br />
                매물은 네이버부동산 등에서, 가격 판단은 ziplog에서.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-neutral-700">데이터</p>
              <p>기준일 {meta.dataDate} · 출처: 국토교통부 실거래가 공개 API (data.go.kr)</p>
              <p>
                해제 거래 제외 · 실거래는 계약 후 30일 안에 신고되어 최근 1개월은 덜 집계됩니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-neutral-700">안내</p>
              <p>국토교통부에 신고된 실거래 기반이며, 현재 매물이나 시세를 보장하지 않습니다.</p>
              <p>
                전세가율은 참고 지표입니다. 계약 전 등기부등본, 선순위 채권, 전세보증보험 가입 가능
                여부를 확인하세요.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </AppliedDepProvider>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-md shadow-brand-700/25">
        <Home aria-hidden className="h-[18px] w-[18px]" />
      </span>
      <span className="text-xl font-black tracking-tight">
        zip<span className="text-brand-600">log</span>
      </span>
    </span>
  );
}
