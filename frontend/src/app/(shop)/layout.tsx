import { Suspense, type ReactNode } from "react";
import { FloorNav, StoreLink } from "@/components/layout/FloorNav";
import { ScrollHeader } from "@/components/layout/Header";
import { ShopFrame } from "@/components/layout/ShopFrame";
import { DialogHost } from "@/components/ui/Dialog";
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
      <Suspense>
        <ScrollHeader />
      </Suspense>
      {/* 머리말 줄, 벽, 꼬리말은 첫 화면(page.tsx)과 안쪽 화면((inner)/layout.tsx)이 각자 그립니다. */}
      {children}
      <Toaster />
      <DialogHost />
    </ShopFrame>
  );
}

/** 옆 메뉴의 층 목록. 상품 목록을 못 받아 오면 "전체"만 남깁니다. */
async function FloorLinks() {
  const floors = await getFloors().catch(() => []);
  return (
    <FloorNav
      floors={floors.map((floor) => ({
        id: floorId(floor.level),
        name: floor.name,
        level: floor.level,
      }))}
    />
  );
}
