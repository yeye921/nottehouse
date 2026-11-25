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

export const mockProducts: ProductDetail[] = [
  {
    id: 1,
    name: "클리커 A",
    price: 19000,
    description: "누르면 딸깍 소리가 나는 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: true,
    ...images(1),
    options: switchOptions(1, true),
  },
  {
    id: 2,
    name: "클리커 B",
    price: 21000,
    description: "손에 쏙 들어오는 둥근 모양의 클리커입니다.",
    status: "SOLD_OUT",
    madeToOrder: true,
    ...images(2),
    options: switchOptions(2),
  },
  {
    id: 3,
    name: "클리커 C",
    price: 18000,
    description: "열쇠고리에 달 수 있는 작은 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: false,
    ...images(3),
    options: switchOptions(3),
  },
  {
    id: 4,
    name: "클리커 D",
    price: 22000,
    description: "스위치 두 개를 번갈아 누르는 클리커입니다.",
    status: "ON_SALE",
    madeToOrder: false,
    ...images(4),
    options: switchOptions(4),
  },
];

export const mockShippingSetting: ShippingSetting = {
  shippingFee: 3000,
  freeShippingThreshold: 50000,
};
