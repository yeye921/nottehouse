"use client";

import Link from "next/link";
import { useCartItems } from "@/lib/cart/store";
import { useMe } from "@/lib/useMe";
import { SearchButton } from "./SearchButton";

/**
 * 머리말 오른쪽 메뉴. 검색은 돋보기 아이콘으로 두고(P-12), 나머지는 영문 로고와 어울리게 짧은 영문 대문자로 적고, 화면 읽기 프로그램에는 한국어 이름을 알립니다.
 * 장바구니는 비어 있으면 CART/0, 담긴 것이 있으면 개수를 포인트 색 동그라미로 붙입니다.
 */
export function HeaderNav() {
  const me = useMe();
  const cartCount = useCartItems()?.length ?? 0;

  return (
    <nav className="flex items-center gap-3.5 text-xs font-medium tracking-[0.04em] text-ink md:gap-7 md:text-sm md:tracking-[0.08em]">
      <SearchButton />
      {/* 비회원이 누르면 로그인 화면으로 가고, 거기서 비회원 주문 조회 탭으로 옮길 수 있습니다. */}
      <NavLink href={me ? "/mypage" : "/login?next=/mypage"} label="마이페이지">
        MY
      </NavLink>
      <NavLink href="/cart" label={`장바구니 ${cartCount}개`}>
        {cartCount > 0 ? (
          <>
            CART
            {/* 담긴 것이 있으면 숫자를 포인트 색 동그라미에 넣어 눈에 띄게 합니다. */}
            <span className="ml-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-point px-1.5 text-xs font-semibold tracking-normal text-white">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          </>
        ) : (
          "CART/0"
        )}
      </NavLink>
    </nav>
  );
}

function NavLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="flex h-10 items-center transition-colors hover:text-sub">
      {children}
    </Link>
  );
}
