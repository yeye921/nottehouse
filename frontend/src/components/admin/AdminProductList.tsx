"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import {
  ApiError,
  getAdminCategories,
  getAdminProducts,
  type AdminCategory,
  type AdminProductStatus,
  type AdminProductSummary,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { adminImageUrl } from "@/lib/image";
import { statusLabel } from "./status";
import { AdminPageHead, adminButton, adminInput, adminNotice, StatusBadge, type StatusTone } from "./ui";

type State =
  | { status: "loading" }
  | { status: "done"; products: AdminProductSummary[]; categories: AdminCategory[] }
  | { status: "error"; message: string };

type StatusFilter = AdminProductStatus | "ALL";
const statusFilters: StatusFilter[] = ["ALL", "ON_SALE", "SOLD_OUT", "HIDDEN"];
/** 카테고리 고르기의 "카테고리 없음" */
const NO_CATEGORY = "none";
/** 셀렉트 부품은 빈 값을 항목으로 둘 수 없어서, "모든 카테고리"에 따로 이름을 붙입니다. */
const ALL_CATEGORIES = "all";

const parseStatus = (value: string | null): StatusFilter =>
  statusFilters.includes(value as StatusFilter) ? (value as StatusFilter) : "ALL";

const productTone: Record<AdminProductStatus, StatusTone> = { ON_SALE: "done", SOLD_OUT: "progress", HIDDEN: "neutral" };

function StatusChip({ status }: { status: AdminProductStatus }) {
  return <StatusBadge tone={productTone[status]}>{statusLabel[status]}</StatusBadge>;
}

/** 화면 표시용 할인율. 실제 값은 서버가 같은 방식(소수점 버림)으로 계산합니다. (P-10) */
const discountRate = (product: AdminProductSummary) =>
  product.listPrice ? Math.floor(((product.listPrice - product.price) * 100) / product.listPrice) : 0;

/** 판매가를 위에, 할인하면 할인율과 할인 전 가격을 아래에 작게 둡니다. */
function Price({ product, align = "right" }: { product: AdminProductSummary; align?: "left" | "right" }) {
  return (
    <span className={cn("flex flex-col whitespace-nowrap", align === "right" ? "items-end" : "items-start")}>
      <span className="text-ink">{formatPrice(product.price)}</span>
      {product.listPrice !== null && (
        <span className="text-xs text-sub">
          <span className="text-alert">{discountRate(product)}%</span> 할인 · 정가 {formatPrice(product.listPrice)}
        </span>
      )}
    </span>
  );
}

function CategoryNames({ ids, names }: { ids: number[]; names: Map<number, string> }) {
  const list = ids.map((id) => names.get(id)).filter(Boolean);
  if (list.length === 0) {
    // 카테고리가 없으면 첫 화면에 나오지 않아 눈에 띄게 둡니다. (P-01)
    return <span className="text-progress">카테고리 없음</span>;
  }
  return <span className="text-sub">{list.join(", ")}</span>;
}

