import type { ReactNode } from "react";

/** 상품 카드를 놓는 격자. 모바일 2칸, 넓은 화면 3~4칸 */
export function ProductGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 md:gap-y-14 lg:grid-cols-4">
      {children}
    </ul>
  );
}

/** 상품 목록을 불러오는 동안 보여주는 자리 표시 */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="상품을 불러오는 중입니다">
      <ProductGrid>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex animate-pulse flex-col gap-3">
            <div className="aspect-square rounded-lg bg-surface" />
            <div className="flex flex-col gap-2">
              <div className="h-4 w-2/3 rounded-sm bg-surface" />
              <div className="h-4 w-1/3 rounded-sm bg-surface" />
            </div>
          </li>
        ))}
      </ProductGrid>
    </div>
  );
}
