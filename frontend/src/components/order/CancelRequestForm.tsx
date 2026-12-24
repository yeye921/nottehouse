"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, requestCancel, type CancelReason, type OrderLookupResponse } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cancelReasonLabel } from "@/lib/order-labels";

type CancelRequestFormProps = {
  orderNumber: string;
  /** 비회원 조회에서 입력한 번호. 회원의 내 주문은 비워 둡니다. */
  phone?: string;
  onDone: (order: OrderLookupResponse) => void;
};

/** 취소 사유를 고르고 취소를 신청합니다. (PAY-09) */
export function CancelRequestForm({ orderNumber, phone, onDone }: CancelRequestFormProps) {
  const [reason, setReason] = useState<CancelReason | null>(null);
  const [reasonDetail, setReasonDetail] = useState("");
  const [detailError, setDetailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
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
      onDone(await requestCancel(orderNumber, phone, reason, reason === "OTHER" ? reasonDetail.trim() : undefined));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "신청하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <fieldset className="flex flex-col gap-2" disabled={submitting}>
        <legend className="mb-2 text-sm text-sub">취소하시는 이유를 골라 주세요.</legend>
        {(Object.keys(cancelReasonLabel) as CancelReason[]).map((value) => (
          <label
            key={value}
            className={cn(
              "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border bg-white px-4 text-sm text-ink transition-colors",
              reason === value ? "border-ink" : "border-control hover:border-mute",
            )}
          >
            <input
              type="radio"
              name="cancel-reason"
              value={value}
              checked={reason === value}
              onChange={() => {
                setReason(value);
                setError(null);
                setDetailError(null);
              }}
              className="h-4 w-4 accent-point"
            />
            {cancelReasonLabel[value]}
          </label>
        ))}
      </fieldset>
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
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <p className="text-xs text-sub">신청 후 확인을 거쳐 결제한 수단으로 환불합니다. 환불이 끝나면 &quot;주문 취소&quot;로 바뀝니다.</p>
      {/* 창 안이 길어 스크롤돼도 신청 버튼은 창 아래에 붙어 있게 합니다. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 bg-white px-5 pb-5 pt-3 md:-bottom-8 md:-mx-8 md:-mb-8 md:px-8 md:pb-8">
        <Button size="lg" fullWidth disabled={submitting} onClick={handleSubmit}>
          {submitting ? "신청하고 있습니다" : "취소 신청하기"}
        </Button>
      </div>
    </div>
  );
}
