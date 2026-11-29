// 카카오(다음) 우편번호 서비스 (O-03). 주소 검색 버튼을 처음 누를 때 스크립트를 불러옵니다.

const SCRIPT_URL = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

type PostcodeData = {
  zonecode: string;
  roadAddress: string;
  jibunAddress: string;
  /** 고객이 고른 주소 종류. R은 도로명, J는 지번 */
  userSelectedType: "R" | "J";
};

declare global {
  interface Window {
    daum?: {
      Postcode: new (options: { oncomplete: (data: PostcodeData) => void }) => { open: () => void };
    };
  }
}

export type PostcodeResult = {
  postalCode: string;
  address: string;
};

let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.daum?.Postcode) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // 다음에 다시 누르면 새로 불러올 수 있게 비웁니다.
      loading = null;
      script.remove();
      reject(new Error("postcode script failed"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** 주소 검색 창을 엽니다. 스크립트를 불러오지 못하면 오류를 던집니다. */
export async function openPostcodeSearch(onSelect: (result: PostcodeResult) => void) {
  await loadScript();
  if (!window.daum?.Postcode) throw new Error("postcode unavailable");
  new window.daum.Postcode({
    oncomplete: (data) =>
      onSelect({
        postalCode: data.zonecode,
        address:
          data.userSelectedType === "J" && data.jibunAddress
            ? data.jibunAddress
            : data.roadAddress || data.jibunAddress,
      }),
  }).open();
}
