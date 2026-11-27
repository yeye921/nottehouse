"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Select } from "@/components/ui/Select";
import type { ProductOption, ProductStatus } from "@/lib/api";
import { setBuyNowItem } from "@/lib/checkout/session";
import { addCartItem, MAX_QUANTITY, MIN_QUANTITY } from "@/lib/cart/store";
import { formatPrice } from "@/lib/format";

type ProductPurchasePanelProps = {
  productId: number;
  price: number;
  status: ProductStatus;
  options: ProductOption[];
};

type Notice = { text: string; showCartLink: boolean };

function optionLabel(option: ProductOption): string {
  const extra = option.extraPrice !== 0 ? ` (+${formatPrice(option.extraPrice)})` : "";
  const soldOut = option.soldOut ? " · 품절" : "";
  return `${option.name}${extra}${soldOut}`;
}

/** 옵션·수량 선택과 담기·구매 버튼 (P-03, P-04, C-02, C-03) */
export function ProductPurchasePanel({
  productId,
  price,
  status,
  options,
}: ProductPurchasePanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(MIN_QUANTITY);
  const [optionError, setOptionError] = useState<string | undefined>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const router = useRouter();

  const productSoldOut = status === "SOLD_OUT";
  const selected = options.find((option) => option.id === selectedId) ?? null;
  // 화면에 보여주는 참고용 금액입니다. 실제 금액은 서버가 계산합니다.
  const displayPrice = (price + (selected?.extraPrice ?? 0)) * quantity;

  const handleSelect = (value: string) => {
    setSelectedId(value === "" ? null : Number(value));
    setOptionError(undefined);
    setNotice(null);
  };

  const requireOption = (): ProductOption | null => {
    if (!selected) setOptionError("스위치 옵션을 선택해 주세요.");
    return selected;
  };

  const handleAddToCart = () => {
    const option = requireOption();
    if (!option) return;
    const { capped } = addCartItem({ productId, optionId: option.id, quantity });
    setNotice({
      text: capped
        ? `같은 상품은 최대 ${MAX_QUANTITY}개까지 담을 수 있어 ${MAX_QUANTITY}개로 맞췄습니다.`
        : "장바구니에 담았습니다.",
      showCartLink: true,
    });
  };

  const handleBuyNow = () => {
    const option = requireOption();
    if (!option) return;
    // 장바구니에 담지 않고 이 상품만 주문서로 가져갑니다. (O-01)
    setBuyNowItem({ productId, optionId: option.id, quantity });
    router.push("/checkout?from=buynow");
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

      <div className="flex items-center justify-between">
        <span className="text-sm text-ink">수량</span>
        <QuantityStepper
          label="수량"
          value={quantity}
          min={MIN_QUANTITY}
          max={MAX_QUANTITY}
          disabled={productSoldOut}
          onChange={(value) => {
            setQuantity(value);
            setNotice(null);
          }}
        />
      </div>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">상품 금액</span>
        <span className="text-xl font-medium text-ink">{formatPrice(displayPrice)}</span>
      </div>

      {notice && (
        <p role="status" className="flex items-center justify-between gap-3 text-sm text-sub">
          <span>{notice.text}</span>
          {notice.showCartLink && (
            <Link href="/cart" className="shrink-0 text-point underline underline-offset-2">
              장바구니 보기
            </Link>
          )}
        </p>
      )}

      {productSoldOut ? (
        <Button size="lg" fullWidth disabled>
          품절
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" fullWidth onClick={handleAddToCart}>
            장바구니 담기
          </Button>
          <Button size="lg" fullWidth onClick={handleBuyNow}>
            바로 구매
          </Button>
        </div>
      )}
    </div>
  );
}
