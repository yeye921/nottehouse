import { Suspense } from "react";
import { AdminOrderDetail } from "@/components/admin/AdminOrderDetail";

export default function AdminOrderPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={null}>
        <AdminOrderDetail />
      </Suspense>
    </main>
  );
}
