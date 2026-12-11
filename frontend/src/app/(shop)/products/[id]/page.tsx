import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductInfoNotice } from "@/components/product/ProductInfoNotice";
import { ProductPurchasePanel } from "@/components/product/ProductPurchasePanel";
import { ApiError, getProduct, type ProductDetail } from "@/lib/api";
import { getFloors } from "@/lib/floors";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";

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
  const room = await findRoom(product.id);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:gap-10">
        <div className="-mx-4 md:mx-0">
          <ProductGallery images={product.mainImages.map(imageUrl)} productName={product.name} />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {room && (
              <p className="text-xs font-semibold tracking-[0.14em] text-sub">
                {room.number}
                <span className="ml-3 tracking-[0.08em]">{room.floorName}</span>
              </p>
            )}
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink md:text-2xl">{product.name}</h1>
            <p className="text-lg font-semibold text-ink">{formatPrice(product.price)}</p>
          </div>

          {product.madeToOrder && (
            <p className="border-y border-line py-3 text-sm text-point-strong">주문 후 제작, 2~3일 내 발송</p>
          )}

          <p className="whitespace-pre-line text-sm text-sub">{product.description}</p>

          <ProductPurchasePanel
            productId={product.id}
            price={product.price}
            status={product.status}
            options={product.options}
          />
        </div>
      </div>

      {product.detailImages.length > 0 && (
        <section aria-label="상품 상세 이미지" className="-mx-4 flex flex-col md:mx-auto md:max-w-3xl">
          {product.detailImages.map((path, index) => (
            <ProductImage
              key={path}
              src={imageUrl(path)}
              alt={`${product.name} 상세 이미지 ${index + 1}`}
              className="h-auto w-full"
            />
          ))}
        </section>
      )}

      <ProductInfoNotice items={product.infoNotice} />
    </div>
  );
}

/** 첫 화면에서 이 상품이 놓인 방 번호와 층 이름. 층 정보를 못 받아 오면 표시하지 않습니다. */
async function findRoom(productId: number) {
  const floors = await getFloors().catch(() => []);
  for (const floor of floors) {
    const index = floor.products.findIndex((product) => product.id === productId);
    if (index >= 0) return { number: floor.level * 100 + index + 1, floorName: floor.name };
  }
  return null;
}
