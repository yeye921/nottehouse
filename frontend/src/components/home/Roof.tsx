import Link from "next/link";
import { site } from "@/config/site";

/** 지붕 로고 아래의 짧은 설명 */
const TAGLINE = { en: "DAILY OBJECTS", ko: "일상 속 기분전환 소품샵" };

const CLOUD =
  "M24,54 a17,17 0 0 1 1,-34 a23,23 0 0 1 43,-6 a18,18 0 0 1 30,15 a12.5,12.5 0 0 1 -2,25 z";

/**
 * 첫 화면의 지붕. 색으로 채운 삼각형에 가는 먹선을 두르고 로고를 흰색으로 올립니다.
 * 양 끝은 뾰족하게 모으지 않고 세로로 잘라 두께를 주고, 그 높이만큼 아래에 진한 띠를 둡니다.
 * 폭은 바깥벽과 같게 두어(좌우 5%) 처마가 벽 밖으로 나오지 않습니다.
 * 화면 폭에 맞춰 늘어나도 선 굵기는 그대로입니다(non-scaling-stroke).
 * snow 를 켜면 지붕에 눈이 쌓입니다.
 */
export function Roof({ snow = false }: { snow?: boolean }) {
  return (
    <div data-roof className="relative mx-[5%] mt-4 h-19 md:mt-6 md:h-26">
      {/* 굴뚝. 지붕 그림은 폭에 맞춰 가로로 늘어나 둥근 모서리가 찌그러지므로, 그림 밖에 따로 그립니다.
          지붕보다 먼저 두어 몸통 아래쪽이 지붕 뒤로 들어가고, 선 굵기는 지붕 선과 같은 1.5px입니다. */}
      <span
        aria-hidden
        className="absolute top-[25%] left-[73%] h-[40%] w-[5%] rounded-md border-[1.5px] border-ink bg-point-strong"
      />
      <span
        aria-hidden
        className="absolute top-[16%] left-[72.3%] h-[11%] w-[6.4%] rounded-full border-[1.5px] border-ink bg-point"
      />
      <svg
        aria-hidden
        viewBox="0 0 1000 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible stroke-ink"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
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
        {snow && <RoofSnow />}
      </svg>
      <ChimneySmoke />
      <Cloud className="-top-3 -left-[4%] w-12 md:top-1 md:-left-[2%] md:w-26" />
      <Cloud className="top-0 -right-[4%] w-8 md:top-5 md:-right-[2%] md:w-18" />
      <Link
        href="/"
        aria-label={`${site.brandName} 첫 화면`}
        className="absolute inset-x-0 top-[52%] -translate-y-1/2 text-center font-display font-semibold text-[1.25rem] md:top-[47%] leading-none tracking-tight text-white md:text-logo"
      >
        {/* 로고 자리는 그대로 두고, 짧은 설명만 아래에 덧붙입니다. 폰은 지붕이 좁아 조금 작고 낮게 둡니다. */}
        <span className="relative inline-block">
          {site.logoText}
          <span className="absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap font-sans text-[0.6875rem] font-medium tracking-[0.08em] md:mt-2.5 md:text-[0.8125rem]">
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
        <span
          key={i}
          className="smoke-puff absolute bottom-0 left-0 size-2.5 rounded-full bg-smoke blur-[0.5px] md:size-3.5"
          style={{ animationDelay: `${i * -1.7}s` }}
        />
      ))}
    </div>
  );
}

// 지붕 선 위의 y. 꼭대기 (500,4), 양 끝 처마 (0,136)·(1000,136)
const roofY = (x: number) => 136 - ((x <= 500 ? x : 1000 - x) * 132) / 500;

/**
 * 지붕에 쌓인 눈. 지붕 선을 따라가다 아래쪽 가장자리는 물결 모양으로 처집니다.
 * 눈 윗변에 선을 또 그리면 지붕 선과 거의 겹쳐 계단처럼 깨져 보이므로, 눈은 면만 칠하고
 * 물결 가장자리에만 선을 그은 뒤 지붕 선을 맨 위에 한 번 더 긋습니다.
 */
function RoofSnow() {
  const start = 110;
  const end = 890;
  const step = 65;
  let wave = "";
  for (let x = end; x > start; x -= step) {
    const next = Math.max(start, x - step);
    const mid = (x + next) / 2;
    wave += ` Q${mid},${roofY(mid) + 24} ${next},${roofY(next) + (next === start ? 0 : 9)}`;
  }
  const ridge = `${start},${roofY(start)} 500,${roofY(500)} ${end},${roofY(end)}`;
  return (
    <>
      <path d={`M${ridge.replaceAll(" ", " L")}${wave} Z`} className="fill-white" stroke="none" />
      <path d={`M${end},${roofY(end)}${wave}`} vectorEffect="non-scaling-stroke" fill="none" />
      <polyline points={ridge} vectorEffect="non-scaling-stroke" fill="none" />
    </>
  );
}
