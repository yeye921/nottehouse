import type { CustomerReturn } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPrice } from "@/lib/format";
import { returnReasonLabel, returnStatusLabel, returnTypeLabel } from "@/lib/order-labels";

function statusMessage(request: CustomerReturn): string {
  switch (request.status) {
    case "REQUESTED":
      return "신청을 확인하고 있습니다. 확인이 끝나면 택배 기사님이 상품을 가지러 방문합니다.";
    case "COLLECTING":
      return "택배 회수를 접수했습니다. 기사님이 방문하면 상품을 보내 주세요.";
    case "COMPLETED":
      return request.type === "RETURN" ? "반품이 끝났습니다. 환불은 결제한 수단으로 돌아갑니다." : "교환 상품을 보냈습니다.";
    case "REJECTED":
      return "신청을 받을 수 없어 거절되었습니다.";
  }
}

/** 고객 화면의 반품·교환 진행 상황 (PAY-11, PAY-12) */
export function ReturnHistory({ returns }: { returns: CustomerReturn[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {[...returns].reverse().map((request) => (
        <li key={request.id} className="flex flex-col gap-2 rounded-lg bg-surface px-4 py-3 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold text-ink">
              {returnTypeLabel[request.type]} ·{" "}
              <span className={cn(request.status === "REJECTED" ? "text-sub" : "text-point-strong")}>
                {returnStatusLabel[request.status]}
              </span>
            </p>
            <p className="shrink-0 text-xs text-sub">{formatDateTime(request.requestedAt)} 신청</p>
          </div>
          <p className="text-sub">{statusMessage(request)}</p>
          <ul className="flex flex-col gap-0.5 text-ink">
            {request.items.map((item) => (
              <li key={item.orderItemId}>
                {item.productName} · {item.optionName} · {item.quantity}개
              </li>
            ))}
          </ul>
          <p className="text-xs text-sub">
            사유: {returnReasonLabel[request.reason]}
            {request.photoCount > 0 && ` · 사진 ${request.photoCount}장`}
          </p>
          {request.detail && <p className="whitespace-pre-line break-words text-xs text-sub">{request.detail}</p>}
          {request.rejectReason && <p className="text-xs text-ink">거절 사유: {request.rejectReason}</p>}
          {request.refundAmount !== null && (
            <p className="text-xs text-ink">환불 금액: {formatPrice(request.refundAmount)}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
