import type { CustomerOrderStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

const steps: { label: string; icon: IconName }[] = [
  { label: "결제 완료", icon: "card" },
  { label: "준비 중", icon: "box" },
  { label: "발송 완료", icon: "truck" },
];
const current: Partial<Record<CustomerOrderStatus, number>> = { PAID: 0, PREPARING: 1, SHIPPED: 2 };

/** 결제 완료 → 준비 중 → 발송 완료 진행 단계. 지난 단계는 차콜, 지금 단계는 포인트 색으로 칠합니다. 취소된 주문에는 보이지 않습니다. */
export function OrderProgress({ status }: { status: CustomerOrderStatus }) {
  const index = current[status];
  if (index === undefined) return null;

  return (
    <ol className="grid grid-cols-3" aria-label="주문 진행 단계">
      {steps.map(({ label, icon }, step) => {
        const done = step < index;
        const now = step === index;
        return (
          <li key={label} className="relative flex flex-col items-center gap-2" aria-current={now ? "step" : undefined}>
            {step > 0 && (
              <span
                aria-hidden
                className={cn("absolute right-1/2 top-4.5 h-px w-full", step <= index ? "bg-ink" : "bg-line")}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative flex size-9 items-center justify-center rounded-full border",
                now
                  ? "border-point bg-point text-white"
                  : done
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-mute",
              )}
            >
              <Icon name={icon} className="size-4" />
            </span>
            <span className={cn("text-xs", now ? "font-semibold text-point-strong" : done ? "text-ink" : "text-mute")}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
