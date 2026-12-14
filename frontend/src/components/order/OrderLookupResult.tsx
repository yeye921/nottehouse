"use client";

import { useState, type ReactNode } from "react";
import { SectionBand } from "@/components/layout/SectionBand";
import { ProductImage } from "@/components/product/ProductImage";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { FixedBottomBar } from "@/components/ui/FixedBottomBar";
import { Icon } from "@/components/ui/Icon";
import type { OrderLookupResponse } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { cancelReasonLabel, courierLabel, customerStatusLabel } from "@/lib/order-labels";
import { CancelRequestForm } from "./CancelRequestForm";
import { OrderProgress } from "./OrderProgress";
import { ReturnHistory } from "./ReturnHistory";
import { ReturnRequestForm } from "./ReturnRequestForm";
import { orderStatusTone } from "./orderStatusTone";

/** 좁은 화면에서는 띠로 나뉜 칸, 넓은 칸(@3xl)에서는 제목 줄이 있는 카드입니다. */
function Section({ title, aside, children }: { title?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 py-6 @3xl:gap-0 @3xl:overflow-hidden @3xl:rounded-lg @3xl:border @3xl:border-line @3xl:py-0">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 @3xl:border-b @3xl:border-line @3xl:bg-paper @3xl:px-6 @3xl:py-3.5">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {aside}
        </div>
      )}
      <div className="flex flex-col gap-4 @3xl:p-6">{children}</div>
    </section>
  );
}

/** 좁은 화면의 칸 사이 띠. 넓은 칸에서는 카드 사이 간격이 대신합니다. */
function Band() {
  return (
    <div className="@3xl:hidden">
      <SectionBand />
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 text-sm">
      <dt className="w-16 shrink-0 text-sub">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink">{children}</dd>
    </div>
  );
}

function AmountRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-sub">{label}</dt>
      <dd className="text-right text-ink">{children}</dd>
    </div>
  );
}

function statusMessage(order: OrderLookupResponse): string {
  switch (order.status) {
    case "PAID":
    case "PREPARING":
      return order.madeToOrder ? "주문 후 제작하는 상품이 있어 2~3일 내에 발송합니다." : "곧 발송합니다.";
    case "SHIPPED":
      return "상품이 발송되었습니다.";
    case "CANCEL_REQUESTED":
      return '환불이 끝나면 "주문 취소"로 바뀝니다. 환불은 결제한 수단으로 돌아갑니다.';
    case "CANCELED":
      return "주문이 취소되었습니다. 환불은 결제한 수단으로 돌아갑니다.";
  }
}

type OrderLookupResultProps = {
  order: OrderLookupResponse;
  /** 비회원 조회에서 입력한 번호. 회원의 내 주문은 번호 없이 취소를 신청합니다. */
  phone?: string;
  onChange: (order: OrderLookupResponse) => void;
  /** 맨 아래에 놓을 링크 */
  footer?: ReactNode;
};

