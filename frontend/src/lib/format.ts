/** 원 단위 정수를 `19,000원` 형태로 바꿉니다. */
export function formatPrice(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}
