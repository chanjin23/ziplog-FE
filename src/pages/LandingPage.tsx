import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Clock,
  Filter,
  KeyRound,
  Map as MapIcon,
  Receipt,
  ShieldCheck,
  Tag,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { labelOf, useMeta } from '../api/meta';
import { useDongList, useGuList, useSeoulSummary } from '../api/queries';
import type { DealType, DongListResponse } from '../api/types';
import { Card, CardIcon, CardTitle } from '../components/Card';
import { QueryState } from '../components/QueryState';
import { Segmented } from '../components/Segmented';
import { ChoroplethMap } from '../features/map/ChoroplethMap';
import { metricFormat, metricLabel } from '../features/map/metric';
import { DongSearch } from '../features/search/DongSearch';
import type { FilterQuery } from '../lib/filters';
import { searchOf } from '../lib/filters';
import { formatCount, formatMan } from '../lib/format';

// 랜딩 예시 조건. 코드는 API 의 고정 키다 (라벨은 meta 에서 받는다)
const EXAMPLE_DONG = '1168010100'; // 강남구 역삼동 (PRD 시나리오 S2)
const TOP_JEONSE: FilterQuery = { size: 'r2' };
const TOP_WOLSE: FilterQuery = { deal: 'wolse', size: 'r15' };

