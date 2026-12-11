import { Suspense, type ReactNode } from "react";
import { FloorNav, StoreLink } from "@/components/layout/FloorNav";
import { Footer } from "@/components/layout/Footer";
import { ScrollHeader, TopBar } from "@/components/layout/Header";
import { ShopFrame } from "@/components/layout/ShopFrame";
import { Toaster } from "@/components/ui/Toast";
import { floorId, getFloors } from "@/lib/floors";

/** 고객 화면의 옆 메뉴·머리말·꼬리말. 관리자 화면(/admin)에는 나오지 않습니다. */
export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <ShopFrame
      floorLinks={
        <Suspense fallback={<StoreLink />}>
          <FloorLinks />
        </Suspense>
      }
    >
      <TopBar />
      <Suspense>
        <ScrollHeader />
      </Suspense>
      {/*
        집 안의 흰 벽. 첫 화면은 지붕과 벽을 스스로 그리므로([data-roof]) 이 틀을 없는 것처럼 둡니다.
        벽 위치는 첫 화면과 같게(좁은 화면 포함) 두어 화면을 옮겨도 벽이 같은 자리에 있습니다.
      */}
      <div className="mx-auto flex w-full max-w-wide flex-1 flex-col px-4 lg:px-6 [body:has([data-roof])_&]:contents">
        <div className="-mb-px mx-[5%] flex flex-1 flex-col border-x border-outline bg-white [body:has([data-roof])_&]:contents">
          {children}
        </div>
      </div>
      {/* 첫 화면에서만 집 아래에 땅을 깝니다. */}
      <div aria-hidden className="hidden h-5 border-t border-outline bg-ground md:h-7 [body:has([data-roof])_&]:block" />
      <Footer />
      <Toaster />
    </ShopFrame>
  );
}

/** 옆 메뉴의 층 목록. 상품 목록을 못 받아 오면 "전체"만 남깁니다. */
async function FloorLinks() {
  const floors = await getFloors().catch(() => []);
  return (
    <FloorNav
      floors={floors.map((floor) => ({ id: floorId(floor.level), name: floor.name, level: floor.level }))}
    />
  );
}