/** 주문 상세와 취소·반품·교환 신청. 비회원 주문 조회와 마이페이지가 함께 씁니다. (O-11, PAY-09, PAY-11) */
export function OrderLookupResult({ order, phone, onChange, footer }: OrderLookupResultProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // 취소와 반품은 주문 상태상 동시에 열리지 않습니다.
  const action = order.cancelable
    ? { label: "주문 취소 신청", onClick: () => setCancelOpen(true) }
    : order.returnable
      ? { label: "반품·교환 신청", onClick: () => setReturnOpen(true) }
      : null;
  const canceled = order.status === "CANCEL_REQUESTED" || order.status === "CANCELED";

  return (
    <div className="flex flex-col">
      {notice && (
        <p
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg bg-point-soft px-4 py-3 text-sm text-point-strong"
        >
          <Icon name="check" />
          {notice}
        </p>
      )}

      {/* 넓은 칸(마이페이지 주문 상세)에서는 왼쪽에 주문 내용 카드, 오른쪽에 결제 정보와 신청 버튼을 둡니다. */}
      <div className="@container">
        <div className="flex flex-col @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_20rem] @3xl:items-start @3xl:gap-8">
          <div className="flex min-w-0 flex-col @3xl:gap-5">
            <Section
              title={`${formatDateTime(order.orderedAt)} 주문`}
              aside={
                <div className="flex items-center gap-2 text-sm text-sub">
                  <span className="break-all">주문번호 {order.orderNumber}</span>
                  <CopyButton value={order.orderNumber} label="주문번호" />
                </div>
              }
            >
              <div className="flex flex-col gap-1">
                <p className={cn("text-lg font-semibold", orderStatusTone[order.status])}>
                  {customerStatusLabel[order.status]}
                </p>
                <p className="text-sm text-sub">{statusMessage(order)}</p>
              </div>

              {!canceled && (
                <div className="py-2">
                  <OrderProgress status={order.status} />
                </div>
              )}

              {order.status === "SHIPPED" && order.courier && order.trackingNumber && (
                <div className="flex items-center justify-between gap-3 border-y border-line py-3">
                  <div className="min-w-0">
                    <p className="text-xs text-sub">
                      {courierLabel[order.courier]}
                      {order.shippedAt && ` · ${formatDateTime(order.shippedAt)} 발송`}
                    </p>
                    <p className="break-all text-sm font-medium text-ink">{order.trackingNumber}</p>
                  </div>
                  <CopyButton value={order.trackingNumber} label="송장번호" />
                </div>
              )}
              {order.status === "CANCEL_REQUESTED" && order.cancelReason && (
                <p className="text-sm text-sub">
                  취소 사유: {cancelReasonLabel[order.cancelReason]}
                  {order.cancelReasonDetail ? ` (${order.cancelReasonDetail})` : ""}
                </p>
              )}

              {order.returns.length > 0 && <ReturnHistory returns={order.returns} />}
            </Section>

            <Band />

            <Section title="주문 상품">
              <ul className="flex flex-col divide-y divide-line">
                {order.items.map((item, index) => (
                  <li key={index} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {item.thumbnailUrl && (
                        <ProductImage
                          src={imageUrl(item.thumbnailUrl)}
                          alt={item.productName}
                          className={cn("h-full w-full", canceled && "opacity-60")}
                        />
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-sm text-ink">{item.productName}</p>
                      <p className="text-xs text-sub">
                        {item.optionName} · {item.quantity}개
                      </p>
                      <p className="mt-1 text-sm font-semibold text-ink">{formatPrice(item.lineAmount)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>

            <Band />

            <Section title="배송지">
              <dl className="flex flex-col gap-2">
                <InfoRow label="받는 분">{order.shipping.recipientName}</InfoRow>
                <InfoRow label="연락처">{order.shipping.recipientPhone}</InfoRow>
                <InfoRow label="주소">
                  ({order.shipping.postalCode}) {order.shipping.address1} {order.shipping.address2}
                </InfoRow>
                {order.shipping.memo && <InfoRow label="요청사항">{order.shipping.memo}</InfoRow>}
              </dl>
            </Section>
          </div>

          <div className="flex flex-col @3xl:sticky @3xl:top-24 @3xl:gap-4">
            <Band />

            <Section title="결제 정보">
              <dl className="flex flex-col gap-2.5">
                <AmountRow label="상품 금액">{formatPrice(order.itemsAmount)}</AmountRow>
                {order.couponDiscount > 0 && (
                  <AmountRow label="쿠폰 할인">−{formatPrice(order.couponDiscount)}</AmountRow>
                )}
                <AmountRow label="배송비">
                  {order.shippingFee === 0 ? "무료" : formatPrice(order.shippingFee)}
                </AmountRow>
                {order.paymentMethod && <AmountRow label="결제 수단">{order.paymentMethod}</AmountRow>}
                <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-4">
                  <dt className="text-sm font-semibold text-ink">{canceled ? "결제했던 금액" : "총 결제 금액"}</dt>
                  <dd className="text-xl font-semibold text-ink">{formatPrice(order.totalAmount)}</dd>
                </div>
              </dl>
            </Section>

            {(order.status === "SHIPPED" || footer || action) && (
              // 버튼만 있으면 모바일에서는 아래 고정 줄이 대신하므로 이 칸을 숨깁니다.
              <div className={cn(order.status !== "SHIPPED" && !footer && "hidden md:block")}>
                <Band />
                <div className="flex flex-col gap-5 py-6 @3xl:gap-4 @3xl:py-0">
                  {/* 모바일은 아래 고정 줄에 두고, 넓은 화면에서는 본문 끝에 둡니다. */}
                  {action && (
                    <div className="hidden justify-center md:flex">
                      <Button size="lg" className="w-60 @3xl:w-full" onClick={action.onClick}>
                        {action.label}
                      </Button>
                    </div>
                  )}
                  {order.status === "SHIPPED" && (
                    <p className="text-xs text-sub">
                      이미 발송된 주문은 취소할 수 없습니다. 상품을 받은 날부터 7일 안에 반품·교환을 신청할 수 있고,
                      불량이나 잘못 온 상품은 3개월 안에 신청할 수 있습니다.
                    </p>
                  )}
                  {footer && <div className="flex justify-center">{footer}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {action && (
        <FixedBottomBar mobileOnly>
          <Button variant="secondary" size="lg" fullWidth onClick={action.onClick}>
            {action.label}
          </Button>
        </FixedBottomBar>
      )}

      <BottomSheet open={returnOpen} title="반품·교환 신청" size="wide" onClose={() => setReturnOpen(false)}>
        <ReturnRequestForm
          order={order}
          phone={phone}
          onDone={(updated) => {
            onChange(updated);
            setReturnOpen(false);
            setNotice("반품·교환을 신청했습니다.");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </BottomSheet>

      <BottomSheet open={cancelOpen} title="주문 취소 신청" onClose={() => setCancelOpen(false)}>
        <CancelRequestForm
          orderNumber={order.orderNumber}
          phone={phone}
          onDone={(updated) => {
            onChange(updated);
            setCancelOpen(false);
            setNotice("취소를 신청했습니다.");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </BottomSheet>
    </div>
  );
}
