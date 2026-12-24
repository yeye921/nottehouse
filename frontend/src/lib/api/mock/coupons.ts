import { ApiError } from "../client";
import type { CouponType, MyCoupon, MyCouponListResponse } from "../types";
import { mockSessionKey } from "./auth";

// 쿠폰함을 흉내 냅니다. (docs/api.md 내 쿠폰 목록·쿠폰 코드 등록)
// 회원마다 처음 열 때 상태별 예시 쿠폰을 넣어 두고, 코드 WELCOME2000 을 등록할 수 있습니다.

type Template = { code: string | null; name: string; type: CouponType; discountAmount: number | null; minOrderAmount: number };

const REGISTERABLE: Template[] = [
  { code: "WELCOME2000", name: "2,000원 할인", type: "AMOUNT", discountAmount: 2000, minOrderAmount: 20000 },
];

function key() {
  return `nottehouse.mock.coupons.${mockSessionKey()}`;
}

/** 한국 날짜로 오늘에서 days 만큼 옮긴 날 (YYYY-MM-DD) */
function seoulDate(days: number): string {
  const date = new Date(Date.now() + 9 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function seed(): MyCoupon[] {
  const now = new Date().toISOString();
  const base = { issuedAt: now, usedAt: null, minOrderAmount: 0, discountAmount: null } as const;
  return [
    { ...base, memberCouponId: 4, name: "가입 무료배송 쿠폰", type: "FREE_SHIPPING", expiresOn: seoulDate(29), status: "AVAILABLE" },
    { ...base, memberCouponId: 3, name: "3,000원 할인", type: "AMOUNT", discountAmount: 3000, minOrderAmount: 30000, expiresOn: seoulDate(10), status: "AVAILABLE" },
    { ...base, memberCouponId: 2, name: "겨울 1,000원 할인", type: "AMOUNT", discountAmount: 1000, minOrderAmount: 10000, expiresOn: seoulDate(-3), status: "EXPIRED" },
    { ...base, memberCouponId: 1, name: "오픈 무료배송 쿠폰", type: "FREE_SHIPPING", expiresOn: seoulDate(20), status: "USED", usedAt: now },
  ];
}

function load(storageKey: string): MyCoupon[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as MyCoupon[]) : seed();
  } catch {
    return seed();
  }
}

function save(storageKey: string, coupons: MyCoupon[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(coupons));
}

export async function mockGetMyCoupons(): Promise<MyCouponListResponse> {
  return { coupons: load(key()) };
}

export async function mockRegisterCoupon(code: string): Promise<MyCoupon> {
  const storageKey = key();
  const normalized = code.trim().toUpperCase();
  if (!normalized) throw new ApiError(400, "INVALID_REQUEST", "쿠폰 코드를 입력해 주세요.");
  const template = REGISTERABLE.find((item) => item.code === normalized);
  if (!template) throw new ApiError(404, "COUPON_NOT_FOUND", "없는 쿠폰 코드입니다.");
  const coupons = load(storageKey);
  if (coupons.some((item) => item.name === template.name)) {
    throw new ApiError(409, "COUPON_ALREADY_REGISTERED", "이미 받은 쿠폰입니다.");
  }
  const coupon: MyCoupon = {
    memberCouponId: Math.max(0, ...coupons.map((item) => item.memberCouponId)) + 1,
    name: template.name,
    type: template.type,
    discountAmount: template.discountAmount,
    minOrderAmount: template.minOrderAmount,
    expiresOn: seoulDate(30),
    status: "AVAILABLE",
    issuedAt: new Date().toISOString(),
    usedAt: null,
  };
  save(storageKey, [coupon, ...coupons]);
  return coupon;
}

/** 주문에 쓸 쿠폰의 할인 금액. 쓸 수 없으면 COUPON_NOT_USABLE (O-06, CP-07) */
export function mockApplyCoupon(memberCouponId: number, itemsAmount: number, shippingFee: number): number {
  const coupon = load(key()).find((item) => item.memberCouponId === memberCouponId);
  const usable =
    coupon &&
    coupon.status === "AVAILABLE" &&
    itemsAmount >= coupon.minOrderAmount &&
    (coupon.type !== "FREE_SHIPPING" || shippingFee > 0);
  if (!usable) throw new ApiError(409, "COUPON_NOT_USABLE", "사용할 수 없는 쿠폰입니다.");
  return coupon.type === "FREE_SHIPPING" ? shippingFee : (coupon.discountAmount ?? 0);
}

/** 결제 승인 때 사용 처리합니다. (PAY-06) */
export function mockUseCoupon(memberCouponId: number) {
  const storageKey = key();
  save(
    storageKey,
    load(storageKey).map((item) =>
      item.memberCouponId === memberCouponId
        ? { ...item, status: "USED" as const, usedAt: new Date().toISOString() }
        : item,
    ),
  );
}
