import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";

type PriceLineProps = {
  price: number;
  /** 할인 전 정가. 없으면 할인 표시를 하지 않습니다. (P-10) */
  listPrice?: number | null;
  discountRate?: number | null;
  soldOut?: boolean;
  /** card: 상품 카드, detail: 상품 상세 */
  size: "card" | "detail";
  className?: string;
};

/** 할인율(포인트색), 판매가, 정가(옅은 취소선) 순서로 한 줄에 둡니다. 좁으면 정가가 다음 줄로 내려갑니다. */
export function PriceLine({
  price,
  listPrice,
  discountRate,
  soldOut,
  size,
  className,
}: PriceLineProps) {
  const discounted = listPrice != null && discountRate != null;
  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-1.5",
        size === "card" ? "text-sm" : "text-lg",
        className,
      )}
    >
      {discounted && (
        <span
          className={cn(
            "font-semibold",
            soldOut ? "text-inherit" : "text-point",
          )}
        >
          {discountRate}%
        </span>
      )}
      <span className={soldOut ? "font-medium" : "font-semibold"}>
        {formatPrice(price)}
      </span>
      {discounted && (
        <s className={cn("text-mute", size === "card" ? "text-xs" : "text-sm")}>
          <span className="sr-only">정가 </span>
          {formatPrice(listPrice)}
        </s>
      )}
      {soldOut && <span className="text-xs font-medium text-sub">품절</span>}
    </p>
  );
}
