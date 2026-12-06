"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminLogout } from "@/lib/api";
import { site } from "@/config/site";

export function AdminHeader({ username }: { username: string }) {
  const router = useRouter();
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
          <nav>
            <Link href="/admin/products" className="text-sm text-ink hover:text-point">
              상품
            </Link>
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
