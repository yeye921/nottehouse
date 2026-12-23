import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <main className="flex w-full flex-1 flex-col justify-center bg-paper px-4 py-16">
      <div className="mx-auto w-full max-w-sm">
      <Suspense fallback={null}>
        <AdminLoginForm />
      </Suspense>
      </div>
    </main>
  );
}
