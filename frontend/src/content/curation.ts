/**
 * 첫 화면 지붕 바로 아래(다락)에 보여줄 큐레이션. 순서대로 넘어갑니다.
 * 한 장이면 진행 막대와 자동 넘김이 나오지 않습니다.
 * 사진은 public/curation/ 에 넣습니다. /images/ 아래는 서버에서 백엔드로 넘어가므로 쓰지 않습니다.
 * 문구는 상품 분류, 이름, 색처럼 사실만 짧게 씁니다.
 * href 는 상품 주소(/products/번호)입니다. 지금은 예시 상품(9001~9007, backend db/sample)을 가리키므로 그 상품을 지우면 함께 고칩니다.
 */
export type CurationSlide = {
  eyebrow: string;
  /** 줄을 나누려면 \n 을 넣습니다. */
  title: string;
  description: string;
  linkLabel: string;
  href: string;
  image: {
    src: string;
    alt: string;
    /** 넓은 화면에서 사진이 잘릴 때 남길 위치 (CSS object-position) */
    position?: string;
  };
};

export const curationSlides: CurationSlide[] = [
  {
    eyebrow: "무드등",
    title: "미니 하우스 무드등",
    description: "모던 블랙 · 스카이 · 테라코타 · 세이지",
    linkLabel: "상품 보기",
    href: "/products/9004",
    image: {
      src: "/curation/mood-lamp.jpg",
      alt: "어두운 책상 위에 불을 켠 집 모양 무드등",
      position: "50% 62%",
    },
  },
  {
    eyebrow: "클리커",
    title: "붕어빵 클리커",
    description: "붕어빵 두 개를 하나씩 누르는 클리커",
    linkLabel: "상품 보기",
    href: "/products/9001",
    image: { src: "/curation/bungeoppang-photo.jpg", alt: "붕어빵 모양 클리커" },
  },
  {
    eyebrow: "클리커",
    title: "얼음 클리커",
    description: "얼음 여섯 조각을 하나씩 누르는 클리커",
    linkLabel: "상품 보기",
    href: "/products/9002",
    image: { src: "/curation/ice-photo.jpg", alt: "얼음 모양 클리커" },
  },
  {
    eyebrow: "클리커",
    title: "라떼곰 클리커",
    description: "라떼 위에 곰 얼굴이 떠 있는 클리커",
    linkLabel: "상품 보기",
    href: "/products/9003",
    image: { src: "/curation/latte-bear-photo.jpg", alt: "라떼 잔 모양 클리커" },
  },
];
