"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

type AuthTab = "login" | "lookup";

/**
 * 로그인 화면과 비회원 주문 조회 화면 위의 탭. 머리말의 MY를 누른 비회원이 두 화면을 오갑니다.
 * 탭마다 원래 화면으로 이동하므로 주소로 바로 들어와도 같은 탭이 켜집니다.
 */
export function AuthTabs({ active }: { active: AuthTab }) {
  const next = useSearchParams().get("next");
  // 탭을 오가도 로그인 뒤 돌아갈 주소(next)를 잃지 않게 두 탭 모두에 붙입니다.
  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  const tabs: { key: AuthTab; label: string; href: string }[] = [
    { key: "login", label: "회원 로그인", href: `/login${query}` },
    { key: "lookup", label: "비회원 주문 조회", href: `/order-lookup${query}` },
  ];

  return (
    <nav
      aria-label="로그인 방법"
      className="mb-6 grid grid-cols-2 border-b border-line md:mb-8"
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
              "-mb-px flex h-12 items-center justify-center border-b-2 text-base transition-colors md:h-13 md:text-lg",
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
