import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type PanelProps = {
  title?: ReactNode;
  /** 제목 줄 오른쪽에 놓을 것 */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
};

/**
 * 주문 흐름 화면의 칸. 좁은 화면에서는 선으로 나뉜 평평한 칸, 넓은 화면에서는 테두리 카드입니다.
 * 제목 줄에 바탕색을 칠하지 않고 글씨와 여백만으로 구분합니다. (docs/design.md)
 * 마이페이지 주문 상세(OrderLookupResult)의 카드와 같은 모양입니다.
 */
export function Panel({ title, aside, children, className, ...props }: PanelProps) {
  return (
    <section
      {...props}
      className={cn(
        "flex flex-col gap-4 py-6 md:overflow-hidden md:rounded-lg md:border md:border-line md:bg-white md:px-6 md:py-5.5",
        className,
      )}
    >
      {title && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {aside}
        </div>
      )}
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
