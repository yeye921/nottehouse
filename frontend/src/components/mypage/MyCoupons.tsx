"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { StateIcon, StateMessage } from "@/components/ui/StateMessage";
import { Ticket } from "@/components/ui/Ticket";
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
  const [tab, setTab] = useState<"available" | "past">("available");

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
  const shown = tab === "available" ? available : past;

  return (
    <div className="flex flex-col gap-8">
      <RegisterForm
        onRegistered={(coupon) => {
          setState({ status: "ready", coupons: [coupon, ...state.coupons] });
          setTab("available");
        }}
      />

      <section className="flex flex-col">
        <div role="tablist" aria-label="쿠폰 구분" className="grid grid-cols-2 border-b border-line">
          {(
            [
              ["available", "사용 가능", available.length],
              ["past", "지난 쿠폰", past.length],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "-mb-px flex h-12 items-center justify-center gap-1 border-b-2 text-sm transition-colors",
                tab === key ? "border-ink font-semibold text-ink" : "border-transparent text-mute hover:text-sub",
              )}
            >
              {label}
              <span className={tab === key ? "text-point-strong" : undefined}>{count}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <StateIcon name="ticket" />
            <p className="text-sm text-sub">
              {tab === "available" ? "사용할 수 있는 쿠폰이 없습니다." : "지난 쿠폰이 없습니다."}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3 pt-5">
            {shown.map((coupon) => (
              <li key={coupon.memberCouponId}>
                <CouponCard coupon={coupon} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg bg-paper px-5 py-4">
        <h2 className="text-note font-semibold text-ink">쿠폰 안내</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-4 text-xs text-sub">
          <li>주문 1건에 쿠폰 1장만 쓸 수 있습니다.</li>
          <li>무료배송 쿠폰은 배송비가 붙는 주문에만 쓸 수 있습니다.</li>
          <li>주문을 취소하면 쿠폰이 돌아옵니다. 사용 기간이 지난 쿠폰은 돌아오지 않습니다.</li>
          <li>반품한 주문의 쿠폰은 돌아오지 않습니다.</li>
        </ul>
      </section>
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
      setDone(`등록했습니다: ${coupon.name}`);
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
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-lg border border-line px-5 py-4">
      <h2 className="text-sm font-semibold text-ink">쿠폰 등록</h2>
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

/** ISO 시각의 한국 날짜 (YYYY-MM-DD) */
function seoulDateOf(iso: string): string {
  return new Date(Date.parse(iso) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 사용 기간 마지막 날까지 남은 날. 오늘이 마지막 날이면 0 */
function daysLeft(expiresOn: string): number {
  const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return Math.round((Date.parse(expiresOn) - Date.parse(today)) / 86_400_000);
}

function CouponCard({ coupon }: { coupon: MyCoupon }) {
  const usable = coupon.status === "AVAILABLE";
  const left = usable ? daysLeft(coupon.expiresOn) : null;
  // 쓸 수 있는 쿠폰은 포인트 바탕, 지난 쿠폰은 회색 바탕에 흐린 글씨로 나눕니다.
  return (
    <Ticket
      tone={usable ? "point" : "muted"}
      stub={
        <span
          className={cn(
            "flex w-14 flex-col items-center gap-1 text-center text-xs font-semibold",
            usable ? "text-point-strong" : "text-mute",
          )}
        >
          {usable ? (
            left !== null && left <= 7 ? (left === 0 ? "오늘까지" : `D-${left}`) : "사용 가능"
          ) : (
            <>
              {coupon.status === "USED" && <Icon name="check" className="size-4" />}
              {statusLabel[coupon.status]}
            </>
          )}
        </span>
      }
    >
      <p className={cn("text-xl font-bold", usable ? "text-point-strong" : "text-mute")}>{couponBenefit(coupon)}</p>
      <p className={cn("mt-1 text-sm font-medium", usable ? "text-ink" : "text-mute")}>{coupon.name}</p>
      <p className={cn("mt-1.5 text-xs", usable ? "text-sub" : "text-mute")}>
        {coupon.minOrderAmount > 0 ? `${formatPrice(coupon.minOrderAmount)} 이상 구매 시` : "조건 없음"}
        <span aria-hidden className="mx-1.5 opacity-40">|</span>
        <span className="whitespace-nowrap">
          {coupon.status === "USED" && coupon.usedAt
            ? `${formatDate(seoulDateOf(coupon.usedAt))} 사용`
            : `${formatDate(coupon.expiresOn)}까지`}
        </span>
      </p>
    </Ticket>
  );
}
