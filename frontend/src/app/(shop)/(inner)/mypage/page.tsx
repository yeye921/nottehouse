import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { MyPageView } from "@/components/mypage/MyPageView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `마이페이지 | ${site.brandName}`,
};

export default function MyPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10 lg:max-w-5xl">
      <PageHeader title="마이페이지" />
      <MyPageView />
    </main>
  );
}
