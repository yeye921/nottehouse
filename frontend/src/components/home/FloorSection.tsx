import { ComingSoonCard, ProductCard } from "@/components/product/ProductCard";
import { imageUrl } from "@/lib/image";
import { floorId, type Floor } from "@/lib/floors";

/** 집의 한 층. 이름표 줄 아래에 상품이 방처럼 한 칸씩 놓입니다. 모바일 2칸, 넓은 화면 4칸 */
export function FloorSection({ floor }: { floor: Floor }) {
  return (
    <section id={floorId(floor.level)} className="scroll-mt-16 border-t border-floorline">
      <h2 className="flex items-baseline gap-2.5 px-4 py-3 text-sm text-ink md:px-8 md:py-4">
        <span className="text-base font-semibold tracking-[-0.02em] md:text-lg">{floor.level}F</span>
        {floor.name}
        <span className="ml-auto text-xs font-normal text-sub">
          {floor.products.length + floor.comingSoon.length}
        </span>
      </h2>
      <RoomGrid>
        {floor.products.map((product, index) => (
          <li key={product.id} className={roomClass}>
            <ProductCard
              href={`/products/${product.id}`}
              name={product.name}
              price={product.price}
              imageUrl={imageUrl(product.thumbnailUrl)}
              soldOut={product.status === "SOLD_OUT"}
              roomNumber={floor.level * 100 + index + 1}
              label={floor.name}
            />
          </li>
        ))}
        {floor.comingSoon.map((item, index) => (
          <li key={item.name} className={roomClass}>
            <ComingSoonCard
              name={item.name}
              image={item.image}
              roomNumber={floor.level * 100 + floor.products.length + index + 1}
            />
          </li>
        ))}
      </RoomGrid>
    </section>
  );
}

const roomClass = "border-b border-r border-line";

/** 맨 오른쪽 선은 바깥벽과 겹치지 않게 밖으로 밀어 숨깁니다. */
function RoomGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden border-t border-line">
      <ul className="-mr-px grid grid-cols-2 lg:grid-cols-4">{children}</ul>
    </div>
  );
}

/** 상품 목록을 불러오는 동안 보여주는 빈 층 */
export function FloorSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다" className="border-t border-floorline">
      <div className="px-4 py-3 md:px-8 md:py-4">
        <div className="h-6 w-24 animate-pulse bg-surface" />
      </div>
      <RoomGrid>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={roomClass}>
            <div className="flex animate-pulse flex-col gap-3 p-4 pb-6 md:p-8 md:pb-10">
              <div className="h-4 w-10 bg-surface" />
              <div className="aspect-4/5 bg-surface" />
              <div className="h-4 w-2/3 bg-surface" />
              <div className="h-4 w-1/3 bg-surface" />
            </div>
          </li>
        ))}
      </RoomGrid>
    </div>
  );
}
