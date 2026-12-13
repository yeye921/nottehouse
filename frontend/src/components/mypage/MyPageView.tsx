"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SectionBand } from "@/components/layout/SectionBand";
import { orderStatusTone } from "@/components/order/orderStatusTone";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StateMessage } from "@/components/ui/StateMessage";
import { MyWishlist } from "./MyWishlist";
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
import { memberDisplayName, providerLabel } from "@/lib/member";
import { customerStatusLabel } from "@/lib/order-labels";

type State =
  { status: "loading" } | { status: "ready"; me: MemberProfile; orders: MemberOrderSummary[] } | { status: "error" };

/** 마이페이지: 내 주문 목록, 로그아웃, 탈퇴 진입 (M-12, M-13) */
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
        <div className="h-24 animate-pulse rounded-lg bg-surface" />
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

  const count = (statuses: CustomerOrderStatus[]) =>
    state.orders.filter((order) => statuses.includes(order.status)).length;
  const summary = [
    { label: "결제 완료", value: count(["PAID"]) },
    { label: "준비 중", value: count(["PREPARING"]) },
    { label: "발송 완료", value: count(["SHIPPED"]) },
    { label: "취소", value: count(["CANCEL_REQUESTED", "CANCELED"]) },
  ];

  const withdrawLink = (
    <Link href="/mypage/withdraw" className="text-xs text-mute underline underline-offset-2 hover:text-sub">
      회원 탈퇴
    </Link>
  );

  // 넓은 화면에서는 왼쪽에 회원 정보, 오른쪽에 주문 내역과 찜을 둡니다.
  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-14">
      <aside className="flex flex-col lg:sticky lg:top-24 lg:gap-6">
        <section className="flex items-center justify-between gap-4 pb-5 lg:flex-col lg:items-start lg:gap-3 lg:pb-0">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-lg font-semibold text-ink lg:text-xl">{memberDisplayName(state.me)}님</p>
            <p className="truncate text-xs text-sub">
              {state.me.loginId ?? `${providerLabel[state.me.provider]} 로그인`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="h-8 shrink-0 rounded-full border border-line bg-white px-3 text-xs text-sub hover:border-mute hover:text-ink"
          >
            로그아웃
          </button>
        </section>

        <dl className="mb-6 grid grid-cols-4 divide-x divide-line rounded-lg border border-line bg-white py-4 lg:mb-0 lg:grid-cols-2 lg:gap-y-5 lg:py-5 lg:[&>*:nth-child(odd)]:border-l-0">
          {summary.map((item) => (
            <div key={item.label} className="flex flex-col-reverse items-center gap-1">
              <dt className="text-xs text-sub">{item.label}</dt>
              <dd className={cn("text-lg font-semibold", item.value > 0 ? "text-ink" : "text-mute")}>{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="hidden lg:block">{withdrawLink}</div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="lg:hidden">
          <SectionBand />
        </div>

        <section className="flex flex-col pt-6 lg:pt-0">
          <h2 className="flex items-baseline gap-1.5 text-base font-semibold text-ink lg:border-b lg:border-ink lg:pb-3">
            주문 내역
            {state.orders.length > 0 && <span className="text-sm font-normal text-sub">{state.orders.length}</span>}
          </h2>
          {state.orders.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
              <p className="text-sm text-sub">아직 주문한 상품이 없습니다.</p>
              <ButtonLink href="/" variant="secondary">
                상품 보러 가기
              </ButtonLink>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {state.orders.map((order) => (
                <li key={order.orderNumber}>
                  <MyOrderRow order={order} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-10 lg:mt-14">
          <SectionBand />
        </div>
        <MyWishlist />

        <div className="mt-10 flex justify-end border-t border-line pt-4 lg:hidden">{withdrawLink}</div>
      </div>
    </div>
  );
}

function MyOrderRow({ order }: { order: MemberOrderSummary }) {
  const canceled = order.status === "CANCEL_REQUESTED" || order.status === "CANCELED";
  const status = (
    <p className={cn("text-xs font-semibold lg:text-sm", orderStatusTone[order.status])}>
      {customerStatusLabel[order.status]}
    </p>
  );
  // 좁은 화면은 날짜 아래에 상품을 두고, 넓은 화면은 날짜·상품·금액·상태를 한 줄에 놓습니다.
  return (
    <Link
      href={`/mypage/orders/${encodeURIComponent(order.orderNumber)}`}
      className="group flex flex-col gap-3 py-5 lg:flex-row lg:items-center lg:gap-6"
    >
      <div className="flex items-center justify-between gap-3 lg:w-36 lg:shrink-0">
        <p className="text-sm font-semibold text-ink lg:font-normal lg:text-sub">{formatDateTime(order.orderedAt)}</p>
        <span className="flex items-center text-xs text-sub group-hover:text-ink lg:hidden">
          주문 상세
          <Icon name="chevron-right" className="size-3.5" />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 gap-3 lg:items-center lg:gap-4">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
          {order.thumbnailUrl && (
            <ProductImage
              src={imageUrl(order.thumbnailUrl)}
              alt=""
              className={cn("h-full w-full", canceled && "opacity-60")}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="lg:hidden">{status}</div>
          <p className="line-clamp-2 text-sm text-ink group-hover:underline group-hover:underline-offset-2">
            {order.orderName}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink lg:hidden">{formatPrice(order.totalAmount)}</p>
        </div>
      </div>
      <p className="hidden w-28 shrink-0 text-right text-sm font-semibold text-ink lg:block">
        {formatPrice(order.totalAmount)}
      </p>
      <div className="hidden w-24 shrink-0 text-center lg:block">{status}</div>
      <Icon name="chevron-right" className="hidden size-4 shrink-0 text-mute group-hover:text-ink lg:block" />
    </Link>
  );
}
