/**
 * 첫 화면 위쪽 슬라이드에 보여줄 큐레이션. 순서대로 넘어갑니다.
 * 사진은 public/curation/ 에 넣습니다. /images/ 아래는 서버에서 백엔드로 넘어가므로 쓰지 않습니다.
 * href 는 상품을 등록한 뒤 해당 상품 주소(/products/번호)로 바꿉니다.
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
    eyebrow: "WINTER 2026",
    title: "책상 위에\n작은 불을 켜 두세요",
    description: "손바닥만 한 집 모양 무드등.\n퇴근 후 방 한쪽을 따뜻하게 밝혀 줍니다.",
    linkLabel: "무드등 보러 가기",
    href: "/#products",
    image: {
      src: "/curation/mood-lamp.jpg",
      alt: "어두운 책상 위에 불을 켠 집 모양 무드등",
      position: "50% 62%",
    },
  },
  {
    eyebrow: "CLICKER",
    title: "붕어빵을\n꾹 눌러 보세요",
    description: "붕어빵 틀 모양 클리커.\n누를 때마다 딸깍 소리가 납니다.",
    linkLabel: "붕어빵 클리커 보러 가기",
    href: "/#products",
    image: {
      src: "/curation/bungeoppang-clicker.jpg",
      alt: "검은 붕어빵 틀 위에 붕어빵 두 개가 올라간 클리커",
      position: "28% 50%",
    },
  },
  {
    eyebrow: "CLICKER",
    title: "곰 머리를\n꾹 눌러 보세요",
    description: "나무 욕조에 들어간 곰 클리커.\n누르면 물속으로 쏙 들어갔다 올라옵니다.",
    linkLabel: "욕조 곰 클리커 보러 가기",
    href: "/#products",
    image: {
      src: "/curation/bath-bear-clicker.jpg",
      alt: "나무 욕조에 들어가 머리에 귤을 올린 곰 클리커",
      position: "30% 50%",
    },
  },
];
