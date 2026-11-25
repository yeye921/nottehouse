// docs/api.md의 요청·응답 형태입니다. 형태를 바꿀 때는 문서를 먼저 고칩니다.

export type ProductStatus = "ON_SALE" | "SOLD_OUT";

export type ProductSummary = {
  id: number;
  name: string;
  price: number;
  thumbnailUrl: string;
  status: ProductStatus;
  madeToOrder: boolean;
};

export type ProductListResponse = {
  products: ProductSummary[];
};

export type ProductOption = {
  id: number;
  name: string;
  extraPrice: number;
  soldOut: boolean;
};

export type ProductDetail = {
  id: number;
  name: string;
  price: number;
  description: string;
  status: ProductStatus;
  madeToOrder: boolean;
  mainImages: string[];
  detailImages: string[];
  options: ProductOption[];
};

export type CartCheckRequestItem = {
  productId: number;
  optionId: number;
  quantity: number;
};

export type CartCheckRequest = {
  items: CartCheckRequestItem[];
};

export type CartUnavailableReason = "SOLD_OUT" | "NOT_FOUND";

export type CartCheckItem = {
  productId: number;
  optionId: number;
  quantity: number;
  productName: string;
  optionName: string;
  thumbnailUrl: string;
  unitPrice: number;
  lineAmount: number;
  madeToOrder: boolean;
  available: boolean;
  unavailableReason: CartUnavailableReason | null;
};

export type CartCheckResponse = {
  items: CartCheckItem[];
  itemsAmount: number;
  shippingFee: number;
  totalAmount: number;
};

export type ShippingSetting = {
  shippingFee: number;
  freeShippingThreshold: number;
};

export type ApiErrorBody = {
  code: string;
  message: string;
};
