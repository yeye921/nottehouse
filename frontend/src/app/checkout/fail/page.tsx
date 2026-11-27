import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentFailure } from "@/components/checkout/PaymentFailure";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `결제 실패 | ${site.brandName}`,
};

export default function CheckoutFailPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <Suspense fallback={null}>
        <PaymentFailure />
      </Suspense>
    </main>
  );
}
