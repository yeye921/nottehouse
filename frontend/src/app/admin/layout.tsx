import type { Metadata } from "next";
import type { ReactNode } from "react";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `관리자 | ${site.brandName}`,
  // 관리자 화면은 검색에 나오지 않게 합니다.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col bg-white">{children}</div>;
}
