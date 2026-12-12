import type { Category } from "../types";

// 가짜 카테고리와 상품 연결입니다. 백엔드 개발용 데이터(R__dev_products.sql)와 같게 둡니다.
export const mockCategories: Category[] = [
  { id: 1, name: "클리커" },
  { id: 2, name: "무드등" },
];

/** 상품 번호 → 카테고리 번호 */
export const mockProductCategories: Record<number, number[]> = {
  1: [1],
  2: [1],
  3: [1],
  4: [1],
};
