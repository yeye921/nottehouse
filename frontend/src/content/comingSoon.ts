/**
 * 첫 화면 층에 넣을 "오픈 예정" 자리. 아직 판매하지 않는 상품을 사진과 이름만 보여 주며, 누를 수 없습니다. (P-01)
 * 층은 관리자가 만든 카테고리(P-11)로 나뉘므로, 카테고리 이름으로 붙입니다. 그 이름의 카테고리가 없으면 보이지 않습니다.
 * 상품을 등록하면 여기서 지웁니다.
 */
export type ComingSoonItem = {
  name: string;
  image: { src: string; alt: string };
};

export const comingSoon: Record<string, ComingSoonItem[]> = {
  무드등: [
    { name: "미니 하우스 무드등 모던 블랙", image: { src: "/curation/lamp-black.jpg", alt: "검은 지붕의 집 모양 무드등" } },
    { name: "미니 하우스 무드등 스카이", image: { src: "/curation/lamp-sky.jpg", alt: "하늘색 지붕의 집 모양 무드등" } },
    { name: "미니 하우스 무드등 테라코타", image: { src: "/curation/lamp-terracotta.jpg", alt: "테라코타색 지붕의 집 모양 무드등" } },
    { name: "미니 하우스 무드등 세이지", image: { src: "/curation/lamp-sage.jpg", alt: "세이지색 지붕의 집 모양 무드등" } },
  ],
};
