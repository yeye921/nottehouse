"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { FixedBottomBar } from "@/components/ui/FixedBottomBar";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { showToast } from "@/components/ui/Toast";
import type { ProductOption, ProductStatus } from "@/lib/api";
import { addCartItem, MAX_QUANTITY, MIN_QUANTITY } from "@/lib/cart/store";
import { setBuyNowItem } from "@/lib/checkout/session";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";

type ProductPurchasePanelProps = {
  productId: number;
  price: number;
  status: ProductStatus;
  options: ProductOption[];
};

/**
 * 옵션·수량 선택과 담기·구매 버튼 (P-03, P-04, C-02, C-03)
 * 넓은 화면에서는 상품 정보 옆에 바로 보여주고, 모바일에서는 아래 고정 "구매하기"를 누르면 아래에서 올라오는 창에 보여줍니다.
 */
export function ProductPurchasePanel({ productId, price, status, options }: ProductPurchasePanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(MIN_QUANTITY);
  const [optionError, setOptionError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const router = useRouter();

  const productSoldOut = status === "SOLD_OUT";
  const selected = options.find((option) => option.id === selectedId) ?? null;
  // 화면에 보여주는 참고용 금액입니다. 실제 금액은 서버가 계산합니다.
  const displayPrice = (price + (selected?.extraPrice ?? 0)) * quantity;

  const requireOption = (): ProductOption | null => {
    if (!selected) setOptionError("스위치 옵션을 선택해 주세요.");
    return selected;
  };

  const handleAddToCart = () => {
    const option = requireOption();
    if (!option) return;
    const { capped } = addCartItem({ productId, optionId: option.id, quantity });
    setSheetOpen(false);
    showToast(
      capped ? `같은 상품은 최대 ${MAX_QUANTITY}개까지 담을 수 있어요.` : "장바구니에 담았습니다.",
      { label: "보러 가기", href: "/cart" },
    );
  };

  const handleBuyNow = () => {
    const option = requireOption();
    if (!option) return;
    // 장바구니에 담지 않고 이 상품만 주문서로 가져갑니다. (O-01)
    setBuyNowItem({ productId, optionId: option.id, quantity });
    router.push("/checkout?from=buynow");
  };

  // 넓은 화면용과 아래 창용 두 곳에 그리므로 라디오 묶음 이름을 따로 줍니다.
  const renderChooser = (place: "inline" | "sheet") => (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2" disabled={productSoldOut}>
        <legend className="mb-2 text-sm font-semibold text-ink">스위치 옵션</legend>
        {options.map((option) => (
          <label
            key={option.id}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-lg border bg-white px-4 text-sm transition-colors",
              option.soldOut
                ? "cursor-not-allowed border-line text-mute"
                : selectedId === option.id
                  ? "cursor-pointer border-ink text-ink"
                  : "cursor-pointer border-line text-ink hover:border-mute",
            )}
          >
            <input
              type="radio"
              name={`option-${productId}-${place}`}
              value={option.id}
              checked={selectedId === option.id}
              disabled={option.soldOut}
              onChange={() => {
                setSelectedId(option.id);
                setOptionError(null);
              }}
              className="h-4 w-4 accent-point"
            />
            <span className="flex-1">{option.name}</span>
            {option.soldOut ? (
              <span className="text-xs">품절</span>
            ) : (
              option.extraPrice !== 0 && <span className="text-xs text-sub">+{formatPrice(option.extraPrice)}</span>
            )}
          </label>
        ))}
        {optionError && (
          <p role="alert" className="text-xs text-danger">
            {optionError}
          </p>
        )}
      </fieldset>

      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">수량</span>
        <QuantityStepper
          label="수량"
          value={quantity}
          min={MIN_QUANTITY}
          max={MAX_QUANTITY}
          disabled={productSoldOut}
          onChange={setQuantity}
        />
      </div>

      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">총 상품 금액</span>
        <span className="text-xl font-semibold text-ink">{formatPrice(displayPrice)}</span>
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" size="lg" fullWidth onClick={handleAddToCart}>
          장바구니 담기
        </Button>
        <Button size="lg" fullWidth onClick={handleBuyNow}>
          바로 구매
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden md:block">
        {productSoldOut ? (
          <Button size="lg" fullWidth disabled>
            품절
          </Button>
        ) : (
          renderChooser("inline")
        )}
      </div>

      <FixedBottomBar mobileOnly>
        {productSoldOut ? (
          <Button size="lg" fullWidth disabled>
            품절
          </Button>
        ) : (
          <Button size="lg" fullWidth onClick={() => setSheetOpen(true)}>
            구매하기
          </Button>
        )}
      </FixedBottomBar>

      <BottomSheet open={sheetOpen} title="옵션 선택" onClose={() => setSheetOpen(false)}>
        <div className="pt-2">{renderChooser("sheet")}</div>
      </BottomSheet>
    </>
  );
}
