import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { TopBar } from "@/components/layout/Header";
import { Wall } from "@/components/layout/Wall";

/** 첫 화면을 뺀 고객 화면. 위에 붙는 머리말과 흰 벽 안에 화면을 둡니다. */
export default function InnerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TopBar />
      <Wall>{children}</Wall>
      <Footer />
    </>
  );
}
