"use client";

import { useSyncExternalStore } from "react";
import { removeCartItem, type CartItem } from "@/lib/cart/store";

// 주문서를 오가는 동안만 필요한 값을 브라우저 탭 저장소에 둡니다.
// 장바구니와 마찬가지로 상품 ID, 옵션 ID, 수량만 저장하고 가격은 저장하지 않습니다.

export type CheckoutSource = "cart" | "buynow";

export type PendingOrder = {
  orderNumber: string;
  source: CheckoutSource;
  items: CartItem[];
};

const BUY_NOW_KEY = "nottehouse.buyNow";
const PENDING_ORDER_KEY = "nottehouse.pendingOrder";

function read(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 바로 구매와 결제 후 장바구니 정리가 동작하지 않습니다.
  }
}

function isCartItem(value: unknown): value is CartItem {
  const item = value as Partial<CartItem> | null;
  return (
    typeof item === "object" &&
    item !== null &&
    Number.isInteger(item.productId) &&
    Number.isInteger(item.optionId) &&
    Number.isInteger(item.quantity)
  );
}

let buyNowRaw: string | null | undefined;
let buyNowCache: CartItem | null = null;

function getBuyNowSnapshot(): CartItem | null {
  const raw = read(BUY_NOW_KEY);
  // 같은 내용이면 같은 객체를 돌려줘야 화면이 반복해서 다시 그려지지 않습니다.
  if (raw !== buyNowRaw) {
    buyNowRaw = raw;
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      buyNowCache = isCartItem(parsed) ? parsed : null;
    } catch {
      buyNowCache = null;
    }
  }
  return buyNowCache;
}

const subscribeNothing = () => () => {};
const getServerSnapshot = () => undefined;

/** 바로 구매로 고른 상품. 브라우저에서 읽기 전에는 undefined, 없으면 null (O-01) */
export function useBuyNowItem(): CartItem | null | undefined {
  return useSyncExternalStore<CartItem | null | undefined>(
    subscribeNothing,
    getBuyNowSnapshot,
    getServerSnapshot,
  );
}

export function setBuyNowItem(item: CartItem) {
  write(BUY_NOW_KEY, JSON.stringify(item));
}

/** 결제창으로 넘어가기 전에, 어떤 주문을 결제 중인지 적어 둡니다. */
export function savePendingOrder(order: PendingOrder) {
  write(PENDING_ORDER_KEY, JSON.stringify(order));
}

function readPendingOrder(): PendingOrder | null {
  try {
    const raw = read(PENDING_ORDER_KEY);
    return raw ? (JSON.parse(raw) as PendingOrder) : null;
  } catch {
    return null;
  }
}

/** 결제가 끝난 주문의 상품을 장바구니(또는 바로 구매)에서 비웁니다. */
export function finishPendingOrder(orderNumber: string) {
  const pending = readPendingOrder();
  if (!pending || pending.orderNumber !== orderNumber) return;
  if (pending.source === "cart") pending.items.forEach((item) => removeCartItem(item));
  else write(BUY_NOW_KEY, null);
  write(PENDING_ORDER_KEY, null);
}

/** 결제에 실패했을 때 돌아갈 주문서 주소 */
export function checkoutReturnPath(): string {
  return readPendingOrder()?.source === "buynow" ? "/checkout?from=buynow" : "/checkout";
}
