"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

type AuthTab = "login" | "lookup";

/**
 * 로그인 화면과 비회원 주문 조회 화면 위의 탭. 머리말의 MY를 누른 비회원이 두 화면을 오갑니다.
 * 탭마다 원래 화면으로 이동하므로 주소로 바로 들어와도 같은 탭이 켜집니다.
 * 로그인 뒤 돌아갈 주소(next)는 회원 로그인 탭으로 돌아갈 때 그대로 넘깁니다.
 */
export function AuthTabs({ active }: { active: AuthTab }) {
  const next = useSearchParams().get("next");
  const tabs: { key: AuthTab; label: string; href: string }[] = [
    {
      key: "login",
      label: "회원 로그인",
      href: next ? `/login?next=${encodeURIComponent(next)}` : "/login",
    },
    { key: "lookup", label: "비회원 주문 조회", href: "/order-lookup" },
  ];

  return (
    <nav
      aria-label="로그인 방법"
      className="mb-8 grid grid-cols-2 border-b border-line"
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            replace
            aria-current={selected ? "page" : undefined}
            className={cn(
              "-mb-px flex h-12 items-center justify-center border-b-2 text-base transition-colors",
              selected
                ? "border-ink font-semibold text-ink"
                : "border-transparent text-mute hover:text-sub",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
