import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutSkeleton, CheckoutView } from "@/components/checkout/CheckoutView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문서 | ${site.brandName}`,
};

export default function CheckoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">주문서</h1>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutView />
      </Suspense>
    </main>
  );
}
