import { env } from "@/lib/env";
import { request } from "./client";
import { mockGetCategories, mockGetProduct, mockGetProducts } from "./mock/handlers";
import type { CategoryListResponse, ProductDetail, ProductListResponse, ProductQuery } from "./types";

/** 상품 목록 (P-01, P-04). 카테고리(P-11)와 상품명 검색어(P-12)로 거를 수 있습니다. */
export function getProducts(query: ProductQuery = {}): Promise<ProductListResponse> {
  if (env.useMock) return mockGetProducts(query);
  const params = new URLSearchParams();
  if (query.category !== undefined) params.set("category", String(query.category));
  if (query.q?.trim()) params.set("q", query.q.trim());
  const search = params.toString();
  return request<ProductListResponse>(`/api/products${search ? `?${search}` : ""}`);
}

/** 카테고리 목록. 순서대로 (P-01, P-11) */
export function getCategories(): Promise<CategoryListResponse> {
  if (env.useMock) return mockGetCategories();
  return request<CategoryListResponse>("/api/categories");
}

/** 상품 상세 (P-02~P-05). 없거나 숨김 상품이면 404 PRODUCT_NOT_FOUND */
export function getProduct(id: number): Promise<ProductDetail> {
  if (env.useMock) return mockGetProduct(id);
  return request<ProductDetail>(`/api/products/${id}`);
}
