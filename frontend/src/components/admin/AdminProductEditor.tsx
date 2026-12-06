"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getAdminProduct, type AdminProductDetail } from "@/lib/api";
import { AdminProductDelete } from "./AdminProductDelete";
import { ProductForm } from "./ProductForm";

type State =
  | { status: "loading" }
  | { status: "done"; product: AdminProductDetail }
  | { status: "notFound" }
  | { status: "error"; message: string };

/** 주소의 상품을 불러와 수정 화면을 보여줍니다. */
export function AdminProductEditor() {
  const params = useParams<{ id: string }>();
  const justCreated = useSearchParams().get("saved") === "1";
  const id = Number(params.id);
  const validId = Number.isInteger(id) && id > 0;
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    getAdminProduct(id)
      .then((product) => {
        if (!cancelled) setState({ status: "done", product });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 404) setState({ status: "notFound" });
        else setState({ status: "error", message: error instanceof ApiError ? error.message : "잠시 후 다시 시도해 주세요." });
      });
    return () => {
      cancelled = true;
    };
  }, [id, validId, attempt]);

  if (!validId || state.status === "notFound") {
    return (
      <StateMessage
        title="상품을 찾을 수 없습니다."
        action={<ButtonLink href="/admin/products">상품 목록으로</ButtonLink>}
      />
    );
  }

  if (state.status === "loading") {
    return (
      <p role="status" className="py-16 text-center text-sm text-sub">
        상품을 불러오고 있습니다.
      </p>
    );
  }

  if (state.status === "error") {
    return (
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
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {justCreated && (
        <p role="status" className="rounded-md bg-point-soft px-4 py-3 text-sm text-point-strong">
          등록했습니다. 판매 상태가 &quot;숨김&quot;이면 고객 화면에 보이지 않습니다.
        </p>
      )}
      {/* 상품이 바뀌면 입력 내용을 새로 채웁니다. */}
      <ProductForm key={state.product.id} product={state.product} />
      <AdminProductDelete productId={state.product.id} productName={state.product.name} />
    </div>
  );
}
