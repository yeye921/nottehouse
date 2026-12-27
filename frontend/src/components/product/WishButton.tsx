"use client";

import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { showDialog } from "@/components/ui/Dialog";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { toggleWishlist, useWishlistIds } from "@/lib/useWishlist";

type WishButtonProps = {
  productId: number;
  productName: string;
  /** card: 상품명 옆의 작은 하트, overlay: 사진 위 흰 동그라미, panel: 장바구니 버튼 옆의 네모 버튼 */
  variant: "card" | "overlay" | "panel";
  className?: string;
};

/** 찜 하트 (M-14). 회원만 찜할 수 있고, 비회원은 로그인 안내를 화면 가운데 창으로 띄웁니다. */
export function WishButton({
  productId,
  productName,
  variant,
  className,
}: WishButtonProps) {
  const ids = useWishlistIds();
  const pathname = usePathname();
  const wished = ids?.has(productId) ?? false;

  const handleClick = async () => {
    if (ids === undefined) return;
    if (ids === null) {
      showDialog("찜하려면 로그인해 주세요.", {
        label: "로그인",
        href: `/login?next=${encodeURIComponent(pathname)}`,
      });
      return;
    }
    try {
      await toggleWishlist(productId, !wished);
    } catch (error) {
      if (error instanceof ApiError && error.code === "LOGIN_REQUIRED") {
        showDialog("로그인이 풀렸습니다. 다시 로그인해 주세요.", {
          label: "로그인",
          href: `/login?next=${encodeURIComponent(pathname)}`,
        });
      } else if (error instanceof ApiError && error.code === "WISHLIST_FULL") {
        showDialog("찜은 100개까지 할 수 있습니다.");
      } else {
        showDialog("찜하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={wished}
      aria-label={wished ? `${productName} 찜 해제` : `${productName} 찜하기`}
      className={cn(
        "grid shrink-0 place-items-center transition-colors",
        variant === "overlay"
          ? cn(
              "size-8 rounded-full bg-white/95 shadow-xs md:size-8.5",
              wished ? "text-point" : "text-ink hover:text-ink-soft",
            )
          : wished
            ? "text-ink"
            : "text-mute hover:text-sub",
        variant === "card" &&
          // 하트는 글씨 크기로 작게 두고, 누르는 자리만 손가락 크기로 넓힙니다.
          "-m-2 size-9 -translate-y-px",
        variant === "panel" && "size-11 rounded-md border border-control bg-white hover:border-ink",
        className,
      )}
    >
      <Icon
        name="heart"
        className={cn(
          variant === "card" ? "size-4.25" : variant === "overlay" ? "size-4 md:size-4.5" : "size-5",
          wished && "fill-current",
        )}
      />
    </button>
  );
}
