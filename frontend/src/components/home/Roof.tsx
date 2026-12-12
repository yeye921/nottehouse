import Link from "next/link";
import { site } from "@/config/site";

const CLOUD =
  "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 색으로 채운 삼각형에 가는 먹선을 두르고 로고를 흰색으로 올립니다.
 * 양 끝은 뾰족하게 모으지 않고 세로로 잘라 두께를 주고, 그 높이만큼 아래에 진한 띠를 둡니다.
 * 폭은 바깥벽과 같게 두어(좌우 5%) 처마가 벽 밖으로 나오지 않습니다.
 * 화면 폭에 맞춰 늘어나도 선 굵기는 그대로입니다(non-scaling-stroke).
 */
export function Roof() {
  return (
    <div data-roof className="relative mx-[5%] mt-4 h-19 md:mt-6 md:h-26">
      <svg
        aria-hidden
        viewBox="0 0 1000 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible stroke-ink"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        {/* 굴뚝은 지붕보다 먼저 그려 아래쪽이 지붕 뒤로 들어갑니다. */}
        <rect
          x="730"
          y="38"
          width="50"
          height="60"
          vectorEffect="non-scaling-stroke"
          className="fill-point-strong"
        />
        <rect
          x="723"
          y="26"
          width="64"
          height="14"
          rx="2"
          vectorEffect="non-scaling-stroke"
          className="fill-point"
        />
        <polygon
          points="0,149 0,136 500,4 1000,136 1000,149"
          vectorEffect="non-scaling-stroke"
          className="fill-point"
        />
        {/* 처마 밑면. 지붕 끝을 세로로 자른 두께만큼 진한 띠를 둡니다. */}
        <polygon
          points="0,137 1000,137 1000,149 0,149"
          vectorEffect="non-scaling-stroke"
          className="fill-point-strong"
        />
      </svg>
      <ChimneySmoke />
      <AtticWindow className="left-[30%]" />
      <AtticWindow className="left-[70%]" />
      <Cloud className="-top-3 -left-[4%] w-12 md:top-1 md:-left-[2%] md:w-26" />
      <Cloud className="top-0 -right-[4%] w-8 md:top-5 md:-right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 top-[56%] -translate-y-1/2 text-center font-display text-lg leading-none tracking-tight text-white md:text-logo"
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

/**
 * 굴뚝에서 피어오르는 연기. 옆의 구름과 같은 모양의 작은 구름이 커지며 흩어집니다.
 * 지붕 그림은 폭에 맞춰 늘어나므로 연기는 그림 밖에 따로 얹습니다. 굴뚝 가운데(가로 75.5%) 위에서 시작합니다.
 */
function ChimneySmoke() {
  return (
    <div aria-hidden className="absolute top-[14%] left-[75.5%]">
      {[0, 1, 2].map((i) => (
        <svg
          key={i}
          viewBox="0 0 120 60"
          className="smoke-puff absolute bottom-0 left-0 w-5 overflow-visible fill-white stroke-outline md:w-8"
          strokeWidth="1.5"
          strokeLinejoin="round"
          style={{ animationDelay: `${i * -2}s` }}
        >
          <path d={CLOUD} vectorEffect="non-scaling-stroke" />
        </svg>
      ))}
    </div>
  );
}

/** 지붕의 다락 창. 안에서 불을 켠 것처럼 따뜻한 빛이 은은하게 번집니다. */
function AtticWindow({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`window-glow absolute top-[66%] size-3 -translate-x-1/2 rounded-[1px] md:size-5.5 ${className}`}
    >
      <svg viewBox="0 0 20 20" className="block size-full overflow-visible stroke-ink" strokeWidth="1.5">
        <rect x="0" y="0" width="20" height="20" vectorEffect="non-scaling-stroke" className="fill-window" />
        <path d="M10 0v20M0 10h20" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
