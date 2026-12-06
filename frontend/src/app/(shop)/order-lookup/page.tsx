import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderLookupView } from "@/components/order/OrderLookupView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 조회 | ${site.brandName}`,
};

export default function OrderLookupPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">주문 조회</h1>
      <Suspense fallback={null}>
        <OrderLookupView />
      </Suspense>
    </main>
  );
}
