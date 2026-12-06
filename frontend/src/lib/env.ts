/** 환경 변수는 이 파일에서만 읽습니다. */
export const env = {
  /**
   * Next 서버가 백엔드를 직접 부를 때의 주소(상품 목록·상세). 브라우저는 같은 주소의 /api 를 부르므로 쓰지 않습니다.
   * 실행할 때 읽는 값이라, 같은 이미지를 개발·운영 서버에서 함께 씁니다.
   */
  serverApiBaseUrl: process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8080",
  /** 이미지 주소 앞에 붙일 주소. 비우면(기본) 화면과 같은 주소의 /images/... 입니다. */
  imageBaseUrl: process.env.NEXT_PUBLIC_IMAGE_BASE_URL ?? "",
  /** 토스페이먼츠 결제위젯 클라이언트 키. 브라우저에 공개되는 값입니다. 시크릿 키는 여기에 넣지 않습니다. */
  tossClientKey: process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "",
  /** true면 서버를 부르지 않고 가짜 데이터를 씁니다. */
  useMock: process.env.NEXT_PUBLIC_USE_MOCK === "true",
};
