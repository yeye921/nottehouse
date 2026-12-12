"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { adminLogout } from "@/lib/api";
import { site } from "@/config/site";

const navItems = [
  { href: "/admin/orders", label: "주문" },
  { href: "/admin/products", label: "상품" },
  { href: "/admin/categories", label: "카테고리" },
  { href: "/admin/popup", label: "팝업" },
  { href: "/admin/settings", label: "설정" },
];

export function AdminHeader({ username }: { username: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [leaving, setLeaving] = useState(false);

  const handleLogout = async () => {
    setLeaving(true);
    try {
      await adminLogout();
    } finally {
      router.replace("/admin/login");
    }
  };

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-5">
          <Link href="/admin/products" className="text-base font-semibold text-ink">
            {site.logoText} <span className="text-sm font-normal text-sub">관리자</span>
          </Link>
          <nav className="flex gap-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                className="text-sm text-sub hover:text-point aria-[current=page]:text-ink aria-[current=page]:font-semibold"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-sub sm:inline">{username}</span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={leaving}
            className="text-ink underline underline-offset-2 hover:text-point disabled:text-mute"
          >
            로그아웃
          </button>
        </div>
      </div>
    </header>
  );
}
