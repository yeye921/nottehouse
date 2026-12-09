import type { CustomerOrderStatus } from "@/lib/api";

/** 상태 글씨 색. 진행 중인 주문만 포인트 색으로 눈에 띄게 합니다. */
export const orderStatusTone: Record<CustomerOrderStatus, string> = {
  PAID: "text-point-strong",
  PREPARING: "text-point-strong",
  SHIPPED: "text-ink",
  CANCEL_REQUESTED: "text-sub",
  CANCELED: "text-sub",
};
