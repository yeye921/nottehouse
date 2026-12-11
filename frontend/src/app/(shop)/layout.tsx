import { Suspense, type ReactNode } from "react";
import { FloorNav, StoreLink } from "@/components/layout/FloorNav";
import { Footer } from "@/components/layout/Footer";
import { FreeShippingBar } from "@/components/layout/FreeShippingBar";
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
      <TopBar
        notice={
          <Suspense>
            <FreeShippingBar />
          </Suspense>
        }
      />
      <Suspense>
        <ScrollHeader />
      </Suspense>
      <div className="flex flex-1 flex-col">{children}</div>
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
