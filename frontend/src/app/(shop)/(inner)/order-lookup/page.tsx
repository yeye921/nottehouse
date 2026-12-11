import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderLookupView } from "@/components/order/OrderLookupView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 조회 | ${site.brandName}`,
};

export default function OrderLookupPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <PageHeader title="주문 조회" />
      <Suspense fallback={null}>
        <OrderLookupView />
      </Suspense>
    </main>
  );
}
