"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getShippingSetting, type ShippingSetting } from "@/lib/api";
import { formatPrice } from "@/lib/format";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <dt className="w-12 shrink-0 text-sub">{label}</dt>
      <dd className="min-w-0 flex-1 text-ink">{children}</dd>
    </div>
  );
}

/** 상품 상세의 배송 요약. 배송비 기준은 관리자 설정(O-05)을 따릅니다. */
export function ShippingSummary({ madeToOrder }: { madeToOrder: boolean }) {
  const [setting, setSetting] = useState<ShippingSetting | null>(null);

  useEffect(() => {
    let cancelled = false;
    getShippingSetting()
      .then((value) => {
        if (!cancelled) setSetting(value);
      })
      // 배송비를 못 불러와도 구매에는 지장이 없어 자리만 비워 둡니다.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
      <Row label="배송비">
        {setting === null ? (
          <span aria-hidden className="inline-block h-4 w-44 animate-pulse rounded-sm bg-surface align-middle" />
        ) : setting.shippingFee === 0 ? (
          "무료"
        ) : (
          <>
            {formatPrice(setting.shippingFee)}
            <span className="text-sub"> · {formatPrice(setting.freeShippingThreshold)} 이상 구매 시 무료</span>
          </>
        )}
      </Row>
      {madeToOrder && (
        <Row label="발송">
          <span className="text-point-strong">주문 후 제작</span>
          <span className="text-sub"> · 2~3일 내 발송</span>
        </Row>
      )}
    </dl>
  );
}
