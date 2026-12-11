"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { CopyButton } from "@/components/ui/CopyButton";
import { Input } from "@/components/ui/Input";
import { StateMessage } from "@/components/ui/StateMessage";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  getMe,
  getMyOrders,
  withdraw,
  type CustomerOrderStatus,
  type MemberOrderSummary,
  type MemberProfile,
} from "@/lib/api";
import { notifyAuthChange } from "@/lib/authEvents";
import { cn } from "@/lib/cn";
import { memberDisplayName, providerLabel } from "@/lib/member";
import { customerStatusLabel } from "@/lib/order-labels";

// 탈퇴한 뒤에도 주문 조회로 확인·취소·반품할 수 있게 주문번호를 미리 보여줄 주문
const OPEN_STATUSES: CustomerOrderStatus[] = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "CANCEL_REQUESTED",
];

// 진행 중인 주문은 상태를 작은 칩으로 보여줍니다. 결제 직후·준비 중은 포인트 색, 그 밖은 옅은 회색입니다.
const statusChip: Record<CustomerOrderStatus, string> = {
  PAID: "bg-point-soft text-point-strong",
  PREPARING: "bg-point-soft text-point-strong",
  SHIPPED: "bg-surface text-ink",
  CANCEL_REQUESTED: "bg-surface text-sub",
  CANCELED: "bg-surface text-sub",
};

type State =
  | { status: "loading" }
  | { status: "ready"; me: MemberProfile; openOrders: MemberOrderSummary[] }
  | { status: "error" };

/** 회원 탈퇴 (M-13). 아이디 회원은 비밀번호를, 카카오·네이버 회원은 확인 체크만 받습니다. */
export function WithdrawForm() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMe(), getMyOrders()])
      .then(([me, list]) => {
        if (cancelled) return;
        setState({
          status: "ready",
          me,
          openOrders: list.orders.filter((order) =>
            OPEN_STATUSES.includes(order.status),
          ),
        });
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        if (caught instanceof ApiError && caught.status === 401) {
          router.replace("/login?next=/mypage/withdraw");
          return;
        }
        setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [router, attempt]);

  if (state.status === "loading") {
    return (
      <div role="status" className="mt-1.5 flex flex-col gap-6">
        <span className="sr-only">불러오고 있습니다</span>
        <div className="h-5 w-2/3 animate-pulse bg-surface" />
        <div className="h-28 animate-pulse bg-surface" />
        <div className="h-48 animate-pulse bg-surface" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        title="회원 정보를 불러오지 못했습니다."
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

  const { me, openOrders } = state;
  const needsPassword = me.provider === "ID";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (needsPassword && !password) {
      setError("비밀번호를 입력해 주세요.");
      return;
    }
    if (!confirmed) {
      setError("안내를 확인하고 체크해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await withdraw(needsPassword ? password : undefined);
      notifyAuthChange();
      showToast("탈퇴했습니다.");
      router.replace("/");
    } catch (caught) {
      setSubmitting(false);
      if (caught instanceof ApiError && caught.code === "LOGIN_REQUIRED") {
        router.replace("/login?next=/mypage/withdraw");
        return;
      }
      setError(
        caught instanceof ApiError
          ? caught.message
          : "탈퇴하지 못했습니다. 다시 시도해 주세요.",
      );
    }
  };

  const sectionTitle = "text-lg font-semibold text-ink";

  return (
    <div className="flex flex-col">
      <p className="mt-2 text-sm text-sub">
        {needsPassword
          ? `${memberDisplayName(me)}님(${me.loginId}) 계정을 탈퇴합니다.`
          : `${memberDisplayName(me)}님의 ${providerLabel[me.provider]} 로그인 계정을 탈퇴합니다.`}
      </p>

      <section aria-labelledby="withdraw-notice" className="mt-10">
        <h2 id="withdraw-notice" className={sectionTitle}>
          탈퇴 전에 확인해 주세요
        </h2>
        <ol className="mt-3 divide-y divide-line border-y border-line">
          <NoticeItem number={1} title="회원 정보가 바로 지워집니다">
            아이디, 이름, 휴대폰 번호, 이메일과 쿠폰이 지워지며 되돌릴 수
            없습니다.
          </NoticeItem>
          <NoticeItem number={2} title="주문은 주문 조회에서 확인합니다">
            <Link
              href="/order-lookup"
              className="text-point-strong underline underline-offset-2"
            >
              주문 조회
            </Link>
            에서 주문번호와 휴대폰 번호로 확인, 취소, 반품할 수 있습니다.
          </NoticeItem>
          <NoticeItem
            number={3}
            title="다시 가입해도 기존 내역은 복구되지 않습니다"
          >
            같은 아이디로 가입해도 예전 주문은 보이지 않습니다.
          </NoticeItem>
        </ol>
      </section>

      {openOrders.length > 0 && (
        <section
          aria-labelledby="withdraw-orders"
          className="mt-6 rounded-lg bg-point-soft px-5 py-5"
        >
          <h2
            id="withdraw-orders"
            className="text-sm font-semibold text-point-strong"
          >
            진행 중인 주문이 {openOrders.length}건 있습니다
          </h2>
          <p className="mt-1 break-keep text-pretty text-sm text-sub">
            탈퇴 후 주문 조회에 쓸 주문번호를 복사해 두세요.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {openOrders.map((order) => (
              <li
                key={order.orderNumber}
                className="flex items-center justify-between gap-3 rounded-md bg-white px-4 py-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="flex min-w-0 flex-col items-start gap-1 text-sm md:flex-row md:items-center md:gap-2">
                    <span
                      className={cn(
                        "shrink-0 rounded-sm px-1.5 py-0.5 text-xs font-semibold",
                        statusChip[order.status],
                      )}
                    >
                      {customerStatusLabel[order.status]}
                    </span>
                    <span className="max-w-full truncate text-ink">
                      {order.orderName}
                    </span>
                  </p>
                  <p className="text-xs text-sub">{order.orderNumber}</p>
                </div>
                <CopyButton value={order.orderNumber} label="주문번호" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-labelledby="withdraw-confirm"
        className="mt-12 flex flex-col"
      >
        <h2 id="withdraw-confirm" className={sectionTitle}>
          탈퇴 확인
        </h2>
        <div className="mt-4 flex flex-col gap-5">
          {needsPassword ? (
            <Input
              label="비밀번호"
              type="password"
              autoComplete="current-password"
              placeholder="비밀번호 입력"
              value={password}
              disabled={submitting}
              onChange={(event) => setPassword(event.target.value)}
            />
          ) : (
            <p className="break-keep text-sm text-sub">
              {providerLabel[me.provider]} 로그인 회원은 비밀번호 없이 확인
              체크만 하면 탈퇴됩니다.
            </p>
          )}

          <Checkbox
            label="안내를 모두 확인했으며 탈퇴합니다."
            checked={confirmed}
            disabled={submitting}
            onChange={(event) => setConfirmed(event.target.checked)}
          />

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}

          <div className="mt-2 flex gap-2">
            <ButtonLink
              href="/mypage"
              variant="secondary"
              size="lg"
              className="flex-1"
            >
              취소
            </ButtonLink>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="flex-1"
            >
              {submitting ? "탈퇴하고 있습니다" : "탈퇴하기"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function NoticeItem({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3 py-4">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
        {number}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="break-keep text-pretty text-sm text-sub">{children}</p>
      </div>
    </li>
  );
}
