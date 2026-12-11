import Link from "next/link";
import { site } from "@/config/site";

const CLOUD = "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/** 첫 화면의 지붕. 로고가 지붕 위에 놓입니다. 화면 폭에 맞춰 늘어나도 선 굵기는 그대로입니다. */
export function Roof() {
  return (
    <div data-brand className="relative mt-2.5 h-28 md:h-57.5">
      <svg
        aria-hidden
        viewBox="0 0 1000 200"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible stroke-ink"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <rect x="730" y="48" width="56" height="102" vectorEffect="non-scaling-stroke" className="fill-point-strong" />
        <rect x="722" y="34" width="72" height="16" rx="2" vectorEffect="non-scaling-stroke" className="fill-point" />
        <polygon points="0,199 500,4 1000,199" vectorEffect="non-scaling-stroke" className="fill-point" />
      </svg>
      <Cloud className="left-[1%] top-1.5 w-14 md:left-[4%] md:top-7.5 md:w-31" />
      <Cloud className="right-0 top-11 w-9 md:right-[3%] md:top-17.5 md:w-21" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 bottom-3.5 text-center font-display text-2xl tracking-tight text-white md:bottom-8 md:text-3xl"
      >
        {site.logoText}
      </Link>
    </div>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 60"
      className={`absolute overflow-visible fill-white stroke-outline ${className}`}
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d={CLOUD} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
