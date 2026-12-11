/**
 * 첫 화면의 층 구성. 위층부터 적습니다. 층 번호는 상품이 있는 층만 세어 아래에서부터 1F 로 붙습니다.
 * 상품 분류 기능이 아직 없어(명세의 "그 이후") 층에 넣을 상품을 여기서 고릅니다.
 * 어느 층에도 넣지 않은 상품은 맨 아래 restFloorName 층에 노출 순서대로 모입니다.
 * 숨김·삭제된 상품은 빠지고, 상품이 하나도 없는 층은 보이지 않습니다.
 * 지금 productIds 는 개발 DB의 임시 상품입니다. 1차 품목을 등록한 뒤 바꿉니다.
 */
export type FloorPlan = {
  name: string;
  productIds: number[];
};

export const floorPlan: FloorPlan[] = [
  { name: "무드등", productIds: [] },
  { name: "클리커", productIds: [1, 2, 3, 4] },
];

export const restFloorName = "신상품";
