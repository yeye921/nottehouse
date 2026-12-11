"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { subLinkClass } from "./ShopFrame";

export type FloorLink = { id: string; name: string; level: number };

/** 옆 메뉴의 스토어 항목. 첫 화면에서는 지금 보고 있는 층을 진하게 표시합니다. */
export function FloorNav({ floors }: { floors: FloorLink[] }) {
  const pathname = usePathname();
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== "/") return;
    const onScroll = () => {
      // 화면 가운데를 지난 층 가운데 가장 아래 것이 지금 보는 층입니다.
      let found: string | null = null;
      for (const floor of floors) {
        const top = document.getElementById(floor.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight / 2) found = floor.id;
      }
      setCurrent(found ?? floors[0]?.id ?? null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, floors]);

  const active = pathname === "/" ? current : null;

  return (
    <>
      <Link
        href={STORE_HREF}
        aria-current={pathname === STORE_HREF ? "page" : undefined}
        className={cn(subLinkClass, pathname === STORE_HREF && "font-semibold text-ink")}
      >
        전체
      </Link>
      {floors.map((floor) => (
        <Link
          key={floor.id}
          href={`/#${floor.id}`}
          aria-current={active === floor.id ? "location" : undefined}
          className={cn(subLinkClass, active === floor.id && "font-semibold text-ink")}
        >
          {floor.name}
          <span className="text-xs">{floor.level}F</span>
        </Link>
      ))}
    </>
  );
}

/** 전체 상품 화면 주소 */
const STORE_HREF = "/products";

/** "전체"만 있는 메뉴. 층 목록을 받아 오는 동안 대신 보여줍니다. 주소를 읽지 않아 어느 화면에서나 미리 그릴 수 있습니다. */
export function StoreLink() {
  return (
    <Link href={STORE_HREF} className={subLinkClass}>
      전체
    </Link>
  );
}
