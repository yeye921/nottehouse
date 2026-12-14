import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/SignupForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `회원가입 | ${site.brandName}`,
};

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-6 md:py-12">
      <h1 className="mb-6 text-center text-xl font-semibold text-ink md:mb-8 md:text-2xl">회원가입</h1>
      <Suspense fallback={null}>
        <SignupForm />
      </Suspense>
    </main>
  );
}
