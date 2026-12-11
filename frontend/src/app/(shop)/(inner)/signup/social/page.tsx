import type { Metadata } from "next";
import { SocialSignupForm } from "@/components/auth/SocialSignupForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `간편 가입 | ${site.brandName}`,
};

export default function SocialSignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">간편 가입</h1>
      <SocialSignupForm />
    </main>
  );
}
