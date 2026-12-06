import { Suspense } from "react";
import { AdminProductEditor } from "@/components/admin/AdminProductEditor";

export default function AdminEditProductPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={null}>
        <AdminProductEditor />
      </Suspense>
    </main>
  );
}
