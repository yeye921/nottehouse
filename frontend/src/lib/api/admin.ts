import { request } from "./client";
import type {
  AdminCategory,
  AdminCategoryListResponse,
  AdminCoupon,
  AdminCouponListResponse,
  AdminCouponRequest,
  AdminListedOrderStatus,
  AdminMe,
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderUpdateRequest,
  AdminProductDetail,
  AdminProductListResponse,
  AdminProductRequest,
  AdminPopup,
  ShippingSetting,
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

/** 상품 삭제 (A-13). 서버는 삭제 표시만 하고 지난 주문 기록은 남깁니다. */
export function deleteAdminProduct(id: number): Promise<void> {
  return request<void>(`/api/admin/products/${id}`, { method: "DELETE" });
}

/** 카테고리 목록. 순서대로 (A-15) */
export function getAdminCategories(): Promise<AdminCategoryListResponse> {
  return request<AdminCategoryListResponse>("/api/admin/categories");
}

export function createAdminCategory(name: string): Promise<AdminCategory> {
  return request<AdminCategory>("/api/admin/categories", { method: "POST", body: { name } });
}

export function renameAdminCategory(id: number, name: string): Promise<AdminCategory> {
  return request<AdminCategory>(`/api/admin/categories/${id}`, { method: "PUT", body: { name } });
}

/** 상품은 지우지 않고 이 카테고리에서만 뺍니다. */
export function deleteAdminCategory(id: number): Promise<void> {
  return request<void>(`/api/admin/categories/${id}`, { method: "DELETE" });
}

/** 지금 있는 카테고리 ID를 빠짐없이 새 순서대로 보냅니다. */
export function reorderAdminCategories(ids: number[]): Promise<AdminCategoryListResponse> {
  return request<AdminCategoryListResponse>("/api/admin/categories/order", { method: "PUT", body: { ids } });
}

/** 사진 한 장 올리기 (A-03) */
export function uploadImage(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return request<UploadResponse>("/api/admin/uploads", { method: "POST", formData });
}

export type AdminOrderQuery = {
  status?: AdminListedOrderStatus;
  /** OPEN 이면 처리 중인 반품·교환 신청이 있는 주문만 봅니다. status 와 함께 쓰지 않습니다. */
  returns?: "OPEN";
  q?: string;
  page?: number;
};

/** 결제가 끝난 주문 목록, 20개씩 (A-05) */
export function getAdminOrders(query: AdminOrderQuery = {}): Promise<AdminOrderListResponse> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.returns) params.set("returns", query.returns);
  if (query.q) params.set("q", query.q);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return request<AdminOrderListResponse>(`/api/admin/orders${search ? `?${search}` : ""}`);
}

export function getAdminOrder(orderNumber: string): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderNumber)}`);
}

/** 상태·송장 변경 (A-06, A-07) */
export function updateAdminOrder(orderNumber: string, body: AdminOrderUpdateRequest): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
    method: "PATCH",
    body,
  });
}

/** 배송비 설정 (A-12) */
export function getAdminSettings(): Promise<ShippingSetting> {
  return request<ShippingSetting>("/api/admin/settings");
}

export function updateAdminSettings(body: ShippingSetting): Promise<ShippingSetting> {
  return request<ShippingSetting>("/api/admin/settings", { method: "PUT", body });
}

/** 팝업 관리 (A-16) */
export function getAdminPopup(): Promise<AdminPopup> {
  return request<AdminPopup>("/api/admin/popup");
}

export function updateAdminPopup(body: AdminPopup): Promise<AdminPopup> {
  return request<AdminPopup>("/api/admin/popup", { method: "PUT", body });
}

/** 취소 승인. 토스 상점관리자에서 환불한 뒤 누릅니다. (A-08, PAY-10) */
export function approveCancel(orderNumber: string): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderNumber)}/cancel-approve`, {
    method: "POST",
  });
}

/** 취소 요청을 신청 전 상태로 되돌립니다. (A-08) */
export function rejectCancel(orderNumber: string): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderNumber)}/cancel-reject`, {
    method: "POST",
  });
}

function returnPath(orderNumber: string, returnId: number, action: string): string {
  return `/api/admin/orders/${encodeURIComponent(orderNumber)}/returns/${returnId}/${action}`;
}

/** 반품·교환 회수 접수. 택배사에 회수를 예약한 뒤 누릅니다. (A-14, PAY-12) */
export function collectReturn(orderNumber: string, returnId: number): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(returnPath(orderNumber, returnId, "collect"), { method: "POST" });
}

/** 반품·교환 완료. 반품은 토스에서 환불한 금액을 함께 보내고, 교환은 비워 둡니다. (A-14, PAY-12) */
export function completeReturn(
  orderNumber: string,
  returnId: number,
  refundAmount?: number,
): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(returnPath(orderNumber, returnId, "complete"), {
    method: "POST",
    body: refundAmount === undefined ? {} : { refundAmount },
  });
}

/** 반품·교환 거절. 사유는 고객 화면에 보입니다. (A-14, PAY-12) */
export function rejectReturn(orderNumber: string, returnId: number, reason: string): Promise<AdminOrderDetail> {
  return request<AdminOrderDetail>(returnPath(orderNumber, returnId, "reject"), { method: "POST", body: { reason } });
}

/** 쿠폰 목록. 최근 만든 순 (A-10) */
export function getAdminCoupons(): Promise<AdminCouponListResponse> {
  return request<AdminCouponListResponse>("/api/admin/coupons");
}

/** 쿠폰 만들기. 만든 뒤에는 중지·중지 풀기만 됩니다. (CP-02, CP-04) */
export function createAdminCoupon(body: AdminCouponRequest): Promise<AdminCoupon> {
  return request<AdminCoupon>("/api/admin/coupons", { method: "POST", body });
}

/** 사용 중지·중지 풀기 (CP-10) */
export function setAdminCouponStopped(id: number, stopped: boolean): Promise<AdminCoupon> {
  return request<AdminCoupon>(`/api/admin/coupons/${id}`, { method: "PATCH", body: { stopped } });
}
