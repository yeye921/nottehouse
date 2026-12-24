"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StateIcon } from "@/components/ui/StateMessage";
import { getWishlist, type ProductSummary } from "@/lib/api";
import { imageUrl } from "@/lib/image";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; products: ProductSummary[] };

/**
 * 마이페이지의 찜한 상품 (M-14). 최근 찜한 순이고 품절도 보여줍니다.
 * 여기서 하트를 꺼도 바로 빼지 않고 다시 들어올 때 빠집니다. 실수로 눌렀을 때 다시 켤 수 있게 하려고요.
 */
export function MyWishlist() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getWishlist()
      .then(({ products }) => active && setState({ status: "ready", products }))
      .catch(() => active && setState({ status: "error" }));
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <section className="flex flex-col pt-6">
      <h2 className="flex items-baseline gap-1.5 text-base font-semibold text-ink lg:text-lg">
        찜한 상품
        {state.status === "ready" && state.products.length > 0 && (
          <span className="text-sm font-normal text-sub">
            {state.products.length}
          </span>
        )}
      </h2>

      {state.status === "loading" && (
        <div
          role="status"
          className="mt-4 grid grid-cols-3 gap-x-2.5 gap-y-5 md:grid-cols-5 md:gap-x-4 lg:grid-cols-6"
        >
          <span className="sr-only">불러오고 있습니다</span>
          {[0, 1, 2, 3].map((key) => (
            <div
              key={key}
              className="aspect-4/5 animate-pulse rounded-md bg-surface"
            />
          ))}
        </div>
      )}

      {state.status === "error" && (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="text-sm text-sub">찜한 상품을 불러오지 못했습니다.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        </div>
      )}

      {state.status === "ready" &&
        (state.products.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex flex-col items-center">
              <StateIcon name="heart" />
              <p className="text-sm text-sub">아직 찜한 상품이 없습니다.</p>
            </div>
            <ButtonLink href="/products" variant="secondary">
              상품 보러 가기
            </ButtonLink>
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-x-2.5 gap-y-5 md:grid-cols-5 md:gap-x-4 lg:grid-cols-6">
            {state.products.map((product) => (
              <li key={product.id}>
                <ProductCard
                  compact
                  productId={product.id}
                  href={`/products/${product.id}`}
                  name={product.name}
                  price={product.price}
                  listPrice={product.listPrice}
                  discountRate={product.discountRate}
                  imageUrl={imageUrl(product.thumbnailUrl)}
                  soldOut={product.status === "SOLD_OUT"}
                />
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
