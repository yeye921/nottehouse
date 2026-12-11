import { Suspense, type ReactNode } from "react";
import { FloorNav, StoreLink } from "@/components/layout/FloorNav";
import { Footer } from "@/components/layout/Footer";
import { ScrollHeader, TopBar } from "@/components/layout/Header";
import { ShopFrame } from "@/components/layout/ShopFrame";
import { Toaster } from "@/components/ui/Toast";
import { floorId, getFloors, STORE_ID } from "@/lib/floors";

/** 고객 화면의 옆 메뉴·머리말·꼬리말. 관리자 화면(/admin)에는 나오지 않습니다. */
export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <ShopFrame
      floorLinks={
        <Suspense fallback={<StoreLink storeId={STORE_ID} />}>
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
        좁은 화면에서는 폼이 좁아지지 않게 벽을 화면 끝까지 넓힙니다.
      */}
      <div className="mx-auto flex w-full max-w-wide flex-1 flex-col md:px-4 lg:px-6 [body:has([data-roof])_&]:contents">
        <div className="-mb-px flex flex-1 flex-col bg-white md:mx-[5%] md:border-x md:border-outline [body:has([data-roof])_&]:contents">
          {children}
        </div>
      </div>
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
      storeId={STORE_ID}
      floors={floors.map((floor) => ({ id: floorId(floor.level), name: floor.name, level: floor.level }))}
    />
  );
}
