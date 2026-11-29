import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `장바구니 | ${site.brandName}`,
};

export default function CartPage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <h1 className="mb-6 text-lg font-semibold text-ink">장바구니</h1>
      <CartView />
    </main>
  );
}
