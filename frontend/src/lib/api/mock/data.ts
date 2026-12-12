import type { ProductDetail, ShippingSetting } from "../types";

// 백엔드가 준비되기 전에 쓰는 가짜 데이터입니다. 상품명·가격·옵션은 모두 임시값입니다.

const switchOptions = (productId: number, soldOutLast = false) => [
  { id: productId * 10 + 1, name: "HMX V0-T", extraPrice: 0, soldOut: false },
  { id: productId * 10 + 2, name: "하이무 미드나잇", extraPrice: 0, soldOut: false },
  { id: productId * 10 + 3, name: "카일 박스 백축", extraPrice: 1000, soldOut: soldOutLast },
];

const images = (productId: number) => ({
  mainImages: [
    `/images/mock/product-${productId}-main-1.svg`,
    `/images/mock/product-${productId}-main-2.svg`,
  ],
  detailImages: [`/images/mock/product-${productId}-detail-1.svg`],
});

const infoNotice = (name: string) => [
  { label: "품명 및 모델명", value: name },
  { label: "재질", value: "PLA(본체), 기계식 키보드 스위치" },
  { label: "크기", value: "가로 40mm × 세로 40mm × 높이 25mm" },
  { label: "제조자(수입자)", value: "주식회사 딜리트" },
  { label: "제조국", value: "대한민국" },
  { label: "취급 시 주의사항", value: "뜨거운 곳에 두면 변형될 수 있습니다." },
  { label: "품질보증기준", value: "관련 법 및 소비자분쟁해결기준에 따름" },
  { label: "A/S 책임자와 전화번호", value: "주식회사 딜리트 02-6958-7808" },
];

export const mockProducts: ProductDetail[] = [
  {
    id: 1,
    name: "클리커 A",
    price: 19000,
    // 할인 화면을 보려고 두 상품에만 정가를 넣습니다. (P-10)
    listPrice: 24000,
    discountRate: 20,
    description: "누르면 딸깍 소리가 나는 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: true,
    ...images(1),
    options: switchOptions(1, true),
    infoNotice: infoNotice("클리커 A"),
  },
  {
    id: 2,
    name: "클리커 B",
    price: 21000,
    listPrice: null,
    discountRate: null,
    description: "손에 쏙 들어오는 둥근 모양의 클리커입니다.",
    status: "SOLD_OUT",
    madeToOrder: true,
    ...images(2),
    options: switchOptions(2),
    // 고시가 없는 상품의 화면을 보려고 비워 둡니다.
    infoNotice: [],
  },
  {
    id: 3,
    name: "클리커 C",
    price: 18000,
    listPrice: 22000,
    discountRate: 18,
    description: "열쇠고리에 달 수 있는 작은 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: false,
    ...images(3),
    options: switchOptions(3),
    infoNotice: infoNotice("클리커 C"),
  },
  {
    id: 4,
    name: "클리커 D",
    price: 22000,
    listPrice: null,
    discountRate: null,
    description: "스위치 두 개를 번갈아 누르는 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: false,
    ...images(4),
    options: switchOptions(4),
    infoNotice: infoNotice("클리커 D"),
  },
];

export const mockShippingSetting: ShippingSetting = {
  shippingFee: 2500,
  freeShippingThreshold: 50000,
};
