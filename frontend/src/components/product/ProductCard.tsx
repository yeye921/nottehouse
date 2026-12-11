import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { ProductImage } from "./ProductImage";

type ProductCardProps = {
  href: string;
  name: string;
  price: number;
  imageUrl: string;
  soldOut?: boolean;
};

/** 상품 한 칸. 품절이면 옅게 가라앉히고 가격 옆에 품절이라고 적습니다. */
export function ProductCard({ href, name, price, imageUrl, soldOut }: ProductCardProps) {
  return (
    <Link
      href={href}
      className={cn("group block h-full p-4 pb-6 md:p-8 md:pb-10", soldOut ? "bg-dim text-mute" : "bg-white text-ink")}
    >
      <div className="aspect-4/5 overflow-hidden bg-surface">
        <ProductImage
          src={imageUrl}
          alt={name}
          className={cn(
            "h-full w-full transition-opacity duration-300",
            soldOut ? "opacity-50 grayscale-[0.6]" : "group-hover:opacity-80",
          )}
        />
      </div>
      <p className="mt-3.5 break-keep text-sm md:mt-4.5 md:text-base">{name}</p>
      <p className={cn("mt-0.5 text-sm md:text-base", soldOut ? "font-medium" : "font-semibold")}>
        {formatPrice(price)}
        {soldOut && <span className="ml-2 text-xs font-medium text-sub">품절</span>}
      </p>
    </Link>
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
    <div className="h-full bg-white p-4 pb-6 text-ink md:p-8 md:pb-10">
      <div className="aspect-4/5 overflow-hidden bg-surface">
        <ProductImage src={image.src} alt={image.alt} className="h-full w-full" />
      </div>
      <p className="mt-3.5 break-keep text-sm md:mt-4.5 md:text-base">{name}</p>
      <p className="mt-0.5 text-sm text-point md:text-base">오픈 예정</p>
    </div>
  );
}
