"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { formatPrice } from "@/lib/format";
import type { ProductOption, ProductStatus } from "@/lib/api";

type ProductPurchasePanelProps = {
  price: number;
  status: ProductStatus;
  options: ProductOption[];
};

function optionLabel(option: ProductOption): string {
  const extra = option.extraPrice !== 0 ? ` (+${formatPrice(option.extraPrice)})` : "";
  const soldOut = option.soldOut ? " · 품절" : "";
  return `${option.name}${extra}${soldOut}`;
}

/** 옵션 선택과 담기·구매 버튼 (P-03, P-04) */
export function ProductPurchasePanel({ price, status, options }: ProductPurchasePanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [optionError, setOptionError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);

  const productSoldOut = status === "SOLD_OUT";
  const selected = options.find((option) => option.id === selectedId) ?? null;
  // 화면에 보여주는 참고용 금액입니다. 실제 금액은 서버가 계산합니다.
  const displayPrice = price + (selected?.extraPrice ?? 0);

  const handleSelect = (value: string) => {
    setSelectedId(value === "" ? null : Number(value));
    setOptionError(undefined);
    setNotice(null);
  };

  const handleAction = () => {
    if (!selected) {
      setOptionError("스위치 옵션을 선택해 주세요.");
      return;
    }
    // 장바구니(C-02)와 주문서(O-01) 작업에서 실제 동작을 연결합니다.
    setNotice("장바구니와 주문 기능은 준비 중입니다.");
  };

  return (
    <div className="flex flex-col gap-6">
      <Select
        label="스위치 옵션"
        value={selectedId ?? ""}
        onChange={(event) => handleSelect(event.target.value)}
        disabled={productSoldOut}
        error={optionError}
      >
        <option value="">옵션을 선택해 주세요</option>
        {options.map((option) => (
          <option key={option.id} value={option.id} disabled={option.soldOut}>
            {optionLabel(option)}
          </option>
        ))}
      </Select>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">상품 금액</span>
        <span className="text-xl font-medium text-ink">{formatPrice(displayPrice)}</span>
      </div>

      {notice && (
        <p role="status" className="text-sm text-sub">
          {notice}
        </p>
      )}

      {productSoldOut ? (
        <Button size="lg" fullWidth disabled>
          품절
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" fullWidth onClick={handleAction}>
            장바구니 담기
          </Button>
          <Button size="lg" fullWidth onClick={handleAction}>
            바로 구매
          </Button>
        </div>
      )}
    </div>
  );
}
