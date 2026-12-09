"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { site } from "@/config/site";
import type { OrderLookupResponse } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { cancelReasonLabel, courierLabel } from "@/lib/order-labels";
import { CancelRequestForm } from "./CancelRequestForm";
import { OrderProgress } from "./OrderProgress";
import { OrderStatusBadge } from "./OrderStatusBadge";

function Section({ title, children, first }: { title: string; children: ReactNode; first?: boolean }) {
  return (
    <section className={cn("flex flex-col gap-3", !first && "border-t border-line pt-6")}>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function AmountRow({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", strong ? "text-base" : "text-sm")}>
      <dt className={strong ? "font-semibold text-ink" : "text-sub"}>{label}</dt>
      <dd className={cn("text-right text-ink", strong && "text-lg font-semibold")}>{children}</dd>
    </div>
  );
}

type OrderLookupResultProps = {
  order: OrderLookupResponse;
  /** 비회원 조회에서 입력한 번호. 회원의 내 주문은 번호 없이 취소를 신청합니다. */
  phone?: string;
  onChange: (order: OrderLookupResponse) => void;
  /** 맨 아래에 놓을 링크 */
  footer?: ReactNode;
};

/** 주문 상세와 취소 신청. 비회원 주문 조회와 마이페이지가 함께 씁니다. (O-11, PAY-09) */
export function OrderLookupResult({ order, phone, onChange, footer }: OrderLookupResultProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const preparing = order.status === "PAID" || order.status === "PREPARING";

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-lg border border-line bg-white p-4">
        <div className="flex flex-col gap-2">
          <OrderStatusBadge status={order.status} className="self-start" />
          <div className="flex items-center gap-2 text-sm text-ink">
            <span className="break-all">{order.orderNumber}</span>
            <CopyButton value={order.orderNumber} label="주문번호" />
          </div>
          <p className="text-xs text-sub">{formatDateTime(order.orderedAt)} 주문</p>
        </div>

        <OrderProgress status={order.status} />

        {preparing && (
          <p className="rounded-md bg-surface px-3 py-2.5 text-sm text-ink">
            {order.madeToOrder ? "주문 후 제작하는 상품이 있어 2~3일 내에 발송합니다." : "곧 발송합니다."}
          </p>
        )}
        {order.status === "SHIPPED" && order.courier && order.trackingNumber && (
          <div className="flex flex-col gap-1 rounded-md bg-surface px-3 py-2.5 text-sm">
            <div className="flex items-center gap-2 text-ink">
              <span>
                {courierLabel[order.courier]} {order.trackingNumber}
              </span>
              <CopyButton value={order.trackingNumber} label="송장번호" />
            </div>
            {order.shippedAt && <p className="text-xs text-sub">{formatDateTime(order.shippedAt)} 발송</p>}
          </div>
        )}
        {order.status === "CANCEL_REQUESTED" && (
          <div className="flex flex-col gap-1 rounded-md bg-surface px-3 py-2.5 text-sm">
            {order.cancelReason && (
              <p className="text-ink">
                사유: {cancelReasonLabel[order.cancelReason]}
                {order.cancelReasonDetail ? ` (${order.cancelReasonDetail})` : ""}
              </p>
            )}
            <p className="text-xs text-sub">환불이 끝나면 &quot;주문 취소&quot;로 바뀝니다. 환불은 결제한 수단으로 돌아갑니다.</p>
          </div>
        )}
      </section>

      {notice && (
        <p role="status" className="text-sm text-point-strong">
          {notice}
        </p>
      )}

      <Section title="주문 상품" first>
        <ul className="flex flex-col gap-3">
          {order.items.map((item, index) => (
            <li key={index} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-ink">{item.productName}</p>
                <p className="text-xs text-sub">
                  {item.optionName} · {item.quantity}개
                </p>
              </div>
              <span className="shrink-0 text-sm text-ink">{formatPrice(item.lineAmount)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="결제 정보">
        <dl className="flex flex-col gap-2">
          <AmountRow label="상품 금액">{formatPrice(order.itemsAmount)}</AmountRow>
          {order.couponDiscount > 0 && <AmountRow label="쿠폰 할인">−{formatPrice(order.couponDiscount)}</AmountRow>}
          <AmountRow label="배송비">{order.shippingFee === 0 ? "무료" : formatPrice(order.shippingFee)}</AmountRow>
          {order.paymentMethod && <AmountRow label="결제 수단">{order.paymentMethod}</AmountRow>}
          <div className="mt-1 border-t border-line pt-3">
            <AmountRow label="결제 금액" strong>
              {formatPrice(order.totalAmount)}
            </AmountRow>
          </div>
        </dl>
      </Section>

      <Section title="배송지">
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-ink">
            {order.shipping.recipientName} <span className="text-sub">· {order.shipping.recipientPhone}</span>
          </p>
          <p className="break-words text-ink">
            ({order.shipping.postalCode}) {order.shipping.address1} {order.shipping.address2}
          </p>
          {order.shipping.memo && <p className="text-sub">배송 메모: {order.shipping.memo}</p>}
        </div>
      </Section>

      {(order.cancelable || order.status === "SHIPPED" || footer) && (
        <section className="flex flex-col gap-4 border-t border-line pt-6">
          {order.cancelable &&
            (cancelOpen ? (
              <CancelRequestForm
                orderNumber={order.orderNumber}
                phone={phone}
                onClose={() => setCancelOpen(false)}
                onDone={(updated) => {
                  onChange(updated);
                  setCancelOpen(false);
                  setNotice("취소를 신청했습니다. 환불이 끝나면 \"주문 취소\"로 바뀝니다.");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ) : (
              <Button variant="secondary" fullWidth onClick={() => setCancelOpen(true)}>
                주문 취소 신청
              </Button>
            ))}
          {order.status === "SHIPPED" && (
            <p className="text-xs text-sub">
              이미 발송된 주문은 취소할 수 없습니다. 반품·교환은 {site.returnInquiry}로 문의해 주세요.
            </p>
          )}
          {footer && <div className="flex justify-center">{footer}</div>}
        </section>
      )}
    </div>
  );
}
