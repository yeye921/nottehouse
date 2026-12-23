"use client";

import { useState } from "react";
import {
  ApiError,
  collectReturn,
  completeReturn,
  rejectReturn,
  type AdminOrderDetail,
  type AdminReturn,
} from "@/lib/api";
import { formatDateTime, formatPrice } from "@/lib/format";
import { returnReasonLabel, returnStatusLabel, returnTypeLabel } from "./orderLabels";
import { AdminCard, AdminField, adminButton, adminInput, useConfirm } from "./ui";

type AdminReturnPanelProps = {
  order: AdminOrderDetail;
  onChange: (order: AdminOrderDetail) => void;
};

/** 주문 상세의 반품·교환 처리 (A-14, PAY-12). 처리 중인 신청이 위에 오고, 끝난 신청은 기록으로 보여줍니다. */
export function AdminReturnPanel({ order, onChange }: AdminReturnPanelProps) {
  const sorted = [...order.returns].reverse();
  return (
    <AdminCard title="반품·교환">
      <ul className="flex flex-col gap-3">
        {sorted.map((request) => (
          <li key={request.id}>
            <ReturnCard orderNumber={order.orderNumber} request={request} onChange={onChange} />
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}

function ReturnCard({
  orderNumber,
  request,
  onChange,
}: {
  orderNumber: string;
  request: AdminReturn;
  onChange: (order: AdminOrderDetail) => void;
}) {
  const confirm = useConfirm();
  const [refundAmount, setRefundAmount] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [mode, setMode] = useState<"idle" | "complete" | "reject">("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = request.status === "REQUESTED" || request.status === "COLLECTING";

  const run = async (action: () => Promise<AdminOrderDetail>) => {
    setSaving(true);
    setError(null);
    try {
      onChange(await action());
      setMode("idle");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "처리하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (request.type === "RETURN") {
      const amount = Number(refundAmount.replace(/[^\d]/g, ""));
      if (!refundAmount.trim() || !Number.isInteger(amount)) {
        setError("토스에서 환불한 금액을 입력해 주세요.");
        return;
      }
      // 서버는 토스에 환불을 요청하지 않습니다. 환불을 먼저 하고 완료하는 순서를 지켜야 합니다. (spec 8-1)
      const ok = await confirm({
        title: `${formatPrice(amount)} 환불을 마쳤나요?`,
        description: "토스 상점관리자에서 환불을 먼저 마쳐야 합니다. 완료하면 되돌릴 수 없습니다.",
        confirmLabel: "환불했고, 반품 완료",
      });
      if (!ok) return;
      void run(() => completeReturn(orderNumber, request.id, amount));
      return;
    }
    const ok = await confirm({
      title: "교환 상품을 보냈나요?",
      description: "완료하면 되돌릴 수 없습니다.",
      confirmLabel: "보냈고, 교환 완료",
    });
    if (!ok) return;
    void run(() => completeReturn(orderNumber, request.id));
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-paper p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          {returnTypeLabel[request.type]} · {returnStatusLabel[request.status]}
        </p>
        <p className="text-xs text-sub">{formatDateTime(request.requestedAt)} 신청</p>
      </div>
      <ul className="flex flex-col gap-0.5 text-sm text-ink">
        {request.items.map((item) => (
          <li key={item.orderItemId}>
            {item.productName} · {item.optionName} · {item.quantity}개
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink">사유: {returnReasonLabel[request.reason]}</p>
      {request.detail && <p className="whitespace-pre-line break-words text-sm text-ink">{request.detail}</p>}
      {request.photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {/* 사진은 관리자 로그인이 필요한 /api 주소라, 다른 API처럼 화면과 같은 주소로 엽니다. */}
          {request.photos.map((photo, index) => (
            <a
              key={photo}
              href={photo}
              target="_blank"
              rel="noreferrer"
              className="block size-20 overflow-hidden rounded-lg border border-line bg-white"
            >
              {/* 관리자만 열 수 있는 주소라 next/image 최적화를 거치지 않습니다. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt={`고객이 보낸 사진 ${index + 1}`} className="h-full w-full object-cover" />
            </a>
          ))}
        </div>
      )}
      <dl className="flex flex-col gap-1 text-xs text-sub">
        {request.collectingAt && <div>회수 접수: {formatDateTime(request.collectingAt)}</div>}
        {request.completedAt && (
          <div>
            완료: {formatDateTime(request.completedAt)}
            {request.refundAmount !== null && ` · 환불 ${formatPrice(request.refundAmount)}`}
          </div>
        )}
        {request.rejectedAt && (
          <div>
            거절: {formatDateTime(request.rejectedAt)} · {request.rejectReason}
          </div>
        )}
      </dl>

      {open && (
        <>
          <ol className="list-decimal pl-5 text-xs text-sub">
            <li>택배사에 반품 회수를 예약하고 &quot;회수 접수&quot;를 누릅니다.</li>
            {request.type === "RETURN" ? (
              <li>
                상품이 돌아오면 토스 상점관리자에서 환불한 뒤(단순 변심이면 반품 배송비를 빼고) 환불 금액을 적어
                &quot;완료&quot;를 누릅니다.
              </li>
            ) : (
              <li>상품이 돌아오면 바꿀 상품을 보낸 뒤 &quot;완료&quot;를 누릅니다.</li>
            )}
          </ol>
          {mode === "complete" && request.type === "RETURN" && (
            <AdminField label="토스에서 환불한 금액(원)" htmlFor={`refund-${request.id}`}>
              <input
                id={`refund-${request.id}`}
                inputMode="numeric"
                value={refundAmount}
                disabled={saving}
                onChange={(event) => setRefundAmount(event.target.value)}
                className={`${adminInput} border-line sm:w-48`}
              />
            </AdminField>
          )}
          {mode === "reject" && (
            <AdminField
              label="거절 사유 (고객 화면에 보입니다)"
              htmlFor={`reject-${request.id}`}
              note={`${rejectReason.length} / 200자`}
            >
              <input
                id={`reject-${request.id}`}
                maxLength={200}
                value={rejectReason}
                disabled={saving}
                onChange={(event) => setRejectReason(event.target.value)}
                className={`${adminInput} border-line`}
              />
            </AdminField>
          )}
          <div className="flex flex-wrap gap-2">
            {mode === "idle" && (
              <>
                {request.status === "REQUESTED" && (
                  <button type="button" className={adminButton.primary} disabled={saving} onClick={() => void run(() => collectReturn(orderNumber, request.id))}>
                    회수 접수
                  </button>
                )}
                <button
                  type="button"
                  className={request.status === "REQUESTED" ? adminButton.secondary : adminButton.primary}
                  disabled={saving}
                  onClick={() => (request.type === "RETURN" ? setMode("complete") : handleComplete())}
                >
                  완료
                </button>
                <button type="button" className={adminButton.secondary} disabled={saving} onClick={() => setMode("reject")}>
                  거절
                </button>
              </>
            )}
            {mode === "complete" && (
              <>
                <button type="button" className={adminButton.primary} disabled={saving} onClick={handleComplete}>
                  환불 금액 저장하고 완료
                </button>
                <button type="button" className={adminButton.secondary} disabled={saving} onClick={() => setMode("idle")}>
                  취소
                </button>
              </>
            )}
            {mode === "reject" && (
              <>
                <button
                  type="button"
                  className={adminButton.primary}
                  disabled={saving || !rejectReason.trim()}
                  onClick={() => void run(() => rejectReturn(orderNumber, request.id, rejectReason.trim()))}
                >
                  거절하기
                </button>
                <button type="button" className={adminButton.secondary} disabled={saving} onClick={() => setMode("idle")}>
                  취소
                </button>
              </>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
