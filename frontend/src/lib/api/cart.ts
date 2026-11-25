import { env } from "@/lib/env";
import { request } from "./client";
import { mockCheckCart } from "./mock/handlers";
import type { CartCheckRequest, CartCheckResponse } from "./types";

/** 장바구니 항목의 현재 가격·품절 확인 (C-04, C-05) */
export function checkCart(body: CartCheckRequest): Promise<CartCheckResponse> {
  if (env.useMock) return mockCheckCart(body);
  return request<CartCheckResponse>("/api/cart/check", { method: "POST", body });
}
