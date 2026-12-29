"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { FixedBottomBar } from "@/components/ui/FixedBottomBar";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Select } from "@/components/ui/Select";
import { showToast } from "@/components/ui/Toast";
import type { ProductOption, ProductStatus } from "@/lib/api";
import { addCartItem, MAX_QUANTITY, MIN_QUANTITY } from "@/lib/cart/store";
import { setBuyNowItem } from "@/lib/checkout/session";
import { formatPrice } from "@/lib/format";
import { WishButton } from "./WishButton";

type ProductPurchasePanelProps = {
  productId: number;
  name: string;
  price: number;
  status: ProductStatus;
  options: ProductOption[];
};

/**
 * 옵션·수량 선택과 담기·구매 버튼 (P-03, P-04, C-02, C-03)
 * 넓은 화면에서는 상품 정보 옆에 바로 보여주고, 모바일에서는 아래 고정 "구매하기"를 누르면 아래에서 올라오는 창에 보여줍니다.
 */
export function ProductPurchasePanel({ productId, name, price, status, options }: ProductPurchasePanelProps) {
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
    if (!selected) setOptionError("옵션을 선택해 주세요.");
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

  // 옵션 종류가 늘어날 수 있어 목록 대신 드롭다운으로 고릅니다. 스위치가 아닌 옵션(건전지 등)도 있어 이름은 "옵션"으로 둡니다.
  const wish = <WishButton productId={productId} productName={name} variant="panel" />;

  // 모바일은 아래 고정 줄에 하트가 있어서, 아래에서 올라오는 창에는 하트를 다시 두지 않습니다.
  const renderChooser = (withWish: boolean) => (
    <div className="flex flex-col">
      <Select
        label="옵션"
        value={selectedId ?? ""}
        disabled={productSoldOut}
        error={optionError ?? undefined}
        onChange={(event) => {
          setSelectedId(event.target.value ? Number(event.target.value) : null);
          setQuantity(MIN_QUANTITY);
          setOptionError(null);
        }}
      >
        <option value="" disabled>
          옵션을 선택해 주세요
        </option>
        {options.map((option) => (
          <option key={option.id} value={option.id} disabled={option.soldOut}>
            {option.name}
            {option.soldOut ? " (품절)" : option.extraPrice !== 0 ? ` (+${formatPrice(option.extraPrice)})` : ""}
          </option>
        ))}
      </Select>

      {/* 옵션을 고르면 고른 옵션과 수량, 그 줄의 금액을 한 상자에 보여 줍니다. */}
      {selected && (
        <div className="mt-3 rounded-lg bg-paper py-3.5 pl-4 pr-3.5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-ink">
              {selected.name}
              {selected.extraPrice !== 0 && (
                <span className="ml-1 text-sub">(+{formatPrice(selected.extraPrice)})</span>
              )}
            </p>
            <button
              type="button"
              aria-label="고른 옵션 지우기"
              onClick={() => {
                setSelectedId(null);
                setQuantity(MIN_QUANTITY);
              }}
              className="-m-1.5 flex size-7 shrink-0 items-center justify-center rounded-full text-mute hover:bg-line hover:text-ink"
            >
              <Icon name="close" className="size-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <QuantityStepper
              label={`${selected.name} 수량`}
              value={quantity}
              min={MIN_QUANTITY}
              max={MAX_QUANTITY}
              onChange={setQuantity}
            />
            <span className="text-sm font-bold text-ink">{formatPrice(displayPrice)}</span>
          </div>
        </div>
      )}

      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">총 상품 금액</span>
        <span className="text-lead font-bold text-ink">
          {selected && <span className="mr-2 text-sm font-normal text-sub">수량 {quantity}개</span>}
          {formatPrice(selected ? displayPrice : 0)}
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        {withWish && wish}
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
          <div className="flex gap-2">
            {wish}
            <Button size="lg" fullWidth disabled>
              품절
            </Button>
          </div>
        ) : (
          renderChooser(true)
        )}
      </div>

      <FixedBottomBar mobileOnly spacer={false}>
        <div className="flex gap-2">
          {wish}
          {productSoldOut ? (
            <Button size="lg" fullWidth disabled>
              품절
            </Button>
          ) : (
            <Button size="lg" fullWidth onClick={() => setSheetOpen(true)}>
              구매하기
            </Button>
          )}
        </div>
      </FixedBottomBar>

      <BottomSheet open={sheetOpen} title="옵션 선택" onClose={() => setSheetOpen(false)}>
        <div className="pt-2">{renderChooser(false)}</div>
      </BottomSheet>
    </>
  );
}
