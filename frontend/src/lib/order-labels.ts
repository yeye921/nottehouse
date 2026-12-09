import type { CancelReason, Courier, CustomerOrderStatus } from "@/lib/api";

/** 고객에게 보이는 상태 이름 (docs/spec.md 9. 주문 상태) */
export const customerStatusLabel: Record<CustomerOrderStatus, string> = {
  PAID: "결제 완료",
  PREPARING: "제작·배송 준비 중",
  SHIPPED: "발송 완료",
  CANCEL_REQUESTED: "취소 처리 중",
  CANCELED: "주문 취소",
};

/** 택배사 이름 (A-07) */
export const courierLabel: Record<Courier, string> = {
  CJ_LOGISTICS: "CJ대한통운",
  EPOST: "우체국택배",
  HANJIN: "한진택배",
  LOTTE: "롯데택배",
  LOGEN: "로젠택배",
  OTHER: "기타",
};

/** 취소 사유 이름 (PAY-09). 화면에 보이는 순서대로 */
export const cancelReasonLabel: Record<CancelReason, string> = {
  CHANGED_MIND: "단순 변심",
  WRONG_OPTION: "옵션·수량을 잘못 골랐어요",
  WRONG_SHIPPING_INFO: "배송 정보를 잘못 입력했어요",
  OTHER: "기타",
};
