import type { CustomerOrderStatus } from "@/lib/api";
import { cn } from "@/lib/cn";

const steps = ["결제 완료", "준비 중", "발송 완료"] as const;
const current: Partial<Record<CustomerOrderStatus, number>> = { PAID: 0, PREPARING: 1, SHIPPED: 2 };

/** 결제 완료 → 준비 중 → 발송 완료 진행 단계. 취소된 주문에는 보이지 않습니다. */
export function OrderProgress({ status }: { status: CustomerOrderStatus }) {
  const index = current[status];
  if (index === undefined) return null;

  return (
    <ol className="grid grid-cols-3" aria-label="주문 진행 단계">
      {steps.map((label, step) => {
        const done = step <= index;
        return (
          <li key={label} className="relative flex flex-col items-center gap-2" aria-current={step === index ? "step" : undefined}>
            {step > 0 && (
              <span
                aria-hidden
                className={cn("absolute right-1/2 top-1 h-0.5 w-full -translate-y-1/2", done ? "bg-ink" : "bg-line")}
              />
            )}
            <span aria-hidden className={cn("relative h-2 w-2 rounded-full", done ? "bg-ink" : "bg-line")} />
            <span className={cn("text-xs", step === index ? "font-semibold text-ink" : done ? "text-ink" : "text-mute")}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
