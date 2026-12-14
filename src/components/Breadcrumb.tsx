import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

export interface Crumb {
  label: string;
  /** 없으면 현재 위치 */
  to?: string;
}

/** 서울 › 구 › 동 › 건물. 링크는 현재 필터(search)를 유지한다 */
export function Breadcrumb({ items, search }: { items: Crumb[]; search: string }) {
  return (
    <nav aria-label="현재 위치" className="text-sm text-neutral-500">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="h-3.5 w-3.5 text-neutral-300" />}
            {it.to ? (
              <Link
                to={{ pathname: it.to, search }}
                className="hover:text-neutral-900 hover:underline"
              >
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-neutral-900">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
