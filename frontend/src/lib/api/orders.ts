import { env } from "@/lib/env";
import { request } from "./client";
import { mockCreateOrder } from "./mock/orders";
import type { CreateOrderRequest, CreateOrderResponse } from "./types";

/** "결제 대기" 주문 생성. 금액은 서버가 계산해 돌려줍니다. (O-09, PAY-04) */
export function createOrder(body: CreateOrderRequest): Promise<CreateOrderResponse> {
  if (env.useMock) return mockCreateOrder(body);
  return request<CreateOrderResponse>("/api/orders", { method: "POST", body });
}
