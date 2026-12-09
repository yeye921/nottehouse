"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getMe, type MemberMe } from "@/lib/api";
import { onAuthChange } from "@/lib/authEvents";
import { useCartItems } from "@/lib/cart/store";

const iconLinkClass =
  "relative flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface";

/**
 * 헤더 아이콘 메뉴. 사람 아이콘은 회원이면 마이페이지, 아니면 로그인으로 갑니다.
 * 비회원 주문 조회는 로그인 화면에서 들어갑니다.
 */
export function HeaderNav() {
  const [me, setMe] = useState<MemberMe | null | undefined>(undefined);
  const cartItems = useCartItems();
  const cartCount = cartItems?.length ?? 0;

  useEffect(() => {
    const load = () => {
      getMe()
        .then(setMe)
        .catch(() => setMe(null));
    };
    load();
    return onAuthChange(load);
  }, []);

  return (
    <nav className="-mr-2 flex items-center gap-1">
      <Link href={me ? "/mypage" : "/login"} aria-label={me ? "마이페이지" : "로그인"} className={iconLinkClass}>
        <Icon name="user" className="size-6" />
      </Link>
      <Link href="/cart" aria-label={cartCount > 0 ? `장바구니 ${cartCount}개` : "장바구니"} className={iconLinkClass}>
        <Icon name="bag" className="size-6" />
        {cartCount > 0 && (
          <span
            aria-hidden
            className="absolute right-0.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-ink px-1 text-xs leading-none text-white"
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </Link>
    </nav>
  );
}
