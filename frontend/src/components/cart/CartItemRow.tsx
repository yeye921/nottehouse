import Link from "next/link";
import { ProductImage } from "@/components/product/ProductImage";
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
    <li className="flex gap-3 border-b border-line py-4">
      <Link
        href={`/products/${item.productId}`}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-surface"
      >
        {item.thumbnailUrl && (
          <ProductImage
            src={imageUrl(item.thumbnailUrl)}
            alt={name}
            className={cn("h-full w-full", !item.available && "opacity-50")}
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={cn("text-sm", item.available ? "text-ink" : "text-mute")}>{name}</p>
            {item.optionName && <p className="text-xs text-sub">{item.optionName}</p>}
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`${name} 삭제`}
            className="shrink-0 text-xs text-sub underline underline-offset-2 hover:text-ink"
          >
            삭제
          </button>
        </div>

        {reason ? (
          <p className="text-xs text-danger">{unavailableText[reason]}</p>
        ) : (
          <div className="flex items-center justify-between">
            <QuantityStepper
              label={`${name} 수량`}
              value={item.quantity}
              min={MIN_QUANTITY}
              max={MAX_QUANTITY}
              onChange={onQuantityChange}
            />
            <p className="text-base font-medium text-ink">{formatPrice(item.lineAmount)}</p>
          </div>
        )}
      </div>
    </li>
  );
}
