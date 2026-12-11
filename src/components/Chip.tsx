import type { ReactNode } from 'react';

interface ChipProps {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}

/** 토글 칩. 선택 상태를 색과 aria-pressed 로 함께 전달한다 */
export function Chip({ active, onClick, disabled, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
        active
          ? 'bg-brand-600 text-white shadow-sm shadow-brand-700/20 ring-brand-600'
          : 'bg-white text-neutral-700 ring-neutral-200 hover:text-brand-700 hover:ring-brand-300'
      } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
    >
      {children}
    </button>
  );
}
