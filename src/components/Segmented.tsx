interface SegmentedProps<T extends string> {
  options: readonly { code: T; label: string }[];
  value: T;
  onChange: (code: T) => void;
  label: string;
  size?: 'sm' | 'md';
}

/** 하나만 고르는 탭형 버튼 묶음. 선택 상태를 aria-pressed 로 함께 전달한다 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
}: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl bg-neutral-100 p-1">
      {options.map((o) => (
        <button
          key={o.code}
          type="button"
          aria-pressed={value === o.code}
          onClick={() => onChange(o.code)}
          className={`rounded-lg font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-4 py-1.5 text-sm'
          } ${value === o.code ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
