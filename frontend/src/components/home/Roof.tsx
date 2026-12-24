import Link from "next/link";
import { site } from "@/config/site";

/** 지붕 로고 아래의 짧은 설명 */
const TAGLINE = { en: "DAILY OBJECTS", ko: "일상 속 기분전환 소품샵" };

const CLOUD =
  "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 끝이 둥근 테라코타 띠를 ㅅ자로 얹고, 그 아래 흰 박공벽에 로고를 테라코타로 올립니다.
 * 띠는 바깥벽보다 양옆으로 조금 더 나와 처마가 됩니다.
 * 그림은 폭에 맞춰 가로로 늘어나지만, 띠 두께와 선 굵기는 그대로입니다(non-scaling-stroke).
 * 띠 테두리는 처마색(point-strong) 1px 입니다. 띠를 한 번 더 두껍게 그려 테두리로 씁니다.
 */
export function Roof() {
  return (
    <div data-roof className="relative mx-[5%] mt-4 h-19 md:mt-6 md:h-31">
      {/* 굴뚝. 지붕 그림은 폭에 맞춰 가로로 늘어나 둥근 모서리가 찌그러지므로, 그림 밖에 따로 그립니다.
          지붕보다 먼저 두어 몸통 아래쪽이 지붕 뒤로 들어갑니다. */}
      <span
        aria-hidden
        className="absolute top-[22.6%] left-[73.2%] h-[32%] w-[5%] rounded-md border border-point-strong bg-point-strong"
      />
      <span
        aria-hidden
        className="absolute top-[14.5%] left-[72.5%] h-[10.5%] w-[6.45%] rounded-full border border-point-strong bg-point"
      />
      <svg
        aria-hidden
        viewBox="0 0 1100 124"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* 박공벽. 아래 바깥벽과 폭이 같습니다. */}
        <polygon
          points="0,124 0,104 550,22 1100,104 1100,124"
          vectorEffect="non-scaling-stroke"
          className="fill-white stroke-outline"
          strokeWidth="1.5"
        />
        {/* 폰은 지붕이 좁아 띠를 얇게 둡니다(12px, PC 22px). */}
        <polyline
          points={EAVE}
          fill="none"
          vectorEffect="non-scaling-stroke"
          className="stroke-point-strong [stroke-width:14px] md:[stroke-width:24px]"
        />
        <polyline
          points={EAVE}
          fill="none"
          vectorEffect="non-scaling-stroke"
          className="stroke-point [stroke-width:12px] md:[stroke-width:22px]"
        />
      </svg>
      <ChimneySmoke />
      <Cloud className="-top-3 -left-[4%] w-12 md:top-1 md:-left-[2%] md:w-26" />
      <Cloud className="top-0 -right-[4%] w-8 md:top-5 md:-right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 top-[62%] -translate-y-1/2 text-center font-display text-[1.25rem] font-semibold leading-none tracking-tight text-point md:text-logo"
      >
        {/* 로고 자리는 그대로 두고, 짧은 설명만 아래에 덧붙입니다. 폰은 지붕이 좁아 조금 작게 둡니다. */}
        <span className="relative inline-block">
          {site.logoText}
          <span className="absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap font-sans text-[0.6875rem] font-medium tracking-[0.08em] text-point-strong md:mt-2.5 md:text-[0.8125rem]">
            {/* 폰은 지붕이 좁아 한글 설명만 둡니다. */}
            <span className="hidden md:inline">
              {TAGLINE.en}
              <span aria-hidden className="mx-2 opacity-60">
                |
              </span>
            </span>
            {TAGLINE.ko}
          </span>
        </span>
      </Link>
    </div>
  );
}

// 지붕 띠가 지나는 선. 꼭대기 (550,14), 양 끝은 벽 밖으로 조금 나옵니다.
const EAVE = "-10,106 550,14 1110,106";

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
 * 지붕 그림은 폭에 맞춰 늘어나므로 연기는 그림 밖에 따로 얹습니다. 굴뚝 가운데(가로 75.7%) 위에서 시작합니다.
 */
function ChimneySmoke() {
  return (
    <div aria-hidden className="absolute top-[13%] left-[75.7%]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="smoke-puff absolute bottom-0 left-0 size-2.5 rounded-full bg-smoke blur-[0.5px] md:size-3.5"
          style={{ animationDelay: `${i * -1.7}s` }}
        />
      ))}
    </div>
  );
}
