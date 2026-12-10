"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import {
  ApiError,
  getAdminOrders,
  type AdminListedOrderStatus,
  type AdminOrderListResponse,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { listedStatuses, orderStatusLabel, returnStatusLabel, returnTypeLabel } from "./orderLabels";

type State =
  | { status: "loading" }
  | { status: "done"; key: string; data: AdminOrderListResponse }
  | { status: "error"; key: string; message: string };

function parseStatus(value: string | null): AdminListedOrderStatus | undefined {
  return listedStatuses.find((status) => status === value);
}

/**
 * 관리자 주문 목록 (A-05). 고른 탭·검색어·페이지는 주소에 담아 뒤로 가기로 돌아올 수 있게 합니다.
 * "반품·교환" 탭은 상태가 아니라 처리 중인 반품·교환 신청이 있는 주문을 봅니다. (A-14)
 */
export function AdminOrderList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const returnsOpen = params.get("returns") === "OPEN";
  const status = returnsOpen ? undefined : parseStatus(params.get("status"));
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const key = `${returnsOpen ? "returns" : (status ?? "")}|${q}|${page}`;

  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState(q);

  useEffect(() => {
    let cancelled = false;
    getAdminOrders({ status, returns: returnsOpen ? "OPEN" : undefined, q, page })
      .then((data) => {
        if (!cancelled) setState({ status: "done", key, data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            key,
            message: error instanceof ApiError ? error.message : "잠시 후 다시 시도해 주세요.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [status, returnsOpen, q, page, key, attempt]);

  const go = (next: { status?: AdminListedOrderStatus; returns?: boolean; q?: string; page?: number }) => {
    const nextParams = new URLSearchParams();
    if (next.returns) nextParams.set("returns", "OPEN");
    else if (next.status) nextParams.set("status", next.status);
    if (next.q) nextParams.set("q", next.q);
    if (next.page && next.page > 1) nextParams.set("page", String(next.page));
    const query = nextParams.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    go({ q: search.trim() });
  };

  // 탭·페이지를 바꾼 직후에는 새 응답이 올 때까지 이전 목록을 흐리게 보여줍니다.
  const current = state.status !== "loading" && state.key === key ? state : null;
  const data = state.status === "done" ? state.data : null;
  const counts = data?.counts;
  const cancelRequests = counts?.CANCEL_REQUESTED ?? 0;
  const confirming = counts?.CONFIRMING ?? 0;
  const openReturns = data?.openReturnCount ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold text-ink">주문</h1>

      {cancelRequests > 0 && (
        <button
          type="button"
          onClick={() => go({ status: "CANCEL_REQUESTED" })}
          className="rounded-md bg-surface px-4 py-3 text-left text-sm text-danger"
        >
          취소 요청 {cancelRequests}건이 있습니다. 발송 전에 먼저 확인해 주세요.
        </button>
      )}
      {openReturns > 0 && !returnsOpen && (
        <button
          type="button"
          onClick={() => go({ returns: true })}
          className="rounded-md bg-surface px-4 py-3 text-left text-sm text-ink"
        >
          처리 중인 반품·교환 신청이 있는 주문이 {openReturns}건 있습니다.
        </button>
      )}
      {confirming > 0 && (
        <button
          type="button"
          onClick={() => go({ status: "CONFIRMING" })}
          className="rounded-md bg-surface px-4 py-3 text-left text-sm text-ink"
        >
          결제 확인 중인 주문 {confirming}건이 있습니다. 오래 남아 있으면 토스 상점관리자에서 결제를 확인해 주세요.
        </button>
      )}

      <form role="search" onSubmit={handleSearch} className="flex gap-2">
        <label htmlFor="order-search" className="sr-only">
          주문번호 검색
        </label>
        <input
          id="order-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="주문번호로 찾기 (일부만 입력해도 됩니다)"
          className="h-11 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-base text-ink placeholder:text-mute focus:border-point focus:outline-none"
        />
        <Button type="submit" variant="secondary">
          찾기
        </Button>
      </form>
      {q && (
        <p className="text-sm text-sub">
          &quot;{q}&quot;로 찾은 결과입니다.{" "}
          <button
            type="button"
            className="text-point underline underline-offset-2"
            onClick={() => {
              setSearch("");
              go({ status, returns: returnsOpen });
            }}
          >
            검색 지우기
          </button>
        </p>
      )}

      <nav aria-label="주문 상태" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 whitespace-nowrap">
          {[undefined, ...listedStatuses].map((tab) => {
            const selected = !returnsOpen && tab === status;
            const count = tab ? counts?.[tab] : undefined;
            return (
              <li key={tab ?? "all"}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => go({ status: tab, q })}
                  className={cn(
                    "h-9 rounded-full border px-3 text-sm",
                    selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink",
                  )}
                >
                  {tab ? orderStatusLabel[tab] : "전체"}
                  {count !== undefined && <span className="ml-1 opacity-70">{count}</span>}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-pressed={returnsOpen}
              onClick={() => go({ returns: true, q })}
              className={cn(
                "h-9 rounded-full border px-3 text-sm",
                returnsOpen ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink",
              )}
            >
              반품·교환
              {data && <span className="ml-1 opacity-70">{openReturns}</span>}
            </button>
          </li>
        </ul>
      </nav>

      {!current && !data && (
        <p role="status" className="py-16 text-center text-sm text-sub">
          주문을 불러오고 있습니다.
        </p>
      )}

      {current?.status === "error" && (
        <StateMessage
          title="주문을 불러오지 못했습니다."
          description={current.message}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setState({ status: "loading" });
                setAttempt((value) => value + 1);
              }}
            >
              다시 시도
            </Button>
          }
        />
      )}

      {data && data.orders.length === 0 && current?.status === "done" && (
        <StateMessage
          title={q ? "찾는 주문이 없습니다." : returnsOpen ? "처리 중인 반품·교환 신청이 없습니다." : "주문이 없습니다."}
        />
      )}

      {data && data.orders.length > 0 && (
        <div className={cn("flex flex-col gap-4", !current && "opacity-50")}>
          <ul className="border-t border-line">
            {data.orders.map((order) => (
              <li key={order.orderNumber} className="border-b border-line">
                <Link
                  href={`/admin/orders/${order.orderNumber}`}
                  className="flex items-start justify-between gap-3 px-3 py-3 hover:bg-surface"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm text-ink">
                      {order.ordererName} · {order.orderName}
                    </p>
                    <p className="text-xs text-sub">
                      {order.orderNumber} · {formatDateTime(order.orderedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-ink">{formatPrice(order.totalAmount)}</span>
                    <span
                      className={cn(
                        "rounded-sm px-2 py-0.5 text-xs",
                        order.status === "PAID" ? "bg-point-soft text-point-strong" : "bg-surface text-sub",
                        order.status === "CANCEL_REQUESTED" && "text-danger",
                      )}
                    >
                      {orderStatusLabel[order.status]}
                    </span>
                    {order.openReturn && (
                      <span className="rounded-sm bg-surface px-2 py-0.5 text-xs text-point-strong">
                        {returnTypeLabel[order.openReturn.type]} {returnStatusLabel[order.openReturn.status]}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => go({ status, returns: returnsOpen, q, page: page - 1 })}
              >
                이전
              </Button>
              <span className="text-sub">
                {page} / {data.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= data.totalPages}
                onClick={() => go({ status, returns: returnsOpen, q, page: page + 1 })}
              >
                다음
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
