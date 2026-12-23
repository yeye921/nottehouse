import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";

type PriceLineProps = {
  price: number;
  /** 할인 전 정가. 없으면 할인 표시를 하지 않습니다. (P-10) */
  listPrice?: number | null;
  discountRate?: number | null;
  soldOut?: boolean;
  /** card: 첫 화면 상품 카드, list: 전체 상품 목록 카드, detail: 상품 상세 */
  size: "card" | "list" | "detail";
  /** 품절을 사진 위에 따로 알릴 때 가격 옆 "품절"을 빼기 */
  hideSoldOutLabel?: boolean;
  className?: string;
};

/** 할인율(포인트색), 판매가, 정가(옅은 취소선) 순서로 한 줄에 둡니다. 좁으면 정가가 다음 줄로 내려갑니다. */
export function PriceLine({
  price,
  listPrice,
  discountRate,
  soldOut,
  size,
  hideSoldOutLabel,
  className,
}: PriceLineProps) {
  const discounted = listPrice != null && discountRate != null;
  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-1.5",
        size === "card" ? "text-sm" : size === "list" ? "text-sm md:text-base" : "text-lg",
        className,
      )}
    >
      {discounted && (
        <span
          className={cn(
            size === "list" ? "font-bold" : "font-semibold",
            soldOut ? "text-inherit" : "text-point",
          )}
        >
          {discountRate}%
        </span>
      )}
      <span className={soldOut ? "font-medium" : size === "list" ? "font-bold" : "font-semibold"}>
        {formatPrice(price)}
      </span>
      {discounted && (
        <s className={cn("text-mute", size === "detail" ? "text-sm" : "text-xs")}>
          <span className="sr-only">정가 </span>
          {formatPrice(listPrice)}
        </s>
      )}
      {soldOut && !hideSoldOutLabel && <span className="text-xs font-medium text-sub">품절</span>}
    </p>
  );
}
