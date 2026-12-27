import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabs } from "@/components/auth/AuthTabs";
import { LoginForm } from "@/components/auth/LoginForm";
import { SignupBenefitBanner } from "@/components/auth/SignupBenefitBanner";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `로그인 | ${site.brandName}`,
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-6 pb-12 md:max-w-120 md:pt-16 md:pb-24">
      {/* 바로 아래 탭이 "회원 로그인"을 보여주므로 제목은 읽어 주는 프로그램에만 남깁니다. */}
      <h1 className="sr-only">로그인</h1>
      <Suspense fallback={null}>
        <AuthTabs active="login" />
        <LoginForm />
      </Suspense>
      <SignupBenefitBanner />
    </main>
  );
}
