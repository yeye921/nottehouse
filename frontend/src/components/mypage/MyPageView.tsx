"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getMe, getMyOrders, logout, type MemberOrderSummary, type MemberProfile } from "@/lib/api";
import { notifyAuthChange } from "@/lib/authEvents";
import { formatDateTime, formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { customerStatusLabel } from "@/lib/order-labels";

type State =
  | { status: "loading" }
  | { status: "ready"; me: MemberProfile; orders: MemberOrderSummary[] }
  | { status: "error" };

/** 마이페이지: 내 주문 목록과 로그아웃 (M-12) */
export function MyPageView() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMe(), getMyOrders()])
      .then(([me, list]) => {
        if (!cancelled) setState({ status: "ready", me, orders: list.orders });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login?next=/mypage");
          return;
        }
        setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [router, attempt]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      notifyAuthChange();
      router.replace("/");
    }
  };

  if (state.status === "loading") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">불러오고 있습니다</span>
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-24 animate-pulse rounded-lg bg-surface" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="주문 내역을 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-semibold text-ink">{state.me.name}님</p>
          <p className="text-xs text-sub">{state.me.loginId}</p>
        </div>
        <button type="button" onClick={handleLogout} className="text-sm text-sub underline underline-offset-2">
          로그아웃
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">주문 내역</h2>
        {state.orders.length === 0 ? (
          <StateMessage title="주문 내역이 없습니다." action={<ButtonLink href="/">상품 보러 가기</ButtonLink>} />
        ) : (
          <ul className="flex flex-col gap-3">
            {state.orders.map((order) => (
              <li key={order.orderNumber}>
                <Link
                  href={`/mypage/orders/${encodeURIComponent(order.orderNumber)}`}
                  className="flex gap-3 rounded-lg border border-line p-3 hover:border-ink"
                >
                  {order.thumbnailUrl ? (
                    <ProductImage
                      src={imageUrl(order.thumbnailUrl)}
                      alt=""
                      className="aspect-[4/5] w-16 shrink-0 rounded-md"
                    />
                  ) : (
                    <div className="aspect-[4/5] w-16 shrink-0 rounded-md bg-surface" aria-hidden />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-xs text-sub">{formatDateTime(order.orderedAt)}</p>
                    <p className="truncate text-sm text-ink">{order.orderName}</p>
                    <p className="text-sm text-ink">{formatPrice(order.totalAmount)}</p>
                    <p className="text-xs text-sub">{customerStatusLabel[order.status]}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
