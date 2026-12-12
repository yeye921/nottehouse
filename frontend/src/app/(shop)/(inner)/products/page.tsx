import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { StateMessage } from "@/components/ui/StateMessage";
import { site } from "@/config/site";
import { getProducts } from "@/lib/api";
import { imageUrl } from "@/lib/image";

export const metadata: Metadata = {
  title: `전체 상품 | ${site.brandName}`,
};

// 첫 화면의 층과 달리 칸 사이 선 없이 간격으로만 나눕니다.
const gridClass = "grid grid-cols-2 lg:grid-cols-4";

/** 전체 상품. 층 구분 없이 판매 중·품절 상품을 노출 순서대로 한 번에 보여줍니다. (P-01) */
export default function ProductsPage() {
  return (
    <main className="flex flex-1 flex-col pb-6 md:pb-10">
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductList />
      </Suspense>
    </main>
  );
}

function Title({ count }: { count?: number }) {
  return (
    <h1 className="flex items-baseline gap-2 px-4 pb-1 pt-6 text-xl font-semibold text-ink md:px-8 md:pt-10 lg:px-11">
      전체 상품
      {count !== undefined && <span className="text-sm font-normal text-sub">{count}개</span>}
    </h1>
  );
}

async function ProductList() {
  const { products } = await getProducts();

  if (products.length === 0) {
    return (
      <>
        <Title count={0} />
        <StateMessage title="아직 등록된 상품이 없습니다." description="곧 새로운 상품으로 찾아뵙겠습니다." />
      </>
    );
  }

  return (
    <>
      <Title count={products.length} />
      <ul className={gridClass}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard
              productId={product.id}
              href={`/products/${product.id}`}
              name={product.name}
              price={product.price}
              listPrice={product.listPrice}
              discountRate={product.discountRate}
              imageUrl={imageUrl(product.thumbnailUrl)}
              soldOut={product.status === "SOLD_OUT"}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductsSkeleton() {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다">
      <Title />
      <ul aria-hidden className={gridClass}>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex animate-pulse flex-col gap-3 p-4 pb-6 md:p-8 md:pb-10 lg:px-11">
            <div className="aspect-4/5 bg-surface" />
            <div className="h-4 w-2/3 bg-surface" />
            <div className="h-4 w-1/3 bg-surface" />
          </li>
        ))}
      </ul>
    </div>
  );
}
