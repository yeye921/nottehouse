/**
 * 사이트 이름, 로고, 사업자 정보. 확정되면 이 파일만 고칩니다.
 * 상호·대표자·주소는 사업자등록증과 똑같이 적어야 합니다. (spec 12)
 */
export const site = {
  /** 한글 이름. 탭 제목(화면 이름 | 노뜨룸), 링크 미리보기, 화면 읽기 프로그램에 씁니다. */
  brandName: "노뜨룸",
  logoText: "notteroom",
  /** 첫 화면 탭 제목. 검색 결과 제목으로도 쓰입니다. */
  homeTitle: "노뜨룸 | 일상 속 기분전환 소품샵",
  description: "3D 프린터 생활소품 브랜드 notteroom",
  business: {
    companyName: "주식회사 딜리트",
    representative: "정민우",
    address: "경기도 과천시 과천대로7길 65, 과천상상자이타워 b-815호 (갈현동)",
    phone: "02-6958-7808",
    email: "(이메일 확정 전)",
    registrationNumber: "137-87-02655",
    mailOrderNumber: "제2026-경기과천-0280호",
    hostingProvider: "주식회사 딜리트",
    /** 공정위 사업자 정보 공개 페이지. 사업자등록번호를 하이픈 없이 붙입니다. */
    businessInfoUrl: "https://www.ftc.go.kr/bizCommPop.do?wrkr_no=1378702655",
    /**
     * 구매안전서비스(에스크로) 가입 확인 주소. 토스 계약 후 받아 넣습니다.
     * 비어 있으면 푸터에 표시하지 않습니다.
     */
    escrowUrl: "",
  },
  /** 발송 후 반품·교환을 받을 문의 채널. 정해지면 이 값만 고칩니다. (PAY-09) */
  returnInquiry: "고객센터(02-6958-7808)",
  policyLinks: [
    { href: "/terms", label: "이용약관" },
    { href: "/privacy", label: "개인정보처리방침" },
    { href: "/policy", label: "배송·교환·반품 안내" },
  ],
} as const;
