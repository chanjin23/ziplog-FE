import { useId, useRef, useState } from 'react';
import { useMeta } from '../../api/meta';
import { BIN_COUNT, binOf, binsOfItems } from '../../lib/colorBins';
import { formatCount } from '../../lib/format';
import { GU_TILE_POS } from './guTiles';

export interface MapItem {
  key: string;
  name: string;
  median: number | null;
  count: number;
  sampleShortage: boolean;
}

interface ChoroplethMapProps {
  items: MapItem[];
  mode: 'gu' | 'dong';
  onSelect: (key: string) => void;
  /** 타일·범례용 짧은 값 */
  formatShort: (v: number) => string;
  /** 툴팁·스크린 리더용 값 */
  formatFull: (v: number) => string;
  metricLabel: string;
  /** 굵은 테두리로 강조할 key */
  highlight?: ReadonlySet<string>;
  legendNote?: string;
}

const SEQ = [
  'var(--color-seq-1)',
  'var(--color-seq-2)',
  'var(--color-seq-3)',
  'var(--color-seq-4)',
  'var(--color-seq-5)',
] as const;

const GAP = 6;

/**
 * 단계구분도. 색 구간(분위수 5단계)만 FE 가 정한다 (FE10). 표본 부족은 해칭 + 흐린 색 (PRD §7.6),
 * 거래 없음은 회색 + "거래 없음" 글자로 색만으로 전달하지 않는다 (FE18).
 * 구는 지리 배치 타일, 동은 격자다 (데모 TileMap). 경계 GeoJSON 은 FE-O1 이 정해지면 바꾼다.
 */
