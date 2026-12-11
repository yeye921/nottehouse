"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useCartItems } from "@/lib/cart/store";
import { useMe } from "@/lib/useMe";

/** 머리말 오른쪽 메뉴. 좁은 화면에서는 아이콘만, 넓은 화면에서는 글씨를 함께 보여줍니다. */
export function HeaderNav() {
  const me = useMe();
  const cartCount = useCartItems()?.length ?? 0;

  return (
    <nav className="-mr-2 flex items-center md:mr-0 md:gap-5">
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
            className="-ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-point px-1 text-xs leading-none font-semibold text-white md:ml-0"
          >
            {cartCount > 99 ? "99+" : cartCount}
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
      className="flex h-10 min-w-10 items-center justify-center gap-1.5 text-sm text-ink hover:text-sub"
    >
      <Icon name={icon} strokeWidth={1.1} className="size-5.5 md:size-5" />
      <span className="hidden md:inline">{label}</span>
      {children}
    </Link>
  );
}
