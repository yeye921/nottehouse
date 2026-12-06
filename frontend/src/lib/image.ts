import { env } from "./env";

/** API가 준 `/images/...` 경로를 화면에서 쓸 주소로 바꿉니다. */
export function imageUrl(path: string): string {
  // 가짜 데이터의 사진은 프론트 public 폴더에 있어서 이미지 서버 주소를 붙이지 않습니다.
  if (env.useMock) return path;
  return `${env.imageBaseUrl}${path}`;
}

/** 관리자 화면의 사진 주소. 관리자 화면은 가짜 데이터 설정과 상관없이 항상 서버의 사진을 씁니다. */
export function adminImageUrl(path: string): string {
  return `${env.imageBaseUrl}${path}`;
}
