import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  icon: LucideIcon;
  eyebrow?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  /** 오른쪽 버튼 자리 (네이버 바로가기 등) */
  right?: ReactNode;
  children?: ReactNode;
}

/** 상세 화면 머리 (데모 PageHeader) */
export function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  subtitle,
  right,
  children,
}: PageHeaderProps) {
  return (
    <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-brand-50 p-5 ring-1 ring-slate-900/5 md:p-6">
      <div
        aria-hidden
        className="bg-dots absolute inset-y-0 right-0 w-1/2 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)]"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
            <Icon aria-hidden className="h-6 w-6" />
          </span>
          <div>
            {eyebrow && <p className="text-xs font-semibold text-brand-700">{eyebrow}</p>}
            <h1 className="text-2xl font-extrabold tracking-tight md:text-[28px]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-neutral-500">{subtitle}</p>}
          </div>
        </div>
        {right}
      </div>
      {children && <div className="relative mt-3">{children}</div>}
    </header>
  );
}
