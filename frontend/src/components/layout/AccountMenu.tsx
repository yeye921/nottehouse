"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMe, logout, type MemberMe } from "@/lib/api";
import { notifyAuthChange, onAuthChange } from "@/lib/authEvents";

const linkClass = "text-sm text-ink hover:text-point";

/** 헤더의 로그인·로그아웃. 확인하는 동안에는 자리만 잡아 둡니다. */
export function AccountMenu() {
  const router = useRouter();
  const [me, setMe] = useState<MemberMe | null | undefined>(undefined);

  useEffect(() => {
    const load = () => {
      getMe()
        .then(setMe)
        .catch(() => setMe(null));
    };
    load();
    return onAuthChange(load);
  }, []);

  if (me === undefined) {
    return <span className="w-12" aria-hidden />;
  }

  if (me === null) {
    return (
      <Link href="/login" className={linkClass}>
        로그인
      </Link>
    );
  }

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      notifyAuthChange();
      router.refresh();
    }
  };

  return (
    <button type="button" onClick={handleLogout} className={linkClass}>
      로그아웃
    </button>
  );
}
