/** 원 단위 정수를 `19,000원` 형태로 바꿉니다. */
export function formatPrice(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

const dateTimeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** ISO 8601 시각을 한국 시간 `2026. 12. 11. 14:29` 형태로 바꿉니다. */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** 한국 날짜 `2026-12-25`를 `2026. 12. 25.` 형태로 바꿉니다. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${year}. ${month}. ${day}.`;
}
