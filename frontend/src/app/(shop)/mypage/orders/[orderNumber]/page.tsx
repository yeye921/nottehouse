import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MyOrderView } from "@/components/mypage/MyOrderView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 상세 | ${site.brandName}`,
};

export default function MyOrderPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <Link href="/mypage" className="mb-3 self-start text-sm text-sub hover:text-ink">
        ‹ 주문 내역
      </Link>
      <h1 className="mb-6 text-lg font-semibold text-ink">주문 상세</h1>
      <Suspense fallback={null}>
        <MyOrderView />
      </Suspense>
    </main>
  );
}
