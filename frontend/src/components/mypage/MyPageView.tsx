"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getMe, getMyOrders, logout, type MemberOrderSummary, type MemberProfile } from "@/lib/api";
import { notifyAuthChange } from "@/lib/authEvents";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";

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
      <div role="status" className="flex flex-col gap-8">
        <span className="sr-only">불러오고 있습니다</span>
        <div className="h-20 animate-pulse rounded-lg bg-surface" />
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-32 animate-pulse rounded-lg bg-surface" />
          ))}
        </div>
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
      <section className="flex items-center justify-between gap-4 rounded-lg border border-line bg-white p-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-base font-semibold text-ink">{state.me.name}님</p>
          <p className="truncate text-xs text-sub">{state.me.loginId}</p>
        </div>
        <button type="button" onClick={handleLogout} className="shrink-0 text-sm text-sub hover:text-ink">
          로그아웃
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">
          주문 내역 {state.orders.length > 0 && <span className="font-normal text-sub">{state.orders.length}</span>}
        </h2>
        {state.orders.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-line bg-white px-4 py-12 text-center">
            <p className="text-sm text-sub">아직 주문한 상품이 없습니다.</p>
            <ButtonLink href="/" variant="secondary">
              상품 보러 가기
            </ButtonLink>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {state.orders.map((order) => (
              <li key={order.orderNumber}>
                <MyOrderCard order={order} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function MyOrderCard({ order }: { order: MemberOrderSummary }) {
  const canceled = order.status === "CANCEL_REQUESTED" || order.status === "CANCELED";
  return (
    <Link
      href={`/mypage/orders/${encodeURIComponent(order.orderNumber)}`}
      className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4 transition-colors hover:border-mute"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-sub">{formatDateTime(order.orderedAt)}</p>
        <OrderStatusBadge status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
          {order.thumbnailUrl && (
            <ProductImage
              src={imageUrl(order.thumbnailUrl)}
              alt=""
              className={cn("h-full w-full", canceled && "opacity-60")}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="line-clamp-2 text-sm text-ink">{order.orderName}</p>
          <p className="text-base font-semibold text-ink">{formatPrice(order.totalAmount)}</p>
        </div>
        <span aria-hidden className="shrink-0 text-lg text-mute">
          ›
        </span>
      </div>
    </Link>
  );
}
