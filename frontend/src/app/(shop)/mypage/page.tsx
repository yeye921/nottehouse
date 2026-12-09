import type { Metadata } from "next";
import { MyPageView } from "@/components/mypage/MyPageView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `마이페이지 | ${site.brandName}`,
};

export default function MyPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">마이페이지</h1>
      <MyPageView />
    </main>
  );
}
