/** 상품 상세를 불러오는 동안 보여주는 자리 표시 */
export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="상품을 불러오는 중입니다"
      className="flex animate-pulse flex-col gap-6 md:grid md:grid-cols-2 md:gap-10"
    >
      <div className="-mx-4 aspect-square bg-surface md:mx-0 md:rounded-lg" />
      <div className="flex flex-col gap-4">
        <div className="h-7 w-1/2 rounded-sm bg-surface" />
        <div className="h-7 w-1/3 rounded-sm bg-surface" />
        <div className="h-4 w-full rounded-sm bg-surface" />
        <div className="mt-4 h-12 rounded-md bg-surface" />
        <div className="h-12 rounded-md bg-surface" />
        <div className="h-12 rounded-md bg-surface" />
      </div>
    </div>
  );
}
