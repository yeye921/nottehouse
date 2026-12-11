import type { Metadata } from "next";
import { FindIdForm } from "@/components/auth/FindIdForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `아이디 찾기 | ${site.brandName}`,
};

export default function FindIdPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">아이디 찾기</h1>
      <FindIdForm />
    </main>
  );
}
