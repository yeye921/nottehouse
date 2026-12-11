import type { Metadata } from "next";
import { WithdrawForm } from "@/components/mypage/WithdrawForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `회원 탈퇴 | ${site.brandName}`,
};

export default function WithdrawPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 md:py-14">
      <h1 className="text-xl font-semibold text-ink">회원 탈퇴</h1>
      <WithdrawForm />
    </main>
  );
}
