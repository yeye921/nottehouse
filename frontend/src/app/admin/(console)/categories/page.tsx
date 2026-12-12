import { AdminCategoryManager } from "@/components/admin/AdminCategoryManager";

// 관리자 화면은 브라우저에서 로그인을 확인한 뒤에야 그려져서, 빠른 화면 전환 검사(instant)를 할 수 없습니다.
export const instant = false;

export default function AdminCategoriesPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6">
      <AdminCategoryManager />
    </main>
  );
}
