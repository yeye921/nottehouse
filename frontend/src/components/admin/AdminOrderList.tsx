"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Input } from "@/components/shadcn/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Icon } from "@/components/ui/Icon";
import {
  ApiError,
  getAdminOrders,
  type AdminListedOrderStatus,
  type AdminOrderListResponse,
  type AdminOrderSummary,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { AdminPageHead, adminButton } from "./ui";
import { listedStatuses, orderStatusLabel, returnStatusLabel, returnTypeLabel } from "./orderLabels";

type State =
  | { status: "loading" }
  | { status: "done"; key: string; data: AdminOrderListResponse }
  | { status: "error"; key: string; message: string };

function parseStatus(value: string | null): AdminListedOrderStatus | undefined {
  return listedStatuses.find((status) => status === value);
}

/** 주문 상태 표시. 손이 가야 하는 상태만 눈에 띄게 칠합니다. */
export function OrderStatusChip({ status }: { status: AdminOrderSummary["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-sm px-2 text-xs",
        status === "PAID" && "bg-point-soft text-point-strong",
        status === "CANCEL_REQUESTED" && "bg-point-soft font-semibold text-danger",
        status !== "PAID" && status !== "CANCEL_REQUESTED" && "bg-surface text-sub",
      )}
    >
      {orderStatusLabel[status]}
    </span>
  );
}

function ReturnChip({ order }: { order: AdminOrderSummary }) {
  if (!order.openReturn) return null;
  return (
    <span className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-sm border border-point-soft px-2 text-xs text-point-strong">
      {returnTypeLabel[order.openReturn.type]} {returnStatusLabel[order.openReturn.status]}
    </span>
  );
}

