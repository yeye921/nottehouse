"use client";

import { TicketPercent } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  createAdminCoupon,
  getAdminCoupons,
  setAdminCouponStopped,
  type AdminCoupon,
  type CouponType,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice } from "@/lib/format";
import {
  AdminCard,
  AdminField,
  AdminLoading,
  AdminPageHead,
  AdminState,
  adminButton,
  adminInput,
  PriceInput,
  Segmented,
  StatusBadge,
  useConfirm,
  type StatusTone,
} from "./ui";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; coupons: AdminCoupon[] };

/** 한국 날짜로 오늘 (YYYY-MM-DD) */
function seoulToday(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 쿠폰이 지금 어떤 상태인지: 중지, 시작 전, 기간 끝, 받을 수 있음 */
function couponState(coupon: AdminCoupon, today: string): { label: string; tone: StatusTone } {
  if (coupon.stopped) return { label: "중지", tone: "alert" };
  if (today < coupon.startDate) return { label: "시작 전", tone: "todo" };
  if (today > coupon.endDate) return { label: "기간 끝", tone: "done" };
  return { label: "진행 중", tone: "progress" };
}

function benefit(coupon: Pick<AdminCoupon, "type" | "discountAmount">): string {
  return coupon.type === "FREE_SHIPPING" ? "무료배송" : `${formatPrice(coupon.discountAmount ?? 0)} 할인`;
}

/** 쿠폰 관리: 목록, 만들기, 중지·중지 풀기 (A-10, CP-02, CP-04, CP-10) */
export function AdminCouponManager() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const confirm = useConfirm();

  useEffect(() => {
    let cancelled = false;
    getAdminCoupons()
      .then(({ coupons }) => !cancelled && setState({ status: "ready", coupons }))
      .catch((caught: unknown) => {
        if (!cancelled) {
          setState({ status: "error", message: caught instanceof ApiError ? caught.message : "잠시 후 다시 시도해 주세요." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const replace = (next: AdminCoupon) =>
    setState((current) =>
      current.status === "ready"
        ? { status: "ready", coupons: current.coupons.map((coupon) => (coupon.id === next.id ? next : coupon)) }
        : current,
    );

  const toggleStopped = async (coupon: AdminCoupon) => {
    const stopping = !coupon.stopped;
    const ok = await confirm(
      stopping
        ? {
            title: `"${coupon.name}" 쿠폰을 중지할까요?`,
            description: "새 등록, 가입 자동 지급, 사용이 모두 막힙니다. 이미 받은 손님의 쿠폰함에는 \"사용 중지\"로 보입니다.",
            confirmLabel: "중지",
            danger: true,
          }
        : {
            title: `"${coupon.name}" 쿠폰의 중지를 풀까요?`,
            description: "기간 안이면 다시 등록·지급·사용할 수 있습니다.",
            confirmLabel: "중지 풀기",
          },
    );
    if (!ok) return;
    setBusyId(coupon.id);
    try {
      replace(await setAdminCouponStopped(coupon.id, stopping));
      showToast(stopping ? "쿠폰을 중지했습니다." : "쿠폰 중지를 풀었습니다.");
    } catch (caught) {
      showToast(caught instanceof ApiError ? caught.message : "바꾸지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusyId(null);
    }
  };

  const head = (
    <AdminPageHead
      title="쿠폰"
      actions={
        state.status === "ready" &&
        !creating && (
          <button type="button" className={adminButton.primary} onClick={() => setCreating(true)}>
            쿠폰 만들기
          </button>
        )
      }
    />
  );

  if (state.status === "loading") {
    return (
      <>
        {head}
        <AdminLoading />
      </>
    );
  }

  if (state.status === "error") {
    return (
      <>
        {head}
        <AdminState
          title="쿠폰을 불러오지 못했습니다."
          description={state.message}
          action={
            <button
              type="button"
              className={adminButton.secondary}
              onClick={() => {
                setState({ status: "loading" });
                setAttempt((value) => value + 1);
              }}
            >
              다시 시도
            </button>
          }
        />
      </>
    );
  }

  const today = seoulToday();

  return (
    <>
      {head}
      <div className="flex flex-col gap-4">
        {creating && (
          <CouponForm
            onCancel={() => setCreating(false)}
            onCreated={(coupon) => {
              setState({ status: "ready", coupons: [coupon, ...state.coupons] });
              setCreating(false);
              showToast("쿠폰을 만들었습니다.");
            }}
          />
        )}

        {state.coupons.length === 0 ? (
          !creating && (
            <AdminCard>
              <AdminState
                icon={<TicketPercent />}
                title="만든 쿠폰이 없습니다."
                description="가입 쿠폰이나 코드 쿠폰을 만들어 보세요."
              />
            </AdminCard>
          )
        ) : (
          <ul className="flex flex-col gap-3">
            {state.coupons.map((coupon) => {
              const status = couponState(coupon, today);
              return (
                <li key={coupon.id}>
                  <AdminCard>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">{coupon.name}</p>
                          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                        </div>
                        <p className="text-sm text-ink">
                          {benefit(coupon)}
                          <span className="ml-2 text-sub">
                            {coupon.minOrderAmount > 0 ? `${formatPrice(coupon.minOrderAmount)} 이상` : "조건 없음"}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        className={adminButton.secondary}
                        disabled={busyId === coupon.id}
                        onClick={() => toggleStopped(coupon)}
                      >
                        {coupon.stopped ? "중지 풀기" : "중지"}
                      </button>
                    </div>
                    <dl className="mt-3 grid grid-cols-[5rem_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-sm sm:grid-cols-[5rem_1fr_5rem_1fr]">
                      <dt className="text-sub">받는 방법</dt>
                      <dd className="text-ink">
                        {[coupon.code && `코드 ${coupon.code}`, coupon.signupAutoIssue && "가입 자동 지급"]
                          .filter(Boolean)
                          .join(" · ")}
                      </dd>
                      <dt className="text-sub">쿠폰 기간</dt>
                      <dd className="text-ink">
                        {formatDate(coupon.startDate)} ~ {formatDate(coupon.endDate)}
                      </dd>
                      <dt className="text-sub">사용 기간</dt>
                      <dd className="text-ink">
                        {coupon.validDays === null ? "쿠폰 기간 끝까지" : `받은 날부터 ${coupon.validDays}일`}
                      </dd>
                      <dt className="text-sub">받음 · 씀</dt>
                      <dd className="text-ink">
                        {coupon.issuedCount.toLocaleString("ko-KR")}장 · {coupon.usedCount.toLocaleString("ko-KR")}장
                      </dd>
                    </dl>
                  </AdminCard>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs text-sub">만든 쿠폰은 고칠 수 없습니다. 바꾸려면 중지하고 새로 만듭니다.</p>
      </div>
    </>
  );
}

type Form = {
  name: string;
  type: CouponType;
  discountAmount: string;
  minOrderAmount: string;
  code: string;
  startDate: string;
  endDate: string;
  validity: "days" | "end";
  validDays: string;
  /** 지급 방법. 둘 다 켜면 코드만 알아도 가입 없이 받을 수 있어 하나만 고르게 합니다. */
  issue: "signup" | "code";
};

function CouponForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: (coupon: AdminCoupon) => void }) {
  // 가입 무료배송 쿠폰을 가장 많이 만들 것이라 그 값으로 채워 둡니다. (CP-06)
  const [form, setForm] = useState<Form>(() => ({
    name: "",
    type: "FREE_SHIPPING",
    discountAmount: "",
    minOrderAmount: "0",
    code: "",
    startDate: seoulToday(),
    endDate: "",
    validity: "days",
    validDays: "30",
    issue: "signup",
  }));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!form.name.trim()) return setError("쿠폰 이름을 입력해 주세요.");
    if (form.type === "AMOUNT" && !form.discountAmount) return setError("할인 금액을 입력해 주세요.");
    if (!form.startDate || !form.endDate) return setError("쿠폰 기간을 입력해 주세요.");
    if (form.validity === "days" && !form.validDays) return setError("사용 기간 일수를 입력해 주세요.");
    if (form.issue === "code" && !form.code.trim()) return setError("쿠폰 코드를 입력해 주세요.");
    setSaving(true);
    try {
      onCreated(
        await createAdminCoupon({
          name: form.name.trim(),
          type: form.type,
          code: form.issue === "code" ? form.code.trim() : null,
          discountAmount: form.type === "AMOUNT" ? Number(form.discountAmount) : null,
          minOrderAmount: Number(form.minOrderAmount || 0),
          startDate: form.startDate,
          endDate: form.endDate,
          validDays: form.validity === "days" ? Number(form.validDays) : null,
          signupAutoIssue: form.issue === "signup",
        }),
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "만들지 못했습니다. 다시 시도해 주세요.");
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <AdminCard title="새 쿠폰">
        <div className="flex flex-col gap-4">
          <AdminField label="쿠폰 이름" htmlFor="coupon-name" note="손님 쿠폰함에 그대로 보입니다">
            <input
              id="coupon-name"
              value={form.name}
              maxLength={50}
              disabled={saving}
              placeholder="예: 가입 무료배송 쿠폰"
              onChange={(event) => set("name", event.target.value)}
              className={cn(adminInput, "border-line")}
            />
          </AdminField>

          <AdminField label="종류">
            <Segmented
              label="쿠폰 종류"
              value={form.type}
              disabled={saving}
              options={[
                { value: "FREE_SHIPPING", label: "무료배송" },
                { value: "AMOUNT", label: "정액 할인" },
              ]}
              onChange={(value) => set("type", value)}
            />
          </AdminField>

          <AdminField
            label="지급 방법"
            note={
              form.issue === "signup"
                ? "아이디·카카오·네이버로 새로 가입하면 바로 들어갑니다"
                : "손님이 쿠폰함에 코드를 입력해 받습니다"
            }
          >
            <Segmented
              label="지급 방법"
              value={form.issue}
              disabled={saving}
              options={[
                { value: "signup", label: "가입 자동 지급" },
                { value: "code", label: "코드 등록" },
              ]}
              onChange={(value) => set("issue", value)}
            />
            {form.issue === "code" && (
              <input
                id="coupon-code"
                aria-label="쿠폰 코드"
                value={form.code}
                maxLength={20}
                disabled={saving}
                autoComplete="off"
                placeholder="쿠폰 코드 (영문·숫자 4~20자)"
                onChange={(event) => set("code", event.target.value.toUpperCase())}
                className={cn(adminInput, "mt-1 border-line uppercase")}
              />
            )}
          </AdminField>

          <div className="grid gap-4 sm:grid-cols-2">
            {form.type === "AMOUNT" && (
              <AdminField label="할인 금액" htmlFor="coupon-discount">
                <PriceInput
                  id="coupon-discount"
                  value={form.discountAmount}
                  disabled={saving}
                  onChange={(value) => set("discountAmount", value)}
                />
              </AdminField>
            )}
            <AdminField
              label="최소 주문 금액"
              htmlFor="coupon-min"
              note={form.type === "AMOUNT" ? "할인 금액보다 커야 합니다" : "상품 금액 기준. 0원이면 조건 없음"}
            >
              <PriceInput
                id="coupon-min"
                value={form.minOrderAmount}
                disabled={saving}
                onChange={(value) => set("minOrderAmount", value)}
              />
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="시작일" htmlFor="coupon-start">
              <input
                id="coupon-start"
                type="date"
                value={form.startDate}
                disabled={saving}
                onChange={(event) => set("startDate", event.target.value)}
                className={cn(adminInput, "border-line")}
              />
            </AdminField>
            <AdminField label="종료일" htmlFor="coupon-end" note="이 날까지만 등록·가입 지급이 됩니다. 쓸 수 있는 날은 사용 기간으로 정합니다">
              <input
                id="coupon-end"
                type="date"
                value={form.endDate}
                min={form.startDate || undefined}
                disabled={saving}
                onChange={(event) => set("endDate", event.target.value)}
                className={cn(adminInput, "border-line")}
              />
            </AdminField>
          </div>

          <AdminField label="사용 기간">
            <Segmented
              label="사용 기간"
              value={form.validity}
              disabled={saving}
              options={[
                { value: "days", label: "받은 날부터" },
                { value: "end", label: "쿠폰 기간 끝까지" },
              ]}
              onChange={(value) => set("validity", value)}
            />
            {form.validity === "days" && (
              <div className="mt-1 flex items-center gap-2">
                {/* adminInput 이 w-full 이라 폭은 감싼 상자로 정합니다. */}
                <div className="w-20 shrink-0">
                  <input
                    aria-label="사용 일수"
                    inputMode="numeric"
                    value={form.validDays}
                    disabled={saving}
                    onChange={(event) => set("validDays", event.target.value.replace(/\D/g, "").slice(0, 3))}
                    className={cn(adminInput, "border-line text-right")}
                  />
                </div>
                <span className="whitespace-nowrap text-sm text-sub">일 (받은 날이 1일째)</span>
              </div>
            )}
          </AdminField>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" className={adminButton.secondary} disabled={saving} onClick={onCancel}>
              취소
            </button>
            <button type="submit" className={adminButton.primary} disabled={saving}>
              {saving ? "만드는 중" : "만들기"}
            </button>
          </div>
        </div>
      </AdminCard>
    </form>
  );
}
