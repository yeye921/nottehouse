import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult, PaymentResultLoading } from "@/components/checkout/PaymentResult";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 완료 | ${site.brandName}`,
};

export default function CheckoutSuccessPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <Suspense fallback={<PaymentResultLoading />}>
        <PaymentResult />
      </Suspense>
    </main>
  );
}
