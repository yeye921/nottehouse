import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type FixedBottomBarProps = {
  children: ReactNode;
  /** true 면 모바일에서만 보여줍니다. 넓은 화면에서는 옆 칸의 버튼을 씁니다. */
  mobileOnly?: boolean;
  /** 안쪽 내용의 최대 폭 */
  innerClassName?: string;
  /**
   * 버튼 줄 높이만큼의 빈 자리를 이 자리에 둘지. 화면 중간에 놓이는 경우에는 끄고, 화면 아래쪽 여백을 따로 둡니다.
   */
  spacer?: boolean;
};

/** 화면 아래에 붙어 있는 버튼 줄. 내용이 가리지 않게 같은 높이의 빈 자리를 함께 둡니다. */
export function FixedBottomBar({ children, mobileOnly, innerClassName, spacer = true }: FixedBottomBarProps) {
  return (
    <>
      {spacer && <div aria-hidden className={cn("h-24", mobileOnly && "md:hidden")} />}
      <div
        className={cn(
          "fixed left-(--side-offset) right-0 bottom-0 z-20 border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3",
          mobileOnly && "md:hidden",
        )}
      >
        <div className={cn("mx-auto max-w-xl", innerClassName)}>{children}</div>
      </div>
    </>
  );
}
