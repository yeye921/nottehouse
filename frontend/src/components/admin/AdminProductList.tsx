"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getAdminProducts, type AdminProductSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { adminImageUrl } from "@/lib/image";
import { statusLabel } from "./status";

type State =
  | { status: "loading" }
  | { status: "done"; products: AdminProductSummary[] }
  | { status: "error"; message: string };

/** 관리자 상품 목록 (A-02) */
export function AdminProductList() {
  const justDeleted = useSearchParams().get("deleted") === "1";
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getAdminProducts()
      .then((data) => {
        if (!cancelled) setState({ status: "done", products: data.products });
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-ink">상품</h1>
        <ButtonLink href="/admin/products/new">새 상품 등록</ButtonLink>
      </div>

      {justDeleted && (
        <p role="status" className="rounded-md bg-point-soft px-4 py-3 text-sm text-point-strong">
          상품을 삭제했습니다.
        </p>
      )}

      {state.status === "loading" && (
        <p role="status" className="py-16 text-center text-sm text-sub">
          상품을 불러오고 있습니다.
        </p>
      )}

      {state.status === "error" && (
        <StateMessage
          title="상품을 불러오지 못했습니다."
          description={state.message}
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

      {state.status === "done" && state.products.length === 0 && (
        <StateMessage title="등록된 상품이 없습니다." description="새 상품을 등록해 보세요." />
      )}

      {state.status === "done" && state.products.length > 0 && (
        <ul className="border-t border-line">
          {state.products.map((product) => (
            <li key={product.id} className="border-b border-line">
              <Link
                href={`/admin/products/${product.id}`}
                className="flex items-center gap-3 px-3 py-3 hover:bg-surface"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-surface">
                  {product.thumbnailUrl && (
                    <ProductImage
                      src={adminImageUrl(product.thumbnailUrl)}
                      alt=""
                      className={cn("h-full w-full", product.status === "HIDDEN" && "opacity-50")}
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-sm text-ink">{product.name}</p>
                  <p className="text-xs text-sub">
                    {formatPrice(product.price)}
                    {product.listPrice !== null && ` (정가 ${formatPrice(product.listPrice)})`} · 옵션{" "}
                    {product.optionCount}개
                    {product.madeToOrder && " · 주문 후 제작"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={cn(
                      "rounded-sm px-2 py-0.5 text-xs",
                      product.status === "ON_SALE" ? "bg-point-soft text-point-strong" : "bg-surface text-sub",
                    )}
                  >
                    {statusLabel[product.status]}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
