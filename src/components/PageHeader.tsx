import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
}

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="rounded-3xl bg-gradient-to-br from-white via-white to-brand-50 p-5 ring-1 ring-slate-900/5 md:p-6">
      {eyebrow && <p className="text-xs font-semibold text-brand-700">{eyebrow}</p>}
      <h1 className="mt-0.5 text-2xl font-bold tracking-tight">{title}</h1>
      {description && <div className="mt-1 text-sm text-ink-2">{description}</div>}
    </header>
  );
}

/** 아직 구현하지 않은 화면 영역. 무엇을 만들지 문서 위치를 적어 둔다 */
export function Todo({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl border border-dashed border-neutral-300 bg-white/60 p-5 text-sm text-ink-2">
      <p className="font-semibold text-neutral-700">구현 예정</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}
