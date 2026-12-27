import { env } from "@/lib/env";
import { request } from "./client";
import { mockGetMyCoupons, mockRegisterCoupon } from "./mock/coupons";
import type { MyCoupon, MyCouponListResponse } from "./types";

/** 내 쿠폰 목록. 최근 받은 순이고, 로그인하지 않았으면 401 LOGIN_REQUIRED (CP-08) */
export function getMyCoupons(): Promise<MyCouponListResponse> {
  if (env.useMock) return mockGetMyCoupons();
  return request<MyCouponListResponse>("/api/coupons/me");
}

/** 쿠폰 코드 등록. 대소문자는 가리지 않습니다. (CP-05) */
export function registerCoupon(code: string): Promise<MyCoupon> {
  if (env.useMock) return mockRegisterCoupon(code);
  return request<MyCoupon>("/api/coupons/register", { method: "POST", body: { code } });
}
