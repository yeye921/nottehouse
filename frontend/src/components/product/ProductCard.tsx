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
      <div className="aspect-4/5 overflow-hidden rounded-md bg-surface">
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

type ProductGridCardProps = Omit<ProductCardProps, "compact"> & {
  madeToOrder?: boolean;
};

/**
 * 전체 상품 목록의 상품 한 칸. 칸 사이는 바깥 목록의 간격으로 나눕니다.
 * 하트는 사진 위에 두고, 할인·주문 제작은 가격 아래 딱지로, 품절은 사진을 가리는 막으로 알립니다.
 */
export function ProductGridCard({
  productId,
  href,
  name,
  price,
  listPrice,
  discountRate,
  imageUrl,
  soldOut,
  madeToOrder,
}: ProductGridCardProps) {
  const discounted = listPrice != null && discountRate != null;
  const showTags = !soldOut && (discounted || madeToOrder);
  return (
    <div className={cn("group relative h-full", soldOut ? "text-mute" : "text-ink")}>
      <div className="relative aspect-4/5 overflow-hidden rounded-md bg-surface">
        <ProductImage
          src={imageUrl}
          alt=""
          className={cn(
            "h-full w-full transition-transform duration-500",
            soldOut ? "grayscale-[0.5]" : "group-hover:scale-[1.03]",
          )}
        />
        {soldOut && (
          <div className="absolute inset-0 grid place-items-center bg-white/55">
            <span className="flex h-7.5 items-center rounded-sm bg-ink px-3.5 text-xs font-semibold text-white">
              품절
            </span>
          </div>
        )}
        <WishButton
          productId={productId}
          productName={name}
          variant="overlay"
          className="absolute right-2 top-2 z-10 md:right-2.5 md:top-2.5"
        />
      </div>
      <p className="mt-2.5 break-keep text-sm font-medium md:mt-3.5 md:text-base">
        <Link href={href} className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-3">
          {name}
        </Link>
      </p>
      <PriceLine
        size="list"
        price={price}
        listPrice={listPrice}
        discountRate={discountRate}
        soldOut={soldOut}
        hideSoldOutLabel
        className="mt-1"
      />
      {showTags && (
        <p className="mt-2 flex flex-wrap gap-1">
          {discounted && <Tag tone="point">SALE</Tag>}
          {madeToOrder && <Tag>주문 제작</Tag>}
        </p>
      )}
    </div>
  );
}

function Tag({ tone, children }: { tone?: "point"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-sm px-1.5 text-xs font-medium",
        tone === "point" ? "bg-point-soft text-point-strong" : "bg-surface text-ink-soft",
      )}
    >
      {children}
    </span>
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
      <div className="aspect-4/5 overflow-hidden rounded-md bg-surface">
        <ProductImage src={image.src} alt={image.alt} className="h-full w-full" />
      </div>
      <p className="mt-3.5 break-keep text-sm md:mt-4">{name}</p>
      <p className="mt-0.5 text-sm text-point">오픈 예정</p>
    </div>
  );
}
