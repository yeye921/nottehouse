import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type TicketProps = {
  /** point: 쓸 수 있는 쿠폰(옅은 포인트 바탕) · muted: 쓸 수 없는 쿠폰(회색) */
  tone?: "point" | "muted";
  /** 점선 오른쪽 칸 */
  stub: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * 쿠폰 모양 상자. 양옆을 반원으로 파고 점선으로 오른쪽 칸을 자릅니다.
 * 파인 자리는 흰 바탕과 같은 색이라, 옅은 테두리를 둘러 모양이 보이게 합니다.
 */
export function Ticket({ tone = "point", stub, children, className }: TicketProps) {
  const point = tone === "point";
  const edge = point ? "border-point/40" : "border-control";
  return (
    <div className={cn("relative flex items-stretch rounded-lg", point ? "bg-point-soft" : "bg-surface", className)}>
      <span
        aria-hidden
        className={cn(
          "absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full border bg-white [clip-path:inset(0_0_0_50%)]",
          edge,
        )}
      />
      <span
        aria-hidden
        className={cn(
          "absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full border bg-white [clip-path:inset(0_50%_0_0)]",
          edge,
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col justify-center px-6 py-4">{children}</div>
      <div className={cn("flex shrink-0 items-center justify-center border-l-[1.5px] border-dashed px-5", edge)}>
        {stub}
      </div>
    </div>
  );
}
