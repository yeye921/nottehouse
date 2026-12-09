"use client";

import { useState, type ReactNode } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Icon } from "@/components/ui/Icon";
import { site } from "@/config/site";
import type { OrderLookupResponse } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { cancelReasonLabel, courierLabel } from "@/lib/order-labels";
import { CancelRequestForm } from "./CancelRequestForm";
import { OrderProgress } from "./OrderProgress";
import { OrderStatusBadge } from "./OrderStatusBadge";

function Card({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5">
      {title && (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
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
  const canceled = order.status === "CANCEL_REQUESTED" || order.status === "CANCELED";
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex flex-col gap-4">
      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-point-soft px-4 py-3 text-sm text-point-strong">
          <Icon name="check" />
          {notice}
        </p>
      )}

      <Card>
        <div className="flex items-center justify-between gap-3">
          <OrderStatusBadge status={order.status} />
          <p className="text-xs text-sub">{formatDateTime(order.orderedAt)} 주문</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-sub">주문번호</span>
          <span className="break-all text-sm font-medium tracking-wide text-ink">{order.orderNumber}</span>
          <CopyButton value={order.orderNumber} label="주문번호" />
        </div>

        {!canceled && (
          <div className="border-t border-line pt-5">
            <OrderProgress status={order.status} />
          </div>
        )}

        {preparing && (
          <p className="rounded-lg bg-surface px-4 py-3 text-sm text-ink">
            {order.madeToOrder ? "주문 후 제작하는 상품이 있어 2~3일 내에 발송합니다." : "곧 발송합니다."}
          </p>
        )}
        {order.status === "SHIPPED" && order.courier && order.trackingNumber && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3">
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
        {order.status === "CANCEL_REQUESTED" && (
          <div className="flex flex-col gap-1 rounded-lg bg-surface px-4 py-3 text-sm">
            {order.cancelReason && (
              <p className="text-ink">
                사유: {cancelReasonLabel[order.cancelReason]}
                {order.cancelReasonDetail ? ` (${order.cancelReasonDetail})` : ""}
              </p>
            )}
            <p className="text-xs text-sub">환불이 끝나면 &quot;주문 취소&quot;로 바뀝니다. 환불은 결제한 수단으로 돌아갑니다.</p>
          </div>
        )}
      </Card>

      <Card title="주문 상품" aside={<span className="text-sm text-sub">{quantity}개</span>}>
        <ul className="flex flex-col divide-y divide-line">
          {order.items.map((item, index) => (
            <li key={index} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
                {item.thumbnailUrl && (
                  <ProductImage
                    src={imageUrl(item.thumbnailUrl)}
                    alt={item.productName}
                    className={cn("h-full w-full", canceled && "opacity-60")}
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                <p className="text-sm text-ink">{item.productName}</p>
                <p className="text-xs text-sub">
                  {item.optionName} · {item.quantity}개
                </p>
                <p className="text-sm font-medium text-ink">{formatPrice(item.lineAmount)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="결제 정보">
        <dl className="flex flex-col gap-2.5">
          <AmountRow label="상품 금액">{formatPrice(order.itemsAmount)}</AmountRow>
          {order.couponDiscount > 0 && <AmountRow label="쿠폰 할인">−{formatPrice(order.couponDiscount)}</AmountRow>}
          <AmountRow label="배송비">{order.shippingFee === 0 ? "무료" : formatPrice(order.shippingFee)}</AmountRow>
          {order.paymentMethod && <AmountRow label="결제 수단">{order.paymentMethod}</AmountRow>}
          <div className="mt-1.5 flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <dt className="text-base font-semibold text-ink">{canceled ? "결제했던 금액" : "결제 금액"}</dt>
            <dd className="text-xl font-semibold text-ink">{formatPrice(order.totalAmount)}</dd>
          </div>
        </dl>
      </Card>

      <Card title="배송지">
        <div className="flex flex-col gap-1.5 text-sm">
          <p className="font-medium text-ink">
            {order.shipping.recipientName} <span className="font-normal text-sub">{order.shipping.recipientPhone}</span>
          </p>
          <p className="break-words text-ink">
            ({order.shipping.postalCode}) {order.shipping.address1} {order.shipping.address2}
          </p>
          {order.shipping.memo && <p className="text-sub">{order.shipping.memo}</p>}
        </div>
      </Card>

      {order.cancelable && (
        <Button variant="secondary" size="lg" fullWidth className="mt-2" onClick={() => setCancelOpen(true)}>
          주문 취소 신청
        </Button>
      )}
      {order.status === "SHIPPED" && (
        <p className="px-1 text-xs text-sub">
          이미 발송된 주문은 취소할 수 없습니다. 반품·교환은 {site.returnInquiry}로 문의해 주세요.
        </p>
      )}
      {footer && <div className="mt-2 flex justify-center">{footer}</div>}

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
