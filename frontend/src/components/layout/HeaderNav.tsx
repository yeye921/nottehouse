"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useCartItems } from "@/lib/cart/store";
import { useMe } from "@/lib/useMe";

/** 머리말 오른쪽 메뉴. 가는 선 아이콘만 두고, 이름은 화면 읽기 프로그램에만 알립니다. */
export function HeaderNav() {
  const me = useMe();
  const cartCount = useCartItems()?.length ?? 0;
  const count = cartCount > 99 ? "99+" : String(cartCount);

  return (
    <nav className="-mr-2 flex items-center md:gap-1">
      <NavLink href={me ? "/mypage" : "/login"} icon="user" label={me ? "마이페이지" : "로그인"} />
      <NavLink href="/order-lookup" icon="box" label="주문 조회" />
      <NavLink
        href="/cart"
        icon="bag"
        label="장바구니"
        ariaLabel={cartCount > 0 ? `장바구니 ${cartCount}개` : undefined}
      >
        {cartCount > 0 && (
          <span
            aria-hidden
            className="absolute right-0.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-point px-1 text-xs leading-none font-semibold text-white ring-2 ring-paper"
          >
            {count}
          </span>
        )}
      </NavLink>
    </nav>
  );
}

function NavLink({
  href,
  icon,
  label,
  ariaLabel,
  children,
}: {
  href: string;
  icon: IconName;
  label: string;
  ariaLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel ?? label}
      title={label}
      className="relative flex size-10 items-center justify-center text-ink transition-colors hover:text-sub"
    >
      <Icon name={icon} strokeWidth={1.1} className="size-5.5" />
      {children}
    </Link>
  );
}
