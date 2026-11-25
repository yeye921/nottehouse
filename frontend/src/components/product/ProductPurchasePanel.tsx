"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import type { ProductOption, ProductStatus } from "@/lib/api";

type ProductPurchasePanelProps = {
  price: number;
  status: ProductStatus;
  options: ProductOption[];
};

/** 옵션 선택과 담기·구매 버튼 (P-03, P-04) */
export function ProductPurchasePanel({ price, status, options }: ProductPurchasePanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  const productSoldOut = status === "SOLD_OUT";
  const selected = options.find((option) => option.id === selectedId) ?? null;
  // 화면에 보여주는 참고용 금액입니다. 실제 금액은 서버가 계산합니다.
  const displayPrice = price + (selected?.extraPrice ?? 0);

  const handleSelect = (optionId: number) => {
    setSelectedId(optionId);
    setMessage(null);
  };

  const handleAction = () => {
    if (!selected) {
      setMessage({ kind: "error", text: "스위치 옵션을 선택해 주세요." });
      return;
    }
    // 장바구니(C-02)와 주문서(O-01) 작업에서 실제 동작을 연결합니다.
    setMessage({ kind: "info", text: "장바구니와 주문 기능은 준비 중입니다." });
  };

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3" disabled={productSoldOut}>
        <legend className="mb-3 text-sm text-ink">스위치 옵션</legend>
        {options.map((option) => {
          const disabled = productSoldOut || option.soldOut;
          const checked = option.id === selectedId;
          return (
            <label
              key={option.id}
              className={cn(
                "flex h-12 items-center justify-between rounded-md border px-4 text-sm",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-point",
                disabled
                  ? "cursor-not-allowed border-line bg-surface text-mute"
                  : "cursor-pointer text-ink",
                !disabled && (checked ? "border-point bg-point-soft" : "border-line bg-white"),
              )}
            >
              <input
                type="radio"
                name="product-option"
                value={option.id}
                checked={checked}
                disabled={disabled}
                onChange={() => handleSelect(option.id)}
                className="sr-only"
              />
              <span>
                {option.name}
                {option.extraPrice !== 0 && (
                  <span className={disabled ? "text-mute" : "text-sub"}>
                    {" "}
                    (+{formatPrice(option.extraPrice)})
                  </span>
                )}
              </span>
              {option.soldOut && <span className="text-xs">품절</span>}
            </label>
          );
        })}
      </fieldset>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">상품 금액</span>
        <span className="text-xl font-medium text-ink">{formatPrice(displayPrice)}</span>
      </div>

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={cn("text-sm", message.kind === "error" ? "text-danger" : "text-sub")}
        >
          {message.text}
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
