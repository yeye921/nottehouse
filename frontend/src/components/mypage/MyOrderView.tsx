"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OrderLookupResult } from "@/components/order/OrderLookupResult";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getMyOrder, type OrderLookupResponse } from "@/lib/api";

type State =
  | { status: "loading" }
  | { status: "ready"; order: OrderLookupResponse }
  | { status: "notFound" }
  | { status: "error" };

/** 회원의 내 주문 상세와 취소 신청 (O-11, PAY-09) */
export function MyOrderView() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyOrder(orderNumber)
      .then((order) => {
        if (!cancelled) setState({ status: "ready", order });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(`/login?next=${encodeURIComponent(`/mypage/orders/${orderNumber}`)}`);
          return;
        }
        setState({ status: error instanceof ApiError && error.status === 404 ? "notFound" : "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [orderNumber, router, attempt]);

  if (state.status === "loading") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">불러오고 있습니다</span>
        <div className="h-28 animate-pulse rounded-lg bg-surface" />
        <div className="h-40 animate-pulse rounded-lg bg-surface" />
      </div>
    );
  }

  if (state.status === "notFound") {
    return (
      <StateMessage title="주문을 찾을 수 없습니다." action={<ButtonLink href="/mypage">주문 내역으로</ButtonLink>} />
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="주문을 불러오지 못했습니다."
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
    <OrderLookupResult
      order={state.order}
      onChange={(order) => setState({ status: "ready", order })}
      back={
        <Link href="/mypage" className="text-center text-sm text-sub underline underline-offset-2">
          주문 내역으로
        </Link>
      }
    />
  );
}
