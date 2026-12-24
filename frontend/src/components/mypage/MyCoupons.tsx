"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StateIcon, StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getMyCoupons, registerCoupon, type MyCoupon, type MyCouponStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice } from "@/lib/format";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; coupons: MyCoupon[] };

const statusLabel: Record<MyCouponStatus, string> = {
  AVAILABLE: "사용 가능",
  USED: "사용 완료",
  EXPIRED: "기간 만료",
  STOPPED: "사용 중지",
};

/** 쿠폰의 혜택 한 줄: 정액은 금액, 무료배송은 "무료배송" */
export function couponBenefit(coupon: Pick<MyCoupon, "type" | "discountAmount">): string {
  return coupon.type === "FREE_SHIPPING" ? "무료배송" : formatPrice(coupon.discountAmount ?? 0);
}

/** 쿠폰함: 받은 쿠폰과 코드 등록 (CP-05, CP-08) */
export function MyCoupons() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getMyCoupons()
      .then(({ coupons }) => active && setState({ status: "ready", coupons }))
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login?next=/mypage/coupons");
          return;
        }
        setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [router, attempt]);

  if (state.status === "loading") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">불러오고 있습니다</span>
        <div className="h-11 animate-pulse rounded-md bg-surface" />
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-24 animate-pulse rounded-lg bg-surface" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="쿠폰을 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  const available = state.coupons.filter((coupon) => coupon.status === "AVAILABLE");
  const past = state.coupons.filter((coupon) => coupon.status !== "AVAILABLE");

  return (
    <div className="flex flex-col gap-10">
      <RegisterForm
        onRegistered={(coupon) => setState({ status: "ready", coupons: [coupon, ...state.coupons] })}
      />

      <section className="flex flex-col gap-4">
        <h2 className="flex items-baseline gap-1.5 text-base font-semibold text-ink">
          사용 가능한 쿠폰
          {available.length > 0 && <span className="text-sm font-normal text-sub">{available.length}</span>}
        </h2>
        {available.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <StateIcon name="ticket" />
            <p className="text-sm text-sub">사용할 수 있는 쿠폰이 없습니다.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {available.map((coupon) => (
              <li key={coupon.memberCouponId}>
                <CouponCard coupon={coupon} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-ink">사용 완료·만료</h2>
          <ul className="flex flex-col gap-3">
            {past.map((coupon) => (
              <li key={coupon.memberCouponId}>
                <CouponCard coupon={coupon} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-sub">
        <li>쿠폰은 주문 1건에 1장만 쓸 수 있습니다.</li>
        <li>무료배송 쿠폰은 배송비가 붙는 주문에만 쓸 수 있습니다.</li>
        <li>주문을 취소하면 쿠폰이 돌아옵니다. 사용 기간이 지난 쿠폰은 돌아오지 않습니다.</li>
      </ul>
    </div>
  );
}

function RegisterForm({ onRegistered }: { onRegistered: (coupon: MyCoupon) => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setDone(null);
    if (!code.trim()) {
      setError("쿠폰 코드를 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    try {
      const coupon = await registerCoupon(code);
      onRegistered(coupon);
      setCode("");
      setError(null);
      setDone(`${coupon.name} 쿠폰이 들어왔습니다.`);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status !== 500
          ? caught.status === 429
            ? "잠시 후 다시 시도해 주세요."
            : caught.message
          : "쿠폰을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <Input
            label="쿠폰 코드"
            hideLabel
            placeholder="쿠폰 코드를 입력해 주세요"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={20}
            value={code}
            error={error ?? undefined}
            disabled={submitting}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
          />
        </div>
        <Button type="submit" size="field" className="shrink-0" disabled={submitting}>
          등록
        </Button>
      </div>
      {done && (
        <p role="status" className="text-xs text-point-strong">
          {done}
        </p>
      )}
    </form>
  );
}

function CouponCard({ coupon }: { coupon: MyCoupon }) {
  const usable = coupon.status === "AVAILABLE";
  // 오른쪽 끝을 점선으로 잘라 쿠폰 모양을 냅니다. 쓸 수 없는 쿠폰은 글씨를 흐리게 둡니다.
  return (
    <div className="flex overflow-hidden rounded-lg border border-line">
      <div className="flex min-w-0 flex-1 flex-col gap-1 px-4 py-4">
        <p className={cn("text-lead font-bold", usable ? "text-ink" : "text-mute")}>{couponBenefit(coupon)}</p>
        <p className={cn("text-sm", usable ? "text-ink" : "text-mute")}>{coupon.name}</p>
        <p className="text-xs text-sub">
          {coupon.minOrderAmount > 0 ? `${formatPrice(coupon.minOrderAmount)} 이상 구매 시` : "조건 없음"}
          <span className="mx-1.5 text-line">|</span>
          {formatDate(coupon.expiresOn)}까지
        </p>
      </div>
      <div
        className={cn(
          "flex w-20 shrink-0 items-center justify-center border-l border-dashed border-control text-xs font-medium",
          usable ? "text-point-strong" : "text-mute",
        )}
      >
        {statusLabel[coupon.status]}
      </div>
    </div>
  );
}
