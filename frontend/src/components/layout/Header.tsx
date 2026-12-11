"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { HeaderNav } from "./HeaderNav";
import { HouseMark } from "./HouseMark";
import { Logo } from "./Logo";
import { MenuButton } from "./ShopFrame";

/** 화면 맨 위 줄. 왼쪽에 무료배송 안내, 오른쪽에 로그인·주문 조회·장바구니를 둡니다. */
export function TopBar({ notice }: { notice: ReactNode }) {
  return (
    <div className="mx-auto flex h-12 w-full max-w-wide items-center gap-1 px-4 md:h-14 lg:px-6">
      <MenuButton />
      <div className="min-w-0 flex-1 truncate text-xs text-sub md:text-sm">{notice}</div>
      <HeaderNav />
    </div>
  );
}

/**
 * 로고 줄. 첫 화면은 지붕에 로고가 있어 따로 두지 않습니다.
 * 지붕이나 이 줄이 화면 밖으로 나가면 위에 붙는 작은 머리말이 대신 나옵니다.
 */
export function BrandBar() {
  const pathname = usePathname();
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    const brand = document.querySelector("[data-brand]");
    if (!brand) return;
    const observer = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting));
    observer.observe(brand);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <>
      {pathname !== "/" && (
        <div data-brand className="border-b border-line">
          <div className="mx-auto flex h-14 w-full max-w-wide items-center gap-2 px-4 md:h-16 lg:px-6">
            <HouseMark />
            <Logo />
          </div>
        </div>
      )}
      <header
        aria-hidden={!passed}
        className={cn(
          "fixed left-(--side-offset) right-0 top-0 z-10 border-b border-line bg-white transition-[translate,left,visibility] duration-300",
          !passed && "invisible -translate-y-full",
        )}
      >
        <div className="mx-auto flex h-13 w-full max-w-wide items-center gap-2 px-4 md:h-15 lg:px-6">
          <MenuButton />
          <HouseMark />
          <Logo />
          <div className="ml-auto">
            <HeaderNav />
          </div>
        </div>
      </header>
    </>
  );
}
