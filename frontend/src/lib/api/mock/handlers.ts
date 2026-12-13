import { ApiError } from "../client";
import type {
  CartCheckItem,
  CartCheckRequest,
  CartCheckResponse,
  CategoryListResponse,
  ProductDetail,
  ProductListResponse,
  ProductQuery,
  Popup,
  ShippingSetting,
} from "../types";
import { mockCategories, mockProductCategories } from "./categories";
import { mockProducts, mockShippingSetting } from "./data";

// 실제 서버와 같은 응답 형태·오류 코드를 흉내 냅니다. (docs/api.md)

export async function mockGetProducts(query: ProductQuery = {}): Promise<ProductListResponse> {
  const keyword = query.q?.trim().toLowerCase() ?? "";
  if (keyword.length > 50) {
    throw new ApiError(400, "INVALID_REQUEST", "검색어는 50자까지 입력할 수 있습니다.");
  }
  const categoryIdsOf = (id: number) => mockProductCategories[id] ?? [];
  return {
    products: mockProducts
      .filter((product) => query.category === undefined || categoryIdsOf(product.id).includes(query.category))
      .filter((product) => !keyword || product.name.toLowerCase().includes(keyword))
      .map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      listPrice: product.listPrice,
      discountRate: product.discountRate,
      thumbnailUrl: product.mainImages[0],
      status: product.status,
      madeToOrder: product.madeToOrder,
      categoryIds: categoryIdsOf(product.id),
    })),
  };
}

export async function mockGetCategories(): Promise<CategoryListResponse> {
  return { categories: mockCategories };
}

export async function mockGetProduct(id: number): Promise<ProductDetail> {
  const product = mockProducts.find((item) => item.id === id);
  if (!product) {
    throw new ApiError(404, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
  return product;
}

export async function mockCheckCart(request: CartCheckRequest): Promise<CartCheckResponse> {
  const items = request.items.map((item): CartCheckItem => {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
      throw new ApiError(400, "INVALID_QUANTITY", "수량은 1~10개까지 담을 수 있습니다.");
    }

    const product = mockProducts.find((candidate) => candidate.id === item.productId);
    const option = product?.options.find((candidate) => candidate.id === item.optionId);

    if (!product || !option) {
      return {
        ...item,
        productName: product?.name ?? "",
        optionName: "",
        thumbnailUrl: product?.mainImages[0] ?? "",
        unitPrice: 0,
        listUnitPrice: null,
        lineAmount: 0,
        madeToOrder: product?.madeToOrder ?? false,
        available: false,
        unavailableReason: "NOT_FOUND",
      };
    }

    const unitPrice = product.price + option.extraPrice;
    const soldOut = product.status === "SOLD_OUT" || option.soldOut;
    return {
      ...item,
      productName: product.name,
      optionName: option.name,
      thumbnailUrl: product.mainImages[0],
      unitPrice,
      listUnitPrice: product.listPrice === null ? null : product.listPrice + option.extraPrice,
      lineAmount: unitPrice * item.quantity,
      madeToOrder: product.madeToOrder,
      available: !soldOut,
      unavailableReason: soldOut ? "SOLD_OUT" : null,
    };
  });

  const itemsAmount = items
    .filter((item) => item.available)
    .reduce((sum, item) => sum + item.lineAmount, 0);
  const shippingFee =
    itemsAmount >= mockShippingSetting.freeShippingThreshold ? 0 : mockShippingSetting.shippingFee;

  return { items, itemsAmount, shippingFee, totalAmount: itemsAmount + shippingFee };
}

/** 가짜 데이터에서는 화면을 확인할 수 있게 팝업을 켜 둡니다. */
export async function mockGetPopup(): Promise<Popup | null> {
  return { imageUrl: "/curation/bungeoppang-photo.jpg", linkUrl: "/products" };
}

export async function mockGetShippingSetting(): Promise<ShippingSetting> {
  return mockShippingSetting;
}
