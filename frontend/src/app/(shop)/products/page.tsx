import type { Metadata } from "next";
import { Suspense } from "react";
import { FloorSkeleton, RoomGrid, roomClass } from "@/components/home/FloorSection";
import { ProductCard } from "@/components/product/ProductCard";
import { StateMessage } from "@/components/ui/StateMessage";
import { site } from "@/config/site";
import { getProducts } from "@/lib/api";
import { imageUrl } from "@/lib/image";

export const metadata: Metadata = {
  title: `전체 상품 | ${site.brandName}`,
};

/** 전체 상품. 층 구분 없이 판매 중·품절 상품을 노출 순서대로 한 번에 보여줍니다. (P-01) */
export default function ProductsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="px-4 pb-4 pt-6 text-xl font-semibold text-ink md:px-8 md:pb-5 md:pt-10">전체 상품</h1>
      <Suspense fallback={<FloorSkeleton />}>
        <ProductList />
      </Suspense>
    </main>
  );
}

async function ProductList() {
  const { products } = await getProducts();

  if (products.length === 0) {
    return (
      <div className="border-t border-floorline">
        <StateMessage title="아직 등록된 상품이 없습니다." description="곧 새로운 상품으로 찾아뵙겠습니다." />
      </div>
    );
  }

  return (
    <section aria-label="전체 상품" className="flex flex-1 flex-col">
      <p className="border-t border-floorline px-4 py-3 text-xs text-sub md:px-8">{products.length}개</p>
      <RoomGrid>
        {products.map((product) => (
          <li key={product.id} className={roomClass}>
            <ProductCard
              href={`/products/${product.id}`}
              name={product.name}
              price={product.price}
              imageUrl={imageUrl(product.thumbnailUrl)}
              soldOut={product.status === "SOLD_OUT"}
            />
          </li>
        ))}
      </RoomGrid>
    </section>
  );
}
