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
  /** 방 번호. 301 이면 3층 첫 번째 방입니다. */
  roomNumber: number;
  /** 방 번호 옆에 적는 층 이름. 품절이면 "품절"로 바뀝니다. */
  label: string;
};

/** 상품 한 칸. 집의 방 하나처럼 방 번호를 달고, 품절이면 불 꺼진 방처럼 옅게 가라앉힙니다. */
export function ProductCard({ href, name, price, imageUrl, soldOut, roomNumber, label }: ProductCardProps) {
  return (
    <Link
      href={href}
      className={cn("group block h-full p-4 pb-6 md:p-8 md:pb-10", soldOut ? "bg-dim text-mute" : "bg-white text-ink")}
    >
      <p className="mb-3 flex justify-between text-xs font-semibold tracking-[0.14em] text-sub md:mb-4">
        <span>{roomNumber}</span>
        <span className="tracking-[0.08em]">{soldOut ? "품절" : label}</span>
      </p>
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
      <p className="mt-3.5 text-sm md:mt-4.5 md:text-base">{name}</p>
      <p className={cn("mt-0.5 text-sm md:text-base", soldOut ? "font-medium" : "font-semibold")}>
        {formatPrice(price)}
      </p>
    </Link>
  );
}
