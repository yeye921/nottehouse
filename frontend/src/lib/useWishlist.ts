"use client";

import { useSyncExternalStore } from "react";
import { addWishlist, ApiError, getWishlist, removeWishlist } from "@/lib/api";
import { onAuthChange } from "@/lib/authEvents";

// 상품 카드마다 찜 여부를 묻지 않도록 찜한 상품 번호를 한 번 받아 나눠 씁니다. (M-14)
// 확인 중이면 undefined, 로그인하지 않았으면 null 입니다.
let ids: ReadonlySet<number> | null | undefined;
let stopAuthListener: (() => void) | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function load() {
  getWishlist()
    .then(({ products }) => {
      ids = new Set(products.map((product) => product.id));
    })
    .catch(() => {
      ids = null;
    })
    .finally(emit);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    load();
    stopAuthListener = onAuthChange(load);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopAuthListener?.();
      stopAuthListener = null;
      ids = undefined;
    }
  };
}

export function useWishlistIds(): ReadonlySet<number> | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => ids,
    () => undefined,
  );
}

function set(productId: number, wished: boolean) {
  const next = new Set(ids ?? []);
  if (wished) next.add(productId);
  else next.delete(productId);
  ids = next;
  emit();
}

/**
 * 찜을 켜고 끕니다. 화면은 먼저 바꾸고, 서버가 거절하면 되돌린 뒤 오류를 던집니다.
 * 로그인이 풀렸으면 비회원 상태로 바꿉니다.
 */
export async function toggleWishlist(
  productId: number,
  wished: boolean,
): Promise<void> {
  set(productId, wished);
  try {
    await (wished ? addWishlist(productId) : removeWishlist(productId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "LOGIN_REQUIRED") {
      ids = null;
      emit();
    } else {
      set(productId, !wished);
    }
    throw error;
  }
}
