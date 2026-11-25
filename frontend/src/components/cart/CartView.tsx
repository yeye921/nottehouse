"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { checkCart, type CartCheckResponse } from "@/lib/api";
import {
  removeCartItem,
  setCartItemQuantity,
  useCartItems,
  type CartItem,
} from "@/lib/cart/store";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { CartItemRow } from "./CartItemRow";

type CheckState =
  | { items: CartItem[]; status: "done"; data: CartCheckResponse }
  | { items: CartItem[]; status: "error" };

function CartSkeleton() {
  return (
    <div role="status" aria-label="장바구니를 불러오는 중입니다" className="animate-pulse">
      {[0, 1].map((index) => (
        <div key={index} className="flex gap-3 border-b border-line py-4">
          <div className="h-20 w-20 rounded-md bg-surface" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/2 rounded-sm bg-surface" />
            <div className="h-4 w-1/3 rounded-sm bg-surface" />
            <div className="h-9 w-24 rounded-md bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CartView() {
  const items = useCartItems();
  const [check, setCheck] = useState<CheckState | null>(null);
  const [lastData, setLastData] = useState<CartCheckResponse | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // 담긴 내용이 바뀔 때마다 서버에서 현재 가격·품절을 다시 받습니다. (C-04, C-05)
  useEffect(() => {
    if (!items || items.length === 0) return;
    let cancelled = false;
    checkCart({ items })
      .then((data) => {
        if (cancelled) return;
        setCheck({ items, status: "done", data });
        setLastData(data);
      })
      .catch(() => {
        if (!cancelled) setCheck({ items, status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [items, attempt]);

  if (items === null) return <CartSkeleton />;

  if (items.length === 0) {
    return (
      <StateMessage
        title="장바구니가 비어 있습니다."
        description="마음에 드는 상품을 담아 보세요."
        action={<ButtonLink href="/">상품 보러 가기</ButtonLink>}
      />
    );
  }

  const current = check?.items === items ? check : null;

  if (current?.status === "error") {
    return (
      <StateMessage
        title="장바구니를 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setCheck(null);
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  // 수량을 바꾼 직후에는 새 응답이 올 때까지 이전 금액을 흐리게 보여줍니다.
  const data = current?.status === "done" ? current.data : lastData;
  if (!data) return <CartSkeleton />;
  const refreshing = current === null;

  const hasUnavailable = data.items.some((item) => !item.available);
  const canOrder = data.items.some((item) => item.available);

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-3 md:items-start md:gap-10">
      <div className="md:col-span-2">
        {hasUnavailable && (
          <p role="status" className="mb-2 rounded-md bg-surface px-4 py-3 text-sm text-ink">
            지금 구매할 수 없는 상품이 있습니다. 해당 상품은 합계에서 제외했습니다.
          </p>
        )}
        <ul className={cn("border-t border-line", refreshing && "opacity-50")}>
          {data.items.map((item) => (
            <CartItemRow
              key={`${item.productId}-${item.optionId}`}
              item={item}
              onQuantityChange={(quantity) => setCartItemQuantity(item, quantity)}
              onRemove={() => removeCartItem(item)}
            />
          ))}
        </ul>
      </div>

      <section
        aria-label="결제 예정 금액"
        className={cn(
          "flex flex-col gap-4 rounded-lg border border-line p-4",
          refreshing && "opacity-50",
        )}
      >
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-sub">상품 금액</dt>
            <dd className="text-ink">{formatPrice(data.itemsAmount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sub">배송비</dt>
            <dd className="text-ink">
              {canOrder && data.shippingFee === 0 ? "무료" : formatPrice(data.shippingFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-3">
            <dt className="text-ink">합계</dt>
            <dd className="text-xl font-medium text-ink">{formatPrice(data.totalAmount)}</dd>
          </div>
        </dl>
        <p className="text-xs text-sub">최종 결제 금액은 주문서에서 다시 계산됩니다.</p>
        {notice && (
          <p role="status" className="text-sm text-sub">
            {notice}
          </p>
        )}
        <Button
          size="lg"
          fullWidth
          disabled={!canOrder || refreshing}
          // 주문서(O-01) 작업에서 /checkout 이동으로 바꿉니다.
          onClick={() => setNotice("주문 기능은 준비 중입니다.")}
        >
          주문하기
        </Button>
      </section>
    </div>
  );
}
