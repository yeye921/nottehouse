import { env } from "@/lib/env";
import { request } from "./client";
import { mockGetProduct, mockGetProducts } from "./mock/handlers";
import type { ProductDetail, ProductListResponse } from "./types";

/** 상품 목록 (P-01, P-04) */
export function getProducts(): Promise<ProductListResponse> {
  if (env.useMock) return mockGetProducts();
  return request<ProductListResponse>("/api/products");
}

/** 상품 상세 (P-02~P-05). 없거나 숨김 상품이면 404 PRODUCT_NOT_FOUND */
export function getProduct(id: number): Promise<ProductDetail> {
  if (env.useMock) return mockGetProduct(id);
  return request<ProductDetail>(`/api/products/${id}`);
}
