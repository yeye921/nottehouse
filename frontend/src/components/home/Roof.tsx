import Link from "next/link";
import { site } from "@/config/site";

const CLOUD =
  "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 리틀 하우스 램프와 같은 재질로 만든 렌더 이미지(public/roof.png, 4000×500, 투명 배경)를 씁니다.
 * 이미지 안에서 지붕은 x 30~3969, y 41~417 에 있고 그 아래는 그림자입니다. 지붕 양 끝이 바깥벽(좌우 5%)과 맞도록
 * 이미지를 벽 폭보다 그만큼 키우고(101.55%) 위·아래·왼쪽 여백을 음수로 주어, 이 칸의 크기가 지붕 부분과 정확히 같아지게 합니다.
 * (여백의 %는 칸의 폭 기준입니다. 위 41/3939, 아래 83/3939, 왼쪽 30/3939) 그림자는 벽 위로 자연스럽게 드리웁니다.
 * 폭은 margin 대신 width(90%)로 정합니다. 사파리에서 안의 큰 이미지 때문에 칸이 넓어지는 것을 막습니다.
 */
export function Roof() {
  return (
    <div data-roof className="relative z-10 mt-6 w-[90%] self-center md:mt-8">
      {/* 벽 밖으로 나오는 이미지 가장자리만 좌우로 잘라 냅니다. 구름은 이 바깥에 있어 잘리지 않습니다. */}
      <div className="overflow-x-clip">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 그림이라 최적화를 거치지 않습니다. */}
        <img
          src="/roof.png"
          alt=""
          aria-hidden
          className="pointer-events-none block w-[101.55%] max-w-none select-none [margin:-1.041%_0_-2.107%_-0.762%]"
        />
      </div>
      <Cloud className="-top-3 -left-[4%] w-12 md:-top-1 md:-left-[2%] md:w-26" />
      <Cloud className="-top-1 -right-[4%] w-8 md:top-3 md:-right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 top-[54%] -translate-y-1/2 text-center font-display text-base leading-none tracking-tight text-white md:text-logo"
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