/** 관리자 상품 목록 (A-02). 검색·상태·카테고리 고르기는 주소에 담아 뒤로 가기로 돌아올 수 있게 합니다. */
export function AdminProductList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = parseStatus(params.get("status"));
  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";

  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState(q);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAdminProducts(), getAdminCategories()])
      .then(([products, categories]) => {
        if (!cancelled) {
          setState({ status: "done", products: products.products, categories: categories.categories });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof ApiError ? error.message : "잠시 후 다시 시도해 주세요.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const go = (next: { status?: StatusFilter; category?: string; q?: string }) => {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined) continue;
      if (value === "" || value === "ALL") query.delete(key);
      else query.set(key, value);
    }
    const text = query.toString();
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };

  // 상품이 많지 않아 한 번에 받아 화면에서 고릅니다.
  const products = state.status === "done" ? state.products : [];
  const categories = useMemo(() => (state.status === "done" ? state.categories : []), [state]);
  const names = useMemo(() => new Map(categories.map((item) => [item.id, item.name])), [categories]);

  const keyword = q.trim().toLowerCase();
  const inCategory = products.filter((product) =>
    category === ""
      ? true
      : category === NO_CATEGORY
        ? product.categoryIds.length === 0
        : product.categoryIds.includes(Number(category)),
  );
  const matched = inCategory.filter((product) => !keyword || product.name.toLowerCase().includes(keyword));
  const countOf = (value: StatusFilter) =>
    value === "ALL" ? matched.length : matched.filter((product) => product.status === value).length;
  const visible = status === "ALL" ? matched : matched.filter((product) => product.status === status);
  const filtering = status !== "ALL" || category !== "" || keyword !== "";
  const uncategorized = products.filter((product) => product.categoryIds.length === 0).length;

  return (
    <>
      <AdminPageHead
        title="상품"
        actions={
          <Link href="/admin/products/new" className={adminButton.primary}>
            + 새 상품
          </Link>
        }
      />

      {state.status === "done" && uncategorized > 0 && category !== NO_CATEGORY && (
        <button
          type="button"
          onClick={() => go({ category: NO_CATEGORY, status: "ALL" })}
          className={cn(adminNotice.notice, "mb-3 flex w-full items-center justify-between gap-3 text-left")}
        >
          <span>카테고리가 없는 상품 {uncategorized}개는 첫 화면에 나오지 않습니다.</span>
          <span className="shrink-0 font-semibold underline underline-offset-2">보기</span>
        </button>
      )}

      <section className="overflow-hidden rounded-lg border border-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <Tabs value={status} onValueChange={(value) => go({ status: value as StatusFilter })}>
            <TabsList aria-label="판매 상태" className="w-full sm:w-fit">
              {statusFilters.map((value) => (
                <TabsTrigger key={value} value={value} className="px-3">
                  {value === "ALL" ? "전체" : statusLabel[value]}
                  {state.status === "done" && (
                    <span className="text-xs font-normal tabular-nums text-muted-foreground">{countOf(value)}</span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex gap-2">
            <form
              role="search"
              className="relative min-w-0 flex-1 sm:w-56 sm:flex-none"
              onSubmit={(event) => {
                event.preventDefault();
                go({ q: search.trim() });
              }}
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute"
              />
              <input
                type="search"
                aria-label="상품명 검색"
                placeholder="상품명 검색"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  // 다 지우면 바로 전체로 돌아갑니다.
                  if (event.target.value === "") go({ q: "" });
                }}
                className={cn(adminInput, "border-line pl-9 [&::-webkit-search-cancel-button]:appearance-none")}
              />
            </form>
            <Select
              value={category || ALL_CATEGORIES}
              onValueChange={(value) => go({ category: value === ALL_CATEGORIES ? "" : value })}
            >
              <SelectTrigger aria-label="카테고리" className="w-36 shrink-0 bg-white sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value={ALL_CATEGORIES}>모든 카테고리</SelectItem>
                {categories.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </SelectItem>
                ))}
                <SelectItem value={NO_CATEGORY}>카테고리 없음</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {state.status === "loading" && (
          <p role="status" className="py-16 text-center text-sm text-sub">
            불러오고 있습니다.
          </p>
        )}

        {state.status === "error" && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">상품을 불러오지 못했습니다.</p>
            <p className="text-xs text-sub">{state.message}</p>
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

        {state.status === "done" && visible.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">{filtering ? "조건에 맞는 상품이 없습니다." : "등록된 상품이 없습니다."}</p>
            {filtering ? (
              <button
                type="button"
                className={adminButton.secondary}
                onClick={() => {
                  setSearch("");
                  go({ status: "ALL", category: "", q: "" });
                }}
              >
                조건 지우기
              </button>
            ) : (
              <Link href="/admin/products/new" className={adminButton.primary}>
                + 새 상품
              </Link>
            )}
          </div>
        )}

        {state.status === "done" && visible.length > 0 && (
          <>
            {/* 넓은 화면: 표 */}
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="border-b border-line text-left text-xs text-sub">
                  <th className="py-2.5 pl-4 pr-3 font-medium">상품</th>
                  <th className="px-3 py-2.5 font-medium">상태</th>
                  <th className="px-3 py-2.5 text-right font-medium">판매가</th>
                  <th className="px-3 py-2.5 text-right font-medium">옵션</th>
                  <th className="px-3 py-2.5 font-medium">카테고리</th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium">순서</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr
                    key={product.id}
                    onClick={() => router.push(`/admin/products/${product.id}`)}
                    className="cursor-pointer border-b border-line last:border-b-0 hover:bg-surface"
                  >
                    <td className="py-2.5 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <Thumb product={product} />
                        <div className="min-w-0">
                          {/* 줄 전체를 눌러도 되지만, 키보드와 새 탭 열기는 이 링크로 합니다. */}
                          <Link
                            href={`/admin/products/${product.id}`}
                            onClick={(event) => event.stopPropagation()}
                            className="block truncate text-ink hover:underline"
                          >
                            {product.name}
                          </Link>
                          {product.madeToOrder && <p className="text-xs text-sub">주문 후 제작</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusChip status={product.status} />
                    </td>
                    <td className="px-3 py-2.5 text-right text-ink">
                      <Price product={product} />
                    </td>
                    <td className="px-3 py-2.5 text-right text-sub">{product.optionCount}개</td>
                    <td className="max-w-48 truncate px-3 py-2.5 text-xs">
                      <CategoryNames ids={product.categoryIds} names={names} />
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right text-sub">{product.displayOrder}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* 폰: 한 줄씩 */}
            <ul className="md:hidden">
              {visible.map((product) => (
                <li key={product.id} className="border-b border-line last:border-b-0">
                  <Link href={`/admin/products/${product.id}`} className="flex items-center gap-3 px-3 py-2.5 active:bg-paper">
                    <Thumb product={product} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate text-sm text-ink">{product.name}</p>
                      <p className="text-sm text-ink">
                        {formatPrice(product.price)}
                        {product.listPrice !== null && (
                          <span className="ml-1.5 text-xs text-alert">{discountRate(product)}%</span>
                        )}
                      </p>
                      <p className="truncate text-xs">
                        <CategoryNames ids={product.categoryIds} names={names} />
                        <span className="text-sub"> · 옵션 {product.optionCount}개</span>
                      </p>
                    </div>
                    <StatusChip status={product.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

function Thumb({ product }: { product: AdminProductSummary }) {
  return (
    <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-surface">
      {product.thumbnailUrl && (
        <ProductImage
          src={adminImageUrl(product.thumbnailUrl)}
          alt=""
          className={cn("h-full w-full", product.status === "HIDDEN" && "opacity-50")}
        />
      )}
    </div>
  );
}
