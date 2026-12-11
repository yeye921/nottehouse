import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutSkeleton, CheckoutView } from "@/components/checkout/CheckoutView";
import { PageHeader } from "@/components/layout/PageHeader";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문서 | ${site.brandName}`,
};

export default function CheckoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <PageHeader title="주문서" />
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutWithTossKey />
      </Suspense>
    </main>
  );
}

/**
 * 토스 클라이언트 키는 빌드할 때가 아니라 실행할 때 읽습니다. 같은 이미지를 개발·운영 서버에서 쓰고, 운영만 실결제 키를 넣기 위해서입니다.
 * PC 개발에서는 frontend/.env.local 의 NEXT_PUBLIC_TOSS_CLIENT_KEY 도 받습니다.
 */
async function CheckoutWithTossKey() {
  await connection();
  const tossClientKey = process.env.TOSS_CLIENT_KEY || process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || "";
  return <CheckoutView tossClientKey={tossClientKey} />;
}
