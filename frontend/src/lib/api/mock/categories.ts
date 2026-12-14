import type { Category } from "../types";

// 가짜 카테고리와 상품 연결입니다. 키링(5~8번)은 층이 셋일 때의 화면을 보려고 가짜 데이터에만 둡니다.
export const mockCategories: Category[] = [
  { id: 1, name: "클리커" },
  { id: 2, name: "키링" },
  { id: 3, name: "무드등" },
];

/** 상품 번호 → 카테고리 번호 */
export const mockProductCategories: Record<number, number[]> = {
  1: [1],
  2: [1],
  3: [1],
  4: [1],
  5: [2],
  6: [2],
  7: [2],
  8: [2],
};
