import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type PanelProps = {
  title?: ReactNode;
  /** 제목 줄 오른쪽에 놓을 것 */
  aside?: ReactNode;
  /** section: 상자 없이 굵은 제목과 진한 선으로 나누는 구역 · summary: 결제 금액처럼 묶어 보여 줄 옅은 회색 상자(넓은 화면) */
  variant?: "section" | "summary";
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
};

/**
 * 주문 흐름 화면(장바구니, 주문서, 결제 결과)의 구역. 테두리 상자를 쓰지 않습니다. (docs/design.md)
 * 좁은 화면에서는 두 모양 모두 평평한 칸이고, 칸 사이는 부모가 회색 띠(SectionBand)로 나눕니다.
 */
export function Panel({ title, aside, variant = "section", children, className, ...props }: PanelProps) {
  const summary = variant === "summary";
  return (
    <section
      {...props}
      className={cn(
        "flex flex-col py-6",
        summary ? "gap-4 md:rounded-lg md:bg-paper md:p-6" : "gap-4 md:py-0",
        className,
      )}
    >
      {title && (
        <div
          className={cn(
            "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1",
            !summary && "border-b border-ink pb-3.5",
          )}
        >
          <h2 className="text-base font-bold tracking-[-0.02em] text-ink md:text-lg">{title}</h2>
          {aside}
        </div>
      )}
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
