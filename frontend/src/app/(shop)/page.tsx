import { Suspense } from "react";
import { CurationSlider } from "@/components/home/CurationSlider";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/ProductGrid";
import { StateMessage } from "@/components/ui/StateMessage";
import { curationSlides } from "@/content/curation";
import { getProducts } from "@/lib/api";
import { imageUrl } from "@/lib/image";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 pb-16 pt-2 md:pb-24 md:pt-4">
      <CurationSlider slides={curationSlides} />
      <section id="products" className="mt-16 scroll-mt-24 md:mt-28">
        <h2 className="mb-6 text-xl font-semibold tracking-[-0.03em] text-ink md:mb-8 md:text-2xl">전체 상품</h2>
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductList />
        </Suspense>
      </section>
    </main>
  );
}

async function ProductList() {
  const { products } = await getProducts();

  if (products.length === 0) {
    return (
      <StateMessage
        title="아직 등록된 상품이 없습니다."
        description="곧 새로운 상품으로 찾아뵙겠습니다."
      />
    );
  }

  return (
    <ProductGrid>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            href={`/products/${product.id}`}
            name={product.name}
            price={product.price}
            imageUrl={imageUrl(product.thumbnailUrl)}
            soldOut={product.status === "SOLD_OUT"}
          />
        </li>
      ))}
    </ProductGrid>
  );
}
