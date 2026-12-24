"use client";

import { useRef, useState, type UIEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { ProductImage } from "./ProductImage";

type ProductGalleryProps = {
  /** 화면에서 바로 쓸 수 있는 사진 주소 목록 */
  images: string[];
  productName: string;
};

/**
 * 옆으로 넘겨 보는 대표 사진.
 * 폰은 손가락으로 밀고 아래 점으로 위치를 보여 주고, 넓은 화면은 좌우 화살표·"1 / 3"·작은 사진 줄로 넘깁니다.
 */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [current, setCurrent] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const handleScroll = (event: UIEvent<HTMLUListElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth > 0) setCurrent(Math.round(scrollLeft / clientWidth));
  };

  const go = (index: number) => {
    const list = listRef.current;
    if (!list) return;
    const next = Math.max(0, Math.min(images.length - 1, index));
    list.scrollTo({ left: next * list.clientWidth, behavior: "smooth" });
  };

  if (images.length === 0) {
    return <div className="aspect-4/5 bg-surface md:rounded-md" />;
  }

  const many = images.length > 1;

  return (
    <div>
      <div className="relative">
        <ul
          ref={listRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:rounded-md"
        >
          {images.map((src, index) => (
            <li key={src} className="aspect-4/5 w-full shrink-0 snap-center">
              <ProductImage
                src={src}
                alt={`${productName} 사진 ${index + 1}`}
                priority={index === 0}
                className="h-full w-full"
              />
            </li>
          ))}
        </ul>
        {many && (
          <>
            <ArrowButton side="left" disabled={current === 0} onClick={() => go(current - 1)} />
            <ArrowButton side="right" disabled={current === images.length - 1} onClick={() => go(current + 1)} />
            <p
              aria-hidden
              className="absolute bottom-3 right-3 hidden rounded-full bg-ink/60 px-2.5 py-0.5 text-xs text-white md:block"
            >
              {current + 1} / {images.length}
            </p>
            <p aria-hidden className="absolute inset-x-0 bottom-3 flex justify-center gap-1 md:hidden">
              {images.map((src, index) => (
                <span
                  key={src}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    index === current ? "w-4 bg-white" : "w-1.5 bg-white/60",
                  )}
                />
              ))}
            </p>
          </>
        )}
      </div>
      {many && (
        <ul className="mt-2.5 hidden gap-2 md:flex" aria-label="사진 고르기">
          {images.map((src, index) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => go(index)}
                aria-label={`사진 ${index + 1} 보기`}
                aria-current={index === current ? "true" : undefined}
                className={cn(
                  "block aspect-4/5 w-16 overflow-hidden rounded-md border transition-opacity",
                  index === current ? "border-ink" : "border-transparent opacity-55 hover:opacity-90",
                )}
              >
                <ProductImage src={src} alt="" className="h-full w-full" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ArrowButton({
  side,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "이전 사진" : "다음 사진"}
      className={cn(
        "absolute top-1/2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-xs transition-opacity hover:bg-white disabled:opacity-0 md:flex",
        side === "left" ? "left-3" : "right-3",
      )}
    >
      <Icon name={side === "left" ? "chevron-left" : "chevron-right"} className="size-4" />
    </button>
  );
}