export function ChoroplethMap({
  items,
  mode,
  onSelect,
  formatShort,
  formatFull,
  metricLabel,
  highlight,
  legendNote,
}: ChoroplethMapProps) {
  const meta = useMeta();
  const hatchId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ it: MapItem; x: number; y: number } | null>(null);

  const has = (it: MapItem): it is MapItem & { median: number } =>
    it.count > 0 && it.median !== null;
  const valid = items.filter(has);
  const th = binsOfItems(items);

  const gu = mode === 'gu';
  const W = gu ? 96 : 84;
  const H = gu ? 60 : 46;
  const n = items.length;
  const cols = gu ? 6 : n <= 8 ? 4 : n <= 20 ? 5 : n <= 45 ? 7 : 10;
  const index = new Map(items.map((it, i) => [it.key, i]));
  let extra = 0; // 배치표에 없는 구는 맨 아래 줄에 차례로
  const extraRow = gu ? 6 : 0;
  const positions = new Map(
    items.map((it) => {
      const fixed = gu ? GU_TILE_POS[it.key] : undefined;
      if (fixed) return [it.key, fixed] as const;
      if (gu) {
        const i = extra++;
        return [it.key, [i % cols, extraRow + Math.floor(i / cols)] as const] as const;
      }
      const i = index.get(it.key)!;
      return [it.key, [i % cols, Math.floor(i / cols)] as const] as const;
    }),
  );
  const rows = Math.max(1, ...[...positions.values()].map(([, r]) => r + 1));
  const vbW = cols * (W + GAP);
  const vbH = rows * (H + GAP);

  const lo = valid.length ? Math.min(...valid.map((v) => v.median)) : 0;
  const hi = valid.length ? Math.max(...valid.map((v) => v.median)) : 0;
  const edges = [lo, ...th];

  const describe = (it: MapItem) =>
    `${it.name}, ${metricLabel} ${has(it) ? formatFull(it.median) : '거래 없음'}, 거래 ${formatCount(
      it.count,
    )}${has(it) && it.sampleShortage ? ', 표본 부족' : ''}`;

  const showTip = (it: MapItem, clientX: number, clientY: number) => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) setTip({ it, x: clientX - r.left, y: clientY - r.top });
  };
  const showTipAtTile = (it: MapItem, x: number, y: number) => {
    const el = wrap.current;
    if (!el) return;
    const scale = el.clientWidth / vbW;
    setTip({ it, x: (x + W) * scale, y: (y + H / 2) * scale });
  };

  return (
    <div ref={wrap} className="relative">
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="h-auto w-full select-none"
        role="group"
        aria-label={`${metricLabel} 지도. 같은 정보를 순위 목록으로도 볼 수 있습니다.`}
      >
        <defs>
          <pattern
            id={hatchId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="#191919"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        {gu && (
          <text
            aria-hidden
            x={4.5 * (W + GAP)}
            y={3 * (H + GAP) + H / 2 + 4}
            textAnchor="middle"
            fontSize="13"
            fill="#84b9f3"
            letterSpacing="6"
          >
            〰 한강 〰
          </text>
        )}
        {items.map((it) => {
          const [cx, cy] = positions.get(it.key)!;
          const x = cx * (W + GAP);
          const y = cy * (H + GAP);
          const valued = has(it);
          const bin = valued ? Math.min(binOf(it.median, th), BIN_COUNT - 1) : -1;
          const thin = valued && it.sampleShortage;
          const dark = valued && !thin && bin >= 2;
          const hl = highlight?.has(it.key) ?? false;
          return (
            <g
              key={it.key}
              role="link"
              tabIndex={0}
              aria-label={describe(it)}
              className="cursor-pointer outline-none [&:focus-visible>.focus-ring]:stroke-brand-700 [&:focus-visible>.focus-ring]:[stroke-width:3]"
              onClick={() => onSelect(it.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(it.key);
                }
              }}
              onMouseMove={(e) => showTip(it, e.clientX, e.clientY)}
              onMouseLeave={() => setTip(null)}
              onFocus={() => showTipAtTile(it, x, y)}
              onBlur={() => setTip(null)}
            >
              <rect
                x={x}
                y={y}
                width={W}
                height={H}
                rx="8"
                fill={valued ? SEQ[bin] : 'var(--color-nodata)'}
                fillOpacity={thin ? 0.45 : 1}
              />
              {thin && <rect x={x} y={y} width={W} height={H} rx="8" fill={`url(#${hatchId})`} />}
              <rect
                className="focus-ring"
                x={x + 1}
                y={y + 1}
                width={W - 2}
                height={H - 2}
                rx="7"
                fill="none"
                stroke={hl ? '#191919' : 'rgba(11,11,11,0.10)'}
                strokeWidth={hl ? 3 : 1}
              />
              <text
                aria-hidden
                x={x + W / 2}
                y={y + H / 2 - (gu ? 4 : 2)}
                textAnchor="middle"
                fontSize={gu ? 13 : 11}
                fontWeight="600"
                fill={dark ? '#fff' : '#191919'}
              >
                {it.name}
              </text>
              <text
                aria-hidden
                x={x + W / 2}
                y={y + H / 2 + (gu ? 13 : 11)}
                textAnchor="middle"
                fontSize={gu ? 12 : 10}
                fill={dark ? '#fff' : '#444'}
                className="tabular-nums"
              >
                {valued ? formatShort(it.median) : '거래 없음'}
              </text>
            </g>
          );
        })}
      </svg>

      {tip && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 w-[170px] rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-black/10"
          style={{
            left: Math.max(0, Math.min(tip.x + 12, (wrap.current?.clientWidth ?? 300) - 180)),
            top: tip.y + 12,
          }}
        >
          <div className="font-semibold">{tip.it.name}</div>
          <div className="text-neutral-500">{metricLabel}</div>
          <div className="text-sm font-semibold tabular-nums">
            {has(tip.it) ? formatFull(tip.it.median) : '거래 없음'}
          </div>
          <div className="text-neutral-500 tabular-nums">
            거래 {formatCount(tip.it.count)}
            {has(tip.it) && tip.it.sampleShortage && ' · 표본 부족'}
          </div>
        </div>
      )}

      {/* 범례 */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-neutral-500">
        {valid.length > 0 &&
          SEQ.slice(0, Math.max(1, th.length + 1)).map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1 tabular-nums">
              <span
                aria-hidden
                className="inline-block h-3 w-4 rounded-sm"
                style={{ background: c }}
              />
              {formatShort(edges[i] ?? lo)}
              {i === th.length ? ` ~ ${formatShort(hi)}` : ''}
            </span>
          ))}
        <span className="inline-flex items-center gap-1">
          <svg aria-hidden width="16" height="12">
            <rect width="16" height="12" rx="2" fill="#9dc8f7" fillOpacity="0.45" />
            <rect width="16" height="12" rx="2" fill={`url(#${hatchId})`} />
          </svg>
          표본 부족(&lt;{meta.minSample}건)
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            aria-hidden
            className="inline-block h-3 w-4 rounded-sm bg-nodata ring-1 ring-black/5"
          />
          거래 없음
        </span>
      </div>
      {legendNote && <p className="mt-1 text-[11px] text-neutral-400">{legendNote}</p>}
    </div>
  );
}
