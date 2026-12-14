import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.04)] ring-1 ring-slate-900/5 sm:p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
      <Icon aria-hidden className="h-4 w-4" />
    </span>
  );
}

export function CardTitle({
  icon,
  children,
  as: Tag = 'h2',
}: {
  icon: LucideIcon;
  children: ReactNode;
  as?: 'h2' | 'h3';
}) {
  return (
    <Tag className="flex items-center gap-2 font-bold">
      <CardIcon icon={icon} />
      {children}
    </Tag>
  );
}
