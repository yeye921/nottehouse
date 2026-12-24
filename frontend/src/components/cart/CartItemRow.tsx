import Link from "next/link";
import { ProductImage } from "@/components/product/ProductImage";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import type { CartCheckItem } from "@/lib/api";
import { MAX_QUANTITY, MIN_QUANTITY } from "@/lib/cart/store";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/image";

type CartItemRowProps = {
  item: CartCheckItem;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
};

const unavailableText = {
  SOLD_OUT: "품절되어 지금은 구매할 수 없습니다.",
  NOT_FOUND: "판매가 종료된 상품입니다.",
} as const;

export function CartItemRow({ item, onQuantityChange, onRemove }: CartItemRowProps) {
  const name = item.productName || "판매 종료 상품";
  const reason = item.unavailableReason;

  return (
    <li className="flex gap-3 py-5 md:gap-4.5 md:py-6">
      <Link
        href={`/products/${item.productId}`}
        className="h-25 w-20 shrink-0 overflow-hidden rounded-md bg-surface md:h-30 md:w-24"
      >
        {item.thumbnailUrl && (
          <ProductImage
            src={imageUrl(item.thumbnailUrl)}
            alt={name}
            className={cn("h-full w-full", !item.available && "opacity-50")}
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={cn("text-sm md:text-base", item.available ? "text-ink" : "text-mute")}>{name}</p>
            {item.optionName && <p className="mt-0.5 text-note text-sub">{item.optionName}</p>}
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`${name} 삭제`}
            className="-mr-2 -mt-2 flex size-9 shrink-0 items-center justify-center rounded-full text-sub hover:bg-surface hover:text-ink"
          >
            <Icon name="close" />
          </button>
        </div>

        {reason ? (
          <p className="text-note text-sub">{unavailableText[reason]}</p>
        ) : (
          <div className="flex items-center justify-between">
            <QuantityStepper
              label={`${name} 수량`}
              value={item.quantity}
              min={MIN_QUANTITY}
              max={MAX_QUANTITY}
              onChange={onQuantityChange}
            />
            <p className="flex flex-col items-end">
              {item.listUnitPrice !== null && (
                <s className="text-xs text-mute">
                  <span className="sr-only">정가 </span>
                  {formatPrice(item.listUnitPrice * item.quantity)}
                </s>
              )}
              <span className="text-sm font-bold text-ink md:text-base">{formatPrice(item.lineAmount)}</span>
            </p>
          </div>
        )}
      </div>
    </li>
  );
}
