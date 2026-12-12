import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderLookupHeading } from "@/components/order/OrderLookupHeading";
import { OrderLookupView } from "@/components/order/OrderLookupView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 조회 | ${site.brandName}`,
};

export default function OrderLookupPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-6 md:py-12">
      <Suspense fallback={null}>
        <OrderLookupHeading />
        <OrderLookupView />
      </Suspense>
    </main>
  );
}
