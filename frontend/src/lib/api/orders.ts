import { env } from "@/lib/env";
import { request } from "./client";
import {
  mockCreateOrder,
  mockGetMyOrder,
  mockGetMyOrders,
  mockLookupOrder,
  mockRequestCancel,
} from "./mock/orders";
import type {
  CancelReason,
  CreateOrderRequest,
  CreateOrderResponse,
  MemberOrderListResponse,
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

/** 로그인한 회원의 주문 목록. 결제가 끝난 주문만 최근 주문부터 옵니다. (M-12) */
export function getMyOrders(): Promise<MemberOrderListResponse> {
  if (env.useMock) return mockGetMyOrders();
  return request<MemberOrderListResponse>("/api/orders");
}

/** 로그인한 회원의 주문 상세. 휴대폰 번호 없이 봅니다. (O-11) */
export function getMyOrder(orderNumber: string): Promise<OrderLookupResponse> {
  if (env.useMock) return mockGetMyOrder(orderNumber);
  return request<OrderLookupResponse>(`/api/orders/${encodeURIComponent(orderNumber)}`);
}

/**
 * 취소 신청. 관리자가 환불한 뒤 승인하면 주문 취소가 됩니다. (PAY-09)
 * 로그인한 회원이 자기 주문을 취소할 때는 phone 을 비워도 됩니다.
 * reasonDetail 은 사유가 "기타"일 때만 보냅니다.
 */
export function requestCancel(
  orderNumber: string,
  phone: string | undefined,
  reason: CancelReason,
  reasonDetail?: string,
): Promise<OrderLookupResponse> {
  if (env.useMock) return mockRequestCancel(orderNumber, phone, reason, reasonDetail);
  return request<OrderLookupResponse>(`/api/orders/${encodeURIComponent(orderNumber)}/cancel-request`, {
    method: "POST",
    body: { phone, reason, reasonDetail: reason === "OTHER" ? reasonDetail : undefined },
  });
}
