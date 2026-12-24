"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getMyCoupons } from "@/lib/api";

/** 마이페이지의 쿠폰함 진입 줄. 쓸 수 있는 쿠폰 수를 붙입니다. 수를 못 받아도 줄은 보여줍니다. */
export function MyCouponLink() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getMyCoupons()
      .then(({ coupons }) => {
        if (active) setCount(coupons.filter((coupon) => coupon.status === "AVAILABLE").length);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <Link
      href="/mypage/coupons"
      className="group mb-6 flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-3.5 hover:border-mute lg:mb-0 lg:mt-3 lg:px-7"
    >
      <span className="flex items-center gap-2 text-sm font-medium text-ink">
        <Icon name="ticket" className="size-4.5 text-sub" />
        쿠폰함
      </span>
      <span className="flex items-center gap-1 text-sm text-sub group-hover:text-ink">
        {count !== null && (
          <span>
            사용 가능 <span className="font-semibold text-ink">{count}</span>장
          </span>
        )}
        <Icon name="chevron-right" className="size-3.5" />
      </span>
    </Link>
  );
}
