import type { AdminProductStatus } from "@/lib/api";

/** 판매 상태 이름 (A-02) */
export const statusLabel: Record<AdminProductStatus, string> = {
  ON_SALE: "판매 중",
  SOLD_OUT: "품절",
  HIDDEN: "숨김",
};
