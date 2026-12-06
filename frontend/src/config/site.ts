/**
 * 사이트 이름, 로고, 사업자 정보. 확정되면 이 파일만 고칩니다.
 * 상호·대표자·주소는 사업자등록증과 똑같이 적어야 합니다. (spec 12)
 */
export const site = {
  brandName: "notteroom",
  logoText: "notteroom",
  description: "3D 프린터 생활소품 브랜드 notteroom",
  business: {
    companyName: "(상호 확정 전)",
    representative: "(대표자 확정 전)",
    address: "(사업장 주소 확정 전)",
    phone: "(유선번호 확정 전)",
    email: "(이메일 확정 전)",
    registrationNumber: "(사업자등록번호 확정 전)",
    mailOrderNumber: "(통신판매업 신고번호 확정 전)",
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
