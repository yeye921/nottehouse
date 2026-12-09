"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SectionBand } from "@/components/layout/SectionBand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Icon } from "@/components/ui/Icon";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, confirmPayment, getMe, type ConfirmPaymentResponse } from "@/lib/api";
import { checkoutReturnPath, finishPendingOrder } from "@/lib/checkout/session";
import { formatPrice } from "@/lib/format";

// "확인 중" 응답을 받으면 이 간격으로 같은 요청을 다시 보냅니다. (PAY-07)
const RETRY_DELAY_MS = 3000;
const MAX_RETRIES = 10;

type State =
  | { status: "loading" }
  | { status: "confirming" }
  | { status: "delayed" }
  | { status: "paid"; data: ConfirmPaymentResponse }
  | { status: "error"; message: string };

export function PaymentResultLoading({ confirming = false }: { confirming?: boolean }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-2 py-20">
      <p className="text-lg text-ink">
        {confirming ? "결제를 확인하고 있습니다." : "결제를 승인하고 있습니다."}
      </p>
      <p className="text-sm text-sub">화면을 닫지 말고 잠시만 기다려 주세요.</p>
    </div>
  );
}

/** 토스가 넘겨준 값으로 결제 승인을 요청하고 결과를 보여줍니다. */
export function PaymentResult() {
  const router = useRouter();
  const params = useSearchParams();
  const paymentKey = params.get("paymentKey");
  const orderNumber = params.get("orderId");
  const amountText = params.get("amount");
  const amount = amountText && /^\d+$/.test(amountText) ? Number(amountText) : null;
  const valid = Boolean(paymentKey && orderNumber && amount !== null);

  const [state, setState] = useState<State>({ status: "loading" });
  // 회원이면 주문 조회 대신 마이페이지의 주문 상세로 보냅니다.
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    getMe().then(
      () => setIsMember(true),
      () => setIsMember(false),
    );
  }, []);

  useEffect(() => {
    if (!paymentKey || !orderNumber || amount === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const confirm = (retries: number) => {
      confirmPayment({ paymentKey, orderNumber, amount })
        .then((data) => {
          if (cancelled) return;
          if (data.status === "PAID") {
            finishPendingOrder(data.orderNumber);
            setState({ status: "paid", data });
          } else if (retries < MAX_RETRIES) {
            setState({ status: "confirming" });
            timer = setTimeout(() => confirm(retries + 1), RETRY_DELAY_MS);
          } else {
            setState({ status: "delayed" });
          }
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setState({
            status: "error",
            message:
              error instanceof ApiError ? error.message : "결제를 승인하지 못했습니다.",
          });
        });
    };
    confirm(0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [paymentKey, orderNumber, amount]);

  if (!valid) {
    return (
      <StateMessage
        title="결제 정보를 확인할 수 없습니다."
        description="주문서에서 다시 진행해 주세요."
        action={<ButtonLink href="/cart">장바구니로 가기</ButtonLink>}
      />
    );
  }

  if (state.status === "loading") return <PaymentResultLoading />;
  if (state.status === "confirming") return <PaymentResultLoading confirming />;

  if (state.status === "delayed") {
    return (
      <StateMessage
        title="결제 확인이 늦어지고 있습니다."
        description={`주문번호 ${orderNumber} · 결과가 확정되면 주문 내역에 반영됩니다. 다시 결제하지 마시고 잠시 후 확인해 주세요.`}
        action={<ButtonLink href="/">홈으로</ButtonLink>}
      />
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="결제가 완료되지 않았습니다."
        description={state.message}
        action={<Button onClick={() => router.push(checkoutReturnPath())}>주문서로 돌아가기</Button>}
      />
    );
  }

  const { data } = state;
  const detailHref = isMember
    ? `/mypage/orders/${encodeURIComponent(data.orderNumber)}`
    : `/order-lookup?orderNumber=${encodeURIComponent(data.orderNumber)}`;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col">
      <div className="flex flex-col items-center gap-3 pb-8 pt-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-point-soft text-point">
          <Icon name="check" className="size-7" strokeWidth={1.75} />
        </span>
        <h1 className="text-xl font-semibold text-ink">주문이 완료되었습니다</h1>
        <p className="text-sm text-sub">
          {data.madeToOrder
            ? "주문 후 제작하는 상품이 있어 2~3일 내에 발송합니다."
            : "빠르게 준비해 발송하겠습니다."}
        </p>
      </div>

      <SectionBand />

      <section className="flex flex-col gap-4 py-6">
        <h2 className="text-base font-semibold text-ink">주문 정보</h2>
        <dl className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-sub">주문번호</dt>
            <dd className="flex items-center gap-2 text-ink">
              {data.orderNumber}
              <CopyButton value={data.orderNumber} label="주문번호" />
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="shrink-0 text-sub">주문 상품</dt>
            <dd className="text-right text-ink">{data.orderName}</dd>
          </div>
          {data.paymentMethod && (
            <div className="flex justify-between gap-4">
              <dt className="text-sub">결제 수단</dt>
              <dd className="text-ink">{data.paymentMethod}</dd>
            </div>
          )}
          <div className="mt-1.5 flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <dt className="font-semibold text-ink">총 결제 금액</dt>
            <dd className="text-xl font-semibold text-ink">{formatPrice(data.totalAmount)}</dd>
          </div>
        </dl>
        {!isMember && (
          <p className="rounded-lg bg-surface px-4 py-3 text-xs text-sub">
            비회원 주문은 주문번호와 휴대폰 번호로 조회합니다. 주문번호를 적어 두세요.
          </p>
        )}
      </section>

      <div className="flex gap-2 pt-2">
        <ButtonLink href={detailHref} variant="secondary" size="lg" fullWidth>
          {isMember ? "주문 상세 보기" : "주문 조회"}
        </ButtonLink>
        <ButtonLink href="/" size="lg" fullWidth>
          쇼핑 계속하기
        </ButtonLink>
      </div>
    </div>
  );
}
