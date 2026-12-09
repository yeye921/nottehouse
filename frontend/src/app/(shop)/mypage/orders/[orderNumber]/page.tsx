import type { Metadata } from "next";
import { Suspense } from "react";
import { MyOrderView } from "@/components/mypage/MyOrderView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 상세 | ${site.brandName}`,
};

export default function MyOrderPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">주문 상세</h1>
      <Suspense fallback={null}>
        <MyOrderView />
      </Suspense>
    </main>
  );
}
