import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import type { FeaturedCard } from "@/content/featured";
import type { ProductSummary } from "@/lib/api";

type FeaturedCardsProps = {
  title: string;
  description: string;
  cards: FeaturedCard[];
  products: ProductSummary[];
};

/** 큰 상품 카드 3개. 넓은 화면은 한 줄에 3장, 모바일은 옆으로 넘깁니다. (P-07) */
export function FeaturedCards({ title, description, cards, products }: FeaturedCardsProps) {
  const items = cards.flatMap((card) => {
    const product = products.find((p) => p.id === card.productId);
    return product ? [{ card, product }] : [];
  });
  if (items.length === 0) return null;

  return (
    <section className="mt-16 md:mt-28">
      <div className="mb-6 md:mb-8">
        <h2 className="text-xl font-semibold tracking-[-0.03em] text-ink md:text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-sub">{description}</p>
      </div>
      <ul className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
        {items.map(({ card, product }) => {
          const soldOut = product.status === "SOLD_OUT";
          return (
            <li key={card.productId} className="w-[78%] shrink-0 snap-start md:w-auto">
              <Link href={`/products/${product.id}`} className="group flex flex-col">
                <div className="relative aspect-4/5 overflow-hidden rounded-xl bg-surface">
                  {/* 고정된 사진 몇 장이라 next/image 최적화 없이 그대로 씁니다. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image.src}
                    alt={card.image.alt}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: card.image.position }}
                    className={cn(
                      "h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]",
                      soldOut && "opacity-50",
                    )}
                  />
                  {(soldOut || card.badge) && (
                    <span
                      className={cn(
                        "absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide",
                        soldOut || card.badge === "BEST" ? "bg-ink text-white" : "bg-paper text-ink",
                      )}
                    >
                      {soldOut ? "품절" : card.badge}
                    </span>
                  )}
                </div>
                <p className="mt-4 text-xs font-medium text-point">{card.eyebrow}</p>
                <h3 className="mt-1.5 whitespace-pre-line text-lg font-semibold tracking-[-0.03em] text-ink md:text-xl">
                  {card.title}
                </h3>
                <p className={cn("mt-2 text-sm", soldOut ? "text-mute" : "text-sub")}>
                  {formatPrice(product.price)}
                </p>
                <span className="mt-3 self-start border-b border-ink pb-0.5 text-sm text-ink">
                  자세히 보기
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
