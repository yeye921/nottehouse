"use client";

import { Check, Undo2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  approveCancel,
  getAdminOrder,
  rejectCancel,
  updateAdminOrder,
  type AdminOrderDetail as Detail,
  type AdminOrderUpdateRequest,
  type Courier,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { AdminReturnPanel } from "./AdminReturnPanel";
import { OrderStatusChip } from "./AdminOrderList";
import { cancelReasonLabel, courierLabel, orderStatusLabel } from "./orderLabels";
import { AdminCard, AdminField, AdminPageHead, adminButton, adminInput, CopyValueButton, MoreMenu, useConfirm } from "./ui";

type State =
  | { status: "loading" }
  | { status: "done"; order: Detail }
  | { status: "notFound" }
  | { status: "error"; message: string };

/** 다음 단계와 되돌리기 (A-06). 백엔드의 허용 표와 같습니다. (docs/api.md 관리자 주문 상태·송장 변경) */
const steps: Partial<Record<Detail["status"], { next?: "PREPARING" | "SHIPPED"; back?: "PAID" | "PREPARING" }>> = {
  PAID: { next: "PREPARING" },
  PREPARING: { next: "SHIPPED", back: "PAID" },
  SHIPPED: { back: "PREPARING" },
};

const trackingEditable: Detail["status"][] = ["PAID", "PREPARING", "SHIPPED"];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 text-sm">
      <dt className="w-20 shrink-0 text-sub">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink">{children}</dd>
    </div>
  );
}

/** 결제 완료 → 제작·배송 준비 중 → 발송 완료 진행 표시 */
const flow = ["PAID", "PREPARING", "SHIPPED"] as const;

