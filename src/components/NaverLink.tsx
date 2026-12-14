import { ExternalLink } from 'lucide-react';
import { naverSearchUrl } from '../lib/naver';

/** 네이버부동산 검색 링크. 새 창으로 연다 (PRD F5-1) */
export function NaverLink({ parts }: { parts: string[] }) {
  return (
    <a
      href={naverSearchUrl(...parts)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-xl bg-[#03c75a] px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#03c75a]"
    >
      네이버부동산에서 매물 보기
      <ExternalLink aria-hidden className="h-4 w-4" />
      <span className="sr-only">(새 창)</span>
    </a>
  );
}
