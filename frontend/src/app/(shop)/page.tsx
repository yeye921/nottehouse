import Link from "next/link";
import { Suspense } from "react";
import { CurationSlider } from "@/components/home/CurationSlider";
import { FloorRail } from "@/components/home/FloorRail";
import { FloorSection, FloorSkeleton } from "@/components/home/FloorSection";
import { HomePopup } from "@/components/home/HomePopup";
import { Roof } from "@/components/home/Roof";
import { Snowfall } from "@/components/home/Snowfall";
import { Footer } from "@/components/layout/Footer";
import { TopBar } from "@/components/layout/Header";
import { StateMessage } from "@/components/ui/StateMessage";
import { season } from "@/config/season";
import { curationSlides } from "@/content/curation";
import { floorId, getFloors, STORE_ID, type Floor } from "@/lib/floors";

/**
 * 첫 화면. 지붕 아래 흰 벽 안에 다락(추천 상품)과 층별 상품이 놓입니다. (P-01, P-06)
 * 벽은 꼬리말까지 이어지고, 상품이 적어 화면이 남으면 마지막 층의 방이 늘어나 채웁니다.
 */
export default function HomePage() {
  return (
    <>
      {season.snow && (
        <>
          {/* 지붕 위쪽에만 옅은 하늘을 깔아, 흰 눈이 보이게 합니다. 아래로 갈수록 바탕색으로 사라집니다. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-65 bg-linear-to-b from-sky via-sky-soft via-45% to-transparent md:h-90"
          />
          <Snowfall />
        </>
      )}
      <TopBar home />
      <main className="mx-auto flex w-full max-w-wide flex-1 flex-col px-4 lg:px-6">
        <Roof snow={season.roofSnow} />
        <div className="relative mx-[5%] flex flex-1 flex-col border-x border-floorline bg-white">
          {/* 처마 밑 그늘. 지붕이 벽보다 앞에 있는 것처럼 보이게 합니다. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-linear-to-b from-black/6 to-transparent"
          />
          <Suspense fallback={<House list={<FloorSkeleton />} />}>
            <HomeFloors />
          </Suspense>
        </div>
      </main>
      <Footer ground />
      <HomePopup />
    </>
  );
}

async function HomeFloors() {
  const floors = await getFloors();

  if (floors.length === 0) {
    return (
      <House
        list={
          <div className="border-t border-floorline">
            <StateMessage
              title="아직 등록된 상품이 없습니다."
              description="곧 새로운 상품으로 찾아뵙겠습니다."
            />
          </div>
        }
      />
    );
  }

  return (
    <House
      floors={floors}
      list={floors.map((floor) => (
        <FloorSection key={floor.level} floor={floor} />
      ))}
    />
  );
}

/** 지붕 바로 아래의 층 메뉴 줄, 다락, 층 목록 */
function House({
  floors = [],
  list,
}: {
  floors?: Floor[];
  list: React.ReactNode;
}) {
  return (
    <>
      <nav
        aria-label="층별 상품"
        className="flex justify-center gap-6 px-4 py-3 text-sm font-medium tracking-[-0.01em] text-ink md:gap-12 md:py-3.5 md:text-[0.9375rem] [&>a]:transition-colors [&>a:hover]:text-sub"
      >
        <Link href="/products">전체</Link>
        {floors.map((floor) => (
          <Link key={floor.level} href={`#${floorId(floor.level)}`}>
            {floor.name}
          </Link>
        ))}
      </nav>
      <div className="border-t border-floorline">
        <CurationSlider slides={curationSlides} />
      </div>
      <div id={STORE_ID} className="flex flex-1 scroll-mt-14 flex-col">
        {list}
      </div>
      {floors.length > 0 && (
        <FloorRail
          floors={floors.map((floor) => ({
            id: floorId(floor.level),
            level: floor.level,
          }))}
        />
      )}
    </>
  );
}
