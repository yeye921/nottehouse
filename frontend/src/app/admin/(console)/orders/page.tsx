import { Suspense } from "react";
import { AdminOrderList } from "@/components/admin/AdminOrderList";

export default function AdminOrdersPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6">
      <Suspense fallback={null}>
        <AdminOrderList />
      </Suspense>
    </main>
  );
}
