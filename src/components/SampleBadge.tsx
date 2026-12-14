/** 표본 부족 라벨 (PRD §7.6). 서버 sampleShortage 값을 그대로 보인다 (FE10) */
export function SampleBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1 inline-block rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-neutral-600 ring-1 ring-neutral-200">
      표본 부족
    </span>
  );
}

/** "신고 진행 중" 라벨 (PRD §7.5) */
export function ReportingBadge() {
  return (
    <span className="ml-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] whitespace-nowrap text-amber-800 ring-1 ring-amber-200">
      신고 진행 중
    </span>
  );
}
