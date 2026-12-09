"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { StateMessage } from "@/components/ui/StateMessage";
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
import { formatDateTime, formatPrice } from "@/lib/format";
import { AdminReturnPanel } from "./AdminReturnPanel";
import { cancelReasonLabel, courierLabel, orderStatusLabel } from "./orderLabels";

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
    <div className="flex gap-4 text-sm">
      <dt className="w-24 shrink-0 text-sub">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink">{children}</dd>
    </div>
  );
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
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [courier, setCourier] = useState<Courier | "">("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      <p role="status" className="py-16 text-center text-sm text-sub">
        주문을 불러오고 있습니다.
      </p>
    );
  }
  if (state.status === "notFound") {
    return (
      <StateMessage title="주문을 찾을 수 없습니다." action={<ButtonLink href="/admin/orders">주문 목록으로</ButtonLink>} />
    );
  }
  if (state.status === "error") {
    return (
      <StateMessage
        title="주문을 불러오지 못했습니다."
        description={state.message}
        action={
          <Button
            variant="secondary"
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

  const { order } = state;
  const step = steps[order.status] ?? {};
  const trackingChanged = courier !== (order.courier ?? "") || trackingNumber.trim() !== (order.trackingNumber ?? "");

  const save = async (body: AdminOrderUpdateRequest, doneMessage: string) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      show(await updateAdminOrder(order.orderNumber, body));
      setNotice(doneMessage);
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
    setNotice(null);
    try {
      show(await action());
      setNotice(doneMessage);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "처리하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveCancel = () => {
    // 서버는 토스에 환불을 요청하지 않습니다. 환불을 먼저 하고 승인하는 순서를 지켜야 합니다. (spec 8. 취소 흐름)
    if (
      !window.confirm(
        "토스 상점관리자에서 이 주문의 환불을 먼저 마쳤나요?\n승인하면 \"주문 취소\"가 되고 되돌릴 수 없습니다.",
      )
    ) {
      return;
    }
    void runCancelAction(() => approveCancel(order.orderNumber), "취소를 승인했습니다.");
  };

  const handleRejectCancel = () => {
    if (!window.confirm("취소 요청을 거절하고 신청 전 상태로 돌릴까요?\n고객 화면에도 원래 상태로 보입니다.")) return;
    void runCancelAction(() => rejectCancel(order.orderNumber), "취소 요청을 거절했습니다.");
  };

  const handleBack = () => {
    if (!step.back) return;
    if (!window.confirm(`"${orderStatusLabel[step.back]}"(으)로 되돌릴까요?`)) return;
    void save({ status: step.back }, `${orderStatusLabel[step.back]}(으)로 되돌렸습니다.`);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <Link href="/admin/orders" className="text-xs text-sub hover:text-point">
          ← 주문 목록
        </Link>
        <h1 className="text-lg font-semibold text-ink">{order.orderNumber}</h1>
        <p className="text-sm text-sub">
          {formatDateTime(order.orderedAt)} 주문 · {orderStatusLabel[order.status]}
          {order.madeToOrder && " · 주문 후 제작 상품 포함"}
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-lg border border-line p-4">
        <h2 className="text-base font-semibold text-ink">상태</h2>
        <p className="text-sm text-ink">
          지금 상태: <strong className="font-semibold">{orderStatusLabel[order.status]}</strong>
          {order.shippedAt && <span className="text-sub"> ({formatDateTime(order.shippedAt)} 발송)</span>}
        </p>
        {order.status === "CANCEL_REQUESTED" && (
          <div className="flex flex-col gap-3 rounded-md bg-surface p-3">
            <p className="text-sm text-danger">고객이 취소를 요청한 주문입니다. 발송하지 마세요.</p>
            <dl className="flex flex-col gap-1.5">
              <Row label="취소 사유">
                {order.cancelReason ? cancelReasonLabel[order.cancelReason] : "-"}
                {order.cancelReasonDetail && `: ${order.cancelReasonDetail}`}
              </Row>
              <Row label="신청 시각">{order.cancelRequestedAt ? formatDateTime(order.cancelRequestedAt) : "-"}</Row>
            </dl>
            <ol className="list-decimal pl-5 text-xs text-sub">
              <li>토스 상점관리자에서 아래 결제 키로 결제를 찾아 환불합니다.</li>
              <li>환불이 끝나면 &quot;취소 승인&quot;을 누릅니다.</li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleApproveCancel} disabled={saving}>
                취소 승인
              </Button>
              <Button variant="secondary" onClick={handleRejectCancel} disabled={saving}>
                취소 거절
              </Button>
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
        {(step.next || step.back) && (
          <div className="flex flex-wrap gap-2">
            {step.next && (
              <Button onClick={handleNext} disabled={saving}>
                {orderStatusLabel[step.next]}(으)로 변경
              </Button>
            )}
            {step.back && (
              <Button variant="secondary" onClick={handleBack} disabled={saving}>
                한 단계 되돌리기
              </Button>
            )}
          </div>
        )}
        {step.next === "SHIPPED" && (
          <p className="text-xs text-sub">발송 완료로 바꾸려면 아래에 송장을 먼저 입력해 주세요.</p>
        )}
      </section>

      {order.returns.length > 0 && <AdminReturnPanel order={order} onChange={show} />}

      {trackingEditable.includes(order.status) && (
        <form noValidate onSubmit={handleTracking} className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-ink">송장</h2>
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <Select
              label="택배사"
              value={courier}
              disabled={saving}
              onChange={(event) => setCourier(event.target.value as Courier | "")}
            >
              <option value="">택배사를 골라 주세요</option>
              {(Object.keys(courierLabel) as Courier[]).map((value) => (
                <option key={value} value={value}>
                  {courierLabel[value]}
                </option>
              ))}
            </Select>
            <Input
              label="송장번호"
              value={trackingNumber}
              maxLength={30}
              disabled={saving}
              onChange={(event) => setTrackingNumber(event.target.value)}
            />
          </div>
          <div>
            <Button type="submit" variant="secondary" disabled={saving || !trackingChanged}>
              송장 저장
            </Button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-point-strong">
          {notice}
        </p>
      )}

      <section className="flex flex-col gap-3 border-t border-line pt-6">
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
          </Row>
        </dl>
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">배송지</h2>
        <dl className="flex flex-col gap-1.5">
          <Row label="받는 사람">{order.shipping.recipientName}</Row>
          <Row label="휴대폰">{formatPhone(order.shipping.recipientPhone)}</Row>
          <Row label="주소">
            ({order.shipping.postalCode}) {order.shipping.address1} {order.shipping.address2}
          </Row>
          <Row label="배송 메모">{order.shipping.memo || "없음"}</Row>
        </dl>
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">주문자</h2>
        <dl className="flex flex-col gap-1.5">
          <Row label="이름">{order.orderer.name}</Row>
          <Row label="휴대폰">{formatPhone(order.orderer.phone)}</Row>
          <Row label="이메일">{order.orderer.email}</Row>
        </dl>
      </section>

      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">결제</h2>
        {order.payment ? (
          <dl className="flex flex-col gap-1.5">
            <Row label="결제 수단">{order.payment.method ?? "-"}</Row>
            <Row label="승인 시각">{order.payment.approvedAt ? formatDateTime(order.payment.approvedAt) : "-"}</Row>
            <Row label="결제 키">
              <span className="text-xs">{order.payment.paymentKey}</span>
            </Row>
          </dl>
        ) : (
          <p className="text-sm text-sub">승인된 결제가 없습니다.</p>
        )}
        <p className="text-xs text-sub">환불은 토스 상점관리자에서 결제 키로 결제를 찾아 처리합니다.</p>
      </section>
    </div>
  );
}
