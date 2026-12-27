import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type TicketProps = {
  /** 점선 오른쪽 칸 */
  stub: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * 쿠폰 모양 상자. 흰 바탕에 얇은 테두리, 점선 위아래에 작은 홈을 팝니다.
 * 홈은 바탕과 같은 흰 원에 테두리 반쪽만 보이게 잘라 만듭니다.
 */
export function Ticket({ stub, children, className }: TicketProps) {
  return (
    <div className={cn("relative flex items-stretch rounded-lg border border-line bg-white", className)}>
      <div className="flex min-w-0 flex-1 flex-col justify-center px-4 py-3.5">{children}</div>
      <div className="relative flex w-[4.25rem] shrink-0 items-center justify-center border-l border-dashed border-control">
        <span
          aria-hidden
          className="absolute -left-1.5 -top-1.5 size-3 rounded-full border border-line bg-white [clip-path:inset(50%_0_0_0)]"
        />
        <span
          aria-hidden
          className="absolute -bottom-1.5 -left-1.5 size-3 rounded-full border border-line bg-white [clip-path:inset(0_0_50%_0)]"
        />
        {stub}
      </div>
    </div>
  );
}
