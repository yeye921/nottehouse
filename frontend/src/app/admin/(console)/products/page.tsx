import { Suspense } from "react";
import { AdminProductList } from "@/components/admin/AdminProductList";

export default function AdminProductsPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6">
      <Suspense fallback={null}>
        <AdminProductList />
      </Suspense>
    </main>
  );
}
