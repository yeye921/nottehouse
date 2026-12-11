import Link from "next/link";
import { site } from "@/config/site";

const CLOUD = "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 리틀 하우스 램프처럼 기와 띠만 칠하고 가운데 박공은 비워 둡니다.
 * 띠 아래쪽에 진한 얇은 띠를 하나 더 둬 지붕 두께처럼 보이게 하고, 아래를 닫는 선은 두지 않아 박공이 집 안으로 이어집니다.
 * 띠 굵기는 화면 폭과 상관없이 같게(non-scaling-stroke) 두고, 끝과 꼭대기는 둥글게 처리합니다.
 */
export function Roof() {
  return (
    <div data-roof className="relative mt-5 h-20 md:mt-7 md:h-37.5">
      <svg
        aria-hidden
        viewBox="0 0 1000 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 바깥벽이 지붕 띠 밑까지 올라오도록 벽 선을 이어 그립니다. 벽은 좌우 5% 자리에 있습니다. */}
        <path d="M50,132 V150 M950,132 V150" vectorEffect="non-scaling-stroke" className="stroke-outline" />
        {/* 굴뚝은 띠 안쪽에서 끝나 박공으로 내려오지 않습니다. */}
        <rect x="730" y="30" width="46" height="56" className="fill-point-strong" />
        <rect x="723" y="20" width="60" height="12" rx="2" className="fill-point" />
        <path
          d="M8,154 L500,24 L992,154"
          vectorEffect="non-scaling-stroke"
          className="stroke-point-strong stroke-[5px] md:stroke-[8px]"
        />
        <path
          d="M8,140 L500,10 L992,140"
          vectorEffect="non-scaling-stroke"
          className="stroke-point stroke-[12px] md:stroke-[22px]"
        />
      </svg>
      <Cloud className="-top-4 left-[1%] w-12 md:top-0 md:left-[3%] md:w-26" />
      <Cloud className="-top-1 right-0 w-8 md:top-4 md:right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 bottom-2.5 text-center font-display text-xl leading-none tracking-tight text-ink md:bottom-5 md:text-3xl"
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
