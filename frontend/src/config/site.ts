/**
 * 사이트 이름, 로고, 사업자 정보. 확정되면 이 파일만 고칩니다.
 * 상호·대표자·주소는 사업자등록증과 똑같이 적어야 합니다. (spec 12)
 */
export const site = {
  brandName: "notteroom",
  logoText: "notteroom",
  description: "3D 프린터 생활소품 브랜드 notteroom",
  business: {
    companyName: "주식회사 딜리트",
    representative: "정민우",
    address: "경기도 과천시 과천대로7길 65, 비동 8층 815호 (갈현동, 과천상상자이타워)",
    phone: "02-6958-7808",
    email: "(이메일 확정 전)",
    registrationNumber: "137-87-02655",
    mailOrderNumber: "제2026-경기과천-0280호",
    hostingProvider: "(호스팅 제공자 확정 전)",
  },
  /** 발송 후 반품·교환을 받을 문의 채널. 정해지면 이 값만 고칩니다. (PAY-09) */
  returnInquiry: "(문의 채널 확정 전)",
  policyLinks: [
    { href: "/terms", label: "이용약관" },
    { href: "/privacy", label: "개인정보처리방침" },
    { href: "/policy", label: "배송·교환·반품 안내" },
  ],
} as const;
