"use client";

import { useSyncExternalStore } from "react";

// 장바구니는 브라우저 저장소에 상품 ID, 옵션 ID, 수량만 둡니다. (C-01)
// 가격은 저장하지 않고 서버에서 다시 받습니다.

export type CartItem = {
  productId: number;
  optionId: number;
  quantity: number;
};

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

const STORAGE_KEY = "nottehouse.cart";
const EMPTY: CartItem[] = [];

let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.trunc(quantity)));
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function load(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    // 저장된 값이 손상되었거나 예전 형태여도 화면이 깨지지 않게 걸러냅니다.
    return parsed
      .filter(
        (item): item is CartItem =>
          isPositiveInteger(item?.productId) &&
          isPositiveInteger(item?.optionId) &&
          typeof item?.quantity === "number" &&
          Number.isFinite(item.quantity),
      )
      .map((item) => ({
        productId: item.productId,
        optionId: item.optionId,
        quantity: clampQuantity(item.quantity),
      }));
  } catch {
    return EMPTY;
  }
}

function save(items: CartItem[]) {
  cache = items;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 이 화면에서만 유지됩니다.
  }
  listeners.forEach((listener) => listener());
}

function getSnapshot(): CartItem[] {
  if (cache === null) cache = load();
  return cache;
}

function getServerSnapshot(): CartItem[] | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭에서 장바구니가 바뀌면 따라갑니다.
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    cache = load();
    listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

const isSame = (a: CartItem, b: Pick<CartItem, "productId" | "optionId">) =>
  a.productId === b.productId && a.optionId === b.optionId;

/** 담긴 항목 목록. 브라우저에서 읽기 전(서버 렌더링 중)에는 null */
export function useCartItems(): CartItem[] | null {
  return useSyncExternalStore<CartItem[] | null>(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * 장바구니에 담습니다. 같은 상품·같은 옵션은 수량을 합칩니다. (C-02)
 * 합친 수량이 최대치를 넘어 잘렸으면 capped가 true입니다.
 */
export function addCartItem(item: CartItem): { capped: boolean } {
  const items = getSnapshot();
  const existing = items.find((candidate) => isSame(candidate, item));
  const wanted = (existing?.quantity ?? 0) + item.quantity;
  const quantity = clampQuantity(wanted);

  save(
    existing
      ? items.map((candidate) => (isSame(candidate, item) ? { ...candidate, quantity } : candidate))
      : [...items, { ...item, quantity }],
  );
  return { capped: wanted > MAX_QUANTITY };
}

/** 수량을 바꿉니다. 1~10 범위로 맞춥니다. (C-03) */
export function setCartItemQuantity(
  target: Pick<CartItem, "productId" | "optionId">,
  quantity: number,
) {
  save(
    getSnapshot().map((item) =>
      isSame(item, target) ? { ...item, quantity: clampQuantity(quantity) } : item,
    ),
  );
}

/** 항목 하나를 지웁니다. (C-03) */
export function removeCartItem(target: Pick<CartItem, "productId" | "optionId">) {
  save(getSnapshot().filter((item) => !isSame(item, target)));
}

/** 장바구니를 비웁니다. 주문 완료 후에 씁니다. */
export function clearCart() {
  save(EMPTY);
}
