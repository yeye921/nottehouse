import Link from "next/link";
import { site } from "@/config/site";

const CLOUD = "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 색으로 채운 삼각형에 가는 먹선을 두르고 로고를 흰색으로 올립니다.
 * 화면 폭에 맞춰 늘어나도 선 굵기는 그대로입니다(non-scaling-stroke).
 */
export function Roof() {
  return (
    <div data-roof className="relative mt-4 h-22 md:mt-6 md:h-37.5">
      <svg
        aria-hidden
        viewBox="0 0 1000 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible stroke-ink"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        {/* 굴뚝은 지붕보다 먼저 그려 아래쪽이 지붕 뒤로 들어갑니다. */}
        <rect x="730" y="38" width="50" height="60" vectorEffect="non-scaling-stroke" className="fill-point-strong" />
        <rect x="723" y="26" width="64" height="14" rx="2" vectorEffect="non-scaling-stroke" className="fill-point" />
        <polygon points="0,149 500,4 1000,149" vectorEffect="non-scaling-stroke" className="fill-point" />
      </svg>
      <Cloud className="-top-3 left-[1%] w-12 md:top-1 md:left-[3%] md:w-26" />
      <Cloud className="top-0 right-0 w-8 md:top-5 md:right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 top-[58%] -translate-y-1/2 text-center font-display text-xl leading-none tracking-tight text-white md:text-3xl"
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
