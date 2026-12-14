"use client";

import { AuthTabs } from "@/components/auth/AuthTabs";
import { PageHeader } from "@/components/layout/PageHeader";
import { useMe } from "@/lib/useMe";

/** 비회원에게는 로그인 화면과 같은 탭을, 로그인한 회원에게는 제목만 보여줍니다. */
export function OrderLookupHeading() {
  const me = useMe();
  if (me) return <PageHeader title="주문 조회" />;
  return (
    <>
      <h1 className="mb-6 text-center text-xl font-semibold text-ink md:mb-8 md:text-2xl">주문 조회</h1>
      <AuthTabs active="lookup" />
    </>
  );
}
