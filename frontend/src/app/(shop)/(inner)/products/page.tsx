import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { StateMessage } from "@/components/ui/StateMessage";
import { site } from "@/config/site";
import { getCategories, getProducts, type Category } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryHref } from "@/lib/floors";
import { imageUrl } from "@/lib/image";

export const metadata: Metadata = {
  title: `전체 상품 | ${site.brandName}`,
};

// 첫 화면의 층과 달리 칸 사이 선 없이 간격으로만 나눕니다.
const gridClass = "grid grid-cols-2 lg:grid-cols-4";

type SearchParams = Promise<{ category?: string | string[]; q?: string | string[] }>;

/**
 * 전체 상품. 판매 중·품절 상품을 노출 순서대로 보여줍니다. (P-01)
 * 위의 탭으로 카테고리 상품만 보고(?category=, P-11), 머리말 검색의 결과도 여기에 보여줍니다(?q=, P-12).
 */
export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex flex-1 flex-col pb-6 md:pb-10">
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 50);
  const categoryParam = Number(first(params.category));
  const categoryId = Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : undefined;

  if (q) {
    const { products } = await getProducts({ q });
    return (
      <>
        <Title count={products.length}>
          <span className="min-w-0 break-all">‘{q}’</span> 검색 결과
        </Title>
        {products.length === 0 ? (
          <StateMessage
            icon="search"
            title="검색 결과가 없습니다."
            description="상품 이름의 다른 낱말로 찾아보세요."
            action={
              <Link href="/products" className="text-sm text-point underline underline-offset-4">
                전체 상품 보기
              </Link>
            }
          />
        ) : (
          <Grid products={products} />
        )}
      </>
    );
  }

  const [{ products }, { categories }] = await Promise.all([
    getProducts({ category: categoryId }),
    getCategories(),
  ]);
  const category = categories.find((item) => item.id === categoryId);

  return (
    <>
      <Title count={categoryId && !category ? undefined : products.length}>
        {category?.name ?? "전체 상품"}
      </Title>
      <CategoryTabs categories={categories} current={category?.id} />
      {categoryId && !category ? (
        <StateMessage title="카테고리를 찾을 수 없습니다." />
      ) : products.length === 0 ? (
        <StateMessage
          icon="bag"
          title={category ? "이 카테고리에는 아직 상품이 없습니다." : "아직 등록된 상품이 없습니다."}
          description="곧 새로운 상품으로 찾아뵙겠습니다."
        />
      ) : (
        <Grid products={products} />
      )}
    </>
  );
}

function Title({ count, children }: { count?: number; children: React.ReactNode }) {
  return (
    <h1 className="flex items-baseline gap-2 px-4 pb-1 pt-6 text-xl font-semibold text-ink md:px-8 md:pt-10 lg:px-11">
      {children}
      {count !== undefined && <span className="shrink-0 text-sm font-normal text-sub">{count}개</span>}
    </h1>
  );
}

/** 카테고리 탭. 폭이 모자라면 옆으로 밀어 봅니다. */
function CategoryTabs({ categories, current }: { categories: Category[]; current?: number }) {
  if (categories.length === 0) return null;
  const tabs = [{ href: "/products", name: "전체", active: current === undefined }].concat(
    categories.map((category) => ({
      href: categoryHref(category.id),
      name: category.name,
      active: category.id === current,
    })),
  );
  return (
    <nav aria-label="카테고리" className="overflow-x-auto px-4 pt-3 md:px-8 lg:px-11">
      <ul className="flex gap-5 border-b border-line text-sm md:gap-7 md:text-base">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "-mb-px block border-b-2 py-2.5 transition-colors",
                tab.active ? "border-ink font-semibold text-ink" : "border-transparent text-sub hover:text-ink",
              )}
            >
              {tab.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Grid({ products }: { products: Awaited<ReturnType<typeof getProducts>>["products"] }) {
  return (
    <ul className={cn(gridClass, "pt-2")}>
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
  );
}

function ProductsSkeleton() {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다">
      <div className="px-4 pb-1 pt-6 md:px-8 md:pt-10 lg:px-11">
        <div className="h-7 w-32 animate-pulse bg-surface" />
      </div>
      <ul aria-hidden className={cn(gridClass, "pt-2")}>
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
