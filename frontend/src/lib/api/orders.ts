import { env } from "@/lib/env";
import { request } from "./client";
import { mockCreateOrder, mockLookupOrder, mockRequestCancel } from "./mock/orders";
import type {
  CancelReason,
  CreateOrderRequest,
  CreateOrderResponse,
  OrderLookupRequest,
  OrderLookupResponse,
} from "./types";

/** "결제 대기" 주문 생성. 금액은 서버가 계산해 돌려줍니다. (O-09, PAY-04) */
export function createOrder(body: CreateOrderRequest): Promise<CreateOrderResponse> {
  if (env.useMock) return mockCreateOrder(body);
  return request<CreateOrderResponse>("/api/orders", { method: "POST", body });
}

/** 비회원 주문 조회. 주문번호와 주문자 휴대폰 번호가 맞아야 합니다. (O-11) */
export function lookupOrder(body: OrderLookupRequest): Promise<OrderLookupResponse> {
  if (env.useMock) return mockLookupOrder(body);
  return request<OrderLookupResponse>("/api/orders/lookup", { method: "POST", body });
}

/**
 * 취소 신청. 관리자가 환불한 뒤 승인하면 주문 취소가 됩니다. (PAY-09)
 * reasonDetail 은 사유가 "기타"일 때만 보냅니다.
 */
export function requestCancel(
  orderNumber: string,
  phone: string,
  reason: CancelReason,
  reasonDetail?: string,
): Promise<OrderLookupResponse> {
  if (env.useMock) return mockRequestCancel(orderNumber, phone, reason, reasonDetail);
  return request<OrderLookupResponse>(`/api/orders/${encodeURIComponent(orderNumber)}/cancel-request`, {
    method: "POST",
    body: { phone, reason, reasonDetail: reason === "OTHER" ? reasonDetail : undefined },
  });
}
