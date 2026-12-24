import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { MyCoupons } from "@/components/mypage/MyCoupons";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `쿠폰함 | ${site.brandName}`,
};

export default function MyCouponsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <PageHeader title="쿠폰함" backHref="/mypage" backLabel="마이페이지로 돌아가기" backText="마이페이지" />
      <MyCoupons />
    </main>
  );
}
