"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PackageX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/shadcn/button";
import { ApiError, getAdminProduct, type AdminProductDetail } from "@/lib/api";
import { ProductForm } from "./ProductForm";
import { AdminLoading, AdminState } from "./ui";

type State =
  | { status: "loading" }
  | { status: "done"; product: AdminProductDetail }
  | { status: "notFound" }
  | { status: "error"; message: string };

/** 주소의 상품을 불러와 수정 화면을 보여줍니다. */
export function AdminProductEditor() {
  const params = useParams<{ id: string }>();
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
      <AdminState
        icon={<PackageX />}
        title="상품을 찾을 수 없습니다"
        description="이미 삭제했거나 주소가 잘못되었습니다."
        action={
          <Button asChild variant="outline">
            <Link href="/admin/products">상품 목록으로</Link>
          </Button>
        }
      />
    );
  }

  if (state.status === "loading") {
    return (
      <AdminLoading label="상품을 불러오고 있습니다" />
    );
  }

  if (state.status === "error") {
    return (
      <AdminState
        icon={<TriangleAlert />}
        title="상품을 불러오지 못했습니다"
        description={state.message}
        action={
          <Button
            variant="outline"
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

  // 상품이 바뀌면 입력 내용을 새로 채웁니다.
  return <ProductForm key={state.product.id} product={state.product} />;
}
