"use client";

import { useState, type UIEvent } from "react";
import { ProductImage } from "./ProductImage";

type ProductGalleryProps = {
  /** 화면에서 바로 쓸 수 있는 사진 주소 목록 */
  images: string[];
  productName: string;
};

/** 옆으로 넘겨 보는 대표 사진 */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [current, setCurrent] = useState(0);

  const handleScroll = (event: UIEvent<HTMLUListElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth > 0) setCurrent(Math.round(scrollLeft / clientWidth));
  };

  if (images.length === 0) {
    return <div className="aspect-square bg-surface md:rounded-lg" />;
  }

  return (
    <div className="relative">
      <ul
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:rounded-lg"
      >
        {images.map((src, index) => (
          <li key={src} className="aspect-square w-full shrink-0 snap-center">
            <ProductImage
              src={src}
              alt={`${productName} 사진 ${index + 1}`}
              priority={index === 0}
              className="h-full w-full"
            />
          </li>
        ))}
      </ul>
      {images.length > 1 && (
        <p
          aria-hidden
          className="absolute bottom-3 right-3 rounded-full bg-ink px-2.5 py-1 text-xs text-white"
        >
          {current + 1} / {images.length}
        </p>
      )}
    </div>
  );
}
