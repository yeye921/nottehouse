import { env } from "@/lib/env";
import { request } from "./client";
import {
  mockAddWishlist,
  mockGetWishlist,
  mockRemoveWishlist,
} from "./mock/wishlist";
import type { ProductListResponse } from "./types";

/** 내 찜 목록. 최근 찜한 순이고, 로그인하지 않았으면 401 LOGIN_REQUIRED 로 실패합니다. (M-14) */
export function getWishlist(): Promise<ProductListResponse> {
  if (env.useMock) return mockGetWishlist();
  return request<ProductListResponse>("/api/wishlist");
}

/** 찜하기. 이미 찜한 상품이어도 성공합니다. 100개가 넘으면 409 WISHLIST_FULL (M-14) */
export function addWishlist(productId: number): Promise<void> {
  if (env.useMock) return mockAddWishlist(productId);
  return request<void>(`/api/wishlist/${productId}`, { method: "PUT" });
}

/** 찜 해제. 찜하지 않은 상품이어도 성공합니다. (M-14) */
export function removeWishlist(productId: number): Promise<void> {
  if (env.useMock) return mockRemoveWishlist(productId);
  return request<void>(`/api/wishlist/${productId}`, { method: "DELETE" });
}
