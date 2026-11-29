/** 환경 변수는 이 파일에서만 읽습니다. */
export const env = {
  /** 백엔드 주소. 뒤에 /api/... 를 붙여 호출합니다. */
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  /** 이미지 서버 주소. /images/... 경로 앞에 붙입니다. */
  imageBaseUrl: process.env.NEXT_PUBLIC_IMAGE_BASE_URL ?? "",
  /** true면 서버를 부르지 않고 가짜 데이터를 씁니다. */
  /** 토스페이먼츠 결제위젯 클라이언트 키. 브라우저에 공개되는 값입니다. 시크릿 키는 여기에 넣지 않습니다. */
  tossClientKey: process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "",
  useMock: process.env.NEXT_PUBLIC_USE_MOCK === "true",
};
