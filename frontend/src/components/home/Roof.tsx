import Link from "next/link";
import { site } from "@/config/site";

const CLOUD = "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 낮은 박공지붕 아래에 어두운 처마 띠를 둬 지붕이 벽 앞으로 나와 보이게 합니다.
 * 벽에 떨어지는 그늘은 벽 쪽(eave-shade)에서 그립니다. 화면 폭에 맞춰 늘어나도 선 굵기는 그대로입니다.
 */
export function Roof() {
  return (
    <div data-roof className="relative mt-5 h-20 md:mt-7 md:h-37.5">
      <svg
        aria-hidden
        viewBox="0 0 1000 143"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible stroke-ink"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <rect x="740" y="34" width="50" height="70" vectorEffect="non-scaling-stroke" className="fill-point-strong" />
        <rect x="733" y="23" width="64" height="13" rx="2" vectorEffect="non-scaling-stroke" className="fill-point" />
        <polygon points="0,128 500,6 1000,128" vectorEffect="non-scaling-stroke" className="fill-point" />
        <polygon
          points="0,128 1000,128 1000,142 0,142"
          vectorEffect="non-scaling-stroke"
          className="fill-point-strong"
        />
      </svg>
      <Cloud className="-top-4 left-[1%] w-12 md:top-0 md:left-[3%] md:w-26" />
      <Cloud className="-top-1 right-0 w-8 md:top-4 md:right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 bottom-3.5 text-center font-display text-lg leading-none tracking-tight text-white md:bottom-8 md:text-2xl"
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