/** 랜딩 / — PRD §5, §7.7, API 4.1·4.2·4.3·4.5 */
export function LandingPage() {
  const meta = useMeta();
  const sizeLabel = (code: string) => labelOf(meta.sizeBands, code);
  const b = meta.budgetDefaults;
  // 시나리오 S3: 월세 기본 예산 + 1.5룸 (기본값은 URL 에서 생략, TRD §1.5)
  const s3Search = searchOf({ size: 'r15' });

  const steps = [
    {
      icon: MapIcon,
      no: '01',
      title: '동네 시세 감 잡기',
      desc: '서울 지도에서 구별 전세·월세·매매 중위가를 색으로 비교하고, 구를 눌러 동 단위로 내려가요.',
      to: '/map',
      cta: '시세 지도 열기',
    },
    {
      icon: Building2,
      no: '02',
      title: '본 매물이 적정한지 확인',
      desc: '동 → 건물로 들어가 같은 건물·면적대의 최근 실거래와 전세가율을 확인해요.',
      to: `/dong/${EXAMPLE_DONG}`,
      cta: '예시: 강남구 역삼동',
    },
    {
      icon: Wallet,
      no: '03',
      title: '예산으로 동네 찾기',
      desc: '보증금·월세 상한과 크기를 넣으면, 그 예산 안에서 실거래가 많은 동을 순서대로 보여줘요.',
      to: `/budget${s3Search}`,
      cta: `보증금 ${formatMan(b.wolseMaxDeposit)} · 월 ${formatMan(b.maxRent)} · ${sizeLabel('r15')}`,
    },
  ];

  const principles: { icon: LucideIcon; title: string; desc: string }[] = [
    {
      icon: Receipt,
      title: '호가가 아닌 실거래',
      desc: '국토교통부에 신고된 거래만 씁니다. 해제된 거래는 뺍니다.',
    },
    {
      icon: KeyRound,
      title: '신규 계약 기준',
      desc: '5% 상한이 걸린 갱신 계약은 기본 제외. 토글로 합쳐 볼 수 있어요.',
    },
    {
      icon: Filter,
      title: '표본 부족 표시',
      desc: `거래가 ${meta.minSample}건 미만이면 값과 함께 "표본 부족"을 표시합니다.`,
    },
    {
      icon: Clock,
      title: '지난달까지 집계',
      desc: '신고 기한(30일) 때문에 이번 달은 빼고, 최근 1개월은 "신고 진행 중"으로 표시해요.',
    },
  ];

  return (
    <div className="space-y-12 pt-2 pb-4">
      <Hero />
      <SeoulNow />

      <section aria-labelledby="landing-steps">
        <h2 id="landing-steps" className="text-xl font-extrabold tracking-tight">
          이렇게 써 보세요
        </h2>
        <p className="text-sm text-neutral-500">매물은 네이버부동산에서, 가격 판단은 ziplog에서</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {steps.map((st) => (
            <Link
              key={st.no}
              to={st.to}
              className="lift group relative overflow-hidden rounded-2xl bg-white p-5 ring-1 ring-slate-900/5 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <span
                aria-hidden
                className="absolute top-3 right-4 text-4xl font-black text-brand-50"
              >
                {st.no}
              </span>
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-700/20">
                <st.icon aria-hidden className="h-5 w-5" />
              </span>
              <h3 className="relative mt-4 text-base font-bold">{st.title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-neutral-600">{st.desc}</p>
              <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                {st.cta}
                <ArrowRight
                  aria-hidden
                  className="h-4 w-4 transition group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="landing-top">
        <h2 id="landing-top" className="text-xl font-extrabold tracking-tight">
          사회초년생이 많이 찾는 조건
        </h2>
        <p className="text-sm text-neutral-500">
          최근 12개월 신규 계약 · 표본 {meta.minSample}건 이상인 동만
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <TopList
            icon={KeyRound}
            filter={TOP_JEONSE}
            title={(d) => `${sizeLabel('r2')} ${labelOf(meta.dealTypes, d.deal)}가 낮은 동 TOP 5`}
          />
          <TopList
            icon={CalendarDays}
            filter={TOP_WOLSE}
            title={(d) =>
              `${sizeLabel('r15')} ${labelOf(meta.dealTypes, d.deal)}가 낮은 동 TOP 5${
                d.dep ? ` (보증금 ${labelOf(meta.depositBands, d.dep)})` : ''
              }`
            }
          />
        </div>
      </section>

      <section
        aria-labelledby="landing-principles"
        className="rounded-3xl bg-white p-6 ring-1 ring-slate-900/5 md:p-8"
      >
        <h2 id="landing-principles" className="text-xl font-extrabold tracking-tight">
          ziplog 데이터 원칙
        </h2>
        <p className="text-sm text-neutral-500">
          숫자를 믿을 수 있도록, 무엇을 빼고 무엇을 표시하는지 공개합니다
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((pr) => (
            <div key={pr.title}>
              <CardIcon icon={pr.icon} />
              <h3 className="mt-3 text-sm font-bold">{pr.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-neutral-600">{pr.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-brand-800 via-brand-700 to-brand-500 p-8 text-white md:p-10">
        <div
          aria-hidden
          className="absolute -top-10 -right-10 h-56 w-56 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
              내 예산으로 갈 수 있는 동네는?
            </h2>
            <p className="mt-2 text-sm text-brand-100">
              보증금·월세 상한과 크기만 넣으면, 실제로 그 가격에 계약된 동을 찾아 드려요.
            </p>
          </div>
          <Link
            to={`/budget${s3Search}`}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-800 shadow-lg transition hover:bg-brand-50 md:self-auto"
          >
            예산으로 찾기 <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function Hero() {
  const meta = useMeta();
  const navigate = useNavigate();
  // 미리보기는 URL 필터와 무관한 화면 안 상태다 (랜딩에는 필터 바가 없다)
  const [deal, setDeal] = useState<DealType>('jeonse');
  const dealQuery: FilterQuery = deal === 'jeonse' ? {} : { deal };
  const gus = useGuList(dealQuery);

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-50 via-white to-sky-50 ring-1 ring-brand-100">
      <div
        aria-hidden
        className="bg-dots absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]"
      />
      <div
        aria-hidden
        className="absolute -top-24 -right-20 h-80 w-80 rounded-full bg-brand-200/40 blur-3xl"
      />
      <div className="relative grid gap-10 p-6 md:p-10 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 backdrop-blur">
            <ShieldCheck aria-hidden className="h-3.5 w-3.5" /> 국토교통부 실거래가 기반 · 서울 25개
            구
          </span>
          <h1 className="mt-5 text-[34px] leading-[1.15] font-extrabold tracking-tight md:text-5xl">
            이 동네 집값,
            <br />
            <span className="bg-gradient-to-r from-brand-600 to-sky-500 bg-clip-text text-transparent">
              실거래가
            </span>
            로 확인하세요
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-neutral-600">
            매물 사이트의 호가만으로는 비싼지 싼지 알기 어렵죠. 서울 구·동·건물별{' '}
            <b className="text-neutral-800">매매·전세·월세 실거래 중위가</b>를 한 화면에서 비교해
            보세요.
          </p>
          <DongSearch />
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-700/25 transition hover:bg-brand-700"
            >
              <MapIcon aria-hidden className="h-4 w-4" />
              시세 지도 보기
            </Link>
            <Link
              to="/budget"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-800 ring-1 ring-neutral-200 transition hover:ring-brand-300"
            >
              <Wallet aria-hidden className="h-4 w-4 text-brand-600" />
              예산으로 동네 찾기
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-white/90 p-4 shadow-2xl ring-1 shadow-brand-900/10 ring-slate-900/5 backdrop-blur md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-brand-700">미리보기</p>
              <p className="text-sm font-bold">
                서울 구별 {metricLabel(meta, deal, gus.data?.deal === deal ? gus.data.dep : null)}
              </p>
            </div>
            <Segmented
              label="미리보기 거래 유형"
              options={meta.dealTypes}
              value={deal}
              onChange={setDeal}
              size="sm"
            />
          </div>
          <QueryState query={gus}>
            {(data) => {
              const fmt = metricFormat(data.deal);
              return (
                <ChoroplethMap
                  items={data.items.map((it) => ({ ...it, key: it.sggCd }))}
                  mode="gu"
                  metricLabel={metricLabel(meta, data.deal, data.dep)}
                  formatShort={fmt.short}
                  formatFull={fmt.full}
                  onSelect={(k) =>
                    void navigate({ pathname: `/gu/${k}`, search: searchOf(dealQuery) })
                  }
                />
              );
            }}
          </QueryState>
        </div>
      </div>
    </section>
  );
}

/** 지금 서울은: 기본 조건 서울 전체 요약 (API 4.2) */
function SeoulNow() {
  const meta = useMeta();
  const seoul = useSeoulSummary({});
  return (
    <section aria-labelledby="landing-now">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="landing-now" className="text-xl font-extrabold tracking-tight">
            지금 서울은
          </h2>
          <p className="text-sm text-neutral-500">
            최근 12개월 · 신규 계약 · {meta.houseTypes.map((h) => h.label).join('·')} 전체
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
          <CalendarDays aria-hidden className="h-3.5 w-3.5" />
          기준일 {meta.dataDate}
        </span>
      </div>
      <QueryState query={seoul}>
        {(s) => {
          // 월세는 거래가 가장 많은 보증금 구간 하나를 보여 준다 (어느 구간인지 함께 표시)
          const band = [...s.wolse.bands].sort((a, b) => b.count - a.count)[0];
          return (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile
                icon={KeyRound}
                label={`${labelOf(meta.dealTypes, 'jeonse')} 보증금 중위가`}
                value={formatMan(s.jeonse.median)}
                sub={`${labelOf(meta.dealTypes, 'jeonse')} ${formatCount(s.jeonse.count)}`}
              />
              <StatTile
                icon={CalendarDays}
                label={`${labelOf(meta.dealTypes, 'wolse')} 중위값`}
                value={band ? `월 ${formatMan(band.median)}` : formatMan(null)}
                sub={
                  band
                    ? `보증금 ${labelOf(meta.depositBands, band.dep)} · ${formatCount(band.count)}`
                    : ''
                }
              />
              <StatTile
                icon={Tag}
                label={`${labelOf(meta.dealTypes, 'sale')} 중위가`}
                value={formatMan(s.sale.median)}
                sub={`${labelOf(meta.dealTypes, 'sale')} ${formatCount(s.sale.count)}`}
              />
              <StatTile
                icon={Receipt}
                label="실거래 건수"
                value={formatCount(s.tradeCount)}
                sub={meta.dealTypes.map((d) => d.label).join(' + ')}
              />
            </div>
          );
        }}
      </QueryState>
    </section>
  );
}

function StatTile({
  icon,
  label,
  value,
  sub,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="lift rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-900/5">
      <div className="flex items-center gap-2 text-sm text-neutral-500">
        <CardIcon icon={icon} />
        {label}
      </div>
      <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-neutral-500">{sub}</div>
    </div>
  );
}

/** 조건별 중위가 낮은 동 TOP 5 (API 4.5, 서울 전체 정렬) */
function TopList({
  icon,
  filter,
  title,
}: {
  icon: LucideIcon;
  filter: FilterQuery;
  title: (d: DongListResponse) => string;
}) {
  const meta = useMeta();
  const list = useDongList(filter, { sort: 'low', minCount: meta.minSample, limit: 5 });
  return (
    <Card className="lift">
      <QueryState query={list}>
        {(d) => {
          const fmt = metricFormat(d.deal);
          // 동 상세로 갈 때 같은 조건 (서버가 고른 보증금 구간 포함)
          const search = searchOf({ ...filter, dep: d.dep ?? undefined });
          return (
            <>
              <CardTitle icon={icon}>{title(d)}</CardTitle>
              <ol className="mt-3 space-y-1">
                {d.items.map((r, i) => (
                  <li key={r.bjdCd}>
                    <Link
                      to={{ pathname: `/dong/${r.bjdCd}`, search }}
                      className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                          i === 0 ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="flex-1">
                        <span className="text-sm font-semibold">{r.name}</span>
                        <span className="ml-1.5 text-xs text-neutral-500">{r.guName}</span>
                      </span>
                      <span className="text-right tabular-nums">
                        <span className="block text-sm font-bold">
                          {r.median === null ? formatMan(null) : fmt.full(r.median)}
                        </span>
                        <span className="block text-[11px] text-neutral-500">
                          {formatCount(r.count)}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="h-4 w-4 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                      />
                    </Link>
                  </li>
                ))}
                {d.items.length === 0 && (
                  <li className="py-4 text-center text-sm text-neutral-500">
                    조건에 맞는 동이 없습니다.
                  </li>
                )}
              </ol>
            </>
          );
        }}
      </QueryState>
    </Card>
  );
}
