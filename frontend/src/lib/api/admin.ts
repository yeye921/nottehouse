import { request } from "./client";
import type {
  AdminMe,
  AdminProductDetail,
  AdminProductListResponse,
  AdminProductRequest,
  UploadResponse,
} from "./types";

// 관리자 API는 가짜 데이터 없이 항상 실제 서버를 부릅니다. (docs/api.md 서버를 부르는 방식)

/** 로그인 상태 확인. 로그인하지 않았으면 401 ApiError (A-01) */
export function getAdminMe(): Promise<AdminMe> {
  return request<AdminMe>("/api/admin/me");
}

export function adminLogin(username: string, password: string): Promise<AdminMe> {
  return request<AdminMe>("/api/admin/login", { method: "POST", body: { username, password } });
}

export function adminLogout(): Promise<void> {
  return request<void>("/api/admin/logout", { method: "POST" });
}

/** 숨김을 포함한 전체 상품 (A-02) */
export function getAdminProducts(): Promise<AdminProductListResponse> {
  return request<AdminProductListResponse>("/api/admin/products");
}

export function getAdminProduct(id: number): Promise<AdminProductDetail> {
  return request<AdminProductDetail>(`/api/admin/products/${id}`);
}

export function createAdminProduct(body: AdminProductRequest): Promise<AdminProductDetail> {
  return request<AdminProductDetail>("/api/admin/products", { method: "POST", body });
}

export function updateAdminProduct(id: number, body: AdminProductRequest): Promise<AdminProductDetail> {
  return request<AdminProductDetail>(`/api/admin/products/${id}`, { method: "PUT", body });
}

/** 사진 한 장 올리기 (A-03) */
export function uploadImage(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return request<UploadResponse>("/api/admin/uploads", { method: "POST", formData });
}
