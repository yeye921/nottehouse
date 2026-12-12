import { ComingSoonCard, ProductCard } from "@/components/product/ProductCard";
import { imageUrl } from "@/lib/image";
import { floorId, type Floor } from "@/lib/floors";

/** 집의 한 층. 이름표 줄 아래에 상품이 한 칸씩 놓입니다. 모바일 2칸, 넓은 화면 4칸 */
export function FloorSection({ floor }: { floor: Floor }) {
  return (
    <section id={floorId(floor.level)} className="flex scroll-mt-16 flex-col last:flex-1">
      {/* 층 바닥판. 층 사이를 선 하나가 아니라 얇은 판으로 두어 층이 쌓인 건물처럼 보이게 합니다. */}
      <div aria-hidden className="h-2 border-y border-floorline bg-surface" />
      <h2 className="flex items-baseline gap-2.5 px-4 py-3 text-sm font-semibold text-ink md:px-8 md:py-4 md:text-base lg:px-11">
        <span className="text-base font-semibold tracking-[-0.02em] md:text-lg">{floor.level}F</span>
        {floor.name}
        <span className="ml-auto text-xs font-normal text-sub">
          {floor.products.length + floor.comingSoon.length}
        </span>
      </h2>
      <RoomGrid>
        {floor.products.map((product) => (
          <li key={product.id} className={roomClass}>
            <ProductCard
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
        {floor.comingSoon.map((item) => (
          <li key={item.name} className={roomClass}>
            <ComingSoonCard
              name={item.name}
              image={item.image}
            />
          </li>
        ))}
      </RoomGrid>
    </section>
  );
}

// 층의 마지막 방 오른쪽에는 선을 두지 않아, 방이 모자란 층의 빈 자리가 칸으로 나뉘어 보이지 않습니다.
export const roomClass = "border-b border-r border-line last:border-r-0";

/** 맨 오른쪽 선과 마지막 줄의 아래 선은 벽·층 선과 겹치지 않게 밖으로 밀어 숨깁니다. */
export function RoomGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden border-t border-line">
      <ul className="-mb-px -mr-px grid flex-1 grid-cols-2 lg:grid-cols-4">{children}</ul>
    </div>
  );
}

/** 상품 목록을 불러오는 동안 보여주는 빈 층 */
export function FloorSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다">
      <div aria-hidden className="h-2 border-y border-floorline bg-surface" />
      <div className="px-4 py-3 md:px-8 md:py-4 lg:px-11">
        <div className="h-6 w-24 animate-pulse bg-surface" />
      </div>
      <RoomGrid>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={roomClass}>
            <div className="flex animate-pulse flex-col gap-3 p-4 pb-6 md:p-8 md:pb-10 lg:px-11">
              <div className="h-4 w-10 bg-surface" />
              <div className="aspect-4/5 rounded-lg bg-surface" />
              <div className="h-4 w-2/3 bg-surface" />
              <div className="h-4 w-1/3 bg-surface" />
            </div>
          </li>
        ))}
      </RoomGrid>
    </div>
  );
}
