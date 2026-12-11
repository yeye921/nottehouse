/** 로고 옆에 두는 작은 집 그림. 첫 화면의 지붕과 같은 색을 씁니다. */
export function HouseMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 28"
      className="h-6.5 w-7.5 shrink-0 overflow-visible stroke-ink"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <rect x="21" y="3" width="5" height="8" className="fill-point-strong" />
      <rect x="5" y="13" width="22" height="14" className="fill-white" />
      <polygon points="1,14 16,2 31,14" className="fill-point" />
    </svg>
  );
}
