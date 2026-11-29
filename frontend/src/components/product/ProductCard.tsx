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

export function ProductCard({ href, name, price, imageUrl, soldOut }: ProductCardProps) {
  return (
    <Link href={href} className="group flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-surface">
        <ProductImage
          src={imageUrl}
          alt={name}
          className={cn(
            "h-full w-full transition-opacity duration-300",
            soldOut ? "opacity-50" : "group-hover:opacity-80",
          )}
        />
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-sm bg-ink px-2 py-1 text-xs text-white">
            품절
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-ink">{name}</p>
        <p className={cn("text-sm font-semibold", soldOut ? "text-mute" : "text-ink")}>
          {formatPrice(price)}
        </p>
      </div>
    </Link>
  );
}
