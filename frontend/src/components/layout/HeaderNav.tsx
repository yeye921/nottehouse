"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getMe, type MemberMe } from "@/lib/api";
import { onAuthChange } from "@/lib/authEvents";

const linkClass = "text-sm text-ink hover:text-point";

/**
 * 헤더 메뉴. 회원에게는 주문 조회 대신 마이페이지를 보여줍니다(로그아웃은 마이페이지에 있습니다).
 * 로그인 상태를 확인하는 동안에는 자리만 잡아 둡니다.
 */
export function HeaderNav() {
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

  return (
    <nav className="flex gap-4">
      {me === null && (
        <Link href="/order-lookup" className={linkClass}>
          주문 조회
        </Link>
      )}
      <Link href="/cart" className={linkClass}>
        장바구니
      </Link>
      {me === undefined && <span className="w-14" aria-hidden />}
      {me === null && (
        <Link href="/login" className={linkClass}>
          로그인
        </Link>
      )}
      {me && (
        <Link href="/mypage" className={linkClass}>
          마이페이지
        </Link>
      )}
    </nav>
  );
}
