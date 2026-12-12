import Link from "next/link";
import { cn } from "@/lib/cn";
import { PriceLine } from "./PriceLine";
import { ProductImage } from "./ProductImage";
import { WishButton } from "./WishButton";

type ProductCardProps = {
  productId: number;
  href: string;
  name: string;
  price: number;
  listPrice?: number | null;
  discountRate?: number | null;
  imageUrl: string;
  soldOut?: boolean;
  /** 마이페이지처럼 칸 사이 여백을 바깥 목록이 정할 때 */
  compact?: boolean;
};

/**
 * 상품 한 칸. 품절이면 옅게 가라앉히고 가격 옆에 품절이라고 적습니다.
 * 찜 버튼을 링크 안에 넣을 수 없어서, 상품명 링크를 칸 전체로 넓히고 상품명 옆 하트만 그 위에 올립니다.
 */
export function ProductCard({
  productId,
  href,
  name,
  price,
  listPrice,
  discountRate,
  imageUrl,
  soldOut,
  compact,
}: ProductCardProps) {
  return (
    <div
      className={cn(
        "group relative h-full",
        !compact && "p-4 pb-6 md:p-8 md:pb-10 lg:px-11",
        soldOut ? "text-mute" : "text-ink",
      )}
    >
      <div className="aspect-4/5 overflow-hidden rounded-lg bg-surface">
        <ProductImage
          src={imageUrl}
          alt=""
          className={cn(
            "h-full w-full transition-opacity duration-300",
            soldOut ? "opacity-50 grayscale-[0.6]" : "group-hover:opacity-80",
          )}
        />
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-2 md:mt-4">
        <p className="break-keep text-sm">
          <Link href={href} className="after:absolute after:inset-0">
            {name}
          </Link>
        </p>
        <WishButton productId={productId} productName={name} variant="card" className="relative z-10" />
      </div>
      <PriceLine
        size="card"
        price={price}
        listPrice={listPrice}
        discountRate={discountRate}
        soldOut={soldOut}
        className="mt-0.5"
      />
    </div>
  );
}

/** 아직 판매하지 않는 상품 자리. 누를 수 없고 가격 대신 오픈 예정이라고 적습니다. */
export function ComingSoonCard({
  name,
  image,
}: {
  name: string;
  image: { src: string; alt: string };
}) {
  return (
    <div className="h-full bg-white p-4 pb-6 text-ink md:p-8 md:pb-10 lg:px-11">
      <div className="aspect-4/5 overflow-hidden rounded-lg bg-surface">
        <ProductImage src={image.src} alt={image.alt} className="h-full w-full" />
      </div>
      <p className="mt-3.5 break-keep text-sm md:mt-4">{name}</p>
      <p className="mt-0.5 text-sm text-point">오픈 예정</p>
    </div>
  );
}
