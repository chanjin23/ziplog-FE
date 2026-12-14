import { MapPin, Search } from 'lucide-react';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useRegionSearch } from '../../api/queries';
import type { RegionSearchItem } from '../../api/types';
import { formatCount } from '../../lib/format';
import { useDebounced } from './useDebounced';

/** 동 이름 검색 (API.md 4.1). 콤보박스: 위·아래 화살표로 고르고 Enter 로 이동, Esc 로 닫기 */
export function DongSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(0);
  const term = useDebounced(q.trim(), 200);
  const search = useRegionSearch(term);
  const res = term ? (search.data ?? []) : [];
  const showList = open && q.trim().length > 0;

  const go = (x: RegionSearchItem) => {
    setOpen(false);
    void navigate(`/dong/${x.bjdCd}`);
  };

  return (
    <div className="relative mt-7 max-w-lg">
      <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-xl ring-1 shadow-brand-900/5 ring-neutral-200 transition focus-within:ring-2 focus-within:ring-brand-500">
        <Search aria-hidden className="h-5 w-5 shrink-0 text-brand-500" />
        <input
          role="combobox"
          aria-label="동 이름으로 찾기"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && res[cur] ? `${listId}-${cur}` : undefined}
          value={q}
          placeholder="동 이름으로 바로 찾기 (예: 역삼동, 망원동)"
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setCur(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setCur((c) => Math.min(c + 1, res.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setCur((c) => Math.max(c - 1, 0));
            } else if (e.key === 'Enter' && res[cur]) {
              e.preventDefault();
              go(res[cur]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-neutral-400"
        />
        <kbd className="hidden rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-500 sm:block">
          Enter
        </kbd>
      </div>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="검색 결과"
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl bg-white py-1 shadow-2xl ring-1 ring-black/5"
        >
          {res.map((x, i) => (
            <li
              key={x.bjdCd}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === cur}
              onMouseEnter={() => setCur(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(x)}
              className={`flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm ${
                i === cur ? 'bg-brand-50' : ''
              }`}
            >
              <span className="flex items-center gap-2">
                <MapPin aria-hidden className="h-4 w-4 text-brand-500" />
                {x.guName} {x.dongName}
              </span>
              <span className="text-xs text-neutral-400 tabular-nums">
                {x.tradeCount ? `거래 ${formatCount(x.tradeCount)}` : '거래 없음'}
              </span>
            </li>
          ))}
          {term && !search.isFetching && res.length === 0 && (
            <li className="px-4 py-3 text-sm text-neutral-500">
              {search.isError
                ? '검색하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
                : `'${term}'에 맞는 동이 없습니다`}
            </li>
          )}
          {(!term || (search.isFetching && res.length === 0)) && (
            <li role="status" className="px-4 py-3 text-sm text-neutral-500">
              찾는 중…
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
