"use client";

import { useSearchParams } from "next/navigation";
import type { TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { SectionBand } from "@/components/layout/SectionBand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FixedBottomBar } from "@/components/ui/FixedBottomBar";
import { Panel } from "@/components/ui/Panel";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { StateMessage } from "@/components/ui/StateMessage";
import {
  ApiError,
  checkCart,
  createOrder,
  getMe,
  getMyCoupons,
  type CartCheckResponse,
  type MyCoupon,
} from "@/lib/api";
import { useCartItems, type CartItem } from "@/lib/cart/store";
import { savePendingOrder, useBuyNowItem, type CheckoutSource } from "@/lib/checkout/session";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { openPostcodeSearch } from "@/lib/postcode";
import { PaymentWidget } from "./PaymentWidget";

type Fields = {
  ordererName: string;
  ordererPhone: string;
  ordererEmail: string;
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2: string;
  memo: string;
};

type FieldName = keyof Fields | "orderConfirm" | "guestPrivacy";
type Errors = Partial<Record<FieldName, string>>;

const EMPTY_FIELDS: Fields = {
  ordererName: "",
  ordererPhone: "",
  ordererEmail: "",
  recipientName: "",
  recipientPhone: "",
  postalCode: "",
  address1: "",
  address2: "",
  memo: "",
};

// 오류가 있을 때 위에서부터 이 순서로 첫 칸에 초점을 옮깁니다.
const FIELD_ORDER: FieldName[] = [
  "ordererName",
  "ordererPhone",
  "ordererEmail",
  "recipientName",
  "recipientPhone",
  "postalCode",
  "address2",
  "orderConfirm",
  "guestPrivacy",
];

const fieldId = (name: FieldName) => `checkout-${name}`;
const digitsOnly = (value: string) => value.replace(/\D/g, "");
const isMobilePhone = (value: string) => /^01\d{8,9}$/.test(digitsOnly(value));
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** guest 가 false 면 회원 주문이라 개인정보 동의를 받지 않습니다. (O-08) */
function validate(fields: Fields, orderConfirm: boolean, guestPrivacy: boolean, guest: boolean): Errors {
  const errors: Errors = {};
  if (!fields.ordererName.trim()) errors.ordererName = "주문자 이름을 입력해 주세요.";
  if (!isMobilePhone(fields.ordererPhone)) errors.ordererPhone = "휴대폰 번호를 정확히 입력해 주세요.";
  if (!isEmail(fields.ordererEmail)) errors.ordererEmail = "이메일 주소를 정확히 입력해 주세요.";
  if (!fields.recipientName.trim()) errors.recipientName = "받는 사람 이름을 입력해 주세요.";
  if (!isMobilePhone(fields.recipientPhone)) errors.recipientPhone = "휴대폰 번호를 정확히 입력해 주세요.";
  if (!fields.postalCode || !fields.address1) errors.postalCode = "주소를 검색해 주세요.";
  if (!orderConfirm) errors.orderConfirm = "주문 내용 확인 및 결제에 동의해 주세요.";
  if (guest && !guestPrivacy) errors.guestPrivacy = "개인정보 수집·이용에 동의해 주세요.";
  return errors;
}

/**
 * 이 주문에 쿠폰을 쓰면 빠질 금액. 쓸 수 없으면 쓸 수 없는 까닭을 돌려줍니다. (CP-07)
 * 화면에 보여주기 위한 계산이고, 실제 금액은 서버가 주문을 만들 때 다시 계산합니다.
 */
function couponDiscountFor(
  coupon: MyCoupon,
  itemsAmount: number,
  shippingFee: number,
): { discount: number } | { reason: string } {
  if (itemsAmount < coupon.minOrderAmount) return { reason: `${formatPrice(coupon.minOrderAmount)} 이상 구매 시` };
  if (coupon.type === "FREE_SHIPPING") {
    return shippingFee > 0 ? { discount: shippingFee } : { reason: "이미 무료배송" };
  }
  return { discount: coupon.discountAmount ?? 0 };
}

type CheckState =
  { items: CartItem[]; status: "done"; data: CartCheckResponse } | { items: CartItem[]; status: "error" };

export function CheckoutSkeleton() {
  return (
    <div role="status" aria-label="주문서를 불러오는 중입니다" className="animate-pulse">
      <div className="flex flex-col gap-3">
        <div className="h-20 rounded-md bg-surface" />
        <div className="h-11 rounded-md bg-surface" />
        <div className="h-11 rounded-md bg-surface" />
        <div className="h-11 rounded-md bg-surface" />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      {/* 좁은 화면에서는 회색 띠로, 넓은 화면에서는 카드 사이 간격으로 나눕니다. */}
      <div className="md:hidden">
        <SectionBand />
      </div>
      <Panel title={title}>{children}</Panel>
    </>
  );
}

export function CheckoutView({ tossClientKey }: { tossClientKey: string }) {
  const source: CheckoutSource = useSearchParams().get("from") === "buynow" ? "buynow" : "cart";
  const cartItems = useCartItems();
  const buyNowItem = useBuyNowItem();

  // 브라우저에서 읽기 전에는 null
  const items = useMemo<CartItem[] | null>(() => {
    if (source === "cart") return cartItems;
    if (buyNowItem === undefined) return null;
    return buyNowItem ? [buyNowItem] : [];
  }, [source, cartItems, buyNowItem]);

  const [check, setCheck] = useState<CheckState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [fields, setFields] = useState<Fields>(EMPTY_FIELDS);
  const [orderConfirm, setOrderConfirm] = useState(false);
  const [guestPrivacy, setGuestPrivacy] = useState(false);
  // 확인 중이면 undefined, 비회원이면 false. 비회원 동의 칸은 비회원으로 확인된 뒤에만 보여줍니다.
  const [isMember, setIsMember] = useState<boolean | undefined>(undefined);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sameAsOrderer, setSameAsOrderer] = useState(false);
  // 회원의 쓸 수 있는 쿠폰. 불러오기 전에는 null (O-06)
  const [coupons, setCoupons] = useState<MyCoupon[] | null>(null);
  const [couponAttempt, setCouponAttempt] = useState(0);
  const [couponId, setCouponId] = useState<number | null>(null);
  const [widgets, setWidgets] = useState<TossPaymentsWidgets | null>(null);
  const handleWidgetReady = useCallback((instance: TossPaymentsWidgets | null) => setWidgets(instance), []);
  // 같은 주문서에서 버튼을 여러 번 눌러도 주문이 하나만 만들어지게 하는 고유 값 (PAY-04)
  const idempotencyKey = useRef<string | null>(null);

  // 회원이면 주문자 정보를 가입 정보로 미리 채웁니다. 이미 입력한 칸은 덮어쓰지 않습니다. (O-04)
  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((me) => {
        if (cancelled) return;
        setIsMember(true);
        setFields((previous) => ({
          ...previous,
          // 소셜 회원의 이름 칸은 닉네임이라 주문자 이름으로 채우지 않습니다.
          ordererName: previous.ordererName || (me.provider === "ID" ? me.name : null) || "",
          ordererPhone: previous.ordererPhone || me.phone || "",
          ordererEmail: previous.ordererEmail || me.email || "",
        }));
      })
      .catch(() => {
        if (!cancelled) setIsMember(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isMember) return;
    let cancelled = false;
    getMyCoupons()
      .then(({ coupons: list }) => {
        if (!cancelled) setCoupons(list.filter((coupon) => coupon.status === "AVAILABLE"));
      })
      .catch(() => {
        // 쿠폰을 못 받아도 주문은 할 수 있게 둡니다.
        if (!cancelled) setCoupons([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isMember, couponAttempt]);

  // 주문서에 들어올 때 서버에서 현재 가격·품절을 다시 받습니다.
  useEffect(() => {
    if (!items || items.length === 0) return;
    let cancelled = false;
    checkCart({ items })
      .then((data) => {
        if (!cancelled) setCheck({ items, status: "done", data });
      })
      .catch(() => {
        if (!cancelled) setCheck({ items, status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [items, attempt]);

  if (items === null) return <CheckoutSkeleton />;

  if (items.length === 0) {
    return (
      <StateMessage
        title="주문할 상품이 없습니다."
        description="상품을 고른 뒤 다시 주문해 주세요."
        action={<ButtonLink href="/">상품 보러 가기</ButtonLink>}
      />
    );
  }

  const current = check?.items === items ? check : null;
  if (!current) return <CheckoutSkeleton />;

  if (current.status === "error") {
    return (
      <StateMessage
        title="주문서를 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setCheck(null);
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  const { data } = current;
  const orderItems = data.items.filter((item) => item.available);
  const excludedCount = data.items.length - orderItems.length;

  if (orderItems.length === 0) {
    return (
      <StateMessage
        title="지금 주문할 수 있는 상품이 없습니다."
        description="품절이거나 판매가 종료되었습니다."
        action={
          <ButtonLink href={source === "cart" ? "/cart" : "/"}>
            {source === "cart" ? "장바구니로 가기" : "상품 보러 가기"}
          </ButtonLink>
        }
      />
    );
  }

  const couponChoices = (coupons ?? []).map((coupon) => ({
    coupon,
    result: couponDiscountFor(coupon, data.itemsAmount, data.shippingFee),
  }));
  // 장바구니가 바뀌어 고른 쿠폰을 못 쓰게 되면 고르지 않은 것으로 봅니다.
  const chosen = couponChoices.find(({ coupon, result }) => coupon.memberCouponId === couponId && "discount" in result);
  const couponDiscount = chosen && "discount" in chosen.result ? chosen.result.discount : 0;
  const totalAmount = data.totalAmount - couponDiscount;

  const setField = (name: keyof Fields, value: string) => {
    setFields((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  // "주문자와 같음"을 켜면 받는 사람 이름·휴대폰은 주문자 정보를 그대로 따라갑니다.
  const effective: Fields = sameAsOrderer
    ? { ...fields, recipientName: fields.ordererName, recipientPhone: fields.ordererPhone }
    : fields;

  const handleSameAsOrderer = (checked: boolean) => {
    // 끌 때는 따라가던 값을 남겨 두어 이어서 고칠 수 있게 합니다.
    if (!checked) setFields(effective);
    setSameAsOrderer(checked);
    setErrors((previous) => ({ ...previous, recipientName: undefined, recipientPhone: undefined }));
  };

  const inputProps = (name: keyof Fields) => ({
    id: fieldId(name),
    value: effective[name],
    error: errors[name],
    disabled: submitting,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setField(name, event.target.value),
  });

  const handleSearchAddress = async () => {
    try {
      await openPostcodeSearch(({ postalCode, address }) => {
        setFields((previous) => ({ ...previous, postalCode, address1: address }));
        setErrors((previous) => ({ ...previous, postalCode: undefined }));
        document.getElementById(fieldId("address2"))?.focus();
      });
    } catch {
      setErrors((previous) => ({
        ...previous,
        postalCode: "주소 검색을 열지 못했습니다. 잠시 후 다시 시도해 주세요.",
      }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    if (!widgets) return;
    const nextErrors = validate(effective, orderConfirm, guestPrivacy, isMember === false);
    setErrors(nextErrors);
    setFormError(null);
    const firstInvalid = FIELD_ORDER.find((name) => nextErrors[name]);
    if (firstInvalid) {
      const target = firstInvalid === "postalCode" ? "checkout-address-search" : fieldId(firstInvalid);
      document.getElementById(target)?.focus();
      return;
    }

    setSubmitting(true);
    idempotencyKey.current ??= crypto.randomUUID();
    const requestItems = orderItems.map(({ productId, optionId, quantity }) => ({
      productId,
      optionId,
      quantity,
    }));

    try {
      // 금액은 보내지 않습니다. 서버가 계산해 돌려준 금액으로 결제합니다. (O-09)
      const order = await createOrder({
        idempotencyKey: idempotencyKey.current,
        items: requestItems,
        orderer: {
          name: effective.ordererName.trim(),
          phone: digitsOnly(effective.ordererPhone),
          email: fields.ordererEmail.trim(),
        },
        shipping: {
          recipientName: effective.recipientName.trim(),
          recipientPhone: digitsOnly(effective.recipientPhone),
          postalCode: fields.postalCode,
          address1: fields.address1,
          address2: fields.address2.trim(),
          memo: fields.memo.trim(),
        },
        memberCouponId: chosen ? chosen.coupon.memberCouponId : null,
        agreements: { orderConfirm, guestPrivacy: isMember ? false : guestPrivacy },
      });
      savePendingOrder({ orderNumber: order.orderNumber, source, items: requestItems });

      // 서버가 계산한 금액으로 결제창을 엽니다. 성공하면 토스가 성공 화면으로 이동시킵니다.
      await widgets.setAmount({ currency: "KRW", value: order.totalAmount });
      await widgets.requestPayment({
        orderId: order.orderNumber,
        orderName: order.orderName,
        successUrl: `${window.location.origin}/checkout/success`,
        failUrl: `${window.location.origin}/checkout/fail`,
        customerName: effective.ordererName.trim(),
        customerEmail: fields.ordererEmail.trim(),
        customerMobilePhone: digitsOnly(effective.ordererPhone),
      });
    } catch (error) {
      // 결제창을 닫았거나 결제 수단·약관을 고르지 않은 경우도 여기로 옵니다.
      // 다시 시도할 때는 새 주문을 만듭니다. (docs/api.md 주문 생성)
      idempotencyKey.current = null;
      if (error instanceof ApiError && error.code === "COUPON_NOT_USABLE") {
        // 다른 주문에 쓰였거나 기간이 지난 쿠폰입니다. 목록을 다시 받고 고른 것을 풉니다.
        setCouponId(null);
        setCoupons(null);
        setCouponAttempt((value) => value + 1);
      }
      setFormError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error && error.message
            ? error.message
            : "결제를 진행하지 못했습니다. 다시 시도해 주세요.",
      );
      setSubmitting(false);
    }
  };

  const submitButton = (
    <Button type="submit" size="lg" fullWidth disabled={submitting || !widgets}>
      {submitting ? "처리 중입니다" : `${formatPrice(totalAmount)} 결제하기`}
    </Button>
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_20rem] md:items-start md:gap-10 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:gap-16">
      <div className="flex flex-col md:gap-14">
        <Panel
          className="pt-0"
          title={
            <>
              주문 상품 <span className="font-normal text-sub">{orderItems.length}</span>
            </>
          }
          aside={
            excludedCount > 0 && (
              <span role="status" className="text-xs text-sub">
                구매할 수 없는 상품 {excludedCount}개는 제외했습니다
              </span>
            )
          }
        >
          <ul className="-mt-4 divide-y divide-line border-b border-line">
            {orderItems.map((item) => (
              <li key={`${item.productId}-${item.optionId}`} className="flex gap-3 py-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
                  {item.thumbnailUrl && (
                    <ProductImage src={imageUrl(item.thumbnailUrl)} alt="" className="h-full w-full" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-sm text-ink">{item.productName}</p>
                  <p className="text-xs text-sub">
                    {item.optionName} · {item.quantity}개
                  </p>
                  {item.madeToOrder && <p className="text-xs text-sub">주문 후 제작, 2~3일 내 발송</p>}
                </div>
                <p className="shrink-0 text-sm font-bold text-ink">{formatPrice(item.lineAmount)}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Section title="주문자 정보">
          {/* 넓은 화면에서는 짧은 칸 두 개를 나란히 둡니다. */}
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="이름" autoComplete="name" {...inputProps("ordererName")} />
            <Input
              label="휴대폰 번호"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="01012345678"
              {...inputProps("ordererPhone")}
            />
          </div>
          <Input
            label="이메일"
            type="email"
            autoComplete="email"
            placeholder="example@email.com"
            hint="주문 안내 메일을 받을 주소입니다."
            {...inputProps("ordererEmail")}
          />
        </Section>

        <Section title="배송지">
          <Checkbox
            label="주문자와 같음"
            checked={sameAsOrderer}
            disabled={submitting}
            onChange={(event) => handleSameAsOrderer(event.target.checked)}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="받는 사람"
              readOnly={sameAsOrderer}
              className={sameAsOrderer ? "bg-surface" : undefined}
              {...inputProps("recipientName")}
            />
            <Input
              label="휴대폰 번호"
              type="tel"
              inputMode="numeric"
              placeholder="01012345678"
              readOnly={sameAsOrderer}
              className={sameAsOrderer ? "bg-surface" : undefined}
              {...inputProps("recipientPhone")}
            />
          </div>
          <div className="flex items-start gap-2">
            <div className="flex-1 md:max-w-60">
              <Input label="우편번호" readOnly placeholder="주소 검색을 눌러 주세요" {...inputProps("postalCode")} />
            </div>
            {/* 입력칸의 이름표 높이(20px)와 그 아래 간격(6px)만큼 내려 버튼을 입력칸과 나란히 둡니다. */}
            <Button
              id="checkout-address-search"
              variant="secondary"
              size="field"
              className="mt-6.5 shrink-0"
              disabled={submitting}
              onClick={handleSearchAddress}
            >
              주소 검색
            </Button>
          </div>
          <Input label="기본 주소" readOnly {...inputProps("address1")} />
          <Input label="상세 주소" placeholder="동·호수 등" autoComplete="address-line2" {...inputProps("address2")} />
          <Input
            label="배송 메모 (선택)"
            placeholder="예: 문 앞에 놓아주세요"
            maxLength={100}
            {...inputProps("memo")}
          />
        </Section>

        {isMember && (
          <Section title="쿠폰">
            {coupons === null ? (
              <div className="h-11 animate-pulse rounded-md bg-surface" />
            ) : coupons.length === 0 ? (
              <p className="text-sm text-sub">사용할 수 있는 쿠폰이 없습니다.</p>
            ) : (
              <Select
                label="쿠폰 선택"
                value={chosen ? String(chosen.coupon.memberCouponId) : ""}
                disabled={submitting}
                onChange={(event) => setCouponId(event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">쿠폰을 쓰지 않음</option>
                {couponChoices.map(({ coupon, result }) => (
                  <option key={coupon.memberCouponId} value={coupon.memberCouponId} disabled={"reason" in result}>
                    {coupon.name} · {"discount" in result ? `−${formatPrice(result.discount)}` : result.reason}
                  </option>
                ))}
              </Select>
            )}
          </Section>
        )}

        <Section title="결제 수단">
          <PaymentWidget clientKey={tossClientKey} amount={totalAmount} onReady={handleWidgetReady} />
        </Section>
      </div>

      <div className="md:hidden">
        <SectionBand />
      </div>
      {/* 넓은 화면에서는 고정 머리말(높이 56px) 아래에 붙어 따라오고, 화면보다 길면 이 칸 안에서 스크롤됩니다. */}
      <div className="flex flex-col md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto">
        <Panel variant="summary" title="결제 금액" aria-label="결제 금액">
          <dl className="flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-sub">상품 금액</dt>
              <dd className="text-ink">{formatPrice(data.itemsAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sub">배송비</dt>
              <dd className="text-ink">{data.shippingFee === 0 ? "무료" : formatPrice(data.shippingFee)}</dd>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between">
                <dt className="text-sub">쿠폰 할인</dt>
                <dd className="text-ink">−{formatPrice(couponDiscount)}</dd>
              </div>
            )}
            <div className="mt-1.5 flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-semibold text-ink">총 결제 금액</dt>
              <dd className="text-lead font-bold text-ink">{formatPrice(totalAmount)}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <Checkbox
              id={fieldId("orderConfirm")}
              label={
                <>
                  주문 내용을 확인했으며 결제에 동의합니다. <span className="whitespace-nowrap">(필수)</span>
                </>
              }
              checked={orderConfirm}
              disabled={submitting}
              error={errors.orderConfirm}
              onChange={(event) => {
                setOrderConfirm(event.target.checked);
                setErrors((previous) => ({ ...previous, orderConfirm: undefined }));
              }}
            />
            {isMember === false && (
              <>
                <Checkbox
                  id={fieldId("guestPrivacy")}
                  label="비회원 주문을 위한 개인정보 수집·이용에 동의합니다. (필수)"
                  checked={guestPrivacy}
                  disabled={submitting}
                  error={errors.guestPrivacy}
                  onChange={(event) => {
                    setGuestPrivacy(event.target.checked);
                    setErrors((previous) => ({ ...previous, guestPrivacy: undefined }));
                  }}
                />
                <p className="pl-6 text-xs text-sub">
                  수집 항목: 이름, 휴대폰 번호, 이메일, 배송지 주소 · 이용 목적: 주문 처리와 배송
                </p>
              </>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}
          <div className="hidden md:block">{submitButton}</div>
        </Panel>
      </div>

      <FixedBottomBar mobileOnly>{submitButton}</FixedBottomBar>
    </form>
  );
}
