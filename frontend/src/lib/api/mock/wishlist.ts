import { ApiError } from "../client";
import type { ProductListResponse } from "../types";
import { mockSessionKey } from "./auth";
import { mockGetProducts } from "./handlers";

// 찜을 흉내 냅니다. (docs/api.md 찜 목록·찜하기·찜 해제) 회원마다 최근 찜한 순서의 상품 번호를 저장합니다.
const MAX_ITEMS = 100;

function key() {
  return `nottehouse.mock.wishlist.${mockSessionKey()}`;
}

function load(storageKey: string): number[] {
  try {
    return JSON.parse(
      window.localStorage.getItem(storageKey) ?? "[]",
    ) as number[];
  } catch {
    return [];
  }
}

export async function mockGetWishlist(): Promise<ProductListResponse> {
  const ids = load(key());
  const { products } = await mockGetProducts();
  return {
    products: ids.flatMap((id) =>
      products.filter((product) => product.id === id),
    ),
  };
}

export async function mockAddWishlist(productId: number): Promise<void> {
  const storageKey = key();
  const ids = load(storageKey);
  const { products } = await mockGetProducts();
  if (!products.some((product) => product.id === productId)) {
    throw new ApiError(404, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
  if (ids.includes(productId)) return;
  if (ids.length >= MAX_ITEMS)
    throw new ApiError(409, "WISHLIST_FULL", "찜은 100개까지 할 수 있습니다.");
  window.localStorage.setItem(storageKey, JSON.stringify([productId, ...ids]));
}

export async function mockRemoveWishlist(productId: number): Promise<void> {
  const storageKey = key();
  window.localStorage.setItem(
    storageKey,
    JSON.stringify(load(storageKey).filter((id) => id !== productId)),
  );
}
