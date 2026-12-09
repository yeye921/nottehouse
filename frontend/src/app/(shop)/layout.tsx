import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { FreeShippingBar, FreeShippingBarFrame } from "@/components/layout/FreeShippingBar";
import { Header } from "@/components/layout/Header";
import { Toaster } from "@/components/ui/Toast";

/** 고객 화면의 머리말·꼬리말. 관리자 화면(/admin)에는 나오지 않습니다. */
export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<FreeShippingBarFrame />}>
        <FreeShippingBar />
      </Suspense>
      <Header />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
      <Toaster />
    </>
  );
}
