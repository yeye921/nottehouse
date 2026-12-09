"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, lookupOrder, type OrderLookupResponse } from "@/lib/api";
import { OrderLookupResult } from "./OrderLookupResult";

const digitsOnly = (value: string) => value.replace(/\D/g, "");

/**
 * 비회원 주문 조회 (O-11). 휴대폰 번호는 브라우저에 저장하지 않고 이 화면에서만 들고 있습니다.
 * 주문 완료 화면에서 넘어오면 주소의 orderNumber 로 주문번호를 미리 채웁니다.
 */
export function OrderLookupView() {
  const [orderNumber, setOrderNumber] = useState(useSearchParams().get("orderNumber") ?? "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [found, setFound] = useState<{ order: OrderLookupResponse; phone: string } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const digits = digitsOnly(phone);
    if (!orderNumber.trim() || !digits) {
      setError("주문번호와 휴대폰 번호를 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const order = await lookupOrder({ orderNumber: orderNumber.trim(), phone: digits });
      setFound({ order, phone: digits });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "조회하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  if (found) {
    return (
      <OrderLookupResult
        order={found.order}
        phone={found.phone}
        onChange={(order) => setFound({ order, phone: found.phone })}
        footer={
          <button
            type="button"
            onClick={() => {
              setFound(null);
              setPhone("");
            }}
            className="text-sm text-sub underline underline-offset-2"
          >
            다른 주문 조회하기
          </button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-sub">주문 완료 화면의 주문번호와, 주문할 때 입력한 주문자 휴대폰 번호로 조회합니다.</p>
        <Input
          label="주문번호"
          placeholder="NR로 시작하는 16자리"
          autoCapitalize="characters"
          value={orderNumber}
          disabled={submitting}
          onChange={(event) => setOrderNumber(event.target.value)}
        />
        <Input
          label="주문자 휴대폰 번호"
          type="tel"
          inputMode="numeric"
          placeholder="01012345678"
          value={phone}
          disabled={submitting}
          onChange={(event) => setPhone(event.target.value)}
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? "조회하고 있습니다" : "조회하기"}
        </Button>
      </form>
      <p className="rounded-md bg-surface px-4 py-3 text-sm text-ink">
        회원으로 주문하셨나요?{" "}
        <Link href="/login?next=/mypage" className="text-point underline underline-offset-2 hover:text-point-strong">
          로그인
        </Link>
        하면 주문번호 없이 마이페이지에서 볼 수 있습니다.
      </p>
    </div>
  );
}
