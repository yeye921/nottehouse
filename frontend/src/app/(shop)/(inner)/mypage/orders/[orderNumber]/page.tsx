import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { MyOrderView } from "@/components/mypage/MyOrderView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `주문 상세 | ${site.brandName}`,
};

export default function MyOrderPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10 lg:max-w-5xl">
      <PageHeader title="주문 상세" backHref="/mypage" backLabel="주문 내역으로" backText="마이페이지" />
      <Suspense fallback={null}>
        <MyOrderView />
      </Suspense>
    </main>
  );
}