/** 처리할 일 한 칸 */
function TodoCard({
  label,
  count,
  active,
  urgent,
  onClick,
}: {
  label: string;
  count: number | undefined;
  active: boolean;
  urgent?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-lg border bg-white px-4 py-3 text-left hover:border-ink",
        active ? "border-ink" : "border-line",
      )}
    >
      <span className="text-xs text-sub">{label}</span>
      <span
        className={cn(
          "text-xl font-semibold",
          count && urgent ? "text-danger" : count ? "text-ink" : "text-mute",
        )}
      >
        {count ?? "–"}
      </span>
    </button>
  );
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
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // 탭·페이지를 바꾼 직후에는 새 응답이 올 때까지 이전 목록을 흐리게 보여줍니다.
  const current = state.status !== "loading" && state.key === key ? state : null;
  const data = state.status === "done" ? state.data : null;
  const counts = data?.counts;
  const openReturns = data?.openReturnCount;
  const confirming = counts?.CONFIRMING ?? 0;

  const filters: { key: string; label: string; count?: number; selected: boolean; onSelect: () => void }[] = [
    { key: "all", label: "전체 주문", selected: !returnsOpen && !status, onSelect: () => go({ q }) },
    ...listedStatuses.map((item) => ({
      key: item,
      label: orderStatusLabel[item],
      count: counts?.[item],
      selected: !returnsOpen && status === item,
      onSelect: () => go({ status: item, q }),
    })),
    { key: "returns", label: "반품·교환", count: openReturns, selected: returnsOpen, onSelect: () => go({ returns: true, q }) },
  ];
  const selectedFilter = filters.find((filter) => filter.selected) ?? filters[0];

  return (
    <>
      <AdminPageHead title="주문" />

      {/* 처리할 일. 누르면 그 주문만 봅니다. */}
      <div className="mb-3 grid grid-cols-3 gap-2 sm:mb-4 sm:gap-3">
        <TodoCard
          label="발송 준비할 주문"
          count={counts?.PAID}
          active={!returnsOpen && status === "PAID"}
          onClick={() => go({ status: "PAID" })}
        />
        <TodoCard
          label="취소 요청"
          count={counts?.CANCEL_REQUESTED}
          urgent
          active={!returnsOpen && status === "CANCEL_REQUESTED"}
          onClick={() => go({ status: "CANCEL_REQUESTED" })}
        />
        <TodoCard label="반품·교환" count={openReturns} active={returnsOpen} onClick={() => go({ returns: true })} />
      </div>

      {confirming > 0 && status !== "CONFIRMING" && (
        <button
          type="button"
          onClick={() => go({ status: "CONFIRMING" })}
          className="mb-3 flex w-full items-center justify-between gap-3 rounded-lg bg-point-soft px-4 py-3 text-left text-sm text-point-strong"
        >
          <span>결제 확인 중인 주문 {confirming}건. 오래 남아 있으면 토스 상점관리자에서 결제를 확인해 주세요.</span>
          <span className="shrink-0 font-semibold underline underline-offset-2">보기</span>
        </button>
      )}

      <section className="overflow-hidden rounded-lg border border-line bg-white">
        <div className="flex gap-2 border-b border-line p-3 sm:p-4">
          <Select
            value={selectedFilter.key}
            onValueChange={(key) => filters.find((filter) => filter.key === key)?.onSelect()}
          >
            <SelectTrigger aria-label="주문 상태" className="w-36 shrink-0 bg-white sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {filters.map((filter) => (
                <SelectItem key={filter.key} value={filter.key}>
                  {filter.label}
                  {filter.count !== undefined && <span className="text-xs text-muted-foreground">{filter.count}</span>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <form
            role="search"
            className="relative min-w-0 flex-1 sm:max-w-64"
            onSubmit={(event) => {
              event.preventDefault();
              go({ status, returns: returnsOpen, q: search.trim() });
            }}
          >
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute" />
            <Input
              type="search"
              aria-label="주문번호 검색"
              placeholder="주문번호 검색"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                if (event.target.value === "" && q) go({ status, returns: returnsOpen });
              }}
              className="bg-white pl-9 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </form>
        </div>

        {!current && !data && (
          <p role="status" className="py-16 text-center text-sm text-sub">
            불러오고 있습니다.
          </p>
        )}

        {current?.status === "error" && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">주문을 불러오지 못했습니다.</p>
            <p className="text-xs text-sub">{current.message}</p>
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
          </div>
        )}

        {data && data.orders.length === 0 && current?.status === "done" && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">
              {q ? `"${q}"로 찾은 주문이 없습니다.` : returnsOpen ? "처리 중인 반품·교환 신청이 없습니다." : "주문이 없습니다."}
            </p>
            {q && (
              <button
                type="button"
                className={adminButton.secondary}
                onClick={() => {
                  setSearch("");
                  go({ status, returns: returnsOpen });
                }}
              >
                검색 지우기
              </button>
            )}
          </div>
        )}

        {data && data.orders.length > 0 && (
          <div className={cn(!current && "opacity-50")}>
            {/* 넓은 화면: 표 */}
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="border-b border-line text-left text-xs text-sub">
                  <th className="py-2.5 pl-4 pr-3 font-normal">주문</th>
                  <th className="px-3 py-2.5 font-normal">주문자</th>
                  <th className="px-3 py-2.5 font-normal">상품</th>
                  <th className="px-3 py-2.5 text-right font-normal">결제 금액</th>
                  <th className="py-2.5 pl-3 pr-4 font-normal">상태</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr
                    key={order.orderNumber}
                    onClick={() => router.push(`/admin/orders/${order.orderNumber}`)}
                    className="cursor-pointer border-b border-line last:border-b-0 hover:bg-paper"
                  >
                    <td className="py-3 pl-4 pr-3">
                      <Link
                        href={`/admin/orders/${order.orderNumber}`}
                        onClick={(event) => event.stopPropagation()}
                        className="font-medium text-ink hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-sub">{formatDateTime(order.orderedAt)}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink">{order.ordererName}</td>
                    <td className="max-w-64 truncate px-3 py-3 text-sub">{order.orderName}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-ink">{formatPrice(order.totalAmount)}</td>
                    <td className="py-3 pl-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        <OrderStatusChip status={order.status} />
                        <ReturnChip order={order} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* 폰: 한 줄씩 */}
            <ul className="md:hidden">
              {data.orders.map((order) => (
                <li key={order.orderNumber} className="border-b border-line last:border-b-0">
                  <Link
                    href={`/admin/orders/${order.orderNumber}`}
                    className="flex flex-col gap-1 px-3 py-3 active:bg-paper"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-ink">{order.ordererName}</span>
                      <span className="shrink-0 text-sm text-ink">{formatPrice(order.totalAmount)}</span>
                    </div>
                    <p className="truncate text-sm text-sub">{order.orderName}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-mute">
                        {order.orderNumber} · {formatDateTime(order.orderedAt)}
                      </span>
                      <span className="flex shrink-0 gap-1">
                        <ReturnChip order={order} />
                        <OrderStatusChip status={order.status} />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {data.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
                <span className="text-xs text-sub">
                  {data.totalCount.toLocaleString("ko-KR")}건 · {page} / {data.totalPages}쪽
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={adminButton.secondary}
                    disabled={page <= 1}
                    onClick={() => go({ status, returns: returnsOpen, q, page: page - 1 })}
                  >
                    이전
                  </button>
                  <button
                    type="button"
                    className={adminButton.secondary}
                    disabled={page >= data.totalPages}
                    onClick={() => go({ status, returns: returnsOpen, q, page: page + 1 })}
                  >
                    다음
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
