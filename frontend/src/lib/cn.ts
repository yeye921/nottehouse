/** 조건에 따라 클래스 이름을 이어 붙입니다. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
