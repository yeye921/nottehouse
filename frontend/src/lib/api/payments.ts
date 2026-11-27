import { env } from "@/lib/env";
import { request } from "./client";
import { mockConfirmPayment } from "./mock/orders";
import type { ConfirmPaymentRequest, ConfirmPaymentResponse } from "./types";

/** 결제 승인. 토스가 성공 페이지로 넘겨준 세 값을 그대로 보냅니다. (PAY-02) */
export function confirmPayment(body: ConfirmPaymentRequest): Promise<ConfirmPaymentResponse> {
  if (env.useMock) return mockConfirmPayment(body);
  return request<ConfirmPaymentResponse>("/api/payments/confirm", { method: "POST", body });
}
