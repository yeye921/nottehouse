"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { HeaderNav } from "./HeaderNav";
import { HouseMark } from "./HouseMark";
import { Logo } from "./Logo";
import { MenuButton, useSideMenuState } from "./ShopFrame";

/**
 * 화면 맨 위 줄. 메뉴 버튼과 로고, 로그인·주문 조회·장바구니를 한 줄에 둡니다.
 * 첫 화면은 지붕에 로고가 있어 로고를 빼고, 지붕이 지나가면 작은 머리말(ScrollHeader)이 대신 나옵니다.
 * 다른 화면에서는 이 줄이 위에 붙어 있습니다.
 */
export function TopBar() {
  const side = useSideMenuState();
  return (
    <div
      className={cn(
        "sticky top-0 z-10 border-b border-line bg-white",
        // 첫 화면처럼 지붕([data-roof])이 있는 화면인지 CSS 로 가립니다. 주소를 읽지 않아 어느 화면이든 미리 그릴 수 있습니다.
        "[body:has([data-roof])_&]:static [body:has([data-roof])_&]:border-transparent [body:has([data-roof])_&]:bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-wide items-center gap-1 px-4 lg:px-6">
        <MenuButton />
        <div
          className={cn(
            "mr-2 flex shrink-0 items-center gap-2 md:mr-6",
            "[body:has([data-roof])_&]:hidden",
            side === true && "lg:hidden",
          )}
        >
          {/* 좁은 화면에서는 오른쪽 메뉴와 한 줄에 들어가도록 집 그림을 뺍니다. */}
          <span className="max-md:hidden">
            <HouseMark />
          </span>
          <Logo />
        </div>
        <div className="flex-1" />
        <HeaderNav />
      </div>
    </div>
  );
}

/** 첫 화면에서 지붕이 화면 밖으로 나가면 위에 붙는 작은 머리말 */
export function ScrollHeader() {
  const pathname = usePathname();
  const side = useSideMenuState();
  // 지붕을 지나친 화면의 주소. 다른 화면으로 가면 저절로 맞지 않게 되어 숨겨집니다.
  const [passedOn, setPassedOn] = useState<string | null>(null);
  const passed = passedOn === pathname;

  useEffect(() => {
    const roof = document.querySelector("[data-roof]");
    if (!roof) return;
    const observer = new IntersectionObserver(([entry]) =>
      setPassedOn(entry.isIntersecting ? null : pathname),
    );
    observer.observe(roof);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <header
      aria-hidden={!passed}
      className={cn(
        "fixed left-(--side-offset) right-0 top-0 z-10 border-b border-line bg-white transition-[translate,left,visibility] duration-300",
        !passed && "invisible -translate-y-full",
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-wide items-center gap-2 px-4 lg:px-6">
        <MenuButton />
        {/* 넓은 화면에서 옆 메뉴가 열려 있으면 거기에 로고가 있으니 여기서는 뺍니다. 이 머리말은 옆 메뉴가 기본으로 열리는 첫 화면에서만 나옵니다. */}
        <div className={cn("flex items-center gap-2", side !== false && "lg:hidden")}>
          <HouseMark />
          <Logo />
        </div>
        <div className="ml-auto">
          <HeaderNav />
        </div>
      </div>
    </header>
  );
}