function Progress({ status }: { status: Detail["status"] }) {
  const at = flow.indexOf(status as (typeof flow)[number]);
  return (
    <ol className="flex items-center gap-1.5 text-xs sm:gap-2">
      {flow.map((step, index) => (
        <li key={step} className={cn("flex items-center gap-1.5 sm:gap-2", index < flow.length - 1 && "flex-1")}>
          <span
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-full text-xs",
              index <= at ? "bg-ink text-white" : "border border-line text-mute",
            )}
          >
            {index < at || (index === at && status === "SHIPPED") ? <Check className="size-3" /> : index + 1}
          </span>
          <span className={cn("whitespace-nowrap", index <= at ? "font-semibold text-ink" : "text-mute")}>
            {orderStatusLabel[step]}
          </span>
          {index < flow.length - 1 && <span className={cn("h-px min-w-2 flex-1", index < at ? "bg-ink" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 py-20 text-center">{children}</div>;
}

function formatPhone(digits: string): string {
  return digits.length === 11
    ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
    : digits.length === 10
      ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
      : digits;
}

/** 관리자 주문 상세 (A-05, A-06, A-07), 반품·교환 처리 (A-14) */
export function AdminOrderDetail() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const confirm = useConfirm();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [courier, setCourier] = useState<Courier | "">("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const show = (order: Detail) => {
    setState({ status: "done", order });
    setCourier(order.courier ?? "");
    setTrackingNumber(order.trackingNumber ?? "");
  };

  useEffect(() => {
    let cancelled = false;
    getAdminOrder(orderNumber)
      .then((order) => {
        if (!cancelled) show(order);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        if (caught instanceof ApiError && caught.status === 404) setState({ status: "notFound" });
        else setState({ status: "error", message: caught instanceof ApiError ? caught.message : "잠시 후 다시 시도해 주세요." });
      });
    return () => {
      cancelled = true;
    };
  }, [orderNumber, attempt]);

  if (state.status === "loading") {
    return (
      <p role="status" className="py-20 text-center text-sm text-sub">
        불러오고 있습니다.
      </p>
    );
  }
  if (state.status === "notFound") {
    return (
      <Centered>
        <p className="text-sm text-ink">주문을 찾을 수 없습니다.</p>
        <Link href="/admin/orders" className={adminButton.secondary}>
          주문 목록으로
        </Link>
      </Centered>
    );
  }
  if (state.status === "error") {
    return (
      <Centered>
        <p className="text-sm text-ink">주문을 불러오지 못했습니다.</p>
        <p className="text-xs text-sub">{state.message}</p>
        <button
          type="button"
          className={adminButton.secondary}
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        >
          다시 시도
        </button>
      </Centered>
    );
  }

  const { order } = state;
  const step = steps[order.status] ?? {};
  const trackingChanged = courier !== (order.courier ?? "") || trackingNumber.trim() !== (order.trackingNumber ?? "");

  const save = async (body: AdminOrderUpdateRequest, doneMessage: string) => {
    setSaving(true);
    setError(null);
    try {
      show(await updateAdminOrder(order.orderNumber, body));
      showToast(doneMessage);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  /** 송장 입력칸에 고친 내용이 있으면 상태 변경과 함께 저장합니다. */
  const trackingBody = (): AdminOrderUpdateRequest | null => {
    if (!trackingChanged) return {};
    if (!courier || !trackingNumber.trim()) {
      setError("택배사와 송장번호를 모두 입력해 주세요.");
      return null;
    }
    return { courier, trackingNumber: trackingNumber.trim() };
  };

  const handleTracking = (event: FormEvent) => {
    event.preventDefault();
    const body = trackingBody();
    if (body && Object.keys(body).length > 0) void save(body, "송장을 저장했습니다.");
  };

  const handleNext = () => {
    if (!step.next) return;
    const body = trackingBody();
    if (!body) return;
    if (step.next === "SHIPPED" && !body.trackingNumber && !order.trackingNumber) {
      setError("송장을 먼저 입력해 주세요.");
      return;
    }
    void save({ ...body, status: step.next }, `${orderStatusLabel[step.next]}(으)로 바꿨습니다.`);
  };

  const runCancelAction = async (action: () => Promise<Detail>, doneMessage: string) => {
    setSaving(true);
    setError(null);
    try {
      show(await action());
      showToast(doneMessage);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "처리하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveCancel = async () => {
    // 서버는 토스에 환불을 요청하지 않습니다. 환불을 먼저 하고 승인하는 순서를 지켜야 합니다. (spec 8. 취소 흐름)
    const ok = await confirm({
      title: "환불을 마쳤나요?",
      description: "토스 상점관리자에서 이 주문의 환불을 먼저 마쳐야 합니다. 승인하면 \"주문 취소\"가 되고 되돌릴 수 없습니다.",
      confirmLabel: "환불했고, 취소 승인",
      danger: true,
    });
    if (!ok) return;
    void runCancelAction(() => approveCancel(order.orderNumber), "취소를 승인했습니다.");
  };

  const handleRejectCancel = async () => {
    const ok = await confirm({
      title: "취소 요청을 거절할까요?",
      description: "신청 전 상태로 돌아가고, 고객 화면에도 원래 상태로 보입니다.",
      confirmLabel: "거절",
    });
    if (!ok) return;
    void runCancelAction(() => rejectCancel(order.orderNumber), "취소 요청을 거절했습니다.");
  };

  const handleBack = async () => {
    if (!step.back) return;
    const ok = await confirm({ title: `"${orderStatusLabel[step.back]}"(으)로 되돌릴까요?`, confirmLabel: "되돌리기" });
    if (!ok) return;
    void save({ status: step.back }, `${orderStatusLabel[step.back]}(으)로 되돌렸습니다.`);
  };

  const inFlow = flow.includes(order.status as (typeof flow)[number]);
  const address = `(${order.shipping.postalCode}) ${order.shipping.address1} ${order.shipping.address2}`.trim();

  const deliveryCard = (
    <AdminCard title="배송" className="order-1">
      <div className="flex flex-col gap-4">
        {inFlow && <Progress status={order.status} />}

        {order.status === "CANCEL_REQUESTED" && (
          <div className="flex flex-col gap-3 rounded-lg bg-alert-soft p-3 sm:p-4">
            <p className="text-sm font-semibold text-alert">고객이 취소를 요청했습니다. 발송하지 마세요.</p>
            <dl className="flex flex-col gap-1.5">
              <Row label="취소 사유">
                {order.cancelReason ? cancelReasonLabel[order.cancelReason] : "-"}
                {order.cancelReasonDetail && `: ${order.cancelReasonDetail}`}
              </Row>
              <Row label="신청 시각">{order.cancelRequestedAt ? formatDateTime(order.cancelRequestedAt) : "-"}</Row>
            </dl>
            <p className="text-xs text-sub">토스 상점관리자에서 결제 키로 환불을 먼저 한 뒤 승인합니다.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={adminButton.primary} onClick={handleApproveCancel} disabled={saving}>
                환불했고, 취소 승인
              </button>
              <button type="button" className={adminButton.secondary} onClick={handleRejectCancel} disabled={saving}>
                취소 거절
              </button>
            </div>
          </div>
        )}

        {order.status === "CANCELED" && (
          <p className="text-sm text-sub">
            {order.canceledAt && `${formatDateTime(order.canceledAt)} 취소 승인`}
            {order.cancelReason && ` · 사유: ${cancelReasonLabel[order.cancelReason]}`}
            {order.cancelReasonDetail && ` (${order.cancelReasonDetail})`}
          </p>
        )}

        {trackingEditable.includes(order.status) && (
          <form noValidate onSubmit={handleTracking} className="flex flex-col gap-3">
            <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
              <AdminField label="택배사" htmlFor="order-courier">
                <Select value={courier} disabled={saving} onValueChange={(value) => setCourier(value as Courier)}>
                  <SelectTrigger id="order-courier" className="w-full bg-white">
                    <SelectValue placeholder="고르기" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(courierLabel) as Courier[]).map((value) => (
                      <SelectItem key={value} value={value}>
                        {courierLabel[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </AdminField>
              <AdminField label="송장번호" htmlFor="order-tracking">
                <input
                  id="order-tracking"
                  value={trackingNumber}
                  maxLength={30}
                  inputMode="numeric"
                  disabled={saving}
                  placeholder="숫자만"
                  onChange={(event) => setTrackingNumber(event.target.value)}
                  className={cn(adminInput, "border-line")}
                />
              </AdminField>
              {/* 발송 완료로 바꿀 때 함께 저장되므로, 따로 저장은 송장만 고칠 때 씁니다. */}
              {trackingChanged && step.next !== "SHIPPED" && (
                <button type="submit" className={cn(adminButton.secondary, "col-span-2 sm:col-span-1")} disabled={saving}>
                  송장 저장
                </button>
              )}
            </div>
            {order.shippedAt && <p className="text-xs text-sub">{formatDateTime(order.shippedAt)} 발송</p>}
          </form>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        {step.next && (
          <button type="button" className={cn(adminButton.primary, "h-10 w-full sm:w-auto sm:self-start")} onClick={handleNext} disabled={saving}>
            {step.next === "SHIPPED" ? "송장 저장하고 발송 완료" : `${orderStatusLabel[step.next]}(으)로 변경`}
          </button>
        )}
      </div>
    </AdminCard>
  );

  return (
    <>
      <AdminPageHead
        backHref="/admin/orders"
        backLabel="주문 목록"
        title={order.orderNumber}
        badge={<OrderStatusChip status={order.status} />}
        actions={
          <>
            <CopyValueButton value={order.orderNumber} label="주문번호" />
            {step.back && (
              <MoreMenu
                items={[{ label: `${orderStatusLabel[step.back]}(으)로 되돌리기`, icon: <Undo2 />, onSelect: () => void handleBack() }]}
              />
            )}
          </>
        }
      />
      <p className="-mt-3 mb-4 text-sm text-sub sm:-mt-4 sm:mb-5">
        {formatDateTime(order.orderedAt)} 주문{order.madeToOrder && " · 주문 후 제작 상품 포함"}
      </p>

      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-4">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          {deliveryCard}

          {order.returns.length > 0 && (
            <div className="order-2">
              <AdminReturnPanel order={order} onChange={show} />
            </div>
          )}

          <AdminCard title="주문 상품" aside={`${order.items.reduce((sum, item) => sum + item.quantity, 0)}개`} className="order-3">
            <ul className="flex flex-col">
              {order.items.map((item) => (
                <li key={item.orderItemId} className="flex items-start justify-between gap-3 border-b border-line py-2.5 first:pt-0 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/products/${item.productId}`} className="text-ink hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-xs text-sub">
                      {item.optionName} · {formatPrice(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-ink">{formatPrice(item.lineAmount)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <dt className="text-sub">상품 금액</dt>
                <dd className="text-ink">{formatPrice(order.itemsAmount)}</dd>
              </div>
              {order.coupon && (
                <div className="flex justify-between gap-3 text-sm">
                  <dt className="shrink-0 text-sub">쿠폰 할인</dt>
                  <dd className="text-right text-ink">
                    <span className="mr-2 text-xs text-sub">{order.coupon.name}</span>−{formatPrice(order.couponDiscount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <dt className="text-sub">배송비</dt>
                <dd className="text-ink">{order.shippingFee === 0 ? "무료" : formatPrice(order.shippingFee)}</dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-line pt-2.5 text-base font-semibold">
                <dt className="text-ink">결제 금액</dt>
                <dd className="text-ink">{formatPrice(order.totalAmount)}</dd>
              </div>
            </dl>
          </AdminCard>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <AdminCard title="배송지" aside={<CopyValueButton value={`${address} ${order.shipping.recipientName} ${formatPhone(order.shipping.recipientPhone)}`} label="배송지" />} className="order-4">
            <dl className="flex flex-col gap-1.5">
              <Row label="받는 사람">{order.shipping.recipientName}</Row>
              <Row label="휴대폰">{formatPhone(order.shipping.recipientPhone)}</Row>
              <Row label="주소">{address}</Row>
              <Row label="배송 메모">{order.shipping.memo || <span className="text-mute">없음</span>}</Row>
            </dl>
          </AdminCard>

          <AdminCard title="주문자" className="order-5">
            <dl className="flex flex-col gap-1.5">
              <Row label="이름">{order.orderer.name}</Row>
              <Row label="휴대폰">{formatPhone(order.orderer.phone)}</Row>
              <Row label="이메일">{order.orderer.email}</Row>
            </dl>
          </AdminCard>

          <AdminCard title="결제" className="order-6">
            {order.payment ? (
              <dl className="flex flex-col gap-1.5">
                <Row label="결제 수단">{order.payment.method ?? "-"}</Row>
                <Row label="승인 시각">{order.payment.approvedAt ? formatDateTime(order.payment.approvedAt) : "-"}</Row>
                <Row label="결제 키">
                  <span className="flex items-start gap-1.5">
                    <span className="min-w-0 break-all text-xs text-sub">{order.payment.paymentKey}</span>
                    <CopyValueButton value={order.payment.paymentKey} label="결제 키" />
                  </span>
                </Row>
              </dl>
            ) : (
              <p className="text-sm text-sub">승인된 결제가 없습니다.</p>
            )}
          </AdminCard>
        </div>
      </div>
    </>
  );
}
