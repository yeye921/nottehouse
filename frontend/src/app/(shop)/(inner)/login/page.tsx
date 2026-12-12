import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabs } from "@/components/auth/AuthTabs";
import { LoginForm } from "@/components/auth/LoginForm";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `로그인 | ${site.brandName}`,
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-6 md:py-12">
      <h1 className="sr-only">로그인</h1>
      <Suspense fallback={null}>
        <AuthTabs active="login" />
        <LoginForm />
      </Suspense>
    </main>
  );
}
