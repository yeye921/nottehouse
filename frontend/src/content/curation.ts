/**
 * 첫 화면 위쪽 슬라이드에 보여줄 큐레이션. 순서대로 넘어갑니다.
 * 지금은 무드등 한 장으로 고정했습니다. 한 장이면 화살표·점·자동 넘김이 나오지 않습니다.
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
];
