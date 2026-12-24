"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SectionBand } from "@/components/layout/SectionBand";
import { orderStatusTone } from "@/components/order/orderStatusTone";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StateIcon, StateMessage } from "@/components/ui/StateMessage";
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

  // 넓은 화면에서는 위에 회원 정보와 주문 단계 요약을 한 줄로 두고, 아래에 주문 내역과 찜을 넓게 둡니다.
  return (
    <div className="flex flex-col">
      <div className="flex flex-col lg:flex-row lg:items-stretch lg:overflow-hidden lg:rounded-lg lg:border lg:border-line">
        <section className="flex items-center justify-between gap-4 pb-5 lg:w-72 lg:shrink-0 lg:border-r lg:border-line lg:bg-paper lg:px-7 lg:py-6">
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

        <dl className="mb-6 grid grid-cols-4 divide-x divide-line rounded-lg border border-line bg-white py-4 lg:mb-0 lg:flex-1 lg:divide-x-0 lg:rounded-none lg:border-0 lg:px-6 lg:py-6">
          {summary.map((item, index) => (
            <div
              key={item.label}
              className="relative flex flex-col-reverse items-center justify-center gap-1 lg:gap-1.5"
            >
              {/* 넓은 화면에서는 결제 완료 → 준비 중 → 발송 완료 사이에 화살표, 취소 앞에는 세로선을 둡니다. */}
              {index > 0 && index < 3 && (
                <Icon
                  name="chevron-right"
                  className="absolute left-0 top-1/2 hidden size-4 -translate-x-1/2 -translate-y-1/2 text-mute lg:block"
                />
              )}
              {index === 3 && <span aria-hidden className="absolute inset-y-2 left-0 hidden w-px bg-line lg:block" />}
              <dt className="text-xs text-sub lg:text-sm">{item.label}</dt>
              <dd className={cn("text-lg font-semibold lg:text-2xl", item.value > 0 ? "text-ink" : "text-mute")}>
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="lg:hidden">
        <SectionBand />
      </div>

      <section className="flex flex-col pt-6 lg:pt-12">
        <h2 className="flex items-baseline gap-1.5 text-base font-semibold text-ink lg:text-lg">
          주문 내역
          {state.orders.length > 0 && <span className="text-sm font-normal text-sub">{state.orders.length}</span>}
        </h2>
        {state.orders.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="flex flex-col items-center">
              <StateIcon name="box" />
              <p className="text-sm text-sub">아직 주문한 상품이 없습니다.</p>
            </div>
            <ButtonLink href="/" variant="secondary">
              상품 보러 가기
            </ButtonLink>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-line lg:mt-4 lg:gap-3 lg:divide-y-0">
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

      <div className="mt-10 flex justify-end border-t border-line pt-4">
        <Link href="/mypage/withdraw" className="text-xs text-mute underline underline-offset-2 hover:text-sub">
          회원 탈퇴
        </Link>
      </div>
    </div>
  );
}

function MyOrderRow({ order }: { order: MemberOrderSummary }) {
  const canceled = order.status === "CANCEL_REQUESTED" || order.status === "CANCELED";
  // 좁은 화면은 날짜 아래에 상품을 두는 목록, 넓은 화면은 날짜·주문번호 제목 줄이 있는 카드입니다.
  return (
    <Link
      href={`/mypage/orders/${encodeURIComponent(order.orderNumber)}`}
      className="group flex flex-col gap-3 py-5 lg:gap-0 lg:overflow-hidden lg:rounded-lg lg:border lg:border-line lg:py-0 lg:hover:border-mute"
    >
      <div className="flex items-center justify-between gap-3 lg:border-b lg:border-line lg:bg-paper lg:px-6 lg:py-3">
        <p className="text-sm font-semibold text-ink">
          {formatDateTime(order.orderedAt)}
          <span className="ml-3 hidden font-normal text-sub lg:inline">주문번호 {order.orderNumber}</span>
        </p>
        <span className="flex items-center text-xs text-sub group-hover:text-ink lg:text-sm">
          주문 상세
          <Icon name="chevron-right" className="size-3.5" />
        </span>
      </div>
      <div className="flex gap-3 lg:items-center lg:gap-5 lg:px-6 lg:py-5">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
          {order.thumbnailUrl && (
            <ProductImage
              src={imageUrl(order.thumbnailUrl)}
              alt=""
              className={cn("h-full w-full", canceled && "opacity-60")}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className={cn("text-xs font-semibold lg:hidden", orderStatusTone[order.status])}>
            {customerStatusLabel[order.status]}
          </p>
          <p className="line-clamp-2 text-sm text-ink lg:text-base">{order.orderName}</p>
          <p className="mt-1 text-sm font-semibold text-ink lg:hidden">{formatPrice(order.totalAmount)}</p>
        </div>
        <p className="hidden w-28 shrink-0 text-right text-base font-semibold text-ink lg:block">
          {formatPrice(order.totalAmount)}
        </p>
        <span
          className={cn(
            "hidden w-24 shrink-0 rounded-sm border border-current py-1 text-center text-xs font-semibold lg:block",
            orderStatusTone[order.status],
          )}
        >
          {customerStatusLabel[order.status]}
        </span>
      </div>
    </Link>
  );
}
