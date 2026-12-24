import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useCartItems } from "@/lib/cart/store";
import { useMe } from "@/lib/useMe";
import { SearchButton } from "./SearchButton";

/**
 * 머리말 오른쪽 메뉴. 검색(P-12), 마이페이지(로그인 전에는 로그인), 장바구니를 아이콘으로 두고 화면 읽기 프로그램에는 한국어 이름을 알립니다.
 * 장바구니에 담긴 것이 있으면 개수를 아이콘 오른쪽 위 포인트 색 동그라미로 붙입니다.
 */
export function HeaderNav() {
  const me = useMe();
  const cartCount = useCartItems()?.length ?? 0;

  return (
    <nav className="flex items-center gap-1 text-ink md:gap-2">
      <SearchButton />
      {/* 로그인했으면 마이페이지, 아니면 로그인. 로그인 상태를 확인하는 동안에는 숨겨 둡니다. */}
      <IconLink
        href={me ? "/mypage" : "/login"}
        label={me ? "마이페이지" : "로그인"}
        icon="user"
        hidden={me === undefined}
      />
      <IconLink href="/cart" label={`장바구니 ${cartCount}개`} icon="bag">
        {cartCount > 0 && (
          <span className="absolute right-0 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-point px-1 text-xs font-bold leading-none text-white">
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </IconLink>
    </nav>
  );
}

function IconLink({
  href,
  label,
  icon,
  hidden = false,
  children,
}: {
  href: string;
  label: string;
  icon: IconName;
  hidden?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`relative flex size-10 items-center justify-center transition-colors hover:text-sub ${hidden ? "invisible" : ""}`}
    >
      <Icon name={icon} className="size-5 md:size-5.5" />
      {children}
    </Link>
  );
}
