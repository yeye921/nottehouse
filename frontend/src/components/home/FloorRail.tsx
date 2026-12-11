"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type RailFloor = { id: string; level: number };

/**
 * 첫 화면 오른쪽의 층 표시(엘리베이터 버튼 모양). 층 목록이 화면에 들어오면 나타나고, 지금 보고 있는 층을 진하게 표시합니다.
 * 옆 메뉴가 기본으로 닫혀 있어 지금 어느 층인지 알려 주는 용도입니다. 넓은 화면에서만 보입니다.
 */
export function FloorRail({ floors }: { floors: RailFloor[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const middle = window.innerHeight / 2;
      let found: string | null = null;
      for (const floor of floors) {
        const top = document.getElementById(floor.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < middle) found = floor.id;
      }
      // 맨 위층이 화면 가운데에 닿기 전(지붕·추천 상품을 보는 동안)에는 숨깁니다.
      setShown(found !== null);
      setCurrent(found);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [floors]);

  return (
    <nav
      aria-label="층 이동"
      className={cn(
        "fixed right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-0.5 rounded-full border border-line bg-white px-0.75 py-1.5 transition-opacity duration-300 lg:flex xl:right-8",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      {floors.map((floor) => (
        <Link
          key={floor.id}
          href={`#${floor.id}`}
          aria-current={current === floor.id ? "location" : undefined}
          className={cn(
            "grid h-6 w-6.5 place-items-center text-xs tracking-[0.02em] transition-colors",
            current === floor.id ? "font-bold text-ink" : "text-mute hover:text-sub",
          )}
        >
          {floor.level}F
        </Link>
      ))}
    </nav>
  );
}
