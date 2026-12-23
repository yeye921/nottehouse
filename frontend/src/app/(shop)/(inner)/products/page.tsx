import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductGridCard } from "@/components/product/ProductCard";
import { Icon } from "@/components/ui/Icon";
import { StateMessage } from "@/components/ui/StateMessage";
import { site } from "@/config/site";
import { getCategories, getProducts, type Category, type ProductSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryHref } from "@/lib/floors";
import { imageUrl } from "@/lib/image";

export const metadata: Metadata = {
  title: `전체 상품 | ${site.brandName}`,
};

// 첫 화면의 층과 달리 칸 사이 선 없이 간격으로만 나눕니다.
const gridClass = "grid grid-cols-2 gap-x-2.5 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4";
// 흰 벽 안의 좌우 여백. 제목·탭·목록이 같은 선에서 시작합니다.
const padX = "px-4 md:px-8 lg:px-12";

type SearchParams = Promise<{ category?: string | string[]; q?: string | string[] }>;

/**
 * 전체 상품. 판매 중·품절 상품을 노출 순서대로 보여줍니다. (P-01)
 * 위의 탭으로 카테고리 상품만 보고(?category=, P-11), 머리말 검색의 결과도 여기에 보여줍니다(?q=, P-12).
 */
export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex flex-1 flex-col pb-10 md:pb-20">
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
        <Head crumb="검색 결과">
          <span className="min-w-0 break-all">‘{q}’</span> 검색 결과
        </Head>
        <CountBar count={products.length} />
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

  // 탭 옆 개수를 세려고 전체 목록도 함께 받습니다. 카테고리를 골랐을 때만 따로 한 번 더 부릅니다.
  const [{ products: all }, { categories }, filtered] = await Promise.all([
    getProducts({}),
    getCategories(),
    categoryId ? getProducts({ category: categoryId }) : Promise.resolve(null),
  ]);
  const products = filtered?.products ?? all;
  const category = categories.find((item) => item.id === categoryId);
  const counts = new Map<number, number>();
  for (const product of all) {
    for (const id of product.categoryIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  return (
    <>
      <Head crumb={category?.name}>{category?.name ?? "전체 상품"}</Head>
      <CategoryTabs categories={categories} current={category?.id} total={all.length} counts={counts} />
      {!(categoryId && !category) && <CountBar count={products.length} />}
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

/** 경로 표시와 제목. 경로 끝은 지금 화면 이름이고, 전체 상품이면 경로를 "홈 › 전체 상품"으로 둡니다. */
function Head({ crumb, children }: { crumb?: string; children: React.ReactNode }) {
  return (
    <div className={cn(padX, "pt-6 md:pt-8")}>
      <nav aria-label="현재 위치" className="hidden md:block">
        <ol className="flex items-center gap-1.5 text-xs text-sub">
          <li>
            <Link href="/" className="hover:text-ink">
              홈
            </Link>
          </li>
          <Icon name="chevron-right" className="size-3 text-mute" />
          {crumb ? (
            <>
              <li>
                <Link href="/products" className="hover:text-ink">
                  전체 상품
                </Link>
              </li>
              <Icon name="chevron-right" className="size-3 text-mute" />
              <li aria-current="page" className="font-medium text-ink">
                {crumb}
              </li>
            </>
          ) : (
            <li aria-current="page" className="font-medium text-ink">
              전체 상품
            </li>
          )}
        </ol>
      </nav>
      <h1 className="flex items-baseline gap-2 text-xl font-semibold tracking-[-0.02em] text-ink md:mt-3 md:text-2xl">
        {children}
      </h1>
    </div>
  );
}

function CountBar({ count }: { count: number }) {
  return (
    <div className={cn(padX, "mt-5 md:mt-9")}>
      <p className="border-b border-line pb-3 text-xs text-sub md:text-sm">
        총 <span className="font-semibold text-ink">{count}</span>개
      </p>
    </div>
  );
}

/** 카테고리 칩. 폭이 모자라면 옆으로 밀어 봅니다. */
function CategoryTabs({
  categories,
  current,
  total,
  counts,
}: {
  categories: Category[];
  current?: number;
  total: number;
  counts: Map<number, number>;
}) {
  if (categories.length === 0) return null;
  const tabs = [{ href: "/products", name: "전체", count: total, active: current === undefined }].concat(
    categories.map((category) => ({
      href: categoryHref(category.id),
      name: category.name,
      count: counts.get(category.id) ?? 0,
      active: category.id === current,
    })),
  );
  return (
    <nav aria-label="카테고리" className={cn(padX, "-mb-1 overflow-x-auto pb-1 pt-4 [scrollbar-width:none] md:pt-6")}>
      <ul className="flex gap-1.5 md:gap-2">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "flex h-8.5 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors md:h-9.5 md:px-4",
                tab.active
                  ? "border-ink bg-ink font-semibold text-white"
                  : "border-line bg-white text-ink-soft hover:border-mute",
              )}
            >
              {tab.name}
              <span className={cn("text-xs font-normal", tab.active ? "text-white/60" : "text-mute")}>
                {tab.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Grid({ products }: { products: ProductSummary[] }) {
  return (
    <ul className={cn(gridClass, padX, "pt-5 md:pt-7")}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductGridCard
            productId={product.id}
            href={`/products/${product.id}`}
            name={product.name}
            price={product.price}
            listPrice={product.listPrice}
            discountRate={product.discountRate}
            imageUrl={imageUrl(product.thumbnailUrl)}
            soldOut={product.status === "SOLD_OUT"}
            madeToOrder={product.madeToOrder}
          />
        </li>
      ))}
    </ul>
  );
}

function ProductsSkeleton() {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다">
      <div className={cn(padX, "pt-6 md:pt-14")}>
        <div className="h-8 w-36 animate-pulse rounded-sm bg-surface" />
        <div className="mt-4 h-9 w-64 animate-pulse rounded-full bg-surface md:mt-6" />
      </div>
      <ul aria-hidden className={cn(gridClass, padX, "pt-14 md:pt-20")}>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex animate-pulse flex-col gap-3">
            <div className="aspect-4/5 rounded-lg bg-surface" />
            <div className="h-4 w-2/3 bg-surface" />
            <div className="h-4 w-1/3 bg-surface" />
          </li>
        ))}
      </ul>
    </div>
  );
}
