import { cn } from "@/lib/cn";

type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  /** 화면 맨 위에 보이는 사진이면 true. 바로 불러옵니다. */
  priority?: boolean;
};

export function ProductImage({ src, alt, className, priority }: ProductImageProps) {
  return (
    // 사진은 별도 이미지 서버에서 그대로 받아 쓰므로 next/image 최적화를 거치지 않습니다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("bg-surface object-cover", className)}
    />
  );
}
