/**
 * 첫 화면의 층 구성. 위층부터 적습니다. 층 번호는 보이는 층만 세어 아래에서부터 1F 로 붙습니다.
 * 상품 분류 기능이 아직 없어(명세의 "그 이후") 층에 넣을 상품을 여기서 고릅니다.
 * 어느 층에도 넣지 않은 상품은 rest 를 켠 층에 노출 순서대로 모입니다. rest 층이 없으면 그 상품은 보이지 않습니다.
 * 숨김·삭제된 상품은 빠지고, 상품도 준비 중인 자리도 없는 층은 보이지 않습니다.
 * 지금 productIds 는 개발 DB의 임시 상품입니다(1~3: PC, 9001~9003: 개발 서버). 1차 품목을 등록한 뒤 바꿉니다.
 */
export type FloorPlan = {
  name: string;
  productIds: number[];
  /** 어느 층에도 넣지 않은 상품을 모으는 층이면 true. 한 층에만 켭니다. */
  rest?: boolean;
  /** 아직 판매하지 않는 상품 자리. 사진과 이름만 보이고 누를 수 없습니다. 상품을 등록하면 지웁니다. */
  comingSoon?: ComingSoonItem[];
};

export type ComingSoonItem = {
  name: string;
  image: { src: string; alt: string };
};

export const floorPlan: FloorPlan[] = [
  { name: "클리커", productIds: [1, 2, 3, 9001, 9002, 9003] },
  { name: "신상품", productIds: [], rest: true },
  {
    name: "무드등",
    productIds: [],
    comingSoon: [
      { name: "미니 하우스 무드등 모던 블랙", image: { src: "/curation/lamp-black.jpg", alt: "검은 지붕의 집 모양 무드등" } },
      { name: "미니 하우스 무드등 스카이", image: { src: "/curation/lamp-sky.jpg", alt: "하늘색 지붕의 집 모양 무드등" } },
      { name: "미니 하우스 무드등 테라코타", image: { src: "/curation/lamp-terracotta.jpg", alt: "테라코타색 지붕의 집 모양 무드등" } },
      { name: "미니 하우스 무드등 세이지", image: { src: "/curation/lamp-sage.jpg", alt: "세이지색 지붕의 집 모양 무드등" } },
    ],
  },
];
