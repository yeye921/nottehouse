/**
 * 첫 화면 큐레이션 슬라이드 아래의 큰 상품 카드 3개. (P-07)
 * 이름·가격·품절은 서버의 상품 정보를 쓰고, 여기에는 카드에만 보이는 사진과 소개 글만 둡니다.
 * productId 의 상품이 숨김·삭제되어 목록에 없으면 그 카드는 보이지 않습니다.
 * 지금 productId 는 개발 DB의 임시 상품입니다. 1차 품목을 등록한 뒤 바꿉니다.
 */
export type FeaturedCard = {
  productId: number;
  badge?: "NEW" | "BEST";
  /** 사진 아래 작은 영문 이름 */
  eyebrow: string;
  /** 무엇을 하는 물건인지 설명하는 두 줄. 줄을 나누려면 \n 을 넣습니다. */
  title: string;
  image: {
    src: string;
    alt: string;
    /** 사진이 잘릴 때 남길 위치 (CSS object-position) */
    position?: string;
  };
};

export const featuredSection = {
  title: "딸깍, 작은 디저트",
  description: "누를 때마다 딸깍 소리가 나는 클리커",
};

export const featuredCards: FeaturedCard[] = [
  {
    productId: 1,
    badge: "NEW",
    eyebrow: "Bungeoppang Clicker",
    title: "누를 때마다 딸깍,\n붕어빵 틀 클리커",
    image: {
      src: "/curation/bungeoppang-clicker.jpg",
      alt: "검은 붕어빵 틀 위에 붕어빵 두 개가 올라간 클리커",
      position: "28% 50%",
    },
  },
  {
    productId: 3,
    badge: "BEST",
    eyebrow: "Bath Bear Clicker",
    title: "머리를 누르면 물속으로 쏙,\n욕조 곰 클리커",
    image: {
      src: "/curation/bath-bear-clicker.jpg",
      alt: "나무 욕조에 들어가 머리에 귤을 올린 곰 클리커",
      position: "30% 50%",
    },
  },
  {
    productId: 4,
    eyebrow: "Latte Bear Clicker",
    title: "라떼 위에 떠 있는 곰,\n라떼곰 클리커",
    image: {
      src: "/curation/latte-bear-clicker.jpg",
      alt: "라떼가 담긴 흰 컵 위에 곰 얼굴이 떠 있는 클리커",
      position: "30% 50%",
    },
  },
];
