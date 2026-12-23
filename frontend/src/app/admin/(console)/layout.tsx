import { Suspense, type ReactNode } from "react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminConfirmProvider } from "@/components/admin/ui";
import { Toaster } from "@/components/ui/Toast";

// 로그인 확인은 브라우저에서 하므로, 그동안 보여줄 자리를 둡니다.
export default function AdminConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="py-20 text-center text-sm text-sub">
          확인하고 있습니다.
        </p>
      }
    >
      <AdminGuard>
        <AdminConfirmProvider>{children}</AdminConfirmProvider>
      </AdminGuard>
      <Toaster placement="top" />
    </Suspense>
  );
}
