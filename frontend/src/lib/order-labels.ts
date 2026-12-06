import type { CancelReason, Courier } from "@/lib/api";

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
