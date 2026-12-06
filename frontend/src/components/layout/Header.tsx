import Link from "next/link";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between px-4">
        <Logo />
        <nav className="flex gap-4">
          <Link href="/order-lookup" className="text-sm text-ink hover:text-point">
            주문 조회
          </Link>
          <Link href="/cart" className="text-sm text-ink hover:text-point">
            장바구니
          </Link>
        </nav>
      </div>
    </header>
  );
}
