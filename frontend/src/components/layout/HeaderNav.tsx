"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getMe, type MemberMe } from "@/lib/api";
import { onAuthChange } from "@/lib/authEvents";
import { useCartItems } from "@/lib/cart/store";
import { saveLastLogin } from "@/lib/member";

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
        .then((profile) => {
          setMe(profile);
          // 소셜 로그인은 카카오·네이버를 거쳐 돌아오므로, 로그인 상태를 확인할 때 최근 방법을 저장합니다. (M-11)
          saveLastLogin(profile.provider);
        })
        .catch(() => setMe(null));
    };
    load();
    return onAuthChange(load);
  }, []);

  return (
    <nav className="-mr-2 flex items-center gap-1">
      <Link href={me ? "/mypage" : "/login"} aria-label={me ? "마이페이지" : "로그인"} className={iconLinkClass}>
        <Icon name="user" strokeWidth={1.1} className="size-5.5" />
      </Link>
      <Link href="/cart" aria-label={cartCount > 0 ? `장바구니 ${cartCount}개` : "장바구니"} className={iconLinkClass}>
        <Icon name="bag" strokeWidth={1.1} className="size-5.5" />
        {cartCount > 0 && (
          <span
            aria-hidden
            className="absolute left-6.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-point px-1 text-xs leading-none text-white ring-2 ring-paper"
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </Link>
    </nav>
  );
}
