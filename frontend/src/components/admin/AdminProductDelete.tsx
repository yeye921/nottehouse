"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, deleteAdminProduct } from "@/lib/api";

type Props = {
  productId: number;
  productName: string;
};

/** 상품 수정 화면 아래의 상품 삭제 (A-13) */
export function AdminProductDelete({ productId, productName }: Props) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`"${productName}" 상품을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`)) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminProduct(productId);
      router.replace("/admin/products?deleted=1");
    } catch (caught: unknown) {
      // 다른 창에서 이미 지웠으면 목록으로 보냅니다.
      if (caught instanceof ApiError && caught.status === 404) {
        router.replace("/admin/products?deleted=1");
        return;
      }
      setError(caught instanceof ApiError ? caught.message : "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      setDeleting(false);
    }
  };

  return (
    <section className="flex flex-col items-start gap-2 border-t border-line pt-6">
      <h2 className="text-base font-semibold text-ink">상품 삭제</h2>
      <p className="text-sm text-sub">
        삭제한 상품은 관리자 목록과 쇼핑몰에서 사라지고 되돌릴 수 없습니다. 지난 주문 내역은 그대로 남습니다.
        잠시 내리기만 하려면 판매 상태를 &quot;숨김&quot;으로 바꿔 주세요.
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="mt-1 h-11 rounded-md border border-line bg-white px-4 text-sm text-danger hover:border-danger disabled:opacity-50"
      >
        {deleting ? "삭제하고 있습니다" : "상품 삭제"}
      </button>
    </section>
  );
}
