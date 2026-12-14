import { useState } from 'react';
import type { TrendPoint } from '../../api/types';
import { formatMan, formatManShort, formatYm, formatYmShort, NO_DEAL } from '../../lib/format';

const W = 300;
const H = 92;
const PL = 6;
const PR = 6;
const PT = 14;
const PB = 18;

/**
 * 24개월 추이선 (FE13, SVG 직접 구현). 신고 진행 중(reporting) 달은 점선·회색 구간 (PRD §7.5).
 * 같은 정보를 표로도 볼 수 있다 (FE18).
 */
export function TrendChart({ data, label }: { data: TrendPoint[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = data.length;
  const vals = data.flatMap((d) => (d.median === null ? [] : [d.median]));

  if (n < 2 || vals.length < 2) {
    return (
      <div className="flex h-[92px] items-center justify-center text-xs text-neutral-400">
        추이를 그릴 거래가 부족합니다
      </div>
    );
  }

  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || hi * 0.05;
  lo -= pad;
  hi += pad;
  const x = (i: number) => PL + (i * (W - PL - PR)) / (n - 1);
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo)) * (H - PT - PB);
  const pts = data.map((d, i) => (d.median === null ? null : ([x(i), y(d.median)] as const)));

  // 확정된 달은 실선, 신고 진행 중인 달은 직전 점에서 점선
  let solid = '';
  let started = false;
  let lastSolid = -1;
  data.forEach((d, i) => {
    const p = pts[i];
    if (d.reporting) return;
    if (!p) {
      started = false;
      return;
    }
    solid += `${started ? 'L' : 'M'}${p[0]},${p[1]}`;
    started = true;
    lastSolid = i;
  });
  const dashed = data
    .map((d, i) => {
      const p = pts[i];
      const prev = lastSolid >= 0 ? pts[lastSolid] : null;
      return d.reporting && p && prev ? `M${prev[0]},${prev[1]}L${p[0]},${p[1]}` : '';
    })
    .join('');
  const firstReporting = data.findIndex((d) => d.reporting);

  const first = data[0]!;
  const last = data[n - 1]!;
  const summary = `${label} 최근 ${n}개월 추이. ${formatYm(first.ym)} ${
    first.median === null ? NO_DEAL : formatMan(first.median)
  }, ${formatYm(last.ym)} ${last.median === null ? NO_DEAL : formatMan(last.median)}${
    last.reporting ? ' (신고 진행 중)' : ''
  }`;
  const hv = hover === null ? null : data[hover];
  const ticks = [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={summary}
        onMouseLeave={() => setHover(null)}
      >
        <line x1={PL} x2={W - PR} y1={H - PB} y2={H - PB} stroke="#c2c2c2" />
        <line x1={PL} x2={W - PR} y1={PT} y2={PT} stroke="#e7e7e7" />
        <text x={PL} y={PT - 4} fontSize="9" fill="#666" className="tabular-nums">
          {formatManShort(hi)}
        </text>
        {firstReporting > 0 && (
          <rect
            x={x(firstReporting - 0.5)}
            y={PT}
            width={W - PR - x(firstReporting - 0.5) + PR}
            height={H - PT - PB}
            fill="#f2f2f2"
          />
        )}
        <path
          d={solid}
          fill="none"
          stroke="#257de0"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {vals.length < 16 &&
          pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="#257de0" />)}
        {dashed && (
          <path d={dashed} fill="none" stroke="#257de0" strokeWidth="2" strokeDasharray="3 3" />
        )}
        {ticks.map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 5}
            fontSize="9"
            fill="#666"
            textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
          >
            {formatYmShort(data[i]!.ym)}
          </text>
        ))}
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={PT}
            y2={H - PB}
            stroke="#191919"
            strokeOpacity="0.3"
          />
        )}
        {hover !== null && pts[hover] && (
          <circle
            cx={pts[hover][0]}
            cy={pts[hover][1]}
            r="4"
            fill="#257de0"
            stroke="#fff"
            strokeWidth="2"
          />
        )}
        {data.map((_, i) => (
          <rect
            key={i}
            x={x(i) - (W - PL - PR) / (2 * (n - 1))}
            y={0}
            width={(W - PL - PR) / (n - 1)}
            height={H}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      {hv && hover !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute -top-2 z-10 rounded-md bg-neutral-900 px-2 py-1 text-[11px] whitespace-nowrap text-white tabular-nums"
          style={{
            left: `${(x(hover) / W) * 100}%`,
            transform: `translate(${hover > n * 0.6 ? '-100%' : '0'}, -100%)`,
          }}
        >
          {formatYm(hv.ym)} · {hv.median === null ? NO_DEAL : formatMan(hv.median)} · {hv.count}건
          {hv.reporting && ' · 신고 진행 중'}
        </div>
      )}
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-neutral-400">
        <details className="group">
          <summary className="cursor-pointer select-none hover:text-neutral-600">표로 보기</summary>
          <table className="mt-1 w-full text-[11px] text-neutral-600 tabular-nums">
            <caption className="sr-only">{label} 월별 추이</caption>
            <thead>
              <tr>
                <th className="pr-3 text-left font-medium">월</th>
                <th className="pr-3 text-right font-medium">중위값</th>
                <th className="text-right font-medium">거래</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.ym}>
                  <td className="pr-3">
                    {formatYm(d.ym)}
                    {d.reporting && ' (신고 진행 중)'}
                  </td>
                  <td className="pr-3 text-right">
                    {d.median === null ? NO_DEAL : formatMan(d.median)}
                  </td>
                  <td className="text-right">{d.count}건</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <span>점선·회색 = 최근 1개월 신고 진행 중</span>
      </div>
    </div>
  );
}
