"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StateMessage } from "@/components/ui/StateMessage";
import {
  ApiError,
  getMe,
  getMyOrders,
  logout,
  type CustomerOrderStatus,
  type MemberOrderSummary,
  type MemberProfile,
} from "@/lib/api";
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
        <div className="h-40 animate-pulse rounded-xl bg-surface" />
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-40 animate-pulse rounded-xl bg-surface" />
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

  const count = (statuses: CustomerOrderStatus[]) =>
    state.orders.filter((order) => statuses.includes(order.status)).length;
  const summary = [
    { label: "결제 완료", value: count(["PAID"]) },
    { label: "준비 중", value: count(["PREPARING"]) },
    { label: "발송 완료", value: count(["SHIPPED"]) },
    { label: "취소", value: count(["CANCEL_REQUESTED", "CANCELED"]) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-lg font-semibold text-ink">{state.me.name}님</p>
            <p className="truncate text-xs text-sub">{state.me.loginId}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="h-8 shrink-0 rounded-full border border-line px-3 text-xs text-sub hover:border-mute hover:text-ink"
          >
            로그아웃
          </button>
        </div>
        <dl className="grid grid-cols-4 rounded-lg bg-surface py-3">
          {summary.map((item) => (
            <div key={item.label} className="flex flex-col-reverse items-center gap-1">
              <dt className="text-xs text-sub">{item.label}</dt>
              <dd className={cn("text-lg font-semibold", item.value > 0 ? "text-ink" : "text-mute")}>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="flex items-baseline gap-1.5 text-base font-semibold text-ink">
          주문 내역
          {state.orders.length > 0 && <span className="text-sm font-normal text-sub">{state.orders.length}건</span>}
        </h2>
        {state.orders.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-line bg-white px-5 py-14 text-center">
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
      className="group flex flex-col gap-4 rounded-xl border border-line bg-white p-5 transition-colors hover:border-mute"
    >
      <div className="flex items-center justify-between gap-3">
        <OrderStatusBadge status={order.status} />
        <span className="flex items-center gap-0.5 text-xs text-sub group-hover:text-ink">
          주문 상세
          <Icon name="chevron-right" className="size-3.5" />
        </span>
      </div>
      <div className="flex gap-3">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
          {order.thumbnailUrl && (
            <ProductImage
              src={imageUrl(order.thumbnailUrl)}
              alt=""
              className={cn("h-full w-full", canceled && "opacity-60")}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          <p className="text-xs text-sub">{formatDateTime(order.orderedAt)}</p>
          <p className="line-clamp-2 text-sm text-ink">{order.orderName}</p>
          <p className="text-base font-semibold text-ink">{formatPrice(order.totalAmount)}</p>
        </div>
      </div>
    </Link>
  );
}
