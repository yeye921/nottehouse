"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, getAdminProduct, type AdminProductDetail } from "@/lib/api";
import { ProductForm } from "./ProductForm";

type State =
  | { status: "loading" }
  | { status: "ready"; copyOf?: AdminProductDetail; warning?: string };

/** 새 상품 등록. 주소에 `?copy=상품번호`가 있으면 그 상품의 내용으로 채워 시작합니다. (A-02) */
export function AdminProductCreator() {
  const copyId = Number(useSearchParams().get("copy"));
  const shouldCopy = Number.isInteger(copyId) && copyId > 0;
  const [state, setState] = useState<State>(shouldCopy ? { status: "loading" } : { status: "ready" });

  useEffect(() => {
    if (!shouldCopy) return;
    let cancelled = false;
    getAdminProduct(copyId)
      .then((product) => {
        if (!cancelled) setState({ status: "ready", copyOf: product });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // 복사에 실패해도 빈 화면으로 등록은 할 수 있게 합니다.
        setState({
          status: "ready",
          warning:
            error instanceof ApiError && error.status === 404
              ? "복사할 상품을 찾지 못해 빈 화면으로 시작합니다."
              : "복사할 상품을 불러오지 못해 빈 화면으로 시작합니다.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [copyId, shouldCopy]);

  if (state.status === "loading") {
    return (
      <p role="status" className="py-16 text-center text-sm text-sub">
        복사할 상품을 불러오고 있습니다.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {state.warning && (
        <p role="alert" className="rounded-lg bg-point-soft px-4 py-3 text-sm text-point-strong">
          {state.warning}
        </p>
      )}
      <ProductForm key={state.copyOf?.id ?? "new"} product={null} copyOf={state.copyOf} />
    </div>
  );
}
