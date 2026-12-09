import type { CustomerOrderStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { customerStatusLabel } from "@/lib/order-labels";

const tone: Record<CustomerOrderStatus, string> = {
  PAID: "bg-point-soft text-point-strong",
  PREPARING: "bg-point-soft text-point-strong",
  SHIPPED: "border border-line bg-white text-ink",
  CANCEL_REQUESTED: "bg-surface text-ink",
  CANCELED: "bg-surface text-sub",
};

/** 고객에게 보이는 주문 상태 배지 */
export function OrderStatusBadge({ status, className }: { status: CustomerOrderStatus; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium", tone[status], className)}
    >
      {customerStatusLabel[status]}
    </span>
  );
}
