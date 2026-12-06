import type { AdminListedOrderStatus, AdminOrderStatus, Courier } from "@/lib/api";

/** 주문 상태 이름 (docs/spec.md 9. 주문 상태) */
export const orderStatusLabel: Record<AdminOrderStatus, string> = {
  PENDING: "결제 대기",
  CONFIRMING: "결제 확인 중",
  PAID: "결제 완료",
  PREPARING: "제작·배송 준비 중",
  SHIPPED: "발송 완료",
  CANCEL_REQUESTED: "취소 요청",
  CANCELED: "주문 취소",
  FAILED: "결제 실패",
};

/** 목록 탭 순서 */
export const listedStatuses: AdminListedOrderStatus[] = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "CANCEL_REQUESTED",
  "CANCELED",
  "CONFIRMING",
];

export const courierLabel: Record<Courier, string> = {
  CJ_LOGISTICS: "CJ대한통운",
  EPOST: "우체국택배",
  HANJIN: "한진택배",
  LOTTE: "롯데택배",
  LOGEN: "로젠택배",
  OTHER: "기타",
};
