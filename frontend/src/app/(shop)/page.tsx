import { Suspense } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/ProductGrid";
import { StateMessage } from "@/components/ui/StateMessage";
import { getProducts } from "@/lib/api";
import { imageUrl } from "@/lib/image";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 py-6 md:py-10">
      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductList />
      </Suspense>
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
