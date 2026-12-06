"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { site } from "@/config/site";
import {
  ApiError,
  requestCancel,
  type CancelReason,
  type CustomerOrderStatus,
  type OrderLookupResponse,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { cancelReasonLabel, courierLabel } from "@/lib/order-labels";

/** 고객에게 보이는 상태 이름 (docs/spec.md 9. 주문 상태) */
const statusLabel: Record<CustomerOrderStatus, string> = {
  PAID: "결제 완료",
  PREPARING: "제작·배송 준비 중",
  SHIPPED: "발송 완료",
  CANCEL_REQUESTED: "취소 처리 중",
  CANCELED: "주문 취소",
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 text-sm">
      <dt className="w-20 shrink-0 text-sub">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink">{children}</dd>
    </div>
  );
}

type OrderLookupResultProps = {
  order: OrderLookupResponse;
  phone: string;
  onChange: (order: OrderLookupResponse) => void;
  onBack: () => void;
};

/** 조회한 주문과 취소 신청 (O-11, PAY-09) */
export function OrderLookupResult({ order, phone, onChange, onBack }: OrderLookupResultProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<CancelReason | "">("");
  const [reasonDetail, setReasonDetail] = useState("");
  const [detailError, setDetailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCancel = async () => {
    if (!reason) {
      setError("취소 사유를 골라 주세요.");
      return;
    }
    if (reason === "OTHER" && !reasonDetail.trim()) {
      setDetailError("취소 사유를 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      onChange(
        await requestCancel(order.orderNumber, phone, reason, reason === "OTHER" ? reasonDetail.trim() : undefined),
      );
      setCancelOpen(false);
      setNotice("취소를 신청했습니다. 환불이 끝나면 \"주문 취소\"로 바뀝니다.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "신청하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2 rounded-lg border border-line p-4">
        <p className="text-xs text-sub">
          {order.orderNumber} · {formatDateTime(order.orderedAt)} 주문
        </p>
        <p
          className={cn(
            "text-lg font-semibold",
            order.status === "CANCEL_REQUESTED" || order.status === "CANCELED" ? "text-sub" : "text-ink",
          )}
        >
          {statusLabel[order.status]}
        </p>
        {order.status === "PAID" || order.status === "PREPARING" ? (
          <p className="text-sm text-sub">
            {order.madeToOrder ? "주문 후 제작하는 상품이 있어 2~3일 내에 발송합니다." : "곧 발송합니다."}
          </p>
        ) : null}
        {order.status === "SHIPPED" && order.courier && order.trackingNumber && (
          <p className="text-sm text-ink">
            {courierLabel[order.courier]} {order.trackingNumber}
            {order.shippedAt && <span className="text-sub"> · {formatDateTime(order.shippedAt)} 발송</span>}
          </p>
        )}
        {order.status === "CANCEL_REQUESTED" && (
          <p className="text-sm text-sub">
            {order.cancelReason &&
              `사유: ${cancelReasonLabel[order.cancelReason]}${order.cancelReasonDetail ? ` (${order.cancelReasonDetail})` : ""} · `}
            환불이 끝나면 &quot;주문 취소&quot;로 바뀝니다. 환불은 결제한 수단으로 돌아갑니다.
          </p>
        )}
      </section>

      {notice && (
        <p role="status" className="text-sm text-point-strong">
          {notice}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">주문 상품</h2>
        <ul className="flex flex-col gap-2">
          {order.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-3 text-sm">
              <span className="text-ink">
                {item.productName} · {item.optionName} · {item.quantity}개
              </span>
              <span className="shrink-0 text-ink">{formatPrice(item.lineAmount)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5 border-t border-line pt-3">
          <Row label="상품 금액">{formatPrice(order.itemsAmount)}</Row>
          {order.couponDiscount > 0 && <Row label="쿠폰 할인">−{formatPrice(order.couponDiscount)}</Row>}
          <Row label="배송비">{order.shippingFee === 0 ? "무료" : formatPrice(order.shippingFee)}</Row>
          <Row label="결제 금액">
            <strong className="font-semibold">{formatPrice(order.totalAmount)}</strong>
            {order.paymentMethod && <span className="text-sub"> · {order.paymentMethod}</span>}
          </Row>
        </dl>
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">배송지</h2>
        <dl className="flex flex-col gap-1.5">
          <Row label="받는 사람">
            {order.shipping.recipientName} · {order.shipping.recipientPhone}
          </Row>
          <Row label="주소">
            ({order.shipping.postalCode}) {order.shipping.address1} {order.shipping.address2}
          </Row>
          {order.shipping.memo && <Row label="배송 메모">{order.shipping.memo}</Row>}
        </dl>
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        {order.cancelable && !cancelOpen && (
          <Button variant="secondary" fullWidth onClick={() => setCancelOpen(true)}>
            주문 취소 신청
          </Button>
        )}
        {order.cancelable && cancelOpen && (
          <div className="flex flex-col gap-3 rounded-lg border border-line p-4">
            <Select
              label="취소 사유"
              value={reason}
              disabled={submitting}
              error={error ?? undefined}
              onChange={(event) => {
                setReason(event.target.value as CancelReason | "");
                setError(null);
                setDetailError(null);
              }}
            >
              <option value="">사유를 골라 주세요</option>
              {(Object.keys(cancelReasonLabel) as CancelReason[]).map((value) => (
                <option key={value} value={value}>
                  {cancelReasonLabel[value]}
                </option>
              ))}
            </Select>
            {reason === "OTHER" && (
              <Input
                label="기타 사유"
                placeholder="취소하시는 이유를 적어 주세요"
                maxLength={100}
                value={reasonDetail}
                disabled={submitting}
                error={detailError ?? undefined}
                hint={`${reasonDetail.length} / 100자`}
                onChange={(event) => {
                  setReasonDetail(event.target.value);
                  setDetailError(null);
                }}
              />
            )}
            <p className="text-xs text-sub">
              신청 후 확인을 거쳐 환불합니다. 환불이 끝나면 &quot;주문 취소&quot;로 바뀝니다.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" fullWidth disabled={submitting} onClick={() => setCancelOpen(false)}>
                닫기
              </Button>
              <Button fullWidth disabled={submitting} onClick={handleCancel}>
                {submitting ? "신청하고 있습니다" : "취소 신청"}
              </Button>
            </div>
          </div>
        )}
        {order.status === "SHIPPED" && (
          <p className="rounded-md bg-surface px-4 py-3 text-sm text-ink">
            이미 발송된 주문은 취소할 수 없습니다. 반품·교환은 {site.returnInquiry}로 문의해 주세요.
          </p>
        )}
        <button type="button" onClick={onBack} className="text-sm text-sub underline underline-offset-2">
          다른 주문 조회하기
        </button>
      </section>
    </div>
  );
}
