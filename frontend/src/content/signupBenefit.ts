// 로그인 화면의 가입 혜택 띠 (CP-11). 서버는 이 띠를 알지 못합니다.
// 관리자 화면에 "가입 자동 지급" 쿠폰이 진행 중일 때만 켭니다. 쿠폰을 중지하면 여기도 끕니다.
// 띠 문구: "{lead} {benefit} 받기"
export const signupBenefit = {
  enabled: true,
  lead: "신규 회원",
  benefit: "무료배송 쿠폰",
};
