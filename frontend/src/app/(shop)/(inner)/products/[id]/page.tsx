import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PriceLine } from "@/components/product/PriceLine";
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductInfoNotice } from "@/components/product/ProductInfoNotice";
import { ProductPurchasePanel } from "@/components/product/ProductPurchasePanel";
import { ProductTabs } from "@/components/product/ProductTabs";
import { ShippingSummary } from "@/components/product/ShippingSummary";
import { site } from "@/config/site";
import { ApiError, getProduct, type ProductDetail } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";

/** 상품 링크를 카카오톡 등에 붙이면 상품 이름과 대표 사진이 보이게 합니다. 상품을 못 찾으면 사이트 기본값을 씁니다. */
export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId < 1) return {};
  try {
    const product = await getProduct(productId);
    const title = `${product.name} | ${site.brandName}`;
    const description = `${formatPrice(product.price)} · ${product.description}`.slice(0, 120);
    const image = product.mainImages[0];
    return {
      title,
      description,
      openGraph: {
        type: "website",
        siteName: site.brandName,
        title: product.name,
        description,
        locale: "ko_KR",
        ...(image && { images: [{ url: imageUrl(image), alt: product.name }] }),
      },
    };
  } catch {
    return {};
  }
}

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 pb-10 md:py-10">
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailSection params={params} />
      </Suspense>
    </main>
  );
}

async function loadProduct(idParam: string): Promise<ProductDetail> {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id < 1) notFound();

  try {
    return await getProduct(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

async function ProductDetailSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await loadProduct(id);

  return (
    // PC에서는 상세 이미지를 내려 보는 동안 구매 영역이 오른쪽에 붙어 있게 합니다. 폰에서는 사진, 구매, 탭 순서 그대로입니다.
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:gap-x-10 md:gap-y-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="-mx-4 md:col-start-1 md:row-start-1 md:mx-0">
        <ProductGallery images={product.mainImages.map(imageUrl)} productName={product.name} />
      </div>

      <div className="flex flex-col gap-6 md:sticky md:top-20 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink md:text-2xl">{product.name}</h1>
          <PriceLine
            size="detail"
            price={product.price}
            listPrice={product.listPrice}
            discountRate={product.discountRate}
            className="text-ink"
          />
        </div>

        <p className="whitespace-pre-line text-sm text-sub">{product.description}</p>

        <ShippingSummary madeToOrder={product.madeToOrder} />

        <ProductPurchasePanel
          productId={product.id}
          name={product.name}
          price={product.price}
          status={product.status}
          options={product.options}
        />
      </div>

      <div className="mt-4 min-w-0 md:col-start-1 md:row-start-2 md:mt-0">
        <ProductTabs
          detail={
            <div className="flex flex-col gap-10">
              {product.detailImages.length > 0 && (
                <div className="-mx-4 flex flex-col md:mx-0">
                  {product.detailImages.map((path, index) => (
                    <ProductImage
                      key={path}
                      src={imageUrl(path)}
                      alt={`${product.name} 상세 이미지 ${index + 1}`}
                      className="h-auto w-full"
                    />
                  ))}
                </div>
              )}
              <ProductInfoNotice items={product.infoNotice} />
            </div>
          }
        />
      </div>
    </div>
  );
}
